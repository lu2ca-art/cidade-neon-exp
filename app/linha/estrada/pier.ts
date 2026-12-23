// (23/12, o dono) "Todas as localidades têm um píer (que era usado quando tinha água no
// lago e vai ser usado depois do final do jogo e no volume 2)". Aqui só os DADOS: onde
// fica cada píer (na beira da cratera, no rumo da localidade) e a geometria mesclada
// (uma malha só pra madeira de todos). O desenho é Pieres.tsx; as medidas, mapaCratera.ts.
//
// As localidades vêm das missões (portas.ts, MISSOES13): as do chão (CHAO_LUGARES) e as
// das pistas (lugares.ts, pela pose na pista). (23/12) Todas encostam na margem (30 m da
// beira): o píer sai da porta delas e vai reto pro centro (pieresDoMundo). A casa da D-Bee
// (no deserto) não tem píer.

import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { CHAO_LUGARES, CRATERA, beiraCratera, type LugarChao } from "../disco/historia"
import { MISSOES13 } from "../disco/portas"
import { LUGARES, type LugarId } from "../lugares"
import { poseLugar } from "./Lugares"
import type { Mundo } from "./mundo"
import { PIER } from "./mapaCratera"

type MundoPier = Mundo & {
  livre: (x: number, z: number, folga: number) => boolean
  chaoEm: (x: number, z: number) => number
  teto?: (x: number, z: number, y: number, margem?: number) => number | null
  torres?: { x: number; z: number; raio: number }[]
}
/**
 * um píer: a localidade, a cor dela, de onde ele sai (na porta dela, em terra) e o rumo
 * (pra dentro da cratera); `comp` é o comprimento todo (da porta até a ponta, sobre o
 * lago). `giro` é o rumo do desenho; `girou` (graus) quanto ele saiu do rumo lugar→centro
 * (0 = direto); `folga` (m) o vão entre o deck e a pista mais baixa por cima (null = céu aberto)
 */
export type Pier = { id: string; cor: string; x: number; z: number; dx: number; dz: number; y: number; giro: number; comp: number; girou: number; folga: number | null; livre: boolean }

/** as localidades das missões (sem repetir: o palco do deserto é de duas). (23/12, o dono)
 *  a casa da D-Bee não tem píer: ela fica no deserto, longe da beira */
export function localidadesDasMissoes(M: Mundo): { id: string; cor: string; x: number; z: number }[] {
  const out = new Map<string, { id: string; cor: string; x: number; z: number }>()
  for (const m of Object.values(MISSOES13)) {
    const { chao, lugar } = m.lugar
    if (chao === "casa") continue
    if (chao) { const l = CHAO_LUGARES[chao as LugarChao]; if (!out.has(chao)) out.set(chao, { id: chao, cor: l.cor, x: l.x, z: l.z }) }
    else if (lugar && !out.has(lugar)) { const c = poseLugar(M, LUGARES[lugar as LugarId]).centro; out.set(lugar, { id: lugar, cor: m.cor, x: c.x, z: c.z }) }
  }
  return [...out.values()]
}

const GRAU = Math.PI / 180
const cache = new WeakMap<object, Pier[]>()
/**
 * (23/12, o dono: "o píer começa na porta do próprio lugar, no rumo do lugar pro centro da
 * cratera, sem girar") Sai da porta (PIER.porta m na frente do ponto do lugar, do lado da
 * cratera; o dos lugares de pista, no chão embaixo dele) e vai reto pro centro até
 * PIER.comprimento m depois da beira. Pode passar embaixo de pista alta: só conta como
 * bloqueado se a pista mais baixa por cima do deck ficar a menos de PIER.folgaSobPista m
 * (ou se encostar numa torre). Bloqueado, gira o mínimo (de grau em grau, até PIER.giroMax)
 * em volta da porta.
 */
