// Definiciones del programa. Este es el archivo para ajustar textos y criterios:
// la preparación, el chatbot y las evaluaciones leen todo desde aquí.

export type Actitud = "apertura" | "neutra" | "resistencia";

export const ACTITUDES: Record<
  Actitud,
  { nombre: string; detalle: string; disposicionInicial: number; saludo: string }
> = {
  apertura: {
    nombre: "Con apertura",
    detalle: "Escucha, reconoce y propone.",
    disposicionInicial: 78,
    saludo: "Hola, ¿cómo estás? Me dijiste que querías conversar conmigo.",
  },
  neutra: {
    nombre: "Con disposición neutra",
    detalle: "Responde lo justo y espera a ver de qué se trata.",
    disposicionInicial: 50,
    saludo: "Hola. ¿Querías hablar conmigo?",
  },
  resistencia: {
    nombre: "Con mucha resistencia",
    detalle: "Se defiende, confronta y busca culpables.",
    disposicionInicial: 14,
    saludo: "Hola. Tengo bastante trabajo, así que ojalá sea rápido. ¿Qué pasó ahora?",
  },
};

export type ClaveStarpa = "situacion" | "tarea" | "accion" | "resultado" | "pregunta" | "acuerdo";

export const STARPA: {
  clave: ClaveStarpa;
  letra: string;
  nombre: string;
  definicion: string;
  ayuda: string;
  ejemplo: string;
}[] = [
  {
    clave: "situacion",
    letra: "S",
    nombre: "Situación",
    definicion:
      "Contextualiza sobre la situación o el problema a abordar (momentos, importancia). Establece el contexto en el que se llevó a cabo la tarea. Es importante ser lo más específico posible, mencionando detalles como el tiempo, el lugar y las circunstancias.",
    ayuda: "Da el contexto: cuándo, dónde y en qué circunstancias ocurrió, y por qué importa.",
    ejemplo: "Durante la reunión de planificación del proyecto el pasado martes…",
  },
  {
    clave: "tarea",
    letra: "T",
    nombre: "Tarea",
    definicion:
      "Explica la tarea, conducta o responsabilidad sobre la que se circunscribe el feedback. Define claramente la tarea o el objetivo que la persona debía cumplir. Es crucial ser preciso para evitar malentendidos.",
    ayuda: "Define con precisión la tarea, conducta o responsabilidad que le correspondía a la persona.",
    ejemplo: "Tu tarea era presentar el plan de marketing para el nuevo producto…",
  },
  {
    clave: "accion",
    letra: "A",
    nombre: "Acción",
    definicion:
      "Describe lo que se observó con ejemplos concretos, al menos dos o tres. Describe las acciones específicas que la persona realizó para cumplir con la tarea. Es importante enfocarse en lo que la persona hizo realmente, sin hacer juicios de valor.",
    ayuda: "Describe lo que observaste, sin juicios de valor. Anota al menos dos ejemplos concretos.",
    ejemplo:
      "Te reuniste con los equipos de ventas y diseño, recopilaste datos de mercado y preparaste una presentación detallada…",
  },
  {
    clave: "resultado",
    letra: "R",
    nombre: "Resultado",
    definicion:
      "Muestra el impacto de cada acción retroalimentada y la importancia o gravedad de ella. La persona debe entender bien si su conducta es importante, grave o muy satisfactoria. Incluye tanto lo que salió bien como aquello que se podría mejorar.",
    ayuda: "Muestra el impacto de cada acción y qué tan importante, grave o satisfactoria fue.",
    ejemplo:
      "Gracias a tu presentación, logramos alinear a todos los departamentos en torno a la estrategia de lanzamiento, lo que resultó en una campaña más cohesiva y efectiva.",
  },
  {
    clave: "pregunta",
    letra: "P",
    nombre: "Pregunta y profundiza",
    definicion:
      "Indaga causas haciendo responsable a la persona de sus errores u omisiones, pero por sobre todo de los aprendizajes y desafíos para ajustar, mejorar o potenciar la conducta. Esta es la parte de mayor conversación.",
    ayuda:
      "Prepara preguntas para indagar causas y, sobre todo, aprendizajes y desafíos. Aquí debería estar la mayor parte de la conversación.",
    ejemplo: "¿Qué crees que influyó en que pasara así? ¿Qué harías distinto la próxima vez?",
  },
  {
    clave: "acuerdo",
    letra: "A",
    nombre: "Acuerda y moviliza",
    definicion: "Cierra la conversación con un objetivo claro y acciones concretas.",
    ayuda: "Anota el objetivo claro y las acciones concretas con las que te gustaría cerrar.",
    ejemplo: "Acordemos que desde el lunes compartirás el avance antes de cada reunión…",
  },
];

export type Persona = { nombre: string; actitud: Actitud | "" };

export type Starpa = {
  situacion: string;
  tarea: string;
  acciones: string[];
  resultado: string;
  pregunta: string;
  acuerdo: string;
};

export type Plan = {
  tipo: "brecha" | "oportunidad";
  descripcion: string;
  evidencias: string;
  resultado: string;
  acciones: { accion: string; frecuencia: string }[];
  cumplimiento: string;
  exito: string;
};

