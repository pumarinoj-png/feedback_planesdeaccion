import type { Actitud, Evaluacion, Mensaje, Persona, Plan, Starpa } from "./modelo";
import { ACTITUDES } from "./modelo";

export type Chat = {
  id: string;
  persona: { nombre: string; actitud: Actitud };
  mensajes: Mensaje[];
  disposicion: number;
};

export type Estado = {
  paso: number; // 0 = inicio, 1 a 7 = etapas
  persona: Persona;
  starpa: Starpa;
  plan: Plan;
  chatFeedback: Chat | null;
  chatPlan: Chat | null;
  evalFeedback: Evaluacion | null;
  evalPlan: Evaluacion | null;
  evalConversacion: Evaluacion | null;
  planEditado: boolean; // cambió después de su última evaluación
};

export const ESTADO_INICIAL: Estado = {
  paso: 0,
  persona: { nombre: "", actitud: "" },
  starpa: { situacion: "", tarea: "", acciones: ["", "", ""], resultado: "", pregunta: "", acuerdo: "" },
  plan: {
    tipo: "brecha",
    descripcion: "",
    evidencias: "",
    resultado: "",
    acciones: [
      { accion: "", frecuencia: "" },
      { accion: "", frecuencia: "" },
    ],
    cumplimiento: "",
    exito: "",
  },
  chatFeedback: null,
  chatPlan: null,
  evalFeedback: null,
  evalPlan: null,
  evalConversacion: null,
  planEditado: false,
};

const LLAVE = "entrena-feedback-v1";

export function cargar(): Estado {
  try {
    const t = localStorage.getItem(LLAVE);
    if (t) return { ...ESTADO_INICIAL, ...JSON.parse(t) };
  } catch {}
  return ESTADO_INICIAL;
}

export function guardar(e: Estado) {
  try {
    localStorage.setItem(LLAVE, JSON.stringify(e));
  } catch {}
}

export function nuevoChat(p: Persona): Chat {
  const actitud = p.actitud || "neutra";
  const { saludo, disposicionInicial } = ACTITUDES[actitud];
  return {
    id: `${Date.now()}-${Math.random()}`,
    persona: { nombre: p.nombre.trim(), actitud },
    mensajes: [{ autor: "colaborador", texto: saludo }],
    disposicion: disposicionInicial,
  };
}

// Conserva una conversación empezada; si nadie ha escrito, la crea con los datos actuales.
export const abrirChat = (c: Chat | null, p: Persona) =>
  c?.mensajes.some((m) => m.autor === "jefatura") ? c : nuevoChat(p);

export const starpaConTexto = (s: Starpa): Starpa | null =>
  [s.situacion, s.tarea, ...s.acciones, s.resultado, s.pregunta, s.acuerdo].some((t) => t.trim()) ? s : null;

let codigo = "";
export function usarCodigo(c: string) {
  codigo = c;
  try {
    sessionStorage.setItem("codigo", c);
  } catch {}
}
export function codigoGuardado() {
  try {
    codigo = sessionStorage.getItem("codigo") ?? "";
  } catch {}
  return codigo;
}

export async function llamar<T>(ruta: string, cuerpo?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(ruta, {
      method: cuerpo ? "POST" : "GET",
      headers: { "content-type": "application/json", "x-codigo": encodeURIComponent(codigo) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error("No hay conexión con la app. Revisa tu internet e inténtalo otra vez.");
  }
  const datos = await r.json().catch(() => null);
  if (!r.ok || !datos) throw new Error(datos?.error ?? "No se pudo completar. Inténtalo otra vez.");
  return datos as T;
}
