import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArenaCode",
  description: "Duelos de programação 1v1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <Link href="/">⚔️ ArenaCode</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
