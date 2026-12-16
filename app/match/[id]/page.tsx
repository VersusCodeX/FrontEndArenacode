import { Suspense } from "react";
import MatchRoom from "@/components/MatchRoom";

export default function Page() {
  return (
    <Suspense fallback={<p>Carregando sala…</p>}>
      <MatchRoom />
    </Suspense>
  );
}
