import type { Metadata } from "next";
import "./globals.css";
import EasterEgg from "@/components/EasterEgg";

export const metadata: Metadata = {
  title: "GeoConquista — Trivia + TEG de Geografía",
  description: "Conquistá el mapa respondiendo preguntas del programa de Geografía.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">
        <EasterEgg />
        {children}
      </body>
    </html>
  );
}
