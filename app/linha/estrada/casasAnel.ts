// AS CASAS DO ANEL (19/11, o dono: "aquele mapa flutuante é o do jogo"). O subúrbio é o anel
// na beira da cratera (historia.ts, CRATERA): no mapa ilustrado ele é cheio de casinhas
// baixas; aqui também. Caixas simples (uma malha só, CasasAnel.tsx), com colisão no mesmo
// formato dos prédios e das ruínas (Campo.tsx). Fora de: pista e torre (M.livre: nada embaixo
// do asfalto), lugares do chão, rua da corrida, o bairro antigo (os 101 prédios e as ruínas).
// Só as contas (sem three): a posição é sorteada com semente fixa, igual em toda máquina.

// (21/12, o deserto solitário, corrigido pelo dono: "não precisava tirar as casas [...] só espalhar
// mais pelo mapa, distribuído por igual") as ~1300 casinhas voltam, do mesmo tamanho de antes,
// mas cada uma num ponto da grade do deserto (desertoSolitario.ts), espalhadas pela ilha inteira:
// sem anel. O nome do arquivo ficou.
import { pontosDoTipo, semente } from "./desertoSolitario"

export const CASAS_ANEL_CFG = {
  // o tamanho de uma casinha (m): largura, fundo e altura, de mín. a mín. + faixa (os de antes)
  larg: [8, 14], fundo: [6, 10], alto: [4, 9],
}

export type CasaAnel = { x: number; y: number; z: number; w: number; d: number; h: number; giro: number; cor: number }
type MundoMin = { livre: (x: number, z: number, folga: number) => boolean; chao: (x: number, z: number) => number }

export const CORES_CASAS = ["#7d6a58", "#4f7c86", "#8c5638", "#5b6e8f", "#9a8a70", "#6a4a5a"]

const cache = new WeakMap<object, { casas: CasaAnel[]; colisores: number[] }>()
export function casasDoAnel(M: MundoMin, evitar: number[] = []): { casas: CasaAnel[]; colisores: number[] } {
  const ja = cache.get(M)
  if (ja) return ja
  // (evitar: as ruínas; a grade do deserto já deixa cada coisa na sua célula)
  void evitar
  const C = CASAS_ANEL_CFG, r = semente(5), casas: CasaAnel[] = [], colisores: number[] = []
  for (const pt of pontosDoTipo(M, "casa")) {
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
