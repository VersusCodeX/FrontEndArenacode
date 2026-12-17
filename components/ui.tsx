"use client";

import type { ReactNode } from "react";
import { infoDificuldade, infoVeredito, type NomeIcone } from "@/lib/text";

// Componentes pequenos do design system ArenaCode Balões.

const TRACOS: Record<NomeIcone, ReactNode> = {
  certo: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  errado: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  relogio: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  alerta: <path d="M12 4L3 19.5h18L12 4zM12 10v4M12 17h.01" />,
  espera: <path d="M7 4h10M7 20h10M8 4c0 4 8 5 8 8s-8 4-8 8M16 4c0 4-8 5-8 8s8 4 8 8" />,
};

/** Ícone de traço simples e ponta redonda. Só em vereditos e na seleção de filtros. */
export function Icone({ nome, tamanho = 18 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TRACOS[nome]}
    </svg>
  );
}

export type CorDoBalao = "rosa" | "amarelo" | "verde" | "violeta";

/** Balão cheio (passou) ou só contorno (ainda não passou). */
export function Balao({
  cor,
  cheio = true,
  numero,
  classe = "",
  rotulo,
}: {
  cor: CorDoBalao;
  cheio?: boolean;
  numero?: ReactNode;
  classe?: string;
  rotulo?: string;
}) {
  return (
    <span
      className={`balao ${cor} ${cheio ? "passou" : "vazio"} ${classe}`}
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
    >
      {numero !== undefined && <span className="balao-numero">{numero}</span>}
    </span>
  );
}

export function Veredito({ status }: { status: string }) {
  const info = infoVeredito(status);
  return (
    <span className={`veredito ${info.tom}`}>
      <Icone nome={info.icone} />
      {info.texto}
    </span>
  );
}

export function Dificuldade({ valor }: { valor: string }) {
  const { texto, nivel } = infoDificuldade(valor);
  return (
    <span className="etiqueta dificuldade">
      <span className="pontos" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <i key={n} className={n <= nivel ? "cheio" : ""} />
        ))}
      </span>
      {texto}
    </span>
  );
}

export function Conexao({ conectado }: { conectado: boolean }) {
  return (
    <span className={`conexao ${conectado ? "" : "caiu"}`} role="status">
      {conectado ? "Conectado" : "Reconectando"}
    </span>
  );
}

export function Erro({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mensagem erro" role="alert">
      <Icone nome="alerta" />
      <span>{children}</span>
    </p>
  );
}

export function Tabela({
  colunas,
  linhas,
  codigo = [],
}: {
  colunas: string[];
  linhas: ReactNode[][];
  /** Índices das colunas em fonte de código. */
  codigo?: number[];
}) {
  return (
    <div className="tabela-moldura">
      <table className="tabela">
        <thead>
          <tr>
            {colunas.map((coluna) => (
              <th key={coluna} scope="col">
                {coluna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={i}>
              {linha.map((celula, j) => (
                <td key={j} className={codigo.includes(j) ? "codigo" : undefined}>
                  {celula}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Texto de enunciado com o Markdown em linha que os problemas usam: **negrito** e `código`.
 * Quebras de linha e listas ficam como estão (o CSS preserva os espaços).
 */
export function TextoDoProblema({ texto }: { texto: string }) {
  const partes = texto.split(/(\*\*[^*]+\*\*|`[^`]+`)/);
  return (
    <div className="texto-corrido">
      {partes.map((parte, i) =>
        parte.startsWith("**") && parte.endsWith("**") && parte.length > 4 ? (
          <strong key={i}>{parte.slice(2, -2)}</strong>
        ) : parte.startsWith("`") && parte.endsWith("`") && parte.length > 2 ? (
          <code key={i}>{parte.slice(1, -1)}</code>
        ) : (
          parte
        ),
      )}
    </div>
  );
}
