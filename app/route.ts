import { ErrorApp, leerMensajes, leerPersona, leerPlan, leerStarpa, pedirJson, responder } from "@/lib/servidor";
import { ESQUEMA_PERSONAJE, mensajePersonaje, promptPersonaje } from "@/lib/prompts";

export const maxDuration = 300;

const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

export function POST(req: Request) {
  return responder(req, async (c) => {
    const { nombre, actitud } = leerPersona(c.persona);
    const mensajes = leerMensajes(c.mensajes);
    const tipo = c.tipo === "conversacion-plan" ? "conversacion-plan" : "feedback";
    const starpa = leerStarpa(c.starpa);
    const plan = leerPlan(c.plan);
    if (!nombre || !actitud || mensajes.at(-1)?.autor !== "jefatura") {
      throw new ErrorApp(400, "Faltan datos para continuar la conversación.");
    }
    const disposicion = limitar(Number(c.disposicion) || 0, 0, 100);

    const r = await pedirJson<{ cambio: number; respuesta: string }>({
      sistema: promptPersonaje({ tipo, persona: { nombre, actitud }, starpa, plan, disposicion }),
      mensaje: mensajePersonaje(mensajes),
      esquema: ESQUEMA_PERSONAJE,
      esfuerzo: "low",
    });
    const cambio = limitar(Number(r.cambio) || 0, -20, 15);
    return { respuesta: r.respuesta.trim() || "…", disposicion: limitar(disposicion + cambio, 0, 100) };
  });
}
