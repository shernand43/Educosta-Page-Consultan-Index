import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Consulta de la Producción Científica · Educosta",
  description: "Consulta artículos e investigadores del registro de producción científica y descarga resultados en CSV.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-ivory antialiased">{children}</body>
    </html>
  );
}
