"use client";

import { useEffect, useState } from "react";
import type { Match, Player, Session } from "@/lib/api";
import { formatarRelogio } from "@/lib/text";
import TopBar from "./TopBar";
import { Cronometro, Erro } from "./ui";

/** Antes do início: a tela dividida ao meio, você de um lado e a vaga do oponente do outro. */
export default function Sala({
  match,
  me,
  opponent,
  session,
  inviteLink,
  live,
  busy,
  error,
  onJoin,
  onReady,
  onNewInvite,
}: {
  match: Match;
  me: Player | undefined;
  opponent: Player | undefined;
  session: Session;
  /** Nulo numa sala privada aberta sem o convite na URL. */
  inviteLink: string | null;
  live: boolean;
  busy: boolean;
  error: string | null;
  onJoin: () => void;
  onReady: () => void;
  onNewInvite: () => void;
}) {
  const privada = match.visibility === "PRIVATE";
  const esperando = match.status === "WAITING_FOR_PLAYERS";
  const titulo = privada ? "Sala privada" : "Sala aberta";
  const estado = (player: Player) => (player.ready ? "pronto" : "aguardando");

  return (
    <>
      <TopBar titulo={titulo} conectado={live} nome={session.displayName} />
      <main className="conteudo">
        <div className="sala-titulo">
          <h1 className="titulo-grande">Desafio sorteado</h1>
          <div className="sala-meta">
            <span>Algoritmos</span>
            <span>Java 21</span>
            <span>{Math.round(match.durationSeconds / 60)} min</span>
          </div>
          <p className="legenda">O enunciado aparece para os dois quando a partida começar.</p>
        </div>

        <div className="lados">
          {me ? (
            <Lado
              lado="eu"
              estado={estado(me)}
              nome={session.displayName}
              situacao={me.ready ? "Pronto para começar" : "Na sala, falta confirmar"}
            />
          ) : (
            <Lado lado="eu" estado="vaga" nome="Vaga aberta" situacao="Esta vaga pode ser sua" />
          )}
          {opponent ? (
            <Lado
              lado="rival"
              estado={estado(opponent)}
              nome="Oponente"
              situacao={opponent.ready ? "Pronto para começar" : "Na sala, falta confirmar"}
            />
          ) : (
            <Lado lado="rival" estado="vaga" nome="Vaga aberta" situacao="Aguardando oponente" />
          )}
          <div className="sala-relogio">
            <Cronometro tempo={formatarRelogio(match.durationSeconds * 1000)} />
          </div>
        </div>

        <div className="sala-rodape">
          {me && esperando && (
            <Convite privada={privada} link={inviteLink} busy={busy} onNewInvite={onNewInvite} />
          )}

          {me && (
            <>
              <button
                className="botao largo"
                disabled={busy || esperando || me.ready}
                onClick={onReady}
              >
                Estou pronto
              </button>
              <p className="legenda">
                {me.ready
                  ? "Você já confirmou. A partida começa quando o oponente confirmar."
                  : "Você confirma quando o oponente entrar. Depois disso os dois têm 5 minutos, e o enunciado só aparece no começo."}
              </p>
            </>
          )}
          {!me && esperando && (
            <>
              <button className="botao largo" disabled={busy} onClick={onJoin}>
                Entrar na sala
              </button>
              <p className="legenda">Você foi chamado para esta partida.</p>
            </>
          )}
          {!me && !esperando && <p className="legenda">Esta sala já tem dois jogadores.</p>}
          <Erro>{error}</Erro>
        </div>
      </main>
    </>
  );
}

const ICONES = {
  pronto: "M4 10.5L8 14.5L16 5.5",
  aguardando: "M10 3A7 7 0 1 0 10.01 3M10 6.5V10L12.5 11.5",
  vaga: "M10 4V16M4 10H16",
};

/** A metade de um jogador. A vaga aberta é listrada. */
function Lado({
  lado,
  estado,
  nome,
  situacao,
}: {
  lado: "eu" | "rival";
  estado: "pronto" | "aguardando" | "vaga";
  nome: string;
  situacao: string;
}) {
  return (
    <div className={`lado ${lado} ${estado}`}>
      <i aria-hidden="true">
        <svg viewBox="0 0 20 20">
          <path d={ICONES[estado]} />
        </svg>
      </i>
      <strong>{nome}</strong>
      <span>{situacao}</span>
    </div>
  );
}

function Convite({
  privada,
  link,
  busy,
  onNewInvite,
}: {
  privada: boolean;
  link: string | null;
  busy: boolean;
  onNewInvite: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!copiado) return;
    const timer = setTimeout(() => setCopiado(false), 4000);
    return () => clearTimeout(timer);
  }, [copiado]);

  async function copiar() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setFalhou(false);
      setCopiado(true);
    } catch {
      setFalhou(true);
    }
  }

  return (
    <section className="painel">
      <h2 className="titulo-medio">Chame o outro lado</h2>
      {link ? (
        <>
          <div className="convite-linha">
            <code>{link.replace(/^https?:\/\/[^/]+/, "")}</code>
            <button className="botao rival" onClick={copiar} aria-live="polite">
              {copiado ? "Link copiado" : "Copiar link"}
            </button>
          </div>
          <p className="legenda">
            {privada
              ? "O convite vale por 24 horas. Quem abrir o link entra como seu oponente."
              : "Quem abrir o link primeiro entra como seu oponente."}
          </p>
          {falhou && (
            <Erro>Não deu para copiar. Selecione o link acima e copie com o teclado.</Erro>
          )}
        </>
      ) : (
        <>
          <p className="legenda">
            O convite desta sala não está neste aparelho. Gere um novo para mandar ao oponente; o
            anterior deixa de valer.
          </p>
          <div className="fila">
            <button className="botao rival" disabled={busy} onClick={onNewInvite}>
              Gerar convite
            </button>
          </div>
        </>
      )}
    </section>
  );
}
