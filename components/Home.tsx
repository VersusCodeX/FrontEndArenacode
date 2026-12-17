"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import GuestForm from "./GuestForm";
import TopBar from "./TopBar";
import { Erro } from "./ui";
import { api, clearSession, loadSession, type CreateMatchResponse } from "@/lib/api";
import { explicarErro } from "@/lib/text";

export default function Home() {
  use(browser("A sessão fica no localStorage."));
  const router = useRouter();
  const [session, setSession] = useState(loadSession);
  const [roomLink, setRoomLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createRoom(visibility: "PUBLIC" | "PRIVATE") {
    setError(null);
    setBusy(true);
    try {
      const { match, invitation } = await api<CreateMatchResponse>("/matches", {
        method: "POST",
        body: { visibility },
      });
      const query = invitation ? `?invite=${encodeURIComponent(invitation.inviteToken)}` : "";
      router.push(`/match/${match.id}${query}`);
    } catch (e) {
      setError(explicarErro(e));
      setBusy(false);
      if (!loadSession()) setSession(null);
    }
  }

  function openRoom(event: React.FormEvent) {
    event.preventDefault();
    const value = roomLink.trim();
    if (!value) {
      setError("Cole o link que você recebeu para entrar na sala.");
      return;
    }
    // Aceita o link completo (com ?invite=) ou só o código da sala.
    const path = value.includes("/match/")
      ? value.slice(value.indexOf("/match/"))
      : `/match/${encodeURIComponent(value)}`;
    router.push(path);
  }

  return (
    <>
      <TopBar titulo="Jogar" nome={session?.displayName} />

      {/* A divisa parada: o seu lado escolhe, o lado do oponente recebe o convite. */}
      <section className="topo">
        <div className="topo-eu">
          <h1 className="titulo-grande">Escolha como jogar</h1>
          <p>Jogue contra alguém ou convide um amigo para uma sala.</p>
          {session && (
            <p>
              Você está como <strong>{session.displayName}</strong>.{" "}
              <button
                type="button"
                className="botao-texto"
                onClick={() => {
                  clearSession();
                  setSession(null);
                }}
              >
                Sair
              </button>
            </p>
          )}
        </div>
        <form className="topo-rival" onSubmit={openRoom}>
          <label className="campo">
            <span>Recebeu um convite?</span>
            <input
              placeholder="Cole o link"
              value={roomLink}
              onChange={(e) => setRoomLink(e.target.value)}
            />
          </label>
          <button className="botao">Entrar na sala</button>
        </form>
      </section>

      <main className="conteudo" style={{ paddingTop: 24 }}>
        {!session ? (
          <div style={{ maxWidth: 520 }}>
            <GuestForm onLogin={setSession} />
          </div>
        ) : (
          <section className="raia">
            <div className="raia-titulo">
              <h2 className="titulo-medio">Algoritmos</h2>
              <span className="legenda">Java 21</span>
            </div>
            <article className="linha">
              <div className="coluna" style={{ gap: 4 }}>
                <h3>Desafio sorteado</h3>
                <div className="linha-meta">
                  <span>30 min</span>
                  <span>O enunciado aparece quando a partida começar.</span>
                </div>
              </div>
              <div className="linha-acoes">
                <button
                  className="botao secundario pequeno"
                  disabled={busy}
                  onClick={() => createRoom("PRIVATE")}
                >
                  Convidar
                </button>
                <button
                  className="botao pequeno"
                  disabled={busy}
                  onClick={() => createRoom("PUBLIC")}
                >
                  Jogar
                </button>
              </div>
            </article>
            <p className="legenda">
              Jogar abre uma sala para quem tiver o link. Convidar abre uma sala privada, e o
              convite vale por 24 horas.
            </p>
          </section>
        )}
        <Erro>{error}</Erro>
      </main>
    </>
  );
}
