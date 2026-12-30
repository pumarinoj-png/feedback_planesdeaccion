import { describirDisposicion, type Evaluacion } from "@/lib/modelo";
import { Mitades } from "./Mitades";

export function Resultado({ evaluacion }: { evaluacion: Evaluacion }) {
  const { recorrido } = evaluacion;
  return (
    <>
      <ol className="criterios">
        {evaluacion.criterios.map((c) => (
          <li key={c.clave}>
            <h2>{c.nombre}</h2>
            <span className="puntaje">{c.puntaje === null ? "No aplica" : `${c.puntaje}%`}</span>
            <div className="barra" aria-hidden="true">
              <i style={{ width: `${c.puntaje ?? 0}%` }} />
            </div>
            <p>{c.argumento}</p>
          </li>
        ))}
      </ol>
      <section className="promedio">
        <p>
          <span>Promedio</span>
          <strong>{evaluacion.promedio}%</strong>
        </p>
        <div>
          <h2>Dos recomendaciones para la próxima vez</h2>
          <ol>
            {evaluacion.recomendaciones.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ol>
        </div>
      </section>
      {recorrido && (
        <section className="recorrido">
          <h2>Cómo se movió {recorrido.nombre}</h2>
          <div>
            <figure>
              <Mitades nivel={recorrido.inicio} alto={56} />
              <figcaption>Empezó {describirDisposicion(recorrido.inicio)}</figcaption>
            </figure>
            <figure>
              <Mitades nivel={recorrido.fin} alto={56} />
              <figcaption>Terminó {describirDisposicion(recorrido.fin)}</figcaption>
            </figure>
          </div>
        </section>
      )}
    </>
  );
}
