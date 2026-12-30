import { ErrorApp, leerMensajes, leerPersona, leerPlan, leerStarpa, pedirJson, responder } from "@/lib/servidor";
import { esquemaEvaluacion, mensajeEvaluador, promptEvaluador } from "@/lib/prompts";
import { CRITERIOS, type Evaluacion, type TipoEvaluacion } from "@/lib/modelo";

export const maxDuration = 300;

type Cruda = {
  criterios: Record<string, { argumento: string; puntaje: number; aplica?: boolean }>;
  recomendacion_1: string;
  recomendacion_2: string;
};

export function POST(req: Request) {
  return responder(req, async (c): Promise<Evaluacion> => {
    if (typeof c.tipo !== "string" || !Object.hasOwn(CRITERIOS, c.tipo)) {
      throw new ErrorApp(400, "La solicitud no es válida.");
    }
    const tipo = c.tipo as TipoEvaluacion;
    const persona = leerPersona(c.persona);
    const starpa = leerStarpa(c.starpa);
    const plan = leerPlan(c.plan);
    const mensajes = leerMensajes(c.mensajes);
    if (tipo !== "feedback" && !plan) throw new ErrorApp(400, "Falta el plan de acción.");
    if (tipo !== "plan" && !mensajes.some((m) => m.autor === "jefatura")) {
      throw new ErrorApp(400, "Todavía no hay una conversación que evaluar.");
    }

    const r = await pedirJson<Cruda>({
      sistema: promptEvaluador(tipo),
      mensaje: mensajeEvaluador({ tipo, persona, starpa, plan, mensajes }),
      esquema: esquemaEvaluacion(tipo),
      esfuerzo: "medium",
    });

    const criterios = CRITERIOS[tipo].map(({ clave, nombre }) => {
      const x = r.criterios?.[clave];
      if (!x) throw new ErrorApp(502, "La evaluación llegó incompleta. Inténtalo otra vez.");
      const noAplica = clave === "evidencias" && plan?.tipo === "oportunidad" && x.aplica === false;
      const puntaje = Math.min(100, Math.max(0, Math.round(Number(x.puntaje) || 0)));
      return { clave, nombre, puntaje: noAplica ? null : puntaje, argumento: x.argumento };
    });
    // El promedio lo calcula el código, no el modelo.
    const notas = criterios.flatMap((x) => (x.puntaje === null ? [] : [x.puntaje]));
    const promedio = Math.round(notas.reduce((a, b) => a + b, 0) / notas.length);
    return { criterios, promedio, recomendaciones: [r.recomendacion_1, r.recomendacion_2] };
  });
}
