# ArenaCode — frontend (MVP)

[![Frontend CI](https://github.com/VersusCodeX/FrontEndArenacode/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/VersusCodeX/FrontEndArenacode/actions/workflows/frontend-ci.yml)

Frontend em Next.js do [arenacode](https://github.com/VersusCodeX/arenacode): duelos de programação 1v1.

## Rodar localmente

Pré-requisito: o backend rodando em `http://localhost:8080` (API e worker), com problemas publicados.
Veja `docs/operations/local-development.md` no repositório do backend.

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

As chamadas a `/api/*` são repassadas ao backend pelo Next (`next.config.ts`), então a API não precisa liberar CORS.
O WebSocket da partida não passa por esse proxy: o navegador conecta direto no backend.

| Variável | Padrão | Uso |
|---|---|---|
| `BACKEND_URL` | `http://localhost:8080` | Backend para onde o Next repassa `/api/*` |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:8080/ws` | WebSocket do backend, acessado pelo navegador (`wss://` em produção) |

Defina em `.env.local` localmente, ou em **Settings → Environment Variables** na Vercel. As duas são lidas no build: depois de mudar, faça um novo deploy. A origem do frontend precisa estar em `APP_REALTIME_ALLOWED_ORIGINS` no backend.

## Jogar uma partida

1. Numa janela, entre como convidado e crie uma sala.
2. Envie o link da sala ao oponente. Para testar sozinho, abra o link numa janela anônima, que terá outra sessão.
3. O oponente entra; os dois clicam em "Estou pronto".
4. A partida começa: enunciado, cronômetro e editor. A solução é Java 21, numa `public class Main`.

## Tempo real e limites do MVP

- Só convidados (sem cadastro e login).
- A sala recebe os eventos da partida por WebSocket (STOMP). Se a conexão cair, a tela consulta o estado a cada 5 s até reconectar.
- Só Java 21.
