"use client";
import { useEffect, useRef, useState } from "react";
import {
  ACTITUDES,
  STARPA,
  planCompleto,
  starpaCompleto,
  type Evaluacion,
  type Plan,
  type Starpa,
  type TipoEvaluacion,
} from "@/lib/modelo";
import {
  ESTADO_INICIAL,
  abrirChat,
  cargar,
  codigoGuardado,
  guardar,
  llamar,
  nuevoChat,
  starpaConTexto,
  usarCodigo,
  type Chat,
  type Estado,
} from "@/lib/estado";
import { Campo, DatosPersona, Falta } from "./Campos";
import { Conversacion } from "./Conversacion";
import { Mitades } from "./Mitades";
import { Resultado } from "./Resultado";

const ETAPAS = [
  "Prepara tu feedback",
  "Practica la conversación",
  "Retroalimentación",
  "Construye el plan de acción",
  "Retroalimentación del plan",
  "Conversa el plan",
  "Retroalimentación final",
];

export function App() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [acceso, setAcceso] = useState<"revisando" | "pedir" | "ok">("revisando");

  useEffect(() => {
    codigoGuardado();
    setEstado(cargar());
    llamar<{ valido: boolean }>("/api/acceso")
      .then((r) => setAcceso(r.valido ? "ok" : "pedir"))
      .catch(() => setAcceso("ok"));
  }, []);

  useEffect(() => {
    if (estado) guardar(estado);
  }, [estado]);

  if (!estado || acceso === "revisando") return <p className="cargando">Cargando…</p>;
  if (acceso === "pedir") return <Entrada listo={() => setAcceso("ok")} />;
  return <Recorrido estado={estado} setEstado={(f) => setEstado((e) => f(e ?? ESTADO_INICIAL))} />;
}

function Entrada({ listo }: { listo: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  return (
    <main className="entrada">
      <Mitades nivel={96} alto={72} />
      <h1>Entrena tu feedback</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          usarCodigo(codigo);
          try {
            const r = await llamar<{ valido: boolean }>("/api/acceso");
            if (r.valido) listo();
            else setError("Ese código no es válido. Revisa el que te entregó el programa.");
          } catch (x) {
            setError((x as Error).message);
          }
        }}
      >
        <Campo etiqueta="Código de acceso del programa" filas={1} valor={codigo} cambiar={setCodigo} />
        {error && (
          <div className="aviso" role="alert">
            {error}
          </div>
        )}
        <button className="boton" disabled={!codigo.trim()}>
          Entrar
        </button>
      </form>
    </main>
  );
}

