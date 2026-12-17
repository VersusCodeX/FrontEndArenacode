"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import GuestForm from "./GuestForm";
import Partida from "./Partida";
import Resultado, { SalaFechada } from "./Resultado";
import Sala from "./Sala";
import TopBar from "./TopBar";
import { Erro } from "./ui";
import {
  api,
  ApiError,
  loadSession,
  type Match,
  type MatchResult,
  type Player,
  type Problem,
  type Submission,
} from "@/lib/api";
import { useMatchEvents, type MatchEvent } from "@/lib/realtime";
import { explicarErro } from "@/lib/text";

const TEMPLATE = `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));

    }
}
`;

const PENDING_STATUSES = ["QUEUED", "RUNNING"];
const FINAL_STATUSES = ["FINISHED", "CANCELLED", "EXPIRED"];

export default function MatchRoom() {
  use(browser("A sessão e o código ficam no localStorage."));
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const invite = useSearchParams().get("invite");
  const [session, setSession] = useState(loadSession);

  const [match, setMatch] = useState<Match | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  // O código fica salvo no aparelho: recarregar a página não apaga a solução.
  const codeKey = `arenacode.codigo.${id}`;
  const [code, setCode] = useState(() => localStorage.getItem(codeKey) ?? TEMPLATE);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [sending, setSending] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  // Diferença entre o relógio do servidor e o local, para o cronômetro.
  const [clockOffset, setClockOffset] = useState(0);

  // Sequência do último evento refletido na tela (snapshot ou evento aplicado).
  const lastSequence = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const data = await api<Match>(`/matches/${id}`);
      setClockOffset(new Date(data.serverTime).getTime() - Date.now());
      lastSequence.current = data.lastEventSequence;
      setMatch(data);
      setNotFound(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setNotFound(true);
      else setError(explicarErro(e));
      if (!loadSession()) setSession(null);
    }
  }, [id]);

  // Atualiza as minhas submissões que ainda estão na fila ou executando.
  const pendingIds = submissions
    .filter((s) => PENDING_STATUSES.includes(s.status))
    .map((s) => s.id)
    .join(",");
  const refreshPendingSubmissions = useCallback(async () => {
    for (const submissionId of pendingIds.split(",").filter(Boolean)) {
      try {
        const updated = await api<Submission>(`/submissions/${submissionId}`);
        setSubmissions((list) => list.map((s) => (s.id === updated.id ? updated : s)));
      } catch {
        // fica pendente; tenta de novo no próximo evento ou na consulta de reserva
      }
    }
  }, [pendingIds]);

  // Estado inicial da sala.
  useEffect(() => {
    if (!session) return;
    const first = setTimeout(refresh, 0);
    return () => clearTimeout(first);
  }, [session, refresh]);

  // Aplica um evento do WebSocket na tela. Eventos já refletidos no snapshot são descartados; uma
  // lacuna na sequência faz buscar o snapshot de novo (docs/api/openapi.md, "Tempo real").
  const applyEvent = useCallback(
    (event: MatchEvent) => {
      if (event.sequence <= lastSequence.current) return;
      if (event.sequence > lastSequence.current + 1) {
        void refresh();
        return;
      }
      lastSequence.current = event.sequence;
      const payload = event.payload;
      const userId = payload.userId as string | undefined;
      const updatePlayer = (change: (player: Player) => Player) =>
        setMatch(
          (current) =>
            current && {
              ...current,
              lastEventSequence: event.sequence,
              players: current.players.map((p) => (p.userId === userId ? change(p) : p)),
            },
        );

      switch (event.type) {
        case "PLAYER_JOINED":
          void refresh();
          break;
        case "PLAYER_READY":
          updatePlayer((p) => ({ ...p, ready: true }));
          break;
        case "MATCH_STARTED":
          setMatch(
            (current) =>
              current && {
                ...current,
                lastEventSequence: event.sequence,
                status: "ACTIVE",
                problemId: payload.problemId as string,
                startedAt: payload.startedAt as string,
                endsAt: payload.endsAt as string,
              },
          );
          break;
        case "SUBMISSION_RECEIVED":
          updatePlayer((p) => ({ ...p, evaluating: true }));
          break;
        case "SUBMISSION_EVALUATED": {
          const testsPassed = payload.testsPassed as number;
          const testsTotal = payload.testsTotal as number;
          updatePlayer((p) => {
            const improved = testsPassed > (p.testsPassed ?? 0);
            return {
              ...p,
              evaluating: false,
              lastVerdict: payload.verdict as string,
              testsPassed: Math.max(p.testsPassed ?? 0, testsPassed),
              testsTotal: testsTotal > 0 ? testsTotal : p.testsTotal,
              bestPassedAt: improved ? (payload.submittedAt as string) : p.bestPassedAt,
            };
          });
          if (userId === session?.userId) void refreshPendingSubmissions();
          break;
        }
        case "MATCH_FINISHED": {
          const results = payload.players as { userId: string; result: string }[];
          setMatch(
            (current) =>
              current && {
                ...current,
                lastEventSequence: event.sequence,
                status: "FINISHED",
                players: current.players.map((p) => ({
                  ...p,
                  result: results.find((r) => r.userId === p.userId)?.result ?? p.result,
                })),
              },
          );
          break;
        }
        case "MATCH_EXPIRED":
          setMatch(
            (current) =>
              current && { ...current, lastEventSequence: event.sequence, status: "EXPIRED" },
          );
          break;
      }
    },
    [refresh, refreshPendingSubmissions, session?.userId],
  );

  // Tempo real: eventos por WebSocket enquanto a partida não terminou.
  const finalStatus = match && FINAL_STATUSES.includes(match.status) ? match.status : null;
  const live = useMatchEvents(id, Boolean(session && match && !finalStatus), {
    onEvent: applyEvent,
    onConnect: () => {
      void refresh();
      void refreshPendingSubmissions();
    },
  });

  // Reserva: sem WebSocket, consulta a sala a cada 5 s até reconectar.
  useEffect(() => {
    if (!session || !match || finalStatus || live) return;
    const timer = setInterval(() => {
      void refresh();
      void refreshPendingSubmissions();
    }, 5000);
    return () => clearInterval(timer);
  }, [session, match, finalStatus, live, refresh, refreshPendingSubmissions]);

  // Relógio local para o cronômetro.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  // Enunciado: disponível a partir do início.
  const started = Boolean(match?.startedAt);
  useEffect(() => {
    if (!started || problem) return;
    api<Problem>(`/matches/${id}/problem`).then(setProblem, (e) => setError(explicarErro(e)));
  }, [started, problem, id]);

  // Resultado final.
  useEffect(() => {
    if (finalStatus !== "FINISHED" || result) return;
    api<MatchResult>(`/matches/${id}/result`).then(setResult, (e) => setError(explicarErro(e)));
  }, [finalStatus, result, id]);

  if (!session) {
    return (
      <>
        <TopBar titulo="Sala" />
        <main className="conteudo estreito" style={{ paddingTop: 32 }}>
          <section className="coluna">
            <h1 className="titulo-grande">Você foi chamado para uma partida</h1>
            <p className="corpo-grande suave">Diga como quer ser chamado para entrar na sala.</p>
          </section>
          <GuestForm onLogin={setSession} />
        </main>
      </>
    );
  }

  async function act(action: () => Promise<unknown>, contexto?: "convite") {
    setError(null);
    setBusy(true);
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(explicarErro(e, contexto));
    } finally {
      setBusy(false);
    }
  }

  const join = () =>
    act(
      () =>
        api(`/matches/${id}/join`, {
          method: "POST",
          body: invite ? { inviteToken: invite } : undefined,
        }),
      invite ? "convite" : undefined,
    );

  if (notFound || !match) {
    return (
      <>
        <TopBar titulo="Sala" nome={session.displayName} />
        <main className="conteudo estreito" style={{ paddingTop: 32 }}>
          <section className="painel">
            {notFound && invite ? (
              <>
                <h1 className="titulo-grande">Você foi convidado</h1>
                <p className="corpo-grande suave">
                  Entre na sala para jogar. O desafio aparece quando os dois confirmarem.
                </p>
                <div className="fila">
                  <button className="botao" disabled={busy} onClick={join}>
                    Entrar na sala
                  </button>
                </div>
              </>
            ) : notFound ? (
              <>
                <h1 className="titulo-grande">Sala não encontrada</h1>
                <p className="corpo-grande suave">
                  Esta sala não existe ou já fechou. Confira o link ou crie uma sala nova.
                </p>
                <div className="fila">
                  <Link href="/" className="botao">
                    Criar uma sala
                  </Link>
                </div>
              </>
            ) : (
              <p className="legenda">Carregando a sala…</p>
            )}
            <Erro>{error}</Erro>
          </section>
        </main>
      </>
    );
  }

  const me = match.players.find((p) => p.userId === session.userId);
  const opponent = match.players.find((p) => p.userId !== session.userId);

  if (match.status === "FINISHED") {
    return <Resultado result={result} problem={problem} session={session} />;
  }
  if (finalStatus) {
    return <SalaFechada status={finalStatus} session={session} />;
  }

  if (match.status === "WAITING_FOR_PLAYERS" || match.status === "READY") {
    const inviteLink =
      match.visibility === "PRIVATE" && !invite
        ? null
        : `${window.location.origin}/match/${id}` +
          (invite ? `?invite=${encodeURIComponent(invite)}` : "");
    return (
      <Sala
        match={match}
        me={me}
        opponent={opponent}
        session={session}
        inviteLink={inviteLink}
        live={live}
        busy={busy}
        error={error}
        onJoin={join}
        onReady={() => act(() => api(`/matches/${id}/ready`, { method: "POST" }))}
        onNewInvite={() =>
          act(async () => {
            const issued = await api<{ inviteToken: string }>(`/matches/${id}/invitations`, {
              method: "POST",
            });
            router.replace(`/match/${id}?invite=${encodeURIComponent(issued.inviteToken)}`);
          })
        }
      />
    );
  }

  const remaining = match.endsAt ? new Date(match.endsAt).getTime() - (now + clockOffset) : null;

  async function submit() {
    setError(null);
    setSending(true);
    try {
      const created = await api<Submission>("/submissions", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: { matchId: id, language: "JAVA_21", sourceCode: code },
      });
      setSubmissions((list) => [created, ...list]);
    } catch (e) {
      setError(explicarErro(e));
    } finally {
      setSending(false);
    }
  }

  return (
    <Partida
      match={match}
      me={me}
      opponent={opponent}
      session={session}
      problem={problem}
      remaining={remaining}
      live={live}
      code={code}
      onCodeChange={(value) => {
        setCode(value);
        try {
          localStorage.setItem(codeKey, value);
        } catch {
          // sem espaço no localStorage: o código só não sobrevive a um recarregamento
        }
      }}
      submissions={submissions}
      sending={sending}
      error={error}
      onSubmit={submit}
    />
  );
}
