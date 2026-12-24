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

// quem é caçado em cada missão é quem PEDE a missão (MISSOES13[id].quem). (23/12, o dono) o crime
// sai do lugar e da campanha da música; e pro Raztro todo crime é barulho (bíblia §18: música, dança,
// carro veloz, até agradar os olhos, porque quem se alegra faz barulho). SUGESTÃO do Claude.
const CRIMES: Partial<Record<MissaoId, { crime: string; rascunho: boolean }>> = {
  // ep. 2 · a oficina dos vícios (DopaminA: prazer instantâneo)
  oficina: { crime: "manter acesa uma casa de vícios barulhenta e montar motor com o lixo que devia ir pro espaço", rascunho: true },
  // ep. 3 · o ginásio (Copo Americano: o quarto vazio, a ressaca)
  quadra: { crime: "quicar bola de madrugada e samplear o barulho do mundo pra espantar a ressaca", rascunho: true },
  // ep. 4 · os rachas e a loja de discos (Ojalá: amor de carnaval)
  mubarak: { crime: "cantar amor em espanhol nos rachas, alto feito carnaval", rascunho: true },
  // ep. 5 · a feira (Swav: a massificação do eu)
  tony: { crime: "gritar preço na feira e vender um sabor que não é igual pra todo mundo", rascunho: true },
  // ep. 6 · a casa do Drew (Sexta-Feira: aceita e dança)
  drew: { crime: "pintar cor nos muros e dançar sozinho na sexta", rascunho: true },
  // ep. 7 · a galeria (Sabe Ontem?: o escuro, a persistência)
  ella: { crime: "mostrar quadro que alegra os olhos. e quem se alegra faz barulho", rascunho: true },
  // ep. 8 · os túneis (Rollercoaster: a vida em ciclo)
  nizzy: { crime: "dar 100 voltas nos túneis no flow, roncando motor", rascunho: true },
  // livre · o ex-policial
  xeriff: { crime: "largar a farda da patrulha do silêncio e sintonizar a rádio proibida", rascunho: true },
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
