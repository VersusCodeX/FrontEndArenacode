"use client";

import { useSyncExternalStore } from "react";

// O tema fica no atributo data-theme do <html>: "claro" ou "escuro". A escolha da pessoa fica no
// localStorage; sem escolha, vale a preferência do sistema.

export type Tema = "claro" | "escuro";

const CHAVE = "arenacode.tema";

/** Roda no <head>, antes da primeira pintura, para a página já nascer no tema certo. */
export const SCRIPT_DO_TEMA = `(function(){try{var t=localStorage.getItem("${CHAVE}");if(t!=="claro"&&t!=="escuro")t=matchMedia("(prefers-color-scheme: dark)").matches?"escuro":"claro";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

function temaAtual(): Tema {
  return document.documentElement.getAttribute("data-theme") === "escuro" ? "escuro" : "claro";
}

export function trocarTema() {
  const novo: Tema = temaAtual() === "escuro" ? "claro" : "escuro";
  document.documentElement.setAttribute("data-theme", novo);
  try {
    localStorage.setItem(CHAVE, novo);
  } catch {
    // sem localStorage, a troca vale só nesta visita
  }
}

function assinar(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observador.disconnect();
}

/** Tema em uso, para o que não segue o CSS sozinho (o editor de código). */
export function useTema(): Tema {
  return useSyncExternalStore(assinar, temaAtual, () => "claro");
}
