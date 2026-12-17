import { Suspense } from "react";
import Home from "@/components/Home";
import TopBar from "@/components/TopBar";

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar titulo="Jogar" />
          <main className="conteudo">
            <p className="legenda">Carregando…</p>
          </main>
        </>
      }
    >
      <Home />
    </Suspense>
  );
}
