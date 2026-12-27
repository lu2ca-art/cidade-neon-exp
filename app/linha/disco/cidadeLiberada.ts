// A CIDADE LIBERADA (episodios.md, ep. 8 "Rollercoaster", 23/12, palavras do dono):
// "Depois disso a galera toma conta das ruas lá em cima também. A fase 8 tira todos
// os carros mortos e deixa só a galera dos túneis, dos rachas, das motos, dos patins,
// do skate e da BMX. A cidade vira um parque de andar e escutar música: sem lixo, sem
// robôs, sem anúncios." E os telões das avenidas (23/12, 23:00) "viram coisas insanas
// e maravilhosas simulando natureza, avisos importantes".
//
// Tudo sai da história do save, numa função pura: `cidadeLiberada(h)`. Quem lê é a
// Corrida.tsx, que com ela DESMONTA coisas (o trânsito, os robôs, as placas do Núcleo)
// e troca a fita dos telões. Nada novo por quadro; a cidade liberada desenha MENOS.
// Só as contas e os textos (sem three, sem React).

import { EPISODIOS, episodioFeito } from "./episodios"
import type { HistoriaDisco } from "./historia"

/** o episódio que libera a cidade (a música "rollercoaster"; a ordem da tabela pode mudar, a chave não) */
const EP_LIBERA = "rollercoaster"

/** a cidade já virou parque? O ep. 8 feito e, com a ordem livre (24/12), também os outros antes da
 *  CHUVA: na fila antiga ele era sempre o último deles. Sem isso, quem começasse pela Rollercoaster
 *  esvaziava a cidade na primeira missão (sem trânsito, sem os 200 carros, sem os robôs) */
export function cidadeLiberada(h: HistoriaDisco | null | undefined): boolean {
  if (!h) return false
  const ep = EPISODIOS.find((e) => e.id === EP_LIBERA)
  return !!ep && EPISODIOS.every((e) => e.etapa > ep.etapa || episodioFeito(h, e))
}

// ── os telões das avenidas na cidade liberada ──
/** as naturezas que o telão simula (o desenho é de Outdoors.tsx, num canvas, feito uma vez) */
export const NATUREZAS = ["ceu", "folhas", "agua", "aurora"] as const
export type Natureza = (typeof NATUREZAS)[number]

/** os avisos importantes da cidade. RASCUNHO do Claude (24/12): o dono reescreve aqui */
export const AVISOS_DA_CIDADE: string[] = [
  "a rua é de quem anda",
  "beba água",
  "hoje tem show nos túneis",
  "olhe pro céu",
  "devagar: gente de patins",
  "escute a música bem alto",
  "a cidade é um parque",
  "respire",
]

/** o que o telão número `k` das avenidas mostra na cidade liberada */
export const telaoLiberado = (k: number): { natureza: Natureza; aviso: string } => ({
  natureza: NATUREZAS[k % NATUREZAS.length],
  aviso: AVISOS_DA_CIDADE[k % AVISOS_DA_CIDADE.length],
})
