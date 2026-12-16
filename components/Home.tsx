"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import GuestForm from "./GuestForm";
import { api, clearSession, loadSession, type CreateMatchResponse } from "@/lib/api";

export default function Home() {
  use(browser("A sessão fica no localStorage."));
  const router = useRouter();
  const [session, setSession] = useState(loadSession);
  const [roomLink, setRoomLink] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!session) return <GuestForm onLogin={setSession} />;

  async function createRoom(visibility: "PUBLIC" | "PRIVATE") {
    setError(null);
    try {
      const { match, invitation } = await api<CreateMatchResponse>("/matches", {
        method: "POST",
        body: { visibility },
      });
      const query = invitation ? `?invite=${encodeURIComponent(invitation.inviteToken)}` : "";
      router.push(`/match/${match.id}${query}`);
    } catch (e) {
      setError((e as Error).message);
      if (!loadSession()) setSession(null);
    }
  }

  function openRoom(event: React.FormEvent) {
    event.preventDefault();
    const value = roomLink.trim();
    if (!value) return;
    // Aceita o link completo (com ?invite=) ou só o id da sala.
    const path = value.includes("/match/") ? value.slice(value.indexOf("/match/")) : `/match/${value}`;
    router.push(path);
  }

  return (
    <>
      <div className="card">
        <p>
          Olá, <strong>{session.displayName}</strong>{" "}
          <button
            className="link"
            onClick={() => {
              clearSession();
              setSession(null);
            }}
          >
            sair
          </button>
        </p>
        <h2>Nova partida</h2>
        <div className="row">
          <button onClick={() => createRoom("PUBLIC")}>Criar sala pública</button>
          <button onClick={() => createRoom("PRIVATE")}>Criar sala privada</button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
      <form className="card" onSubmit={openRoom}>
        <h2>Entrar numa sala</h2>
        <input
          placeholder="Cole o link ou o id da sala"
          value={roomLink}
          onChange={(e) => setRoomLink(e.target.value)}
        />
        <button>Abrir sala</button>
      </form>
    </>
  );
}
