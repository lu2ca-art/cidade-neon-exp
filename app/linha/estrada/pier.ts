// (23/12, o dono) "Todas as localidades têm um píer (que era usado quando tinha água no
// lago e vai ser usado depois do final do jogo e no volume 2)". Aqui só os DADOS: onde
// fica cada píer (na beira da cratera, no rumo da localidade) e a geometria mesclada
// (uma malha só pra madeira de todos). O desenho é Pieres.tsx; as medidas, mapaCratera.ts.
//
// As localidades vêm das missões (portas.ts, MISSOES13): as do chão (CHAO_LUGARES) e as
// das pistas (lugares.ts, pela pose na pista). Enquanto as localidades não encostam na
// beira, o píer fica no ponto da beira mais perto do rumo delas (o lugar proposto).

import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { CHAO_LUGARES, CRATERA, beiraCratera, type LugarChao } from "../disco/historia"
import { MISSOES13 } from "../disco/portas"
import { LUGARES, type LugarId } from "../lugares"
import { poseLugar } from "./Lugares"
import type { Mundo } from "./mundo"
import { PIER } from "./mapaCratera"

type MundoPier = Mundo & { livre: (x: number, z: number, folga: number) => boolean; chaoEm: (x: number, z: number) => number }
/** um píer: a localidade, a cor dela, de onde ele sai (na terra) e o rumo (pra dentro da cratera) */
export type Pier = { id: string; cor: string; x: number; z: number; dx: number; dz: number; y: number; giro: number; livre: boolean }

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

const cache = new WeakMap<object, Pier[]>()
/** onde fica o píer de cada localidade (na beira, no rumo dela; gira até achar chão sem pista) */
export function pieresDoMundo(M: MundoPier): Pier[] {
  const ja = cache.get(M)
  if (ja) return ja
  const livreAo = (a: number) => {
    const b = beiraCratera(a)
    for (let d = -PIER.comprimento; d <= PIER.recuo; d += 8) if (!M.livre(CRATERA.x + Math.cos(a) * (b + d), CRATERA.z + Math.sin(a) * (b + d), PIER.folgaPista)) return false
    return true
  }
  // (localidades no mesmo rumo — o ginásio, a estação 6 e o terraço — não empilham píer:
  // cada um gira na beira até ficar a PIER.separa m dos que já tem)
  const postos: { x: number; z: number }[] = []
  const pontoAo = (a: number, d: number) => { const b = beiraCratera(a); return { x: CRATERA.x + Math.cos(a) * (b + d), z: CRATERA.z + Math.sin(a) * (b + d) } }
  const separado = (a: number) => { const o = pontoAo(a, PIER.recuo); return postos.every((q) => Math.hypot(q.x - o.x, q.z - o.z) >= PIER.separa) }
  const lista = localidadesDasMissoes(M).map((l) => {
    const a0 = Math.atan2(l.z - CRATERA.z, l.x - CRATERA.x)
    // primeiro o rumo dela; depois girando pros dois lados, de grau em grau
    let a = a0, achou = false
    for (let k = 0; k <= PIER.giroMax * 2; k++) {
      const t = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 180)
      if (separado(t) && livreAo(t)) { a = t; achou = true; break }
    }
    // sem chão livre perto: o primeiro rumo separado (pode ficar embaixo de pista alta)
    if (!achou) for (let k = 0; k <= 720; k++) { const t = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 360); if (separado(t)) { a = t; break } }
    const dx = -Math.cos(a), dz = -Math.sin(a) // pra dentro
    const { x, z } = pontoAo(a, PIER.recuo)
    postos.push({ x, z })
    return { id: l.id, cor: l.cor, x, z, dx, dz, y: M.chaoEm(x, z) + PIER.altura, giro: Math.atan2(dx, dz), livre: achou }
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
    const L = PIER.comprimento + PIER.recuo, W = PIER.largura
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
