// AS CASAS DO ANEL (19/11, o dono: "aquele mapa flutuante é o do jogo"). O subúrbio é o anel
// na beira da cratera (historia.ts, CRATERA): no mapa ilustrado ele é cheio de casinhas
// baixas; aqui também. Caixas simples (uma malha só, CasasAnel.tsx), com colisão no mesmo
// formato dos prédios e das ruínas (Campo.tsx). Fora de: pista e torre (M.livre: nada embaixo
// do asfalto), lugares do chão, rua da corrida, o bairro antigo (os 101 prédios e as ruínas).
// Só as contas (sem three): a posição é sorteada com semente fixa, igual em toda máquina.

// (21/12, o dono: "os prédios do subúrbio, que hoje estão bem juntos entre si, fossem bem mais
// espalhados pelo mapa, no deserto mesmo") O ANEL SAIU: das ~1300 casinhas sobram uns poucos
// barracos, cada um sozinho no deserto (o ponto vem de desertoSolitario.ts, o mesmo sorteio das
// ruínas: a distância mínima vale entre todas as construções). O nome do arquivo ficou.
import { pontosDoDeserto, semente } from "./desertoSolitario"

export const CASAS_ANEL_CFG = {
  // o tamanho de um barraco (m): largura, fundo e altura, de mín. a mín. + faixa
  larg: [8, 10], fundo: [6, 8], alto: [3.5, 5],
}

export type CasaAnel = { x: number; y: number; z: number; w: number; d: number; h: number; giro: number; cor: number }
type MundoMin = { livre: (x: number, z: number, folga: number) => boolean; chao: (x: number, z: number) => number }

export const CORES_CASAS = ["#7d6a58", "#4f7c86", "#8c5638", "#5b6e8f", "#9a8a70", "#6a4a5a"]

const cache = new WeakMap<object, { casas: CasaAnel[]; colisores: number[] }>()
export function casasDoAnel(M: MundoMin, evitar: number[] = []): { casas: CasaAnel[]; colisores: number[] } {
  const ja = cache.get(M)
  if (ja) return ja
  // (evitar: as ruínas; agora o sorteio único já deixa a distância mínima entre todas)
  void evitar
  const C = CASAS_ANEL_CFG, r = semente(5), casas: CasaAnel[] = [], colisores: number[] = []
  for (const pt of pontosDoDeserto(M)) {
    if (pt.tipo !== "barraco") continue
    const x = pt.x, z = pt.z
    const w = C.larg[0] + r() * C.larg[1], fd = C.fundo[0] + r() * C.fundo[1], h = C.alto[0] + r() * C.alto[1], giro = r() * Math.PI * 2, cor = Math.floor(r() * CORES_CASAS.length)
    // assenta no chão mais baixo do pé (as dunas inclinam), um pouco enterrada
    const s = Math.sin(giro), c = Math.cos(giro)
    let y = Infinity
    for (const [p, q] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const lx = (p * w) / 2, lz = (q * fd) / 2; y = Math.min(y, M.chao(x + lx * c + lz * s, z - lx * s + lz * c)) }
    y -= 0.4
    casas.push({ x, y, z, w, d: fd, h, giro, cor })
    // o colisor: centro, rumo (tx, tz), meias medidas, topo, chão e o campo de força bem abaixo do chão
    colisores.push(x, z, s, c, w / 2, fd / 2, y + h, y, y - 100)
  }
  const out = { casas, colisores }
  cache.set(M, out)
  return out
}
