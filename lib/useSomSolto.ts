"use client"

// (23/12, o dono: "o jogo só anda com som") o React lê se o som já está solto
// (lib/mesa.ts: somSolto/ouvirSomSolto). Sem custo por quadro: só muda quando o
// AudioContext troca de estado ou o jogador toca na tela.

import { useSyncExternalStore } from "react"
import { ouvirSomSolto, somSolto } from "./mesa"

export function useSomSolto(): boolean {
  return useSyncExternalStore(ouvirSomSolto, somSolto, () => true)
}
