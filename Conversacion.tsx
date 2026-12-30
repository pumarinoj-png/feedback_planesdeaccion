"use client";
import { useEffect, useRef, useState } from "react";
import type { Chat } from "@/lib/estado";

const MINIMO = 3;

export function Conversacion({
  chat,
  pedirRespuesta,
  agregar,
  terminar,
  reiniciar,
  evaluando,
  error,
  guia,
  tituloGuia,
}: {
  chat: Chat;
  pedirRespuesta: (chat: Chat) => Promise<void>;
  agregar: (texto: string) => Chat;
  terminar: () => void;
  reiniciar: () => void;
  evaluando: boolean;
  error: string;
  guia: { titulo: string; texto: string }[];
  tituloGuia: string;
}) {
  const [texto, setTexto] = useState("");
  const [esperando, setEsperando] = useState(false);
  const [fallo, setFallo] = useState("");
  const fin = useRef<HTMLDivElement>(null);
  const caja = useRef<HTMLTextAreaElement>(null);
  const turnos = chat.mensajes.filter((m) => m.autor === "jefatura").length;
  const sinRespuesta = chat.mensajes.at(-1)?.autor === "jefatura" && !esperando;
  const ocupado = esperando || evaluando;

  useEffect(() => {
    if (turnos) fin.current?.scrollIntoView({ block: "nearest" });
  }, [chat.mensajes.length, esperando, turnos]);

  async function responder(c: Chat) {
    setEsperando(true);
    setFallo("");
    try {
      await pedirRespuesta(c);
    } catch (e) {
      setFallo((e as Error).message);
    }
    setEsperando(false);
    caja.current?.focus();
  }

  function enviar() {
    const t = texto.trim();
    if (!t || ocupado || sinRespuesta) return;
    setTexto("");
    void responder(agregar(t));
  }

  return (
    <>
      {guia.length > 0 && (
        <details className="guia">
          <summary>{tituloGuia}</summary>
          <dl>
            {guia.map((g, i) => (
              <div key={i}>
                <dt>{g.titulo}</dt>
                <dd>{g.texto}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <div className="chat">
        <div className="mensajes" role="log" aria-live="polite" aria-label={`Conversación con ${chat.persona.nombre}`} tabIndex={0}>
          {chat.mensajes.map((m, i) => (
            <p key={i} className={`mensaje ${m.autor}`}>
              <span className="solo-lector">{m.autor === "jefatura" ? "Tú: " : `${chat.persona.nombre}: `}</span>
              {m.texto}
            </p>
          ))}
          {esperando && <p className="escribiendo">{chat.persona.nombre} está respondiendo…</p>}
          {sinRespuesta && (
            <div className="aviso" role="alert">
              {fallo || "Tu último mensaje quedó sin respuesta."}{" "}
              <button className="enlace" onClick={() => responder(chat)} disabled={evaluando}>
                Reintentar
              </button>
            </div>
          )}
          <div ref={fin} />
        </div>
        <form
          className="redactar"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <textarea
            ref={caja}
            aria-label="Tu mensaje"
            placeholder="Escribe lo que le dirías"
            rows={2}
            maxLength={2000}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                enviar();
              }
            }}
          />
          <button className="boton" disabled={!texto.trim() || ocupado || sinRespuesta}>
            Enviar
          </button>
        </form>
      </div>
      {error && (
        <div className="aviso" role="alert">
          {error}
        </div>
      )}
      <div className="acciones">
        <button className="boton" onClick={terminar} disabled={turnos < MINIMO || ocupado}>
          {evaluando ? "Preparando tu retroalimentación…" : "Terminar y recibir retroalimentación"}
        </button>
        <button className="boton secundario" onClick={reiniciar} disabled={ocupado || !turnos}>
          Empezar de nuevo esta conversación
        </button>
      </div>
      {turnos < MINIMO && (
        <p className="nota">Podrás terminar cuando hayas enviado al menos {MINIMO} mensajes.</p>
      )}
      {evaluando && <p className="nota" role="status">Esto puede tomar cerca de un minuto. No cierres la página.</p>}
    </>
  );
}
