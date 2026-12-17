"use client";

import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import { api } from "./api";

// O WebSocket vai direto ao backend: o proxy /api/* do Next.js não repassa WebSocket.
// Na Vercel: NEXT_PUBLIC_WS_URL=wss://<domínio do backend>/ws.
const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080/ws";

const RETRY_MS = 3000;

/** Evento da partida publicado em /topic/matches/{id} (docs/api/openapi.md, "Tempo real"). */
export type MatchEvent = {
  matchId: string;
  sequence: number;
  type:
    | "PLAYER_JOINED"
    | "PLAYER_READY"
    | "MATCH_STARTED"
    | "SUBMISSION_RECEIVED"
    | "SUBMISSION_EVALUATED"
    | "MATCH_FINISHED"
    | "MATCH_EXPIRED";
  occurredAt: string;
  payload: Record<string, unknown>;
};

type Handlers = {
  /** Cada evento recebido, na ordem de chegada. */
  onEvent: (event: MatchEvent) => void;
  /** Conectou ou reconectou: é a hora de buscar o snapshot. */
  onConnect: () => void;
};

/**
 * Assina os eventos da partida por STOMP. Antes de cada conexão busca um token de handshake novo
 * (vale 60 s) e reconecta sozinho quando a conexão cai. Devolve se está conectado.
 */
export function useMatchEvents(matchId: string, enabled: boolean, handlers: Handlers): boolean {
  const [connected, setConnected] = useState(false);
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;

    const client = new Client({
      reconnectDelay: RETRY_MS,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      // Se o beforeConnect falhar, o cliente não tenta de novo; por isso o laço até conseguir o
      // token ou a sala ser fechada (client.active false).
      beforeConnect: async (c) => {
        while (c.active) {
          try {
            const { token } = await api<{ token: string }>("/auth/websocket-token", {
              method: "POST",
            });
            c.brokerURL = `${WS_URL}?token=${encodeURIComponent(token)}`;
            return;
          } catch {
            await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
          }
        }
      },
      onConnect: () => {
        client.subscribe(`/topic/matches/${matchId}`, (message) => {
          handlersRef.current.onEvent(JSON.parse(message.body) as MatchEvent);
        });
        setConnected(true);
        handlersRef.current.onConnect();
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: () => setConnected(false),
    });

    client.activate();
    return () => {
      setConnected(false);
      void client.deactivate();
    };
  }, [matchId, enabled]);

  return connected;
}