export type Mensaje = { autor: "jefatura" | "colaborador"; texto: string };

export type Criterio = { clave: string; nombre: string; definicion: string };

export const CRITERIOS_STARPA: Criterio[] = STARPA.map(({ clave, nombre, definicion }) => ({
  clave,
  nombre,
  definicion,
}));

export const CRITERIOS_PLAN: Criterio[] = [
  {
    clave: "brecha",
    nombre: "Brecha u oportunidad",
    definicion: "Nombra con precisión la brecha que hay que cerrar o la oportunidad que se quiere potenciar.",
  },
  {
    clave: "evidencias",
    nombre: "Evidencias o ejemplos",
    definicion:
      "Entrega hechos o ejemplos concretos y observables que sostienen la brecha. Si se trata de una oportunidad, no son tan necesarios.",
  },
  {
    clave: "resultado",
    nombre: "Resultado esperado",
    definicion: "Describe de forma concreta cómo se verá la situación cuando se haya logrado.",
  },
  {
    clave: "acciones",
    nombre: "Acciones observables",
    definicion: "Son conductas que la persona realizará y que otra persona podría ver, no intenciones ni actitudes generales.",
  },
  {
    clave: "frecuencia",
    nombre: "Frecuencia o período",
    definicion: "Cada acción tiene una frecuencia definida o un período en que se hará.",
  },
  {
    clave: "indicadores",
    nombre: "Indicadores de cumplimiento y éxito",
    definicion:
      "Hay un indicador de cumplimiento (se hicieron las acciones) y uno de éxito (se logró el resultado), ambos verificables.",
  },
  {
    clave: "realismo",
    nombre: "Es realista",
    definicion: "Es alcanzable en cantidad, plazos y recursos para la persona, según su rol.",
  },
  {
    clave: "coherencia",
    nombre: "Apunta a la brecha u oportunidad",
    definicion:
      "Las acciones, sus frecuencias y los indicadores (punto 4 en adelante) apuntan realmente a la brecha u oportunidad definida.",
  },
  {
    clave: "claridad",
    nombre: "Queda claro qué hacer",
    definicion: "La persona sabe exactamente lo que tiene que hacer, sin espacio para interpretaciones.",
  },
];

export const CRITERIOS_CONVERSACION_PLAN: Criterio[] = [
  ...CRITERIOS_PLAN,
  {
    clave: "coconstruccion",
    nombre: "Indaga y co-construye",
    definicion:
      "Hace preguntas, escucha y ajusta el plan con lo que la persona aporta, en vez de imponerlo ya cerrado.",
  },
];

export type TipoEvaluacion = "feedback" | "plan" | "conversacion-plan";

export const CRITERIOS: Record<TipoEvaluacion, Criterio[]> = {
  feedback: CRITERIOS_STARPA,
  plan: CRITERIOS_PLAN,
  "conversacion-plan": CRITERIOS_CONVERSACION_PLAN,
};

export type Evaluacion = {
  // puntaje null: el punto no aplica y no entra en el promedio
  criterios: { clave: string; nombre: string; puntaje: number | null; argumento: string }[];
  promedio: number;
  recomendaciones: [string, string];
  recorrido?: { nombre: string; inicio: number; fin: number };
};

export function starpaCompleto(p: Persona, s: Starpa): string[] {
  const falta = personaIncompleta(p);
  if (!s.situacion.trim()) falta.push("Situación");
  if (!s.tarea.trim()) falta.push("Tarea");
  if (s.acciones.filter((a) => a.trim()).length < 2) falta.push("Acción (al menos dos ejemplos)");
  if (!s.resultado.trim()) falta.push("Resultado");
  if (!s.pregunta.trim()) falta.push("Pregunta y profundiza");
  if (!s.acuerdo.trim()) falta.push("Acuerda y moviliza");
  return falta;
}

export function planCompleto(p: Persona, plan: Plan): string[] {
  const falta = personaIncompleta(p);
  if (!plan.descripcion.trim()) falta.push(plan.tipo === "brecha" ? "Brecha" : "Oportunidad");
  if (plan.tipo === "brecha" && !plan.evidencias.trim()) falta.push("Evidencias o ejemplos");
  if (!plan.resultado.trim()) falta.push("Resultado esperado");
  const usadas = plan.acciones.filter((a) => a.accion.trim() || a.frecuencia.trim());
  if (!usadas.some((a) => a.accion.trim())) falta.push("Al menos una acción observable");
  if (usadas.some((a) => !a.accion.trim() || !a.frecuencia.trim())) falta.push("Acción y frecuencia en cada fila");
  if (!plan.cumplimiento.trim()) falta.push("Indicador de cumplimiento");
  if (!plan.exito.trim()) falta.push("Indicador de éxito");
  return falta;
}

function personaIncompleta(p: Persona): string[] {
  const falta: string[] = [];
  if (!p.nombre.trim()) falta.push("Nombre o rol de la persona");
  if (!p.actitud) falta.push("Actitud que podría tener");
  return falta;
}

export function describirDisposicion(nivel: number): string {
  if (nivel < 35) return "con resistencia";
  if (nivel < 65) return "en una posición neutra";
  return "con apertura";
}
