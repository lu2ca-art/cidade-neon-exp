// O JORNAL DA CIDADE NAS PLACAS (23/12, o dono: "a feira dos bandidos vira um jornal
// da cidade, anunciando nas placas, e no mapa mostra esse widget"). O SUBURBANDAS
// (o mesmo jornal do fim do show, Jornal.tsx) passa a correr nos telões das vias
// rápidas: os procurados de agora (as missões na feira e a que está aberta), o crime
// e a recompensa por entregar (ENTREGA_CFG). Função pura, sem three.js.
//
// Os crimes do LU2CA e da D-Bee são do dono (dossiês da Mesa, ep. 0 e 1). Os outros
// são RASCUNHO meu (23/12): o dono reescreve aqui.

import { ENTREGA_CFG } from "./entrega"
import type { HistoriaDisco } from "./historia"
import { MISSOES13, disponiveis, feita13, normalizarMissao, type MissaoId } from "./portas"

export interface Procurado { id: MissaoId | "lu2ca-guia"; nome: string; crime: string; recompensa: string; cor: string; rascunho: boolean }

// quem é caçado em cada missão é quem PEDE a missão (MISSOES13[id].quem)
const CRIMES: Partial<Record<MissaoId, { crime: string; rascunho: boolean }>> = {
  oficina: { crime: "manter aberto um lugar onde ainda tem gente se encontrando de verdade", rascunho: true },
  quadra: { crime: "jogar bola na quadra sem nenhuma tela olhando", rascunho: true },
  mubarak: { crime: "cantar num bairro sem sinal, pra quem quisesse ouvir", rascunho: true },
  tony: { crime: "vender comida plantada na terra", rascunho: true },
  drew: { crime: "pintar parede sem pedir pra máquina", rascunho: true },
  ella: { crime: "lembrar do ontem em voz alta", rascunho: true },
  nizzy: { crime: "dar volta na pista só pelo prazer do flow", rascunho: true },
  xeriff: { crime: "largar a farda e sintonizar a rádio proibida", rascunho: true },
}
// (do dono, dossiê ep. 1) a guia: não pode ser entregue, mas o cartaz corre a cidade
const LU2CA: Procurado = { id: "lu2ca-guia", nome: "LU2CA", crime: "cantar pelo deserto e pelos túneis, apostar corrida na cidade, fugir da patrulha do silêncio", recompensa: "1.000 a 10.000 Água$", cor: "#e0ff4f", rascunho: false }

const fmt = (n: number) => n.toLocaleString("pt-BR")

/** os procurados de agora: a missão aberta primeiro, depois as da feira; o LU2CA sempre no fim */
export function procuradosDe(h: HistoriaDisco | null | undefined): Procurado[] {
  if (!h || h.fase !== "carreira") return []
  const ativa = normalizarMissao(h.missao)
  const ids = [...(ativa && !feita13(h, ativa) ? [ativa] : []), ...disponiveis(h).filter((id) => id !== ativa)]
  const l: Procurado[] = []
  for (const id of ids) {
    const c = CRIMES[id], agua = ENTREGA_CFG.agua[id]
    if (!c || !agua) continue
    l.push({ id, nome: MISSOES13[id].quem, crime: c.crime, recompensa: `${fmt(agua)} Água$`, cor: MISSOES13[id].cor, rascunho: c.rascunho })
  }
  return [...l, LU2CA]
}

/** a fita do telão: uma manchete por procurado */
export function manchetesDoJornal(h: HistoriaDisco | null | undefined): string[] {
  return procuradosDe(h).map((p) => `suburbandas · procurado: ${p.nome} · crime: ${p.crime} · recompensa ${p.recompensa}`)
}
