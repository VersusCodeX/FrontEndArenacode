"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import GuestForm from "./GuestForm";
import TopBar from "./TopBar";
import { Balao, Erro } from "./ui";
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
      <main className="pagina">
        <section className="chamada">
          <div className="pilha">
            <h1 className="titulo-grande">Escolha como jogar</h1>
            <p className="corpo-grande suave">
              Jogue contra alguém ou convide um amigo para uma sala. Cada teste que passa enche um
              balão.
            </p>
            {session && (
              <p className="suave">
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
          <div className="cacho" aria-hidden="true">
            <Balao cor="rosa" />
            <Balao cor="amarelo" />
            <Balao cor="verde" />
            <Balao cor="violeta" />
          </div>
        </section>

        {!session ? (
          <GuestForm onLogin={setSession} />
        ) : (
          <>
            <section className="opcoes">
              <div className="painel opcao">
                <div className="pilha">
                  <h2 className="titulo-medio">Sala aberta</h2>
                  <p className="suave">
                    Você cria a sala e manda o link. Quem abrir primeiro entra como seu oponente.
                  </p>
                </div>
                <div className="linha">
                  <button className="botao" disabled={busy} onClick={() => createRoom("PUBLIC")}>
                    Jogar
                  </button>
                </div>
              </div>

              <div className="painel opcao">
                <div className="pilha">
                  <h2 className="titulo-medio">Sala privada</h2>
                  <p className="suave">
                    Só entra quem receber o seu convite. O link vale por 24 horas.
                  </p>
                </div>
                <div className="linha">
                  <button className="botao" disabled={busy} onClick={() => createRoom("PRIVATE")}>
                    Convidar
                  </button>
                </div>
              </div>

              <form className="painel opcao" onSubmit={openRoom}>
                <div className="pilha">
                  <h2 className="titulo-medio">Recebi um link</h2>
                  <label className="campo">
                    Link da sala
                    <input
                      placeholder="Cole aqui"
                      value={roomLink}
                      onChange={(e) => setRoomLink(e.target.value)}
                    />
                  </label>
                </div>
                <div className="linha">
                  <button className="botao secundario">Entrar na sala</button>
                </div>
              </form>
            </section>
            <Erro>{error}</Erro>
          </>
        )}
      </main>
    </>
  );
}
