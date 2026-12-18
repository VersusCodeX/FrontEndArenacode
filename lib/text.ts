// Textos da interface: vereditos, dificuldades e mensagens de erro na voz do design system
// (frases curtas, a causa e o próximo passo).

import { ApiError } from "./api";

export type Tom = "aceito" | "erro" | "aviso" | "neutro";

// Cada veredito tem palavra, tom e um traço próprio (do design system), para não depender de cor.
type InfoVeredito = { texto: string; tom: Tom; traco: string };

const VEREDITOS: Record<string, InfoVeredito> = {
  QUEUED: { texto: "Na fila", tom: "neutro", traco: "M6 10H6.01M10 10H10.01M14 10H14.01" },
  RUNNING: { texto: "Avaliando", tom: "neutro", traco: "M6 10H6.01M10 10H10.01M14 10H14.01" },
  ACCEPTED: { texto: "Aceito", tom: "aceito", traco: "M5 10.5L8.5 14L15 6.5" },
  WRONG_ANSWER: { texto: "Resposta errada", tom: "erro", traco: "M6 6L14 14M14 6L6 14" },
  COMPILATION_ERROR: {
    texto: "Erro de compilação",
    tom: "erro",
    traco: "M8 5L4 10L8 15M12 5L16 10L12 15",
  },
  RUNTIME_ERROR: { texto: "Erro de execução", tom: "erro", traco: "M10 5V11M10 14.5V15" },
  TIME_LIMIT_EXCEEDED: { texto: "Tempo esgotado", tom: "aviso", traco: "M10 5V10L13.5 12" },
  MEMORY_LIMIT_EXCEEDED: {
    texto: "Memória excedida",
    tom: "aviso",
    traco: "M6 14V10M10 14V6M14 14V8",
  },
  OUTPUT_LIMIT_EXCEEDED: {
    texto: "Saída excedida",
    tom: "aviso",
    traco: "M5 10H15M11 6L15 10L11 14",
  },
  SYSTEM_ERROR: {
    texto: "Erro do sistema",
    tom: "neutro",
    traco: "M7.5 7.5C7.5 4.5 12.5 4.5 12.5 7.5C12.5 9.5 10 9.5 10 12M10 15V15.2",
  },
  CANCELLED: { texto: "Cancelado", tom: "neutro", traco: "M6 6L14 14" },
};

export function infoVeredito(status: string): InfoVeredito {
  return VEREDITOS[status] ?? { texto: status, tom: "neutro", traco: "M10 5V11M10 14.5V15" };
}

/** O que fazer depois de cada veredito. */
export function dicaDoVeredito(
  status: string,
  limites: { timeLimitMs: number; memoryLimitKb: number } | null,
): string | null {
  const segundos = limites ? formatarSegundos(limites.timeLimitMs) : null;
  const megas = limites ? Math.round(limites.memoryLimitKb / 1024) : null;
  switch (status) {
    case "QUEUED":
    case "RUNNING":
      return "Seus testes estão rodando. Conta o seu melhor envio.";
    case "ACCEPTED":
      return "Todos os testes passaram. A divisa é sua.";
    case "WRONG_ANSWER":
      return "A saída de algum teste não bateu. Confira os exemplos e envie de novo. Conta o seu melhor envio.";
    case "COMPILATION_ERROR":
      return "O código não compilou. Veja a mensagem abaixo, corrija e envie de novo.";
    case "RUNTIME_ERROR":
      return "O programa parou com erro durante um teste. Confira índices, divisões e a leitura da entrada.";
    case "TIME_LIMIT_EXCEEDED":
      return segundos
        ? `O limite é de ${segundos} por teste. Conta o seu melhor envio.`
        : "Algum teste passou do limite de tempo. Conta o seu melhor envio.";
    case "MEMORY_LIMIT_EXCEEDED":
      return megas
        ? `O limite é de ${megas} MB. Conta o seu melhor envio.`
        : "Algum teste passou do limite de memória. Conta o seu melhor envio.";
    case "OUTPUT_LIMIT_EXCEEDED":
      return "O programa escreveu mais do que o permitido. Confira se não há impressão em laço.";
    case "SYSTEM_ERROR":
      return "A avaliação falhou do nosso lado, não no seu código. Envie de novo.";
    default:
      return null;
  }
}

function formatarSegundos(ms: number) {
  const segundos = ms / 1000;
  return `${Number.isInteger(segundos) ? segundos : segundos.toFixed(1).replace(".", ",")} s`;
}

const DIFICULDADES: Record<string, { texto: string; nivel: number }> = {
  EASY: { texto: "Fácil", nivel: 1 },
  MEDIUM: { texto: "Médio", nivel: 2 },
  HARD: { texto: "Difícil", nivel: 3 },
  EXPERT: { texto: "Especialista", nivel: 4 },
};

export function infoDificuldade(valor: string) {
  return DIFICULDADES[valor] ?? { texto: valor, nivel: 0 };
}

export const RESULTADOS: Record<string, string> = {
  WIN: "Vitória",
  LOSS: "Derrota",
  DRAW: "Empate",
  FORFEIT: "Desistência",
  DISCONNECTED: "Desconectou",
  PENDING: "Sem resultado",
};

/** Relógio mm:ss, ou h:mm:ss acima de uma hora. */
export function formatarRelogio(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = (total % 60).toString().padStart(2, "0");
  return horas > 0
    ? `${horas}:${minutos.toString().padStart(2, "0")}:${segundos}`
    : `${minutos.toString().padStart(2, "0")}:${segundos}`;
}

// Mensagens do backend (em inglês) traduzidas para a causa e o próximo passo.
const MENSAGENS: Record<string, string> = {
  "Match is not accepting players": "Esta sala já está cheia ou fechou. Crie uma sala nova.",
  "User is already in a match in progress":
    "Você já está em outra partida. Termine aquela antes de entrar nesta.",
  "Match was changed concurrently; try again": "A sala mudou enquanto você agia. Tente de novo.",
  "Match is still waiting for an opponent":
    "O oponente ainda não entrou. Você confirma depois que o link for aberto.",
  "Match is no longer waiting for players to be ready": "A partida já começou ou a sala fechou.",
  "Only players of this match can confirm they are ready":
    "Só quem está na sala pode confirmar. Entre na sala primeiro.",
  "Match is no longer waiting for players":
    "O oponente já entrou, então não precisa mais de convite.",
  "Match has not started": "A partida ainda não começou. O enunciado aparece no início.",
};

/**
 * Explica um erro da API. {@code contexto} ajusta o 404: num convite, o link é que não vale.
 */
export function explicarErro(erro: unknown, contexto?: "convite" | "sala"): string {
  if (erro instanceof ApiError) {
    if (MENSAGENS[erro.message]) return MENSAGENS[erro.message];
    if (erro.status === 401) return "Sua sessão expirou. Entre de novo para continuar.";
    if (erro.status === 404 && contexto === "convite")
      return "Este link não é um convite válido. Peça um novo.";
    if (erro.status === 404) return "Esta sala não existe ou já fechou. Crie uma sala nova.";
    if (erro.status === 429)
      return "Muitas tentativas seguidas. Espere alguns segundos e tente de novo.";
    if (erro.status >= 500) return "O servidor teve um problema. Tente de novo em instantes.";
    return erro.message;
  }
  if (erro instanceof TypeError) {
    return "Não deu para falar com o servidor. Confira sua conexão e tente de novo.";
  }
  return (erro as Error).message ?? "Algo deu errado. Tente de novo.";
}
export const testeDoCi: number = "erro proposital";
