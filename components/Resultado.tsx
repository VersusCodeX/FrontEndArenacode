"use client";

import Link from "next/link";
import type { MatchResult, Problem, Session } from "@/lib/api";
import { formatarRelogio, RESULTADOS } from "@/lib/text";
import Placar, { type LinhaDoPlacar } from "./Placar";
import TopBar from "./TopBar";
import { Tabela } from "./ui";

/** Fim da partida: quem venceu, o placar final e o desempenho de cada um. */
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
  const titulo = !result
    ? "Partida encerrada"
    : result.draw
      ? "Empate"
      : !meu
        ? "Partida encerrada"
        : result.winnerUserId === session.userId
          ? "Você venceu"
          : "Você perdeu";

  const nome = (userId: string) =>
    userId === session.userId ? "Você" : meu ? "Oponente" : "Jogador";
  // Você primeiro, no placar e na tabela.
  const jogadores = (result?.players ?? [])
    .slice()
    .sort((a, b) => Number(b.userId === session.userId) - Number(a.userId === session.userId));
  const linhas: LinhaDoPlacar[] = jogadores.map((p) => ({
    id: p.userId,
    nome: nome(p.userId),
    passou: p.testsPassed,
    avaliando: false,
    destaque: result?.winnerUserId === p.userId ? "Venceu" : null,
    cor: p.userId === session.userId ? "violeta" : "rosa",
  }));
  const total = result?.players.find((p) => p.testsTotal !== null)?.testsTotal ?? null;

  return (
    <>
      <TopBar titulo={problem?.title ?? "Resultado"} nome={session.displayName} />
      <main className="pagina estreita">
        <section className="painel">
          <h1 className="titulo-grande">{titulo}</h1>
          {meu && (
            <p className="corpo-grande suave">
              {meu.testsTotal
                ? `Você passou em ${meu.testsPassed} de ${meu.testsTotal} testes`
                : "Nenhum envio seu foi avaliado"}
              {meu.timeMillis !== null && ` em ${formatarRelogio(meu.timeMillis)}`}.
            </p>
          )}
          {!result && <p className="suave">Carregando o resultado…</p>}
        </section>

        {result && (
          <>
            <Placar linhas={linhas} total={total} animar={false} />
            <section className="painel">
              <h2 className="rotulo">Desempenho</h2>
              <p className="corpo-pequeno suave">
                Vence quem passa em mais testes. No empate, vale quem chegou primeiro ao melhor
                envio.
              </p>
              <TabelaResultado jogadores={jogadores} nome={nome} />
            </section>
          </>
        )}

        <div className="linha">
          <Link href="/" className="botao">
            Jogar de novo
          </Link>
        </div>
      </main>
    </>
  );
}

function TabelaResultado({
  jogadores,
  nome,
}: {
  jogadores: MatchResult["players"];
  nome: (userId: string) => string;
}) {
  return (
    <Tabela
      colunas={["Jogador", "Resultado", "Testes", "Tempo", "Envios"]}
      linhas={jogadores.map((p) => [
        nome(p.userId),
        RESULTADOS[p.result] ?? p.result,
        `${p.testsPassed}/${p.testsTotal ?? "–"}`,
        p.timeMillis === null ? "–" : formatarRelogio(p.timeMillis),
        p.submissions.length,
      ])}
    />
  );
}

/** A sala fechou sem partida: expirou ou foi cancelada. */
export function SalaFechada({ status, session }: { status: string; session: Session }) {
  return (
    <>
      <TopBar titulo="Sala" nome={session.displayName} />
      <main className="pagina estreita">
        <section className="painel">
          <h1 className="titulo-grande">A sala fechou</h1>
          <p className="corpo-grande suave">
            {status === "EXPIRED"
              ? "A partida não começou a tempo: faltou oponente ou confirmação. Crie uma sala nova."
              : "A partida foi cancelada. Crie uma sala nova."}
          </p>
          <div className="linha">
            <Link href="/" className="botao">
              Criar outra sala
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
