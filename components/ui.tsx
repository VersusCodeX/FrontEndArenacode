"use client";

import type { ReactNode } from "react";
import { infoDificuldade, infoVeredito } from "@/lib/text";

// Componentes pequenos do design system ArenaCode Cabo de Guerra.

/** A marca: dois cortes, um em cada cor. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 34 24" aria-hidden="true">
      <path className="logo-eu" d="M5 1H20L15 23H0Z" />
      <path className="logo-rival" d="M24 1H33L28 23H19Z" />
    </svg>
  );
}

/** Veredito: ícone num corte e a palavra. {@code texto} troca só a palavra. */
export function Veredito({ status, texto }: { status: string; texto?: string }) {
  const info = infoVeredito(status);
  return (
    <span className={`veredito ${info.tom}`}>
      <i aria-hidden="true">
        <svg viewBox="0 0 20 20">
          <path d={info.traco} />
        </svg>
      </i>
      {texto ?? info.texto}
    </span>
  );
}

export function Dificuldade({ valor }: { valor: string }) {
  const { texto, nivel } = infoDificuldade(valor);
  return (
    <span className="dif">
      <span className="dif-barras" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <i key={n} className={n <= nivel ? "cheia" : ""} />
        ))}
      </span>
      {texto}
    </span>
  );
}

export function Conexao({ conectado }: { conectado: boolean }) {
  return (
    <span className={`conexao ${conectado ? "" : "caiu"}`} role="status">
      <i aria-hidden="true" />
      <span>{conectado ? "Conectado" : "Reconectando"}</span>
    </span>
  );
}

/** Relógio num corte escuro; no último minuto, em erro e com a palavra. */
export function Cronometro({
  tempo,
  ultimoMinuto = false,
}: {
  tempo: string;
  ultimoMinuto?: boolean;
}) {
  return (
    <div
      className={`crono ${ultimoMinuto ? "ultimo" : ""}`}
      role="timer"
      aria-label={`${tempo}${ultimoMinuto ? ", último minuto" : " restantes"}`}
    >
      <strong>{tempo}</strong>
      {ultimoMinuto && <span>último minuto</span>}
    </div>
  );
}

export function Erro({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mensagem" role="alert">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 4L3 19.5h18L12 4zM12 10v4M12 17h.01" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export function Tabela({
  titulo,
  colunas,
  linhas,
}: {
  titulo?: string;
  colunas: string[];
  linhas: ReactNode[][];
}) {
  return (
    <table className="tabela">
      {titulo && <caption>{titulo}</caption>}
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
              <td key={j}>{celula}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const ESTADOS_DO_TESTE = {
  passou: "passou",
  falhou: "falhou",
  rodando: "em avaliação",
  vazio: "ainda não passou",
};

/**
 * Os seus testes, um paralelogramo por teste. Cheio passou, contorno com X falhou, tracejado está
 * em avaliação, contorno fino ainda não rodou. Só para o próprio jogador.
 */
export function Testes({
  total,
  passaram,
  falharam = 0,
  rodando = 0,
}: {
  total: number;
  passaram: number;
  falharam?: number;
  rodando?: number;
}) {
  return (
    <div className="testes">
      <div className="testes-topo">
        <strong className="rotulo">Seus testes</strong>
        <span>
          {passaram} de {total}
        </span>
      </div>
      <ol className="testes-lista">
        {Array.from({ length: total }, (_, i) => {
          const estado: keyof typeof ESTADOS_DO_TESTE =
            i < passaram
              ? "passou"
              : i < passaram + falharam
                ? "falhou"
                : i < passaram + falharam + rodando
                  ? "rodando"
                  : "vazio";
          return (
            <li
              key={i}
              className={`teste ${estado}`}
              role="img"
              aria-label={`Teste ${i + 1}: ${ESTADOS_DO_TESTE[estado]}`}
            >
              {estado === "falhou" ? (
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2 2L10 10M10 2L2 10" />
                </svg>
              ) : (
                <span>{i + 1}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Divisa: a tela disputada. O corte anda para o lado de quem passou mais testes, entre 28% e 72%.
 * Do oponente, só a contagem. Abaixo de 720px vira dois números lado a lado, sem o corte.
 */
export function Divisa({
  meus,
  deles,
  total,
  nomeEu = "Você",
  nomeRival = "Oponente",
  tempo,
  ultimoMinuto = false,
  avaliandoEu = false,
  avaliandoRival = false,
  fim,
  desempateEu,
}: {
  meus: number;
  deles: number;
  total: number | null;
  nomeEu?: string;
  nomeRival?: string;
  tempo?: string;
  ultimoMinuto?: boolean;
  avaliandoEu?: boolean;
  avaliandoRival?: boolean;
  fim?: "venceu" | "perdeu" | "empate";
  /** No empate de testes, quem chegou primeiro: "eu", "rival" ou nulo. */
  desempateEu?: "eu" | "rival" | null;
}) {
  const base = total && total > 0 ? total : Math.max(meus, deles, 1);
  let p = 50 + ((meus - deles) / base) * 40;
  if (fim === "venceu") p = 72;
  else if (fim === "perdeu") p = 28;
  else if (fim === "empate") p = 50;
  p = Math.max(28, Math.min(72, p));
  const lider = fim
    ? null
    : meus > deles
      ? "eu"
      : deles > meus
        ? "rival"
        : meus > 0
          ? (desempateEu ?? null)
          : null;

  function situacao(lado: "eu" | "rival") {
    if (fim === "venceu") return lado === "eu" ? "Venceu" : null;
    if (fim === "perdeu") return lado === "rival" ? "Venceu" : null;
    if (fim === "empate") return "Empate";
    if (lado === "eu" && avaliandoEu) return "Avaliando";
    if (lado === "rival" && avaliandoRival) return "Avaliando";
    return lider === lado ? "Na frente" : null;
  }

  const de = total ? ` de ${total}` : "";
  const resumo = `${nomeEu}: ${meus}${de} testes. ${nomeRival}: ${deles}${de}.`;
  const situacaoEu = situacao("eu");
  const situacaoRival = situacao("rival");

  return (
    <>
      <section
        className={`divisa ${tempo ? "com-relogio" : ""}`}
        style={{ "--p": `${p}%` } as React.CSSProperties}
        aria-label={resumo}
      >
        <div className="divisa-campo eu" aria-hidden="true" />
        <div className="divisa-quem eu">
          <span className="divisa-nome">{nomeEu}</span>
          {situacaoEu && <span className="divisa-situacao">{situacaoEu}</span>}
        </div>
        <strong className="divisa-num eu">{meus}</strong>
        <div className="divisa-campo rival" aria-hidden="true" />
        <div className="divisa-quem rival">
          <span className="divisa-nome">{nomeRival}</span>
          {situacaoRival && <span className="divisa-situacao">{situacaoRival}</span>}
        </div>
        <strong className="divisa-num rival">{deles}</strong>
        {tempo && (
          <div className="divisa-relogio">
            <Cronometro tempo={tempo} ultimoMinuto={ultimoMinuto} />
          </div>
        )}
      </section>
      <section className="placar-compacto" aria-label={resumo}>
        <div className="eu">
          <span>{nomeEu}</span>
          <strong>{meus}</strong>
          <span>{situacaoEu ?? " "}</span>
        </div>
        <div className="rival">
          <span>{nomeRival}</span>
          <strong>{deles}</strong>
          <span>{situacaoRival ?? " "}</span>
        </div>
      </section>
      {tempo && (
        <div className="relogio-compacto">
          <Cronometro tempo={tempo} ultimoMinuto={ultimoMinuto} />
        </div>
      )}
    </>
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
