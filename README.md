# ArenaCode — frontend (MVP)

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
Para usar outro endereço de backend, defina `BACKEND_URL` (por exemplo em `.env.local`).

## Jogar uma partida

1. Numa janela, entre como convidado e crie uma sala.
2. Envie o link da sala ao oponente. Para testar sozinho, abra o link numa janela anônima, que terá outra sessão.
3. O oponente entra; os dois clicam em "Estou pronto".
4. A partida começa: enunciado, cronômetro e editor. A solução é Java 21, numa `public class Main`.

## Limites do MVP

- Só convidados (sem cadastro e login).
- O estado da sala é consultado a cada 2 s; o WebSocket ainda não é usado.
- Só Java 21.
