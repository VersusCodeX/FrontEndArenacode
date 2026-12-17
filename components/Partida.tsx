"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import type { Monaco } from "@monaco-editor/react";
import type { Match, Player, Problem, Session, Submission } from "@/lib/api";
import { dicaDoVeredito, formatarRelogio, infoVeredito } from "@/lib/text";
import { useTema } from "@/lib/theme";
import TopBar from "./TopBar";
import { Dificuldade, Divisa, Erro, Tabela, Testes, TextoDoProblema, Veredito } from "./ui";

const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <p className="legenda" style={{ padding: 24 }}>
      Carregando o editor…
    </p>
  ),
});

const PENDENTES = ["QUEUED", "RUNNING"];
// Vereditos em que todos os testes rodaram: o que não passou, falhou.
const RODARAM_TODOS = [
  "WRONG_ANSWER",
  "RUNTIME_ERROR",
  "TIME_LIMIT_EXCEEDED",
  "MEMORY_LIMIT_EXCEEDED",
  "OUTPUT_LIMIT_EXCEEDED",
];

/** Partida em andamento: a divisa em cima, o editor e o enunciado lado a lado. */
export default function Partida({
  match,
  me,
  opponent,
  session,
  problem,
  remaining,
  live,
  code,
  onCodeChange,
  submissions,
  sending,
  error,
  onSubmit,
}: {
  match: Match;
  me: Player | undefined;
  opponent: Player | undefined;
  session: Session;
  problem: Problem | null;
  remaining: number | null;
  live: boolean;
  code: string;
  onCodeChange: (code: string) => void;
  submissions: Submission[];
  sending: boolean;
  error: string | null;
  onSubmit: () => void;
}) {
  const tema = useTema();
  const encerrando = match.status !== "ACTIVE";
  const somenteLeitura = encerrando || !me;
  // O relógio redesenha a tela a cada meio segundo: as opções do editor só mudam quando precisam,
  // para o Monaco não se reconfigurar a cada tique.
  const opcoesDoEditor = useMemo(
    () => ({
      minimap: { enabled: false },
      fontSize: 14,
      lineHeight: 22,
      fontFamily: fonteDeCodigo(),
      lineNumbersMinChars: 3,
      scrollBeyondLastLine: false,
      padding: { top: 12, bottom: 12 },
      readOnly: somenteLeitura,
      automaticLayout: true,
      bracketPairColorization: { enabled: false },
    }),
    [somenteLeitura],
  );
  const ultimo = submissions[0];
  const total = me?.testsTotal ?? opponent?.testsTotal ?? (ultimo?.result?.testsTotal || null);
  const lider = quemLidera(me, opponent);

  // Os seus testes mostram o último envio; a divisa mostra o melhor.
  const status = ultimo ? (ultimo.result?.verdict ?? ultimo.status) : null;
  const pendente = status !== null && PENDENTES.includes(status);
  const passaram = pendente ? 0 : (ultimo?.result?.testsPassed ?? me?.testsPassed ?? 0);
  const falharam =
    !pendente && total && status && RODARAM_TODOS.includes(status) ? total - passaram : 0;
  const rotuloVeredito =
    status && falharam > 0
      ? `${infoVeredito(status).texto} em ${falharam} ${falharam === 1 ? "teste" : "testes"}`
      : undefined;

  return (
    <div className="tela-partida">
      <TopBar titulo={problem?.title ?? "Partida"} conectado={live} nome={session.displayName} />
      <div className="partida-divisa">
        <Divisa
          meus={me?.testsPassed ?? 0}
          deles={opponent?.testsPassed ?? 0}
          total={total}
          nomeRival={me ? "Oponente" : "Jogador"}
          tempo={encerrando ? "00:00" : remaining !== null ? formatarRelogio(remaining) : undefined}
          ultimoMinuto={!encerrando && remaining !== null && remaining < 60_000}
          avaliandoEu={Boolean(me?.evaluating)}
          avaliandoRival={Boolean(opponent?.evaluating)}
          desempateEu={lider === null ? null : lider === me?.userId ? "eu" : "rival"}
        />
      </div>

      <main className="conteudo">
        <div className="partida">
          <div>
            <section className="codigo-painel" aria-label="Seu código">
              <header>
                <strong className="rotulo">Main.java</strong>
                <span>Java 21</span>
              </header>
              <div className="editor">
                <Editor
                  height="100%"
                  defaultLanguage="java"
                  theme={tema === "escuro" ? "arenacode-escuro" : "arenacode-claro"}
                  beforeMount={definirTemas}
                  onMount={(_, monaco) => {
                    // A fonte de código pode chegar depois do editor; mede de novo quando carregar.
                    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
                  }}
                  value={code}
                  onChange={(value) => onCodeChange(value ?? "")}
                  options={opcoesDoEditor}
                />
              </div>
            </section>
          </div>

          <div>
            <section className="enunciado" aria-label="Enunciado">
              {problem ? (
                <>
                  <h2 className="titulo-medio">Enunciado</h2>
                  <Dificuldade valor={problem.difficulty} />
                  <TextoDoProblema texto={problem.statement} />
                  <h3>Entrada</h3>
                  <TextoDoProblema texto={problem.inputSpecification} />
                  <h3>Saída</h3>
                  <TextoDoProblema texto={problem.outputSpecification} />
                  {problem.constraintsDescription && (
                    <>
                      <h3>Restrições</h3>
                      <TextoDoProblema texto={problem.constraintsDescription} />
                    </>
                  )}
                  {problem.examples.length > 0 && (
                    <>
                      <h3>Exemplos</h3>
                      <Tabela
                        colunas={["Entrada", "Saída esperada"]}
                        linhas={problem.examples.map((e) => [e.input, e.output])}
                      />
                    </>
                  )}
                  <p className="legenda">
                    Limite de {(problem.timeLimitMs / 1000).toLocaleString("pt-BR")} s por teste e{" "}
                    {Math.round(problem.memoryLimitKb / 1024)} MB de memória.
                  </p>
                </>
              ) : (
                <p className="legenda">Carregando o enunciado…</p>
              )}
            </section>

            {total ? (
              <Testes
                total={total}
                passaram={passaram}
                falharam={falharam}
                rodando={pendente ? total : 0}
              />
            ) : (
              <p className="legenda">Seus testes aparecem quando o primeiro envio for avaliado.</p>
            )}

            {status ? (
              <div className="resposta" aria-live="polite">
                <Veredito status={status} texto={rotuloVeredito} />
                <p className="legenda">{dicaDoVeredito(status, problem)}</p>
                {ultimo?.compilerOutput && <pre className="saida">{ultimo.compilerOutput}</pre>}
              </div>
            ) : (
              <p className="legenda">
                Escreva a solução na classe Main e envie quando quiser. Conta o seu melhor envio.
              </p>
            )}

            <div className="empurra coluna">
              <button
                className="botao largo"
                onClick={onSubmit}
                disabled={encerrando || !me || sending}
              >
                Enviar solução
              </button>
              <Erro>{error}</Erro>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/** Quem passou em mais testes; no empate, quem chegou primeiro. */
export function quemLidera(a: Player | undefined, b: Player | undefined): string | null {
  if (!a || !b) return null;
  const pa = a.testsPassed ?? 0;
  const pb = b.testsPassed ?? 0;
  if (pa !== pb) return pa > pb ? a.userId : b.userId;
  if (pa === 0 || !a.bestPassedAt || !b.bestPassedAt) return null;
  const ta = new Date(a.bestPassedAt).getTime();
  const tb = new Date(b.bestPassedAt).getTime();
  if (ta === tb) return null;
  return ta < tb ? a.userId : b.userId;
}

function fonteDeCodigo() {
  const fonte = getComputedStyle(document.documentElement).getPropertyValue(
    "--font-jetbrains-mono",
  );
  return `${fonte.trim() || "ui-monospace"}, monospace`;
}

function corDosParenteses(cor: string) {
  return Object.fromEntries(
    [1, 2, 3, 4, 5, 6].map((n) => [`editorBracketHighlight.foreground${n}`, cor]),
  );
}

// Cores do editor a partir dos tokens dos dois temas: palavras-chave em eu, textos em rival-tinta.
function definirTemas(monaco: Monaco) {
  monaco.editor.defineTheme("arenacode-claro", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "8C1550" },
      { token: "string", foreground: "0B6B4A" },
      { token: "number", foreground: "241019" },
      { token: "comment", foreground: "66495A" },
    ],
    colors: {
      "editor.background": "#FFFFFF",
      "editor.foreground": "#241019",
      "editorLineNumber.foreground": "#66495A",
      "editorLineNumber.activeForeground": "#241019",
      "editor.lineHighlightBackground": "#F6F2F5",
      "editor.lineHighlightBorder": "#F6F2F5",
      "editor.selectionBackground": "#E6D9E0",
      "editorCursor.foreground": "#8C1550",
      "editorIndentGuide.background1": "#E6D9E0",
      ...corDosParenteses("#241019"),
    },
  });
  monaco.editor.defineTheme("arenacode-escuro", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "F59AC6" },
      { token: "string", foreground: "9DF5D0" },
      { token: "number", foreground: "FAF1F6" },
      { token: "comment", foreground: "D3B7C6" },
    ],
    colors: {
      "editor.background": "#2B1925",
      "editor.foreground": "#FAF1F6",
      "editorLineNumber.foreground": "#D3B7C6",
      "editorLineNumber.activeForeground": "#FAF1F6",
      "editor.lineHighlightBackground": "#1B0F17",
      "editor.lineHighlightBorder": "#1B0F17",
      "editor.selectionBackground": "#4A2D3F",
      "editorCursor.foreground": "#F59AC6",
      "editorIndentGuide.background1": "#4A2D3F",
      ...corDosParenteses("#FAF1F6"),
    },
  });
}
