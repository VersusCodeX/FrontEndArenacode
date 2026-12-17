import type { Metadata } from "next";
import { Gabarito, Red_Hat_Mono } from "next/font/google";
import { SCRIPT_DO_TEMA } from "@/lib/theme";
import "./globals.css";

// Gabarito para a interface; Red Hat Mono só para código, links e tabelas de dados.
const gabarito = Gabarito({
  subsets: ["latin"],
  weight: ["500", "800", "900"],
  variable: "--font-gabarito",
});

const redHatMono = Red_Hat_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-red-hat-mono",
});

export const metadata: Metadata = {
  title: "ArenaCode",
  description:
    "Duelos de programação um contra um, em tempo real. Cada teste que passa enche um balão.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      data-theme="claro"
      className={`${gabarito.variable} ${redHatMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_DO_TEMA }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
