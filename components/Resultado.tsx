"use client";

import Link from "next/link";
import type { MatchResult, Problem, Session } from "@/lib/api";
import { formatarRelogio, RESULTADOS } from "@/lib/text";
import TopBar from "./TopBar";
import { Divisa, Tabela } from "./ui";

/** Fim da partida: a divisa no lado de quem venceu, e o desempenho de cada um. */
export default function Resultado({
  result,
  problem,
  session,
}: {
  result: MatchResult | null;
  problem: Problem | null;
  session: Session;
}) {
  const meu = result?.players.find((p) => p.userId === session.userId);
  const outro = result?.players.find((p) => p.userId !== session.userId);
  const fim = !result
    ? undefined
    : result.draw
      ? "empate"
      : result.winnerUserId === session.userId
        ? "venceu"
        : "perdeu";
  const titulo = !result
    ? "Partida encerrada"
    : result.draw
      ? "Empate"
      : !meu
        ? "Partida encerrada"
        : fim === "venceu"
          ? "Você venceu"
          : "Você perdeu";

  const nome = (userId: string) =>
    userId === session.userId ? "Você" : meu ? "Oponente" : "Jogador";
  // Você primeiro, como na divisa.
  const jogadores = (result?.players ?? [])
    .slice()
    .sort((a, b) => Number(b.userId === session.userId) - Number(a.userId === session.userId));
  const total = result?.players.find((p) => p.testsTotal !== null)?.testsTotal ?? null;

  return (
    <>
      <TopBar titulo={problem?.title ?? "Resultado"} nome={session.displayName} />
      {result && (
        <div className="partida-divisa">
          <Divisa
            meus={meu?.testsPassed ?? 0}
            deles={outro?.testsPassed ?? 0}
            total={total}
            nomeRival={meu ? "Oponente" : "Jogador"}
            fim={meu ? fim : undefined}
          />
        </div>
      )}
      <main className="conteudo estreito" style={{ paddingTop: 32 }}>
        <section className="coluna">
          <h1 className="titulo-grande">{titulo}</h1>
          {meu && (
            <p className="corpo-grande suave">
              {meu.testsTotal
                ? `Você passou em ${meu.testsPassed} de ${meu.testsTotal} testes`
                : "Nenhum envio seu foi avaliado"}
              {meu.timeMillis !== null && ` em ${formatarRelogio(meu.timeMillis)}`}.
            </p>
          )}
          {!result && <p className="legenda">Carregando o resultado…</p>}
        </section>

        {result && (
          <section className="coluna">
            <Tabela
              titulo="Desempenho"
              colunas={["Jogador", "Resultado", "Testes", "Tempo", "Envios"]}
              linhas={jogadores.map((p) => [
                nome(p.userId),
                RESULTADOS[p.result] ?? p.result,
                `${p.testsPassed}/${p.testsTotal ?? "–"}`,
                p.timeMillis === null ? "–" : formatarRelogio(p.timeMillis),
                p.submissions.length,
              ])}
            />
            <p className="legenda">
              Vence quem passa em mais testes. No empate, vale quem chegou primeiro ao melhor envio.
            </p>
          </section>
        )}

        <div className="fila">
          <Link href="/" className="botao">
            Jogar de novo
          </Link>
        </div>
      </main>
    </>
  );
}

/** A sala fechou sem partida: expirou ou foi cancelada. */
export function SalaFechada({ status, session }: { status: string; session: Session }) {
  return (
    <>
      <TopBar titulo="Sala" nome={session.displayName} />
      <main className="conteudo estreito" style={{ paddingTop: 32 }}>
        <h1 className="titulo-grande">A sala fechou</h1>
        <p className="corpo-grande suave">
          {status === "EXPIRED"
            ? "A partida não começou a tempo: faltou oponente ou confirmação. Crie uma sala nova."
            : "A partida foi cancelada. Crie uma sala nova."}
        </p>
        <div className="fila">
          <Link href="/" className="botao">
            Criar outra sala
          </Link>
        </div>
      </main>
    </>
  );
}
