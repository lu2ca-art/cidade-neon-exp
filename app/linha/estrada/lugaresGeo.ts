// A GEOMETRIA DOS LUGARES DA CIDADE (lugares-cidade.glb), MONTADA AOS POUCOS (27/12, desempenho).
// Antes era um useMemo do LugaresGlb (Lugares.tsx): copiar em Float32 cada malha de cada lugar e
// juntar tudo num render só dava ~50 ms de thread principal no meio da corrida (M1, sonda rota.mjs,
// via 81, Ojalá). Agora é um GERADOR: a mesma conta, na mesma ordem, com uma pausa (yield) a cada
// malha copiada e entre os lotes das junções. Quem conduz (Lugares.tsx) roda uns milissegundos por
// quadro. A prova de que sai idêntica à de antes: scripts/lugares-igual.ts.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import type { Lugar, LugarId } from "../lugares"

export type Tipo = "palco" | "estacao" | "terraco" | "casa-drew" | "balada" | "casa-ella"
export const TIPO: Partial<Record<LugarId, Tipo>> = {
  "palco-swav": "palco", "palco-rollercoaster": "palco", "palco-copo": "palco", "palco-nectar": "palco",
  plataforma: "estacao", topo: "terraco", "casa-drewboy": "casa-drew", balada: "balada", "casa-shows": "balada", escondido: "casa-ella",
}

// copia a malha do glb (quantizada pelo meshopt) em Float32 e leva pro mundo
export function emFloat(g: THREE.BufferGeometry, m: THREE.Matrix4, cor?: THREE.Color, mistura = 1) {
  const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color
  const n = pos.count
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    P[i * 3] = pos.getX(i); P[i * 3 + 1] = pos.getY(i); P[i * 3 + 2] = pos.getZ(i)
    if (nor) { N[i * 3] = nor.getX(i); N[i * 3 + 1] = nor.getY(i); N[i * 3 + 2] = nor.getZ(i) }
    const r = col ? col.getX(i) : 1, gg = col ? col.getY(i) : 1, b = col ? col.getZ(i) : 1
    if (cor) {
      C[i * 3] = r + (cor.r - r) * mistura; C[i * 3 + 1] = gg + (cor.g - gg) * mistura; C[i * 3 + 2] = b + (cor.b - b) * mistura
    } else { C[i * 3] = r; C[i * 3 + 1] = gg; C[i * 3 + 2] = b }
  }
  const o = new THREE.BufferGeometry()
  o.setAttribute("position", new THREE.BufferAttribute(P, 3))
  o.setAttribute("normal", new THREE.BufferAttribute(N, 3))
  o.setAttribute("color", new THREE.BufferAttribute(C, 3))
  o.setIndex(g.index ? Array.from(g.index.array as ArrayLike<number>) : Array.from({ length: n }, (_, i) => i))
  o.applyMatrix4(m)
  if (!nor) o.computeVertexNormals()
  return o
}

/** o que o lugar precisa pra ser montado: a pose (Lugares.tsx, PoseLugar) só pelos campos usados */
export type PoseGeo = { l: Pick<Lugar, "id" | "segredo" | "lado" | "cor">; p: { rumo: number; centro: { x: number; z: number }; chao: number } }
export type GeoLugares = { solido: THREE.BufferGeometry | null; brilho: THREE.BufferGeometry | null; vidro: THREE.BufferGeometry | null; planta: THREE.BufferGeometry | null }

// a junção em lotes, na mesma ordem (juntar os lotes juntados dá o mesmo que juntar tudo de uma vez:
// os índices de cada lote andam pelo número de vértices dos de antes, como na junção inteira)
const LOTE = 24
function* juntar(gs: THREE.BufferGeometry[]): Generator<void, THREE.BufferGeometry | null> {
  if (!gs.length) return null
  const partes: THREE.BufferGeometry[] = []
  for (let i = 0; i < gs.length; i += LOTE) {
    const lote = gs.slice(i, i + LOTE)
    const r = mergeGeometries(lote, false)
    if (!r) throw new Error("lugares-cidade.glb: não deu pra juntar")
    for (const g of lote) g.dispose()
    partes.push(r)
    yield
  }
  if (partes.length === 1) return partes[0]
  const r = mergeGeometries(partes, false)
  if (!r) throw new Error("lugares-cidade.glb: não deu pra juntar")
  for (const g of partes) g.dispose()
  return r
}

/** os lugares com modelo, com uma pausa a cada malha copiada */
export function* montarLugares(nodes: Record<string, THREE.Object3D>, poses: readonly PoseGeo[]): Generator<void, GeoLugares> {
  const solido: THREE.BufferGeometry[] = [], brilho: THREE.BufferGeometry[] = [], vidro: THREE.BufferGeometry[] = [], planta: THREE.BufferGeometry[] = []
  const inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), estica = new THREE.Matrix4()
  for (const { l, p } of poses) {
    const tipo = l.segredo ? undefined : TIPO[l.id]
    if (!tipo) continue
    const no = nodes[tipo]
    if (!no) throw new Error(`lugares-cidade.glb sem o nó ${tipo}`)
    const base = new THREE.Matrix4().makeRotationY(p.rumo + (l.lado > 0 ? Math.PI / 2 : -Math.PI / 2)).setPosition(p.centro.x, p.chao, p.centro.z)
    estica.makeScale(1, Math.max(0.5, p.chao + 12), 1) // o pé: da pista até a água (-12)
    const cor = new THREE.Color(l.cor)
    no.updateWorldMatrix(true, true)
    inv.copy(no.matrixWorld).invert()
    // (o traverse do three não pausa: as malhas são listadas antes, na mesma ordem dele)
    const malhas: THREE.Mesh[] = []
    no.traverse((o) => { if ((o as THREE.Mesh).isMesh) malhas.push(o as THREE.Mesh) })
    for (const m of malhas) {
      const g = m.name.slice(m.name.lastIndexOf("_") + 1)
      rel.multiplyMatrices(inv, m.matrixWorld)
      const mm = base.clone()
      if (g === "pe" || g === "pen") mm.multiply(estica)
      mm.multiply(rel)
      if (g === "solido" || g === "pe") solido.push(emFloat(m.geometry, mm))
      else if (g === "neon" || g === "pen") brilho.push(emFloat(m.geometry, mm, cor))
      else if (g === "vidro") vidro.push(emFloat(m.geometry, mm, cor, 0.45))
      else if (g === "planta") planta.push(emFloat(m.geometry, mm))
      else brilho.push(emFloat(m.geometry, mm))
      yield
    }
  }
  const s = yield* juntar(solido)
  const b = yield* juntar(brilho)
  const v = yield* juntar(vidro)
  const pl = yield* juntar(planta)
  return { solido: s, brilho: b, vidro: v, planta: pl }
}
