"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { trocarTema } from "@/lib/theme";
import { Balao, Conexao } from "./ui";

/**
 * Barra superior: a marca à esquerda com o título da tela, o relógio no centro e, à direita, a
 * conexão, a troca de tema e a inicial de quem está jogando.
 */
export default function TopBar({
  titulo,
  centro,
  conectado,
  nome,
}: {
  titulo?: string;
  centro?: ReactNode;
  /** Estado do tempo real; omitido onde não há partida acontecendo. */
  conectado?: boolean;
  nome?: string;
}) {
  return (
    <header className="barra">
      <div className="barra-conteudo">
        <div className="barra-esquerda">
          <Link href="/" className="marca">
            <Balao cor="rosa" />
            ArenaCode
          </Link>
          {titulo && <span className="barra-titulo">{titulo}</span>}
        </div>
        <div className="barra-centro">{centro}</div>
        <div className="barra-direita">
          {conectado !== undefined && <Conexao conectado={conectado} />}
          <button
            type="button"
            className="botao secundario pequeno troca-tema"
            onClick={trocarTema}
          >
            <span className="para-escuro">Tema escuro</span>
            <span className="para-claro">Tema claro</span>
          </button>
          {nome && (
            <span className="avatar" title={nome} aria-label={`Você: ${nome}`}>
              {nome.trim().charAt(0).toUpperCase() || "?"}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
