import Anthropic from "@anthropic-ai/sdk";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Actitud, Mensaje, Persona, Plan, Starpa } from "./modelo";

const MODELO = process.env.CLAUDE_MODEL?.trim() || "claude-sonnet-5-6";

export class ErrorApp extends Error {
  constructor(
    public estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export const requiereCodigo = () => Boolean(process.env.CODIGO_ACCESO?.trim());

export function codigoValido(codigo: string): boolean {
  const esperado = process.env.CODIGO_ACCESO?.trim();
  if (!esperado) return true;
  const hash = (t: string) => createHash("sha256").update(t).digest();
  return timingSafeEqual(hash(codigo.trim()), hash(esperado));
}

export async function pedirJson<T>(o: {
  sistema: string;
  mensaje: string;
  esquema: Record<string, unknown>;
  esfuerzo: "low" | "medium";
}): Promise<T> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new ErrorApp(500, "Falta configurar ANTHROPIC_API_KEY en Vercel. Después de agregarla, hay que volver a desplegar.");
  }
  const cliente = new Anthropic({ maxRetries: 1, timeout: 90_000 });
  // La conversación completa viaja en un solo mensaje, así cada llamada es independiente.
  for (let intento = 0; intento < 2; intento++) {
    const r = await cliente.messages.create({
      model: MODELO,
      max_tokens: 16000,
      system: o.sistema,
      messages: [{ role: "user", content: o.mensaje }],
      output_config: { effort: o.esfuerzo, format: { type: "json_schema", schema: o.esquema } },
    });
    const texto = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    try {
      return JSON.parse(texto) as T;
    } catch {
      console.error("Respuesta sin JSON válido", r.stop_reason);
    }
  }
  throw new ErrorApp(502, "No llegó una respuesta completa. Inténtalo otra vez.");
}

export async function responder(req: Request, accion: (cuerpo: Record<string, unknown>) => Promise<unknown>) {
  try {
    const codigo = decodeURIComponent(req.headers.get("x-codigo") ?? "");
    if (!codigoValido(codigo)) throw new ErrorApp(401, "El código de acceso no es válido.");
    const crudo = await req.text();
    if (crudo.length > 150_000) throw new ErrorApp(413, "El contenido es demasiado largo.");
    let cuerpo: unknown;
    try {
      cuerpo = JSON.parse(crudo);
    } catch {
      throw new ErrorApp(400, "La solicitud no es válida.");
    }
    return Response.json(await accion(objeto(cuerpo)));
  } catch (e) {
    if (e instanceof ErrorApp) return Response.json({ error: e.message }, { status: e.estado });
    console.error(e);
    if (e instanceof Anthropic.AuthenticationError) {
      return Response.json({ error: "La clave ANTHROPIC_API_KEY no es válida. Revísala en Vercel." }, { status: 500 });
    }
    if (e instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Hay muchas personas practicando a la vez. Espera un minuto e inténtalo otra vez." }, { status: 429 });
    }
    return Response.json({ error: "No se pudo completar la respuesta. Inténtalo otra vez." }, { status: 502 });
  }
}

// Lectura defensiva del cuerpo: nada llega al modelo sin tipo ni largo controlado.
const objeto = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const texto = (v: unknown, max = 3000) => (typeof v === "string" ? v.slice(0, max) : "");
const lista = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []);

export function leerPersona(v: unknown): Persona {
  const p = objeto(v);
  const a = p.actitud;
  const actitud: Actitud | "" = a === "apertura" || a === "neutra" || a === "resistencia" ? a : "";
  return { nombre: texto(p.nombre, 120).replace(/\s+/g, " ").trim(), actitud };
}

export function leerStarpa(v: unknown): Starpa | null {
  if (!v) return null;
  const s = objeto(v);
  return {
    situacion: texto(s.situacion),
    tarea: texto(s.tarea),
    acciones: lista(s.acciones, 6).map((a) => texto(a)),
    resultado: texto(s.resultado),
    pregunta: texto(s.pregunta),
    acuerdo: texto(s.acuerdo),
  };
}

export function leerPlan(v: unknown): Plan | null {
  if (!v) return null;
  const p = objeto(v);
  return {
    tipo: p.tipo === "oportunidad" ? "oportunidad" : "brecha",
    descripcion: texto(p.descripcion),
    evidencias: texto(p.evidencias),
    resultado: texto(p.resultado),
    acciones: lista(p.acciones, 10).map((a) => ({
      accion: texto(objeto(a).accion),
      frecuencia: texto(objeto(a).frecuencia, 500),
    })),
    cumplimiento: texto(p.cumplimiento),
    exito: texto(p.exito),
  };
}

export function leerMensajes(v: unknown): Mensaje[] {
  return lista(v, 100)
    .map((m): Mensaje => ({
      autor: objeto(m).autor === "colaborador" ? "colaborador" : "jefatura",
      texto: texto(objeto(m).texto, 2000).trim(),
    }))
    .filter((m) => m.texto);
}
