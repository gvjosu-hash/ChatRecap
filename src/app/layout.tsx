import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "ChatRecap — Tu chat de WhatsApp, convertido en historia",
  description:
    "Sube tu chat exportado de WhatsApp y genera 8 tarjetas estilo Wrapped. 100% privado: todo se procesa localmente en tu navegador.",
};

export const viewport: Viewport = {
  themeColor: "#09090b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geist.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-[#09090b] font-sans text-zinc-100">{children}</body>
    </html>
  );
}
