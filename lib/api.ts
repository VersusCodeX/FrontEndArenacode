// Cliente da API do arenacode. As rotas /api/* são repassadas ao backend (next.config.ts).

export type Session = { token: string; userId: string; displayName: string };

const SESSION_KEY = "arenacode.session";

export function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? (JSON.parse(raw) as Session) : null;
}

export function saveSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const session = loadSession();
  const headers: Record<string, string> = { ...options.headers };
  if (session) headers.Authorization = `Bearer ${session.token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`/api/v1${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 401) {
    clearSession();
  }
  if (!response.ok) {
    let message = `Erro ${response.status}`;
    try {
      const problem = await response.json();
      message = problem.detail || problem.title || message;
    } catch {
      // corpo vazio ou não-JSON
    }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function createGuest(displayName: string): Promise<Session> {
  const response = await api<{
    accessToken: string;
    user: { id: string; displayName: string };
  }>("/auth/guest", { method: "POST", body: displayName ? { displayName } : {} });
  const session = {
    token: response.accessToken,
    userId: response.user.id,
    displayName: response.user.displayName,
  };
  saveSession(session);
  return session;
}

// ---- Tipos das respostas ----

export type MatchStatus =
  | "WAITING_FOR_PLAYERS"
  | "READY"
  | "ACTIVE"
  | "FINISHING"
  | "FINISHED"
  | "CANCELLED"
  | "EXPIRED";

export type Player = {
  userId: string;
  side: string;
  ready: boolean;
  result: string;
  testsPassed: number | null;
  testsTotal: number | null;
  /** Envio da submissão que atingiu testsPassed; desempata o placar. */
  bestPassedAt: string | null;
  lastVerdict: string | null;
  evaluating: boolean | null;
};

export type Match = {
  id: string;
  visibility: "PUBLIC" | "PRIVATE";
  status: MatchStatus;
  problemId: string | null;
  durationSeconds: number;
  startedAt: string | null;
  endsAt: string | null;
  serverTime: string;
  /** Sequência do último evento já refletido neste estado (reconexão do WebSocket). */
  lastEventSequence: number;
  players: Player[];
};

export type CreateMatchResponse = {
  match: Match;
  invitation: { inviteToken: string; expiresAt: string } | null;
};

export type Problem = {
  title: string;
  statement: string;
  inputSpecification: string;
  outputSpecification: string;
  constraintsDescription: string;
  difficulty: string;
  timeLimitMs: number;
  memoryLimitKb: number;
  examples: { input: string; output: string }[];
};

export type Submission = {
  id: string;
  status: string;
  submittedAt: string;
  result: {
    verdict: string;
    testsPassed: number;
    testsTotal: number;
    executionMs: number | null;
    memoryKb: number | null;
  } | null;
  compilerOutput: string | null;
};

export type MatchResult = {
  winnerUserId: string | null;
  draw: boolean;
  players: {
    userId: string;
    side: string;
    result: string;
    testsPassed: number;
    testsTotal: number | null;
    timeMillis: number | null;
    submissions: { status: string; elapsedMillis: number }[];
  }[];
};
