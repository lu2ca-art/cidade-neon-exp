/**
 * AudioBridge — comunicação entre iframe (player UI) e janela pai (motor de áudio).
 * O iframe envia comandos; o pai executa e devolve estado.
 */

import type { Tier } from "@/lib/radio-tiers"

// Silencia o rádio do carro (painel de /drive) enquanto um teste com áudio
// próprio está aberto dentro do celular (GUITAR DRIVER, B4TIDA, //LOOP) — a
// sintonia continua tocando normalmente em qualquer outro app do celular
// (SINT0NIA, N3XO, FREQ etc.), só esses 3 têm som que realmente colide.
export type CarRadioControl = { type: "CAR_RADIO_MUTE" } | { type: "CAR_RADIO_UNMUTE" }

export function sendCarRadioMute(muted: boolean) {
  if (typeof window === "undefined") return
  if (window.self === window.top) return // não está dentro de um iframe
  const msg: CarRadioControl = { type: muted ? "CAR_RADIO_MUTE" : "CAR_RADIO_UNMUTE" }
  window.parent.postMessage(msg, "*")
}

// Pede pro /drive minimizar o console (fechar o painel maximizado) — usado
// ao voltar de uma missão completa, pra a pessoa cair de volta na cena do
// carro (e no diálogo de nova frequência) em vez de ficar presa no console
export type MinimizeConsole = { type: "MINIMIZE_CONSOLE" }

export function sendMinimizeConsole() {
  if (typeof window === "undefined") return
  if (window.self === window.top) return
  const msg: MinimizeConsole = { type: "MINIMIZE_CONSOLE" }
  window.parent.postMessage(msg, "*")
}

// Escolher, dentro do SINT0NIA (favoritos), qual das frequências já
// sintonizadas o rádio do painel deve tocar — o seletor de estação não fica
// mais solto no painel do carro, só dentro do próprio app de sintonia
export type SelectRadioTier = { type: "SELECT_RADIO_TIER"; tier: Tier }

export function sendSelectRadioTier(tier: Tier) {
  if (typeof window === "undefined") return
  if (window.self === window.top) return
  const msg: SelectRadioTier = { type: "SELECT_RADIO_TIER", tier }
  window.parent.postMessage(msg, "*")
}

// Estado do rádio do carro (o pai) ecoado pro celular (iframe) — o SINT0NIA
// usa isso pra mostrar um "tocando agora" sincronizado de verdade com o que
// está no ar no painel, na cor da frequência atual, em vez de ter seu
// próprio player desconectado.
export type CarRadioState = {
  type: "CAR_RADIO_STATE"
  tier: Tier
  label: string
  color: string
  title: string
  elapsedMs: number
  durationMs: number
  playing: boolean
}
