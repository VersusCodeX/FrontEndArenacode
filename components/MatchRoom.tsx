"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import GuestForm from "./GuestForm";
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

const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <p>Carregando editor…</p>,
});

const TEMPLATE = `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));

    }
}
`;

const LABELS: Record<string, string> = {
  WAITING_FOR_PLAYERS: "Aguardando oponente",
  READY: "Aguardando os dois confirmarem",
  ACTIVE: "Em andamento",
  FINISHING: "Encerrando…",
  FINISHED: "Encerrada",
  CANCELLED: "Cancelada",
  EXPIRED: "Expirada",
  QUEUED: "Na fila",
  RUNNING: "Executando",
  ACCEPTED: "Aceito",
  WRONG_ANSWER: "Resposta errada",
  COMPILATION_ERROR: "Erro de compilação",
  RUNTIME_ERROR: "Erro de execução",
  TIME_LIMIT_EXCEEDED: "Tempo excedido",
  MEMORY_LIMIT_EXCEEDED: "Memória excedida",
  OUTPUT_LIMIT_EXCEEDED: "Saída excedida",
  SYSTEM_ERROR: "Erro do sistema",
  WIN: "Vitória",
  LOSS: "Derrota",
  DRAW: "Empate",
  FORFEIT: "Desistência",
  DISCONNECTED: "Desconectado",
  PENDING: "—",
};
const label = (value: string | null | undefined) => (value ? (LABELS[value] ?? value) : "—");
const PENDING_STATUSES = ["QUEUED", "RUNNING"];

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export default function MatchRoom() {
  use(browser("A sessão fica no localStorage."));
  const { id } = useParams<{ id: string }>();
  const invite = useSearchParams().get("invite");
  const [session, setSession] = useState(loadSession);

  const [match, setMatch] = useState<Match | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [code, setCode] = useState(TEMPLATE);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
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
      else setError((e as Error).message);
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
        setMatch((current) =>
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
          updatePlayer((p) => ({
            ...p,
            evaluating: false,
            lastVerdict: payload.verdict as string,
            testsPassed: Math.max(p.testsPassed ?? 0, testsPassed),
            testsTotal: testsTotal > 0 ? testsTotal : p.testsTotal,
          }));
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
  const finalStatus =
    match && ["FINISHED", "CANCELLED", "EXPIRED"].includes(match.status) ? match.status : null;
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
    api<Problem>(`/matches/${id}/problem`).then(setProblem, (e) => setError(e.message));
  }, [started, problem, id]);

  // Resultado final.
  useEffect(() => {
    if (finalStatus !== "FINISHED" || result) return;
    api<MatchResult>(`/matches/${id}/result`).then(setResult, (e) => setError(e.message));
  }, [finalStatus, result, id]);

  if (!session) {
    return (
      <>
        <p>Para entrar nesta sala, entre como convidado.</p>
        <GuestForm onLogin={setSession} />
      </>
    );
  }

  async function act(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const join = () =>
    act(() =>
      api(`/matches/${id}/join`, {
        method: "POST",
        body: invite ? { inviteToken: invite } : undefined,
      }),
    );

  if (notFound || !match) {
    return (
      <div className="card">
        {notFound ? (
          invite ? (
            <>
              <p>Você foi convidado para esta sala.</p>
              <button onClick={join}>Entrar na sala</button>
            </>
          ) : (
            <p>Sala não encontrada.</p>
          )
        ) : (
          <p>Carregando sala…</p>
        )}
        {error && <p className="error">{error}</p>}
        <Link href="/">Voltar</Link>
      </div>
    );
  }

  const me = match.players.find((p) => p.userId === session.userId);
  const opponent = match.players.find((p) => p.userId !== session.userId);
  const remaining = match.endsAt
    ? new Date(match.endsAt).getTime() - (now + clockOffset)
    : null;
  const inviteLink =
    `${window.location.origin}/match/${id}` + (invite ? `?invite=${encodeURIComponent(invite)}` : "");

  async function submit() {
    setError(null);
    try {
      const created = await api<Submission>("/submissions", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: { matchId: id, language: "JAVA_21", sourceCode: code },
      });
      setSubmissions((list) => [created, ...list]);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <div className="card">
        <div className="row spread">
          <h2>
            Sala {match.visibility === "PRIVATE" ? "privada" : "pública"} — {label(match.status)}
          </h2>
          {!finalStatus && (
            <span className={live ? "live" : "muted"}>{live ? "● ao vivo" : "○ reconectando…"}</span>
          )}
          {remaining !== null && match.status === "ACTIVE" && (
            <span className={`clock ${remaining < 60_000 ? "urgent" : ""}`}>
              {formatClock(remaining)}
            </span>
          )}
        </div>

        <table>
          <thead>
            <tr>
              <th>Jogador</th>
              <th>Pronto</th>
              <th>Testes</th>
              <th>Último veredito</th>
            </tr>
          </thead>
          <tbody>
            {[me, opponent].map((player, index) =>
              player ? (
                <tr key={player.userId}>
                  <td>{player === me ? `Você (${session.displayName})` : "Oponente"}</td>
                  <td>{player.ready ? "sim" : "não"}</td>
                  <td>
                    {player.testsPassed ?? 0}/{player.testsTotal ?? "?"}
                  </td>
                  <td>{player.evaluating ? "avaliando…" : label(player.lastVerdict)}</td>
                </tr>
              ) : (
                <tr key={index}>
                  <td colSpan={4}>
                    <em>{index === 0 ? "Você ainda não está na sala" : "Aguardando oponente"}</em>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>

        {!me && match.status === "WAITING_FOR_PLAYERS" && (
          <button onClick={join}>Entrar na sala</button>
        )}
        {me && match.status === "WAITING_FOR_PLAYERS" && (
          <p>
            Envie este link ao oponente: <code className="select">{inviteLink}</code>
          </p>
        )}
        {me && match.status === "READY" && !me.ready && (
          <button onClick={() => act(() => api(`/matches/${id}/ready`, { method: "POST" }))}>
            Estou pronto
          </button>
        )}
        {me && match.status === "READY" && me.ready && <p>Aguardando o oponente confirmar…</p>}
        {error && <p className="error">{error}</p>}
      </div>

      {finalStatus && (
        <div className="card">
          {result ? (
            <>
              <h2>
                {result.draw
                  ? "Empate"
                  : result.winnerUserId === session.userId
                    ? "Você venceu! 🏆"
                    : "Você perdeu"}
              </h2>
              <table>
                <thead>
                  <tr>
                    <th>Jogador</th>
                    <th>Resultado</th>
                    <th>Testes</th>
                    <th>Tempo</th>
                    <th>Submissões</th>
                  </tr>
                </thead>
                <tbody>
                  {result.players.map((p) => (
                    <tr key={p.userId}>
                      <td>{p.userId === session.userId ? "Você" : "Oponente"}</td>
                      <td>{label(p.result)}</td>
                      <td>
                        {p.testsPassed}/{p.testsTotal ?? "?"}
                      </td>
                      <td>{p.timeMillis === null ? "—" : formatClock(p.timeMillis)}</td>
                      <td>{p.submissions.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p>Partida {label(finalStatus).toLowerCase()}.</p>
          )}
          <Link href="/">Nova partida</Link>
        </div>
      )}

      {problem && (
        <div className="arena">
          <div className="card problem">
            <h2>{problem.title}</h2>
            <p className="muted">
              {problem.difficulty} · {problem.timeLimitMs} ms · {Math.round(problem.memoryLimitKb / 1024)} MB
            </p>
            <div className="text">{problem.statement}</div>
            <h3>Entrada</h3>
            <div className="text">{problem.inputSpecification}</div>
            <h3>Saída</h3>
            <div className="text">{problem.outputSpecification}</div>
            {problem.constraintsDescription && (
              <>
                <h3>Restrições</h3>
                <div className="text">{problem.constraintsDescription}</div>
              </>
            )}
            {problem.examples.map((example, index) => (
              <div key={index}>
                <h3>Exemplo {index + 1}</h3>
                <div className="row">
                  <pre>{example.input}</pre>
                  <pre>{example.output}</pre>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="row spread">
              <h3>Solução (Java 21, classe Main)</h3>
              <button onClick={submit} disabled={match.status !== "ACTIVE" || !me}>
                Enviar
              </button>
            </div>
            <Editor
              height="420px"
              defaultLanguage="java"
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value ?? "")}
              options={{ minimap: { enabled: false }, fontSize: 14 }}
            />
            {submissions.map((s) => (
              <div key={s.id} className="submission">
                <strong>{label(s.result?.verdict ?? s.status)}</strong>
                {s.result && (
                  <span>
                    {" "}
                    — {s.result.testsPassed}/{s.result.testsTotal} testes
                    {s.result.executionMs !== null && ` · ${s.result.executionMs} ms`}
                  </span>
                )}
                {s.compilerOutput && <pre>{s.compilerOutput}</pre>}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
