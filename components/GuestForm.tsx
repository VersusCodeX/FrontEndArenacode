"use client";

import { useState } from "react";
import { createGuest, type Session } from "@/lib/api";

export default function GuestForm({ onLogin }: { onLogin: (session: Session) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onLogin(await createGuest(name.trim()));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h2>Entrar como convidado</h2>
      <input
        placeholder="Seu nome (opcional)"
        value={name}
        maxLength={80}
        onChange={(e) => setName(e.target.value)}
      />
      <button disabled={busy}>Entrar</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
