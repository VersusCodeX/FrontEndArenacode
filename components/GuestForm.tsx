"use client";

import { useState } from "react";
import { createGuest, type Session } from "@/lib/api";
import { explicarErro } from "@/lib/text";
import { Erro } from "./ui";

export default function GuestForm({
  onLogin,
  titulo = "Como você quer ser chamado?",
}: {
  onLogin: (session: Session) => void;
  titulo?: string;
}) {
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
      setError(explicarErro(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="painel">
      <h2 className="titulo-medio">{titulo}</h2>
      <p className="legenda">Você entra como convidado, sem senha.</p>
      <label className="campo">
        <span>Seu nome</span>
        <input
          placeholder="Opcional"
          value={name}
          maxLength={80}
          autoComplete="nickname"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="fila">
        <button className="botao" disabled={busy}>
          Entrar
        </button>
      </div>
      <Erro>{error}</Erro>
    </form>
  );
}
