// Dos mitades que se acercan o se alejan: jefatura (azul) y colaborador (ámbar).
export function Mitades({ nivel, alto = 44 }: { nivel: number; alto?: number }) {
  const lejos = (100 - nivel) / 100;
  const separacion = 3 + lejos * 40;
  const giro = Math.max(0, lejos - 0.5) * 110;
  return (
    <svg className="mitades" viewBox="0 0 104 48" height={alto} aria-hidden="true">
      <path d="M26 4a20 20 0 0 0 0 40z" fill="var(--jefatura)" />
      <g transform={`translate(${26 + separacion} 0) rotate(${giro} 8 24)`}>
        <path d="M0 4a20 20 0 0 1 0 40z" fill="var(--colaborador)" />
      </g>
    </svg>
  );
}
