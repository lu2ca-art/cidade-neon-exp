// OS 101 PRÉDIOS DO SUBÚRBIO NO DESERTO (21/12, o deserto solitário, corrigido: "só espalhar mais
// pelo mapa, distribuído por igual"). O bloco (suburbio.glb) ficava no ar, em cima do lago seco;
// agora cada prédio do bloco mora num ponto da grade do deserto (desertoSolitario.ts), virado pra
// qualquer lado, assentado no chão. Com colisão no formato dos prédios (Campo.tsx, COL_PASSO) e o
// topo do campo abaixo do chão: bate igual aos da cidade, sem a cerca à vista. Só as contas.

import { pontosDoTipo, semente } from "./desertoSolitario"
import { PREDIOS_SUBURBIO } from "./prediosSuburbioDados"

export type PredioPosto = { n: number; x: number; y: number; z: number; giro: number; hx: number; hy: number; hz: number }
type MundoMin = { livre: (x: number, z: number, folga: number) => boolean; chao: (x: number, z: number) => number }

const ENTERRA = 0.4
const cache = new WeakMap<object, { postos: PredioPosto[]; colisores: number[] }>()
export function prediosNoDeserto(M: MundoMin): { postos: PredioPosto[]; colisores: number[] } {
  const ja = cache.get(M)
  if (ja) return ja
  const rnd = semente(0x101), postos: PredioPosto[] = [], colisores: number[] = []
  for (const pt of pontosDoTipo(M, "predio")) {
    const n = pt.i % PREDIOS_SUBURBIO.length, [hx, hy, hz] = PREDIOS_SUBURBIO[n], giro = rnd() * Math.PI * 2
    const s = Math.sin(giro), c = Math.cos(giro), x = pt.x, z = pt.z
    // o chão mais baixo do pé (as dunas inclinam), um pouco enterrado
    let y = Infinity
    for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const lx = a * hx, lz = b * hz; y = Math.min(y, M.chao(x + lx * c + lz * s, z - lx * s + lz * c)) }
    y -= ENTERRA
    postos.push({ n, x, y, z, giro, hx, hy, hz })
    colisores.push(x, z, s, c, hx, hz, y + 2 * hy, y, y - 100)
  }
  const r = { postos, colisores }
  cache.set(M, r)
  return r
}
