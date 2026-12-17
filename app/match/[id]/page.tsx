import { Suspense } from "react";
import MatchRoom from "@/components/MatchRoom";
import TopBar from "@/components/TopBar";

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar titulo="Sala" />
          <main className="conteudo">
            <p className="legenda">Carregando a sala…</p>
          </main>
        </>
      }
    >
      <MatchRoom />
    </Suspense>
  );
}