export function pieresDoMundo(M: MundoPier): Pier[] {
  const ja = cache.get(M)
  if (ja) return ja
  const W = PIER.largura
  const lista = localidadesDasMissoes(M).map((l) => {
    const a0 = Math.atan2(CRATERA.z - l.z, CRATERA.x - l.x) // do lugar pro centro
    // (os túneis: a "porta" é a boca do cano, lá embaixo na parede do lago; o píer deles fica
    // em cima, na beira do mesmo rumo, PIER.porta m pra fora dela)
    const ra = Math.atan2(l.z - CRATERA.z, l.x - CRATERA.x), dentro = Math.hypot(l.x - CRATERA.x, l.z - CRATERA.z) < beiraCratera(ra)
    const bb = beiraCratera(ra) + PIER.porta
    const sx = dentro ? CRATERA.x + Math.cos(ra) * bb : l.x + Math.cos(a0) * PIER.porta
    const sz = dentro ? CRATERA.z + Math.sin(ra) * bb : l.z + Math.sin(a0) * PIER.porta
    // monta o píer no rumo `a` (pra dentro): o comprimento, a altura do deck e a folga
    const tenta = (a: number) => {
      const dx = Math.cos(a), dz = Math.sin(a)
      // até a beira (no rumo do ponto, visto do centro) e mais PIER.comprimento
      let terra = 0
      for (let u = 0; u < 400; u += 1) {
        const x = sx + dx * u, z = sz + dz * u
        if (Math.hypot(x - CRATERA.x, z - CRATERA.z) <= beiraCratera(Math.atan2(z - CRATERA.z, x - CRATERA.x))) { terra = u; break }
      }
      const comp = terra + PIER.comprimento
      // o deck fica PIER.altura acima do chão mais alto da parte em terra (e da beira)
      let chaoMax = -Infinity
      for (let u = 0; u <= terra; u += 2) chaoMax = Math.max(chaoMax, M.chaoEm(sx + dx * u, sz + dz * u))
      const y = chaoMax + PIER.altura
      let folga: number | null = null, ok = true
      for (let u = 0; u <= comp; u += 2) for (const lado of [-W / 2, 0, W / 2]) {
        const x = sx + dx * u - dz * lado, z = sz + dz * u + dx * lado
        if (M.torres?.some((t) => Math.hypot(x - t.x, z - t.z) < t.raio + W)) ok = false
        // a pista mais baixa acima do chão aqui (uma pista abaixo do deck também bate nele)
        const t = M.teto?.(x, z, M.chaoEm(x, z) - 1, 1.2) ?? null
        if (t === null) continue
        const f = t - y
        if (folga === null || f < folga) folga = f
        if (f < PIER.folgaSobPista) ok = false
      }
      return { dx, dz, y, comp, folga, ok }
    }
    let k = 0, r = tenta(a0)
    for (let n = 1; !r.ok && n <= PIER.giroMax * 2; n++) {
      const kk = (n % 2 ? 1 : -1) * Math.ceil(n / 2), t = tenta(a0 + kk * GRAU)
      if (t.ok) { k = kk; r = t }
    }
    return { id: l.id, cor: l.cor, x: sx, z: sz, dx: r.dx, dz: r.dz, y: r.y, giro: Math.atan2(r.dx, r.dz), comp: r.comp, girou: k, folga: r.folga, livre: r.ok }
  })
  cache.set(M, lista)
  return lista
}

// sorteio fixo por píer (o mesmo desenho sempre)
const sorteio = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
const MADEIRA = ["#6b5236", "#5c452d", "#76603f", "#4f3b27"].map((c) => new THREE.Color(c))
const ESTACA = new THREE.Color("#3a2c1f")

/**
 * A madeira de todos os píeres numa geometria só (cor por vértice): tábuas, as duas
 * vigas, as estacas até o chão e o poste da lanterna. E as lanternas (uma por píer).
 */
export function geoPieres(M: MundoPier, pieres: Pier[]) {
  const partes: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const caixa = (cx: number, cy: number, cz: number, giro: number, sx: number, sy: number, sz: number, cor: THREE.Color) => {
    const g = new THREE.BoxGeometry(1, 1, 1)
    g.deleteAttribute("uv")
    q.setFromAxisAngle(up, giro)
    g.applyMatrix4(m.compose(p.set(cx, cy, cz), q, s.set(sx, sy, sz)))
    const n = g.getAttribute("position").count, cores = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) cores.set([cor.r, cor.g, cor.b], i * 3)
    g.setAttribute("color", new THREE.BufferAttribute(cores, 3))
    partes.push(g)
  }
  const luz: number[] = [], luzCor: number[] = []
  const c = new THREE.Color()
  pieres.forEach((P, k) => {
    const r = sorteio(1000 + k * 7919)
    const L = P.comp, W = PIER.largura
    const em = (u: number, l: number) => ({ x: P.x + P.dx * u + P.dz * l, z: P.z + P.dz * u - P.dx * l }) // u: pra dentro; l: de lado
    // as tábuas (atravessadas), umas faltando, cada uma num tom
    const passo = PIER.tabua + PIER.fresta
    for (let u = passo / 2; u < L; u += passo) {
      if (r() < PIER.faltando) continue
      const o = em(u, (r() - 0.5) * 0.15)
      caixa(o.x, P.y, o.z, P.giro + (r() - 0.5) * 0.03, W, 0.09, PIER.tabua, MADEIRA[Math.floor(r() * MADEIRA.length)])
    }
    // as duas vigas por baixo, no comprimento
    for (const l of [-W * 0.36, W * 0.36]) { const o = em(L / 2, l); caixa(o.x, P.y - 0.2, o.z, P.giro, 0.22, 0.3, L, ESTACA) }
    // as estacas, aos pares, do deck até o chão (o fundo seco do lago)
    for (let u = 1; u < L; u += PIER.passoEstaca) for (const l of [-W / 2 + 0.1, W / 2 - 0.1]) {
      const o = em(u, l), base = M.chaoEm(o.x, o.z) - 0.6, topo = P.y + 0.35
      caixa(o.x, (base + topo) / 2, o.z, P.giro + r() * 0.4, PIER.estaca, topo - base, PIER.estaca, ESTACA)
    }
    // o poste da lanterna na ponta
    const ponta = em(L - 0.6, W / 2 - 0.25)
    caixa(ponta.x, P.y + PIER.lanterna.altura / 2, ponta.z, P.giro, 0.14, PIER.lanterna.altura, 0.14, ESTACA)
    luz.push(ponta.x, P.y + PIER.lanterna.altura + 0.2, ponta.z)
    c.set(P.cor)
    luzCor.push(c.r, c.g, c.b)
  })
  const madeira = mergeGeometries(partes, false)
  partes.forEach((g) => g.dispose())
  const lanternas = new THREE.BufferGeometry()
  lanternas.setAttribute("position", new THREE.Float32BufferAttribute(luz, 3))
  lanternas.setAttribute("color", new THREE.Float32BufferAttribute(luzCor, 3))
  return { madeira, lanternas }
}