function Recorrido({ estado: e, setEstado }: { estado: Estado; setEstado: (f: (e: Estado) => Estado) => void }) {
  const [evaluando, setEvaluando] = useState<TipoEvaluacion | null>(null);
  const [error, setError] = useState("");
  const [falta, setFalta] = useState<string[]>([]);
  const [confirmar, setConfirmar] = useState(false);
  const sesion = useRef(0);
  const principal = useRef<HTMLElement>(null);
  const primera = useRef(true);

  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    window.scrollTo(0, 0);
    principal.current?.focus({ preventScroll: true });
  }, [e.paso]);

  const faltaStarpa = starpaCompleto(e.persona, e.starpa);
  const faltaPlan = planCompleto(e.persona, e.plan);
  const abierta = [
    true,
    true,
    !faltaStarpa.length || !!e.chatFeedback,
    !!e.evalFeedback,
    true,
    !!e.evalPlan,
    (!!e.evalPlan && !faltaPlan.length) || !!e.chatPlan,
    !!e.evalConversacion,
  ];

  function ir(paso: number) {
    setError("");
    setFalta([]);
    setEstado((s) => ({
      ...s,
      paso,
      chatFeedback: paso === 2 ? abrirChat(s.chatFeedback, s.persona) : s.chatFeedback,
      chatPlan: paso === 6 ? abrirChat(s.chatPlan, s.persona) : s.chatPlan,
    }));
  }

  const cambiarStarpa = (c: Partial<Starpa>) => setEstado((s) => ({ ...s, starpa: { ...s.starpa, ...c } }));
  const cambiarPlan = (c: Partial<Plan>) =>
    setEstado((s) => ({ ...s, plan: { ...s.plan, ...c }, planEditado: !!s.evalPlan }));

  async function evaluar(tipo: TipoEvaluacion) {
    const origen = e.paso;
    const mia = sesion.current;
    const chat = tipo === "feedback" ? e.chatFeedback : tipo === "conversacion-plan" ? e.chatPlan : null;
    setError("");
    setFalta([]);
    setEvaluando(tipo);
    try {
      const r = await llamar<Evaluacion>("/api/evaluar", {
        tipo,
        persona: chat?.persona ?? e.persona,
        starpa: starpaConTexto(e.starpa),
        plan: tipo === "feedback" ? null : e.plan,
        mensajes: chat?.mensajes ?? [],
      });
      if (chat) {
        r.recorrido = {
          nombre: chat.persona.nombre,
          inicio: ACTITUDES[chat.persona.actitud].disposicionInicial,
          fin: chat.disposicion,
        };
      }
      if (mia === sesion.current) {
        setEstado((s) => ({
          ...s,
          ...(tipo === "feedback"
            ? { evalFeedback: r }
            : tipo === "plan"
              ? { evalPlan: r, planEditado: s.plan !== e.plan }
              : { evalConversacion: r }),
          paso: s.paso === origen ? origen + 1 : s.paso,
        }));
      }
    } catch (x) {
      if (mia === sesion.current) setError((x as Error).message);
    }
    if (mia === sesion.current) setEvaluando(null);
  }

  // Funciones de cada conversación; "campo" indica en cuál de las dos estamos.
  function conversacion(campo: "chatFeedback" | "chatPlan") {
    const esPlan = campo === "chatPlan";
    const chat = e[campo] as Chat;
    const actualizar = (id: string, f: (c: Chat) => Chat) =>
      setEstado((s) => (s[campo]?.id === id ? { ...s, [campo]: f(s[campo]!) } : s));
    return {
      chat,
      evaluando: evaluando === (esPlan ? "conversacion-plan" : "feedback"),
      error,
      agregar(texto: string) {
        const nuevo: Chat = { ...chat, mensajes: [...chat.mensajes, { autor: "jefatura", texto }] };
        actualizar(chat.id, () => nuevo);
        return nuevo;
      },
      async pedirRespuesta(c: Chat) {
        const r = await llamar<{ respuesta: string; disposicion: number }>("/api/chat", {
          tipo: esPlan ? "conversacion-plan" : "feedback",
          persona: c.persona,
          starpa: starpaConTexto(e.starpa),
          plan: esPlan ? e.plan : null,
          mensajes: c.mensajes,
          disposicion: c.disposicion,
        });
        actualizar(c.id, (x) => ({
          ...x,
          disposicion: r.disposicion,
          mensajes: [...c.mensajes, { autor: "colaborador", texto: r.respuesta }],
        }));
      },
      terminar: () => evaluar(esPlan ? "conversacion-plan" : "feedback"),
      reiniciar: () => setEstado((s) => ({ ...s, [campo]: nuevoChat(s.persona) })),
    };
  }

  function repetir(campo: "chatFeedback" | "chatPlan") {
    setError("");
    setFalta([]);
    setEstado((s) => ({ ...s, [campo]: nuevoChat(s.persona), paso: campo === "chatPlan" ? 6 : 2 }));
  }

  // Si la práctica anterior ya se evaluó, se parte con una nueva; si quedó a medias, se retoma.
  function conversar(campo: "chatFeedback" | "chatPlan") {
    const esPlan = campo === "chatPlan";
    if (esPlan ? e.evalConversacion : e.evalFeedback) repetir(campo);
    else ir(esPlan ? 6 : 2);
  }

  const nombre = e.persona.nombre.trim() || "la persona";
  const avisoError = error && (
    <div className="aviso" role="alert">
      {error}
    </div>
  );

  return (
    <div className={`marco ${e.paso === 0 ? "en-inicio" : ""}`}>
      {e.paso > 0 && (
        <nav className="riel" aria-label="Etapas">
          <button className="marca" onClick={() => ir(0)}>
            <Mitades nivel={100} alto={30} /> Entrena tu feedback
          </button>
          <p className="movil">
            Etapa {e.paso} de 7: {ETAPAS[e.paso - 1]}
          </p>
          <ol>
            {ETAPAS.map((t, i) => (
              <li key={t} className={i === 3 ? "corte" : undefined}>
                <button
                  onClick={() => ir(i + 1)}
                  disabled={!abierta[i + 1]}
                  aria-current={e.paso === i + 1 ? "step" : undefined}
                >
                  <b>{i + 1}</b>
                  <span>{t}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="borrar">
            {confirmar ? (
              <>
                <p>Se borrará todo lo que escribiste.</p>
                <button
                  className="enlace"
                  onClick={() => {
                    sesion.current++;
                    setEvaluando(null);
                    setConfirmar(false);
                    setError("");
                    setFalta([]);
                    setEstado(() => ESTADO_INICIAL);
                  }}
                >
                  Borrar todo
                </button>{" "}
                <button className="enlace" onClick={() => setConfirmar(false)}>
                  Cancelar
                </button>
              </>
            ) : (
              <button className="enlace" onClick={() => setConfirmar(true)}>
                Empezar con otro caso
              </button>
            )}
          </div>
        </nav>
      )}

      <main ref={principal} tabIndex={-1}>
        {e.paso === 0 && (
          <div className="inicio">
            <div className="portada" aria-hidden="true">
              <Mitades nivel={14} alto={150} />
              <Mitades nivel={50} alto={150} />
              <Mitades nivel={100} alto={150} />
            </div>
            <h1>Practica la conversación antes de tenerla</h1>
            <p className="bajada">
              Prepara tu feedback, ensáyalo con un chatbot que reacciona como esa persona de tu equipo y recibe
              retroalimentación punto por punto.
            </p>
            <div className="caminos">
              <section>
                <h2>Preparar una conversación de feedback</h2>
                <p>Ordena tus ideas con el modelo STARPA, practica y después construye el plan de acción.</p>
                <button className="boton" onClick={() => ir(1)}>
                  Preparar mi feedback
                </button>
              </section>
              <section>
                <h2>Ya di el feedback y necesito un plan</h2>
                <p>Construye el plan de acción, recibe retroalimentación y practica cómo acordarlo.</p>
                <button className="boton secundario" onClick={() => ir(4)}>
                  Ir directo al plan de acción
                </button>
              </section>
            </div>
            <p className="nota">
              Lo que escribes queda guardado solo en este navegador y se envía a la inteligencia artificial para responderte.
              Usa roles en vez de nombres si el caso es delicado.
            </p>
          </div>
        )}

        {e.paso === 1 && (
          <>
            <h1>Prepara tu feedback</h1>
            <p className="bajada">Completa cada parte del modelo STARPA como si se lo fueras a decir a la persona.</p>
            <DatosPersona persona={e.persona} cambiar={(persona) => setEstado((s) => ({ ...s, persona }))} />
            {STARPA.map((parte) => (
              <section className="bloque parte" key={parte.clave}>
                <div className="letra" aria-hidden="true">
                  {parte.letra}
                </div>
                {parte.clave === "accion" ? (
                  <fieldset>
                    <legend>{parte.nombre}</legend>
                    <p className="ayuda">{parte.ayuda}</p>
                    {e.starpa.acciones.map((a, i) => (
                      <Campo
                        key={i}
                        etiqueta={`Ejemplo ${i + 1}`}
                        opcional={i > 1}
                        filas={2}
                        ejemplo={i === 0 ? parte.ejemplo : undefined}
                        valor={a}
                        cambiar={(v) => cambiarStarpa({ acciones: e.starpa.acciones.map((x, j) => (j === i ? v : x)) })}
                      />
                    ))}
                  </fieldset>
                ) : (
                  <Campo
                    etiqueta={parte.nombre}
                    ayuda={parte.ayuda}
                    ejemplo={parte.ejemplo}
                    valor={e.starpa[parte.clave]}
                    cambiar={(v) => cambiarStarpa({ [parte.clave]: v })}
                  />
                )}
              </section>
            ))}
            <Falta lista={falta.filter((f) => faltaStarpa.includes(f))} />
            <div className="acciones">
              <button className="boton" onClick={() => (faltaStarpa.length ? setFalta(faltaStarpa) : conversar("chatFeedback"))}>
                Practicar la conversación
              </button>
              <button className="boton secundario" onClick={() => (faltaStarpa.length ? setFalta(faltaStarpa) : ir(4))}>
                Saltar al plan de acción
              </button>
            </div>
          </>
        )}

        {e.paso === 2 && e.chatFeedback && (
          <>
            <h1>Conversa con {e.chatFeedback.persona.nombre}</h1>
            <p className="bajada">
              Escribe como si estuvieran frente a frente. Su actitud irá cambiando según cómo lleves la conversación.
            </p>
            <Conversacion
              key={e.chatFeedback.id}
              {...conversacion("chatFeedback")}
              tituloGuia="Ver mi preparación"
              guia={guiaStarpa(e.starpa)}
            />
          </>
        )}

        {e.paso === 3 && e.evalFeedback && (
          <>
            <h1>Cómo te fue en la conversación de feedback</h1>
            <Resultado evaluacion={e.evalFeedback} />
            <div className="acciones">
              <button className="boton" onClick={() => ir(4)}>
                Construir el plan de acción
              </button>
              <button className="boton secundario" onClick={() => repetir("chatFeedback")}>
                Practicar otra vez
              </button>
              <Imprimir />
            </div>
          </>
        )}

        {e.paso === 4 && (
          <>
            <h1>Construye el plan de acción</h1>
            <p className="bajada">Define qué hará la persona, cada cuánto y cómo sabrán que funcionó.</p>
            {e.evalPlan && (
              <div className="recordatorio">
                <strong>Recomendaciones de tu última retroalimentación ({e.evalPlan.promedio}%)</strong>
                <ol>
                  {e.evalPlan.recomendaciones.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ol>
              </div>
            )}
            <DatosPersona persona={e.persona} cambiar={(persona) => setEstado((s) => ({ ...s, persona }))} />
            <FormularioPlan plan={e.plan} starpa={e.starpa} cambiar={cambiarPlan} />
            <Falta lista={falta.filter((f) => faltaPlan.includes(f))} />
            {avisoError}
            <div className="acciones">
              <button
                className="boton"
                disabled={!!evaluando}
                onClick={() => (faltaPlan.length ? setFalta(faltaPlan) : evaluar("plan"))}
              >
                {evaluando === "plan" ? "Revisando tu plan…" : "Recibir retroalimentación del plan"}
              </button>
              {e.evalPlan && (
                <button
                  className="boton secundario"
                  disabled={!!evaluando}
                  onClick={() => (faltaPlan.length ? setFalta(faltaPlan) : conversar("chatPlan"))}
                >
                  Conversar el plan con {nombre}
                </button>
              )}
            </div>
            {evaluando === "plan" && (
              <p className="nota" role="status">
                Esto puede tomar cerca de un minuto. No cierres la página.
              </p>
            )}
          </>
        )}

        {e.paso === 5 && e.evalPlan && (
          <>
            <h1>Retroalimentación de tu plan de acción</h1>
            {e.planEditado && (
              <div className="aviso">Cambiaste el plan después de esta evaluación. Pide una nueva para ver el resultado actualizado.</div>
            )}
            <Resultado evaluacion={e.evalPlan} />
            <Falta lista={falta.filter((f) => faltaPlan.includes(f))} />
            <div className="acciones">
              <button className="boton" onClick={() => (faltaPlan.length ? setFalta(faltaPlan) : conversar("chatPlan"))}>
                Conversar el plan con {nombre}
              </button>
              <button className="boton secundario" onClick={() => ir(4)}>
                Mejorar el plan
              </button>
              <Imprimir />
            </div>
          </>
        )}

        {e.paso === 6 && e.chatPlan && (
          <>
            <h1>Acuerda el plan con {e.chatPlan.persona.nombre}</h1>
            <p className="bajada">
              Preséntalo, pregunta qué piensa y ajústenlo juntos. Todavía no conoce el plan que preparaste.
            </p>
            <Conversacion
              key={e.chatPlan.id}
              {...conversacion("chatPlan")}
              tituloGuia="Ver mi plan de acción"
              guia={guiaPlan(e.plan)}
            />
          </>
        )}

        {e.paso === 7 && e.evalConversacion && (
          <>
            <h1>Cómo te fue al acordar el plan</h1>
            <Resultado evaluacion={e.evalConversacion} />
            <div className="acciones">
              <button className="boton" onClick={() => repetir("chatPlan")}>
                Practicar otra vez
              </button>
              <button className="boton secundario" onClick={() => ir(4)}>
                Ajustar el plan
              </button>
              <Imprimir />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function FormularioPlan({ plan, starpa, cambiar }: { plan: Plan; starpa: Starpa; cambiar: (c: Partial<Plan>) => void }) {
  const ejemplos = starpa.acciones.filter((a) => a.trim());
  const oportunidad = plan.tipo === "oportunidad";
  return (
    <>
      <section className="bloque parte">
        <div className="letra" aria-hidden="true">1</div>
        <fieldset>
          <legend>Brecha u oportunidad</legend>
          <div className="opciones">
            {(["brecha", "oportunidad"] as const).map((t) => (
              <label key={t}>
                <input type="radio" name="tipo-plan" checked={plan.tipo === t} onChange={() => cambiar({ tipo: t })} />
                {t === "brecha" ? "Brecha por cerrar" : "Oportunidad por potenciar"}
              </label>
            ))}
          </div>
          <Campo
            etiqueta={oportunidad ? "¿Cuál es la oportunidad?" : "¿Cuál es la brecha?"}
            ejemplo={
              oportunidad
                ? "Explica muy bien temas complejos y podría liderar las presentaciones a clientes."
                : "Entrega los informes con atraso y sin avisar."
            }
            valor={plan.descripcion}
            cambiar={(descripcion) => cambiar({ descripcion })}
          />
        </fieldset>
      </section>
      <section className="bloque parte">
        <div className="letra" aria-hidden="true">2</div>
        <div>
          <Campo
            etiqueta="Evidencias o ejemplos"
            opcional={oportunidad}
            ayuda="Hechos concretos que hayas observado."
            valor={plan.evidencias}
            cambiar={(evidencias) => cambiar({ evidencias })}
          />
          {ejemplos.length > 0 && !plan.evidencias.trim() && (
            <button className="enlace" onClick={() => cambiar({ evidencias: ejemplos.join("\n") })}>
              Usar los ejemplos de mi preparación
            </button>
          )}
        </div>
      </section>
      <section className="bloque parte">
        <div className="letra" aria-hidden="true">3</div>
        <Campo
          etiqueta="Resultado esperado"
          ayuda="Cómo se verá la situación cuando se haya logrado."
          valor={plan.resultado}
          cambiar={(resultado) => cambiar({ resultado })}
        />
      </section>
      <section className="bloque parte">
        <div className="letra doble" aria-hidden="true">4 y 5</div>
        <fieldset>
          <legend>Acciones observables y su frecuencia</legend>
          <p className="ayuda">Conductas que otra persona podría ver. Indica cada cuánto o en qué período hará cada una.</p>
          {plan.acciones.map((a, i) => {
            const editar = (c: Partial<typeof a>) =>
              cambiar({ acciones: plan.acciones.map((x, j) => (j === i ? { ...x, ...c } : x)) });
            return (
              <div className="fila" key={i}>
                <Campo
                  etiqueta={`Acción ${i + 1}`}
                  filas={2}
                  ejemplo={i === 0 ? "Enviarme un avance del informe por correo" : undefined}
                  valor={a.accion}
                  cambiar={(accion) => editar({ accion })}
                />
                <Campo
                  etiqueta="Frecuencia o período"
                  filas={2}
                  ejemplo={i === 0 ? "Todos los miércoles, durante dos meses" : undefined}
                  valor={a.frecuencia}
                  cambiar={(frecuencia) => editar({ frecuencia })}
                />
                {plan.acciones.length > 1 && (
                  <button
                    className="enlace"
                    aria-label={`Quitar acción ${i + 1}`}
                    onClick={() => cambiar({ acciones: plan.acciones.filter((_, j) => j !== i) })}
                  >
                    Quitar
                  </button>
                )}
              </div>
            );
          })}
          {plan.acciones.length < 8 && (
            <button
              className="enlace"
              onClick={() => cambiar({ acciones: [...plan.acciones, { accion: "", frecuencia: "" }] })}
            >
              Agregar otra acción
            </button>
          )}
        </fieldset>
      </section>
      <section className="bloque parte">
        <div className="letra" aria-hidden="true">6</div>
        <fieldset>
          <legend>Indicadores</legend>
          <Campo
            etiqueta="Indicador de cumplimiento"
            ayuda="Cómo sabrán que hizo las acciones."
            ejemplo="8 de 8 avances enviados"
            filas={2}
            valor={plan.cumplimiento}
            cambiar={(cumplimiento) => cambiar({ cumplimiento })}
          />
          <Campo
            etiqueta="Indicador de éxito"
            ayuda="Cómo sabrán que se logró el resultado esperado."
            ejemplo="Todos los informes del trimestre entregados en la fecha acordada"
            filas={2}
            valor={plan.exito}
            cambiar={(exito) => cambiar({ exito })}
          />
        </fieldset>
      </section>
    </>
  );
}

const Imprimir = () => (
  <button className="enlace" onClick={() => window.print()}>
    Imprimir o guardar en PDF
  </button>
);

const guiaStarpa = (s: Starpa) =>
  STARPA.map(({ clave, nombre }) => ({
    titulo: nombre,
    texto: clave === "accion" ? s.acciones.filter((a) => a.trim()).map((a) => `• ${a}`).join("\n") : s[clave],
  })).filter((g) => g.texto.trim());

const guiaPlan = (p: Plan) =>
  [
    { titulo: p.tipo === "brecha" ? "Brecha" : "Oportunidad", texto: p.descripcion },
    { titulo: "Evidencias o ejemplos", texto: p.evidencias },
    { titulo: "Resultado esperado", texto: p.resultado },
    {
      titulo: "Acciones y frecuencia",
      texto: p.acciones.filter((a) => a.accion.trim()).map((a) => `• ${a.accion} (${a.frecuencia})`).join("\n"),
    },
    { titulo: "Indicador de cumplimiento", texto: p.cumplimiento },
    { titulo: "Indicador de éxito", texto: p.exito },
  ].filter((g) => g.texto.trim());
