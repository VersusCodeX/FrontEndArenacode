"use client";

import { useState } from "react";
import { Balao, type CorDoBalao } from "./ui";

export type LinhaDoPlacar = {
  id: string;
  nome: string;
  /** Detalhe abaixo da contagem, como o nome de quem joga. */
  papel?: string;
  passou: number;
  avaliando: boolean;
  /** Etiqueta em destaque: "Na frente" durante a partida, "Venceu" no fim. */
  destaque: string | null;
  cor: CorDoBalao;
};

/**
 * Placar de balões: um balão por teste. A API informa quantos testes passaram no melhor envio,
 * então os primeiros {@code passou} balões ficam cheios.
 */
export default function Placar({
  linhas,
  total,
  animar = true,
}: {
  linhas: LinhaDoPlacar[];
  total: number | null;
  animar?: boolean;
}) {
  return (
    <section className="painel placar" aria-label="Placar">
      {linhas.map((linha) => (
        <Linha key={linha.id} linha={linha} total={total} animar={animar} />
      ))}
      {total ? (
        <div className="legenda" aria-hidden="true">
          <span>
            <Balao cor="violeta" />
            Passou
          </span>
          <span>
            <Balao cor="violeta" cheio={false} />
            Ainda não passou
          </span>
        </div>
      ) : (
        <p className="corpo-pequeno suave">
          Os balões aparecem quando o primeiro envio for avaliado.
        </p>
      )}
    </section>
  );
}

function Linha({
  linha,
  total,
  animar,
}: {
  linha: LinhaDoPlacar;
  total: number | null;
  animar: boolean;
}) {
  // Balões que acabaram de encher sobem uma vez; os anteriores ficam parados.
  const [visto, setVisto] = useState(linha.passou);
  const [subindo, setSubindo] = useState<[number, number]>([0, 0]);
  if (linha.passou !== visto) {
    if (linha.passou > visto) setSubindo([visto, linha.passou]);
    setVisto(linha.passou);
  }

  const contagem = total ? `${linha.passou}/${total}` : `${linha.passou}`;
  const resumo = total
    ? `${linha.nome}: ${linha.passou} de ${total} testes`
    : `${linha.nome}: nenhum envio avaliado`;

  return (
    <div className="placar-jogador" role="group" aria-label={resumo}>
      <div className="placar-nome">
        <span>{linha.nome}</span>
        <span className="placar-contagem" aria-hidden="true">
          {contagem}
        </span>
        {linha.papel && <span className="corpo-pequeno suave">{linha.papel}</span>}
      </div>
      <div
        className="baloes"
        style={{ "--total": total ?? 0 } as React.CSSProperties}
        aria-hidden="true"
      >
        {total !== null &&
          Array.from({ length: total }, (_, i) => {
            const cheio = i < linha.passou;
            const classes = [
              animar && cheio && i >= subindo[0] && i < subindo[1] ? "subiu" : "",
              animar && !cheio && linha.avaliando ? "enchendo" : "",
            ].join(" ");
            return <Balao key={i} cor={linha.cor} cheio={cheio} numero={i + 1} classe={classes} />;
          })}
      </div>
      <div className="placar-estado">
        {linha.avaliando && <span className="etiqueta">Avaliando</span>}
        {linha.destaque && <span className="etiqueta destaque">{linha.destaque}</span>}
      </div>
    </div>
  );
}
