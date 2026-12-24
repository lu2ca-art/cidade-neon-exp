// OS 200 CARROS (episodios.md, ep. 8, 23/12): "A cidade passa a ter 200 carros no
// total. Ainda são um empecilho. Cada carro que a pessoa derruba sai de vez e o
// número vai descendo até zero; no fim do jogo não sobra nenhum, só a Kombi e os
// carros de corrida. No hyperlapse na pista a colisão fica desligada, então ali
// não conta."
// O trânsito (Corrida.tsx, `trafego`) nasce com os 200; o save guarda quantos
// sobraram (h.carros). Zerou: por ora só fica registrado (h.carrosZerados); o que
// acontece depois é decisão do dono. Só as contas (sem three, sem React).

import type { HistoriaDisco } from "./historia"

export const CARROS_CIDADE = 200

// quantos sobraram neste save (sem o campo: todos)
export function carrosSobrando(h: HistoriaDisco | null | undefined): number {
  const n = h?.carros
  return typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(CARROS_CIDADE, Math.round(n))) : CARROS_CIDADE
}

// a conta só corre na história (o mapa-disco com a fase já na cidade); no buraco de
// minhoca e na casinha não tem trânsito
export function contaCarros(h: HistoriaDisco | null | undefined): boolean {
  return !!h && h.fase !== "minhoca" && h.fase !== "casa"
}

// a Kombi derrubou um: sai da conta (nunca abaixo de zero); no zero, fica marcado
export function derrubarCarro(h: HistoriaDisco): HistoriaDisco {
  const n = Math.max(0, carrosSobrando(h) - 1)
  return n === 0 ? { ...h, carros: 0, carrosZerados: true } : { ...h, carros: n }
}
