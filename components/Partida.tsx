"use client";

import dynamic from "next/dynamic";
import type { Monaco } from "@monaco-editor/react";
import type { Match, Player, Problem, Session, Submission } from "@/lib/api";
import { dicaDoVeredito, formatarRelogio } from "@/lib/text";
import { useTema } from "@/lib/theme";
import Placar, { type LinhaDoPlacar } from "./Placar";
import TopBar from "./TopBar";
import { Dificuldade, Erro, Tabela, TextoDoProblema, Veredito } from "./ui";

const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <p className="suave" style={{ padding: 24 }}>
      Carregando o editor…
    </p>
  ),
});

/** Partida em andamento: placar no topo, editor e enunciado lado a lado. */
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
  const total = me?.testsTotal ?? opponent?.testsTotal ?? null;
  const lider = quemLidera(me, opponent);

  const linhas: LinhaDoPlacar[] = [];
  for (const [player, nome, cor] of [
    [me, "Você", "violeta"],
    [opponent, me ? "Oponente" : "Jogador", "rosa"],
  ] as const) {
    if (!player) continue;
    linhas.push({
      id: player.userId,
      nome,
      passou: player.testsPassed ?? 0,
      avaliando: Boolean(player.evaluating),
      destaque: lider === player.userId ? "Na frente" : null,
      cor,
    });
  }

  const ultimo = submissions[0];
  const status = ultimo ? (ultimo.result?.verdict ?? ultimo.status) : null;
  const urgente = remaining !== null && remaining < 60_000;

  return (
    <div className="tela-partida">
      <TopBar
        titulo={problem?.title ?? "Partida"}
        conectado={live}
        nome={session.displayName}
        centro={
          encerrando ? (
            <span className="cronometro">Encerrando</span>
          ) : remaining !== null ? (
            <span className={`cronometro ${urgente ? "urgente" : ""}`} role="timer">
              {formatarRelogio(remaining)}
              <small>restantes</small>
            </span>
          ) : null
        }
      />
      <main className="pagina">
        <Placar linhas={linhas} total={total} />

        <div className="arena">
          <section className="painel codigo-painel" aria-label="Seu código">
            <div className="codigo-cabecalho">
              <code>Main.java</code>
              <span className="etiqueta">Java 21</span>
            </div>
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
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: fonteDeCodigo(),
                  lineNumbersMinChars: 3,
                  scrollBeyondLastLine: false,
                  padding: { top: 16, bottom: 16 },
                  readOnly: encerrando || !me,
                  automaticLayout: true,
                  bracketPairColorization: { enabled: false },
                }}
              />
            </div>
          </section>

          <div className="lateral">
            <section className="painel enunciado" aria-label="Enunciado">
              {problem ? (
                <>
                  <div className="linha separada">
                    <h2 className="titulo-medio">Enunciado</h2>
                    <Dificuldade valor={problem.difficulty} />
                  </div>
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
                        codigo={[0, 1]}
                        linhas={problem.examples.map((e) => [e.input, e.output])}
                      />
                    </>
                  )}
                  <p className="corpo-pequeno suave">
                    Limite de {(problem.timeLimitMs / 1000).toLocaleString("pt-BR")} s por teste e{" "}
                    {Math.round(problem.memoryLimitKb / 1024)} MB de memória.
                  </p>
                </>
              ) : (
                <p className="suave">Carregando o enunciado…</p>
              )}
            </section>

            <section className="painel" aria-label="Envio">
              {ultimo && status ? (
                <div className="pilha">
                  <div className="linha separada">
                    <Veredito status={status} />
                    {ultimo.result && (
                      <span className="rotulo tabular">
                        {ultimo.result.testsPassed} de {ultimo.result.testsTotal} testes
                      </span>
                    )}
                  </div>
                  <p className="suave">{dicaDoVeredito(status, problem)}</p>
                  {ultimo.compilerOutput && <pre className="saida">{ultimo.compilerOutput}</pre>}
                </div>
              ) : (
                <p className="suave">
                  Escreva a solução na classe Main e envie quando quiser. Conta o seu melhor envio.
                </p>
              )}
              <div className="linha">
                <button
                  className="botao"
                  onClick={onSubmit}
                  disabled={encerrando || !me || sending}
                >
                  Enviar solução
                </button>
              </div>
              <Erro>{error}</Erro>
              {submissions.length > 1 && (
                <div className="pilha envio">
                  <h3 className="rotulo">Seus envios</h3>
                  <ul className="historico">
                    {submissions.map((s, i) => (
                      <li key={s.id}>
                        <span className="tabular">
                          Envio {submissions.length - i}
                          {match.startedAt &&
                            ` · aos ${formatarRelogio(
                              new Date(s.submittedAt).getTime() -
                                new Date(match.startedAt).getTime(),
                            )}`}
                        </span>
                        <span className="tabular">
                          {s.result && `${s.result.testsPassed}/${s.result.testsTotal} · `}
                          <Veredito status={s.result?.verdict ?? s.status} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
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
  const fonte = getComputedStyle(document.documentElement).getPropertyValue("--font-red-hat-mono");
  return `${fonte.trim() || "ui-monospace"}, monospace`;
}

// Cores do editor a partir dos tokens dos dois temas.
function definirTemas(monaco: Monaco) {
  monaco.editor.defineTheme("arenacode-claro", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "5B3FE0" },
      { token: "string", foreground: "007A60" },
      { token: "number", foreground: "C4175C" },
      { token: "comment", foreground: "46617D" },
    ],
    colors: {
      "editor.background": "#FFFFFF",
      "editor.foreground": "#0E2A47",
      "editorLineNumber.foreground": "#46617D",
      "editorLineNumber.activeForeground": "#0E2A47",
      "editor.lineHighlightBackground": "#E5F3FF",
      "editor.lineHighlightBorder": "#E5F3FF",
      "editor.selectionBackground": "#C3DDF2",
      "editorCursor.foreground": "#5B3FE0",
      "editorBracketHighlight.foreground1": "#0E2A47",
      "editorBracketHighlight.foreground2": "#0E2A47",
      "editorBracketHighlight.foreground3": "#0E2A47",
      "editorBracketHighlight.foreground4": "#0E2A47",
      "editorBracketHighlight.foreground5": "#0E2A47",
      "editorBracketHighlight.foreground6": "#0E2A47",
      "editorIndentGuide.background1": "#C3DDF2",
    },
  });
  monaco.editor.defineTheme("arenacode-escuro", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "FFD24D" },
      { token: "string", foreground: "2BE0B5" },
      { token: "number", foreground: "FF8AB3" },
      { token: "comment", foreground: "BDB6E8" },
    ],
    colors: {
      "editor.background": "#271F63",
      "editor.foreground": "#F3F0FF",
      "editorLineNumber.foreground": "#BDB6E8",
      "editorLineNumber.activeForeground": "#F3F0FF",
      "editor.lineHighlightBackground": "#1A1446",
      "editor.lineHighlightBorder": "#1A1446",
      "editor.selectionBackground": "#3A3085",
      "editorCursor.foreground": "#FFD24D",
      "editorBracketHighlight.foreground1": "#F3F0FF",
      "editorBracketHighlight.foreground2": "#F3F0FF",
      "editorBracketHighlight.foreground3": "#F3F0FF",
      "editorBracketHighlight.foreground4": "#F3F0FF",
      "editorBracketHighlight.foreground5": "#F3F0FF",
      "editorBracketHighlight.foreground6": "#F3F0FF",
      "editorIndentGuide.background1": "#3A3085",
    },
  });
}
