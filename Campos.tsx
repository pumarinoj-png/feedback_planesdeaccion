"use client";
import { useId } from "react";
import { ACTITUDES, type Actitud, type Persona } from "@/lib/modelo";
import { Mitades } from "./Mitades";

export function Campo({
  etiqueta,
  ayuda,
  valor,
  cambiar,
  ejemplo,
  filas = 3,
  opcional,
}: {
  etiqueta: string;
  ayuda?: string;
  valor: string;
  cambiar: (v: string) => void;
  ejemplo?: string;
  filas?: number;
  opcional?: boolean;
}) {
  const id = useId();
  const comun = {
    id,
    value: valor,
    placeholder: ejemplo ? `Ej: ${ejemplo}` : undefined,
    "aria-describedby": ayuda ? `${id}-a` : undefined,
  };
  return (
    <div className="campo">
      <label htmlFor={id}>
        {etiqueta} {opcional && <span className="opcional">(opcional)</span>}
      </label>
      {ayuda && (
        <p className="ayuda" id={`${id}-a`}>
          {ayuda}
        </p>
      )}
      {filas === 1 ? (
        <input {...comun} maxLength={500} onChange={(e) => cambiar(e.target.value)} />
      ) : (
        <textarea {...comun} rows={filas} maxLength={3000} onChange={(e) => cambiar(e.target.value)} />
      )}
    </div>
  );
}

export function DatosPersona({ persona, cambiar }: { persona: Persona; cambiar: (p: Persona) => void }) {
  const grupo = useId();
  return (
    <section className="bloque">
      <h2>¿Con quién vas a conversar?</h2>
      <Campo
        etiqueta="Nombre o rol"
        ayuda="Si prefieres no usar su nombre real, escribe el rol."
        ejemplo="Carla, analista de marketing"
        filas={1}
        valor={persona.nombre}
        cambiar={(nombre) => cambiar({ ...persona, nombre: nombre.slice(0, 120) })}
      />
      <fieldset className="actitudes">
        <legend>¿Qué actitud crees que tendrá?</legend>
        {(Object.keys(ACTITUDES) as Actitud[]).map((a) => (
          <label key={a} className="actitud">
            <input
              type="radio"
              name={grupo}
              checked={persona.actitud === a}
              onChange={() => cambiar({ ...persona, actitud: a })}
            />
            <Mitades nivel={ACTITUDES[a].disposicionInicial} />
            <strong>{ACTITUDES[a].nombre}</strong>
            <span>{ACTITUDES[a].detalle}</span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}

export function Falta({ lista }: { lista: string[] }) {
  if (!lista.length) return null;
  return (
    <div className="aviso" role="alert">
      <strong>Para continuar, completa:</strong>
      <ul>
        {lista.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </div>
  );
}
