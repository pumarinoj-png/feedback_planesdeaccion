import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Entrena tu feedback",
  description: "Prepara, practica y mejora tus conversaciones de feedback y tus planes de acción.",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#2246c9" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
