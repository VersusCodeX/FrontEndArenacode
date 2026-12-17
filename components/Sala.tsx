"use client";

import { useEffect, useState } from "react";
import type { Match, Player, Session } from "@/lib/api";
import TopBar from "./TopBar";
import { Balao, Erro } from "./ui";

/** Antes do início: convite, quem está na sala e a confirmação de pronto. */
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

  return (
    <>
      <TopBar titulo={titulo} conectado={live} nome={session.displayName} />
      <main className="pagina estreita">
        <section className="painel">
          <h1 className="titulo-grande">{titulo}</h1>
          <div className="linha">
            <span className="etiqueta">Java 21</span>
            <span className="etiqueta">{Math.round(match.durationSeconds / 60)} min</span>
          </div>
          <p className="suave">O desafio aparece para os dois quando a partida começar.</p>
        </section>

        {me && esperando && (
          <Convite privada={privada} link={inviteLink} busy={busy} onNewInvite={onNewInvite} />
        )}

        <section className="painel">
          <h2 className="rotulo">Jogadores</h2>
          <div className="jogadores">
            {me ? (
              <Jogador nome={session.displayName} detalhe="Você" pronto={me.ready} cor="violeta" />
            ) : (
              <Vaga texto="Esta vaga pode ser sua" />
            )}
            {opponent ? (
              <Jogador nome="Oponente" pronto={opponent.ready} cor="rosa" />
            ) : (
              <Vaga texto="Aguardando oponente" />
            )}
          </div>

          {!me && esperando && (
            <div className="pilha">
              <p>Você foi chamado para esta partida.</p>
              <div className="linha">
                <button className="botao" disabled={busy} onClick={onJoin}>
                  Entrar na sala
                </button>
              </div>
            </div>
          )}
          {!me && !esperando && <p className="suave">Esta sala já tem dois jogadores.</p>}
          {me && (
            <div className="pilha">
              <div className="linha">
                <button
                  className="botao"
                  disabled={busy || esperando || me.ready}
                  onClick={onReady}
                >
                  Estou pronto
                </button>
              </div>
              <p className="corpo-pequeno suave">
                {me.ready
                  ? "Você já confirmou. A partida começa quando o oponente confirmar."
                  : "Você confirma quando o oponente entrar. Depois disso os dois têm 5 minutos, e o enunciado só aparece no começo."}
              </p>
            </div>
          )}
          <Erro>{error}</Erro>
        </section>
      </main>
    </>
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
      <h2 className="rotulo">{privada ? "Convite da sala privada" : "Link da sala"}</h2>
      {link ? (
        <>
          <div className="convite-link">
            <code>{link.replace(/^https?:\/\/[^/]+/, "")}</code>
            <button className="botao pequeno" onClick={copiar} aria-live="polite">
              {copiado ? "Link copiado" : "Copiar link"}
            </button>
          </div>
          <p className="corpo-pequeno suave">
            {privada
              ? "Vale por 24 horas. Quem abrir o link entra como seu oponente."
              : "Quem abrir o link primeiro entra como seu oponente."}
          </p>
          {falhou && (
            <Erro>Não deu para copiar. Selecione o link acima e copie com o teclado.</Erro>
          )}
        </>
      ) : (
        <>
          <p className="suave">
            O convite desta sala não está neste aparelho. Gere um novo para mandar ao oponente; o
            anterior deixa de valer.
          </p>
          <div className="linha">
            <button className="botao" disabled={busy} onClick={onNewInvite}>
              Gerar convite
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function Jogador({
  nome,
  detalhe,
  pronto,
  cor,
}: {
  nome: string;
  detalhe?: string;
  pronto: boolean;
  cor: "violeta" | "rosa";
}) {
  return (
    <div className="jogador">
      <Balao cor={cor} numero={nome.trim().charAt(0).toUpperCase()} />
      <div className="pilha" style={{ gap: 0 }}>
        <span className="rotulo">
          {nome}
          {detalhe && <span className="suave"> · {detalhe}</span>}
        </span>
        <span className="corpo-pequeno suave">
          {pronto ? "Pronto para começar" : "Na sala, falta confirmar"}
        </span>
      </div>
    </div>
  );
}

function Vaga({ texto }: { texto: string }) {
  return (
    <div className="jogador vago">
      <Balao cor="rosa" cheio={false} />
      <div className="pilha" style={{ gap: 0 }}>
        <span className="rotulo">Vaga aberta</span>
        <span className="corpo-pequeno suave">{texto}</span>
      </div>
    </div>
  );
}
