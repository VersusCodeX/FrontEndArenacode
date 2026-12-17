"use client";

import Link from "next/link";
import { trocarTema } from "@/lib/theme";
import { Conexao, Logo } from "./ui";

/**
 * Barra superior: a marca com o título da tela à esquerda; à direita, a conexão, a troca de tema
 * e a inicial de quem está jogando. O relógio da partida fica preso ao corte da divisa.
 */
export default function TopBar({
  titulo,
  conectado,
  nome,
}: {
  titulo?: string;
  /** Estado do tempo real; omitido onde não há partida acontecendo. */
  conectado?: boolean;
  nome?: string;
}) {
  return (
    <header className="barra">
      <div className="barra-lado">
        <Link href="/" className="marca">
          <Logo />
          ArenaCode
        </Link>
        {titulo && <span className="barra-problema">{titulo}</span>}
      </div>
      <div className="barra-lado">
        {conectado !== undefined && <Conexao conectado={conectado} />}
        <button type="button" className="botao discreto pequeno troca-tema" onClick={trocarTema}>
          <span className="para-escuro">Tema escuro</span>
          <span className="para-claro">Tema claro</span>
        </button>
        {nome && (
          <span className="avatar" title={nome} aria-label={`Você: ${nome}`}>
            {nome.trim().charAt(0).toUpperCase() || "?"}
          </span>
        )}
      </div>
    </header>
  );
}
