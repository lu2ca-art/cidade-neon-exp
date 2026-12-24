// O GRIND (24/12, o dono: "vamos transformar esse jogo num playground de física. Adicione
// física nos grinds do metrô. Faça as hastes de toda a cidade serem tipo uma curva, pra que
// também tenham física e sirvam de grind"). Só as contas (sem three, sem React): os trilhos
// (a viga da Linha 9 e as hastes curvas embaixo das pistas), o encaixe e o passo da física.
// Quem liga isso na Kombi/patins é o Corrida.tsx; quem prova é scripts/grind-conferir.ts.

import { G_KOMBI } from "./atropelo"
import { linha9De } from "./trilho9"
import type { MundoDisco } from "./mundoDisco"
import type { Via } from "./mundo"
import { PASSO_PILAR_M, SEM_PILAR_TORRE_M } from "./mapaCratera"
import { CRATERA } from "../disco/historia"

/** Tudo que se ajusta no grind (m, s, m/s, m/s²). */
export const GRIND = {
  raio: 2.4, // m: de lado, até onde o trilho puxa a Kombi (normal)
  raioHyper: 6, // m: no hyperlapse o ímã alcança mais longe
  tolY: 1.6, // m: a Kombi (a base) até esta altura do topo do trilho ainda encaixa
  // (24/12, skate 3) só encaixa vindo DE CIMA: a base no máximo isto abaixo do topo (antes 1,6,
  // e a Kombi passando por baixo da viga era puxada pra cima dela)
  tolAbaixo: 0.5,
  cosEncaixe: 0.55, // o rumo e o trilho têm que estar a menos de ~57° (os dois sentidos valem)
  // (24/12, skate 3: o grind sai do ângulo de chegada) até ~25° é o 50-50 (reto, liso); de
  // 25° a 57° é o crooked (torto: raspa mais e balança mais)
  cos5050: 0.9,
  atritoTorto: 2.2, // m/s²: o atrito do crooked (o 50-50 é `atrito`)
  // a velocidade que entra: v × (guardaBase + (1 − guardaBase) × cos do ângulo). Reto guarda
  // tudo; a 57° guarda 82% (antes: o maior entre a projeção e 85%)
  guardaBase: 0.6,
  // (24/12, skate 3: "se balançar, empurra a alavanca contra o lado que pende") o equilíbrio:
  // um pêndulo invertido (pende sozinho e cresce), as setas empurram de volta. Chegou em 1,
  // cai do trilho pro lado. Sem tocar em nada, cai em ~3 s; no hyperlapse não tem
  equilibrio: {
    instab: 2.2, // 1/s²: o quanto o desequilíbrio se alimenta (pêndulo invertido)
    corrige: 4, // 1/s²: a seta (esquerda/direita) empurrando de volta
    amort: 1.4, // 1/s: o amortecimento (sem isso a seta faz ele chicotear)
    chute: 0.06, // o desequilíbrio da entrada (50-50); + chuteTorto × (1 − cos) no crooked
    chuteTorto: 0.3,
    tortoInstab: 1.5, // × instab no crooked
    saidaLado: 4, // m/s pro lado ao cair do trilho
  },
  vMin: 4, // m/s: mais devagar que isso não encaixa (parada encostada não vira grind)
  gravidade: G_KOMBI, // m/s²: a mesma da Kombi; na descida acelera, na subida freia
  atrito: 0.5, // m/s²: o atrito do trilho (conserva quase tudo)
  arrasto: 0.0003, // 1/m: o ar (v² × isto); quase nada
  atritoHyper: 0, // no hyperlapse o trilho não freia (o sonho)
  freio: 14, // m/s² segurando o freio no trilho
  puloSaida: 9, // m/s pra cima ao pular do trilho
  puloLado: 4, // (skate 3) m/s pro lado se pular segurando uma seta (sai do trilho pra onde quer)
  esperaSaida: 0.45, // s: depois de sair, o mesmo trilho não puxa de volta
  faiscaCada: 0.04, // s entre as faíscas
  pistaMargem: 14, // m: saindo pela ponta de cima da haste, procura a pista até aqui de lado
  // as hastes curvas (embaixo das pistas, no lugar dos pilares retos)
  haste: {
    alonga: 1.6, // o pé fica à frente na pista: alonga × altura (m)
    fora: 1.4, // m além da borda do asfalto
    raioPe: 0.045, // × altura: a grossura no pé (raiz)
    raioTopo: 0.018, // × altura: a grossura no topo
    passo: 2, // m entre as amostras do trilho
    acima: 0.25, // m: o topo do trilho acima do asfalto, na ponta
    alturaMin: 6, // m: pista mais baixa que isto não ganha haste
  },
  hyperVolante: 0.6, // no hyperlapse o volante volta, mais fraco (pro drift)
  hyperLateral: 9, // m/s: no hyperlapse a Kombi anda de lado no máximo isto (drift sem voar da pista)
}

/** O desenho instanciado da haste: lados do tubo e anéis ao longo (triângulos = 2 × anel × ao). */
export const HASTE_GEO = { anel: 6, ao: 12 }

export type TipoTrilho = "metro" | "haste"
/** Um trilho: amostras uniformes do TOPO (onde a Kombi encosta). */
export interface Trilho {
  tipo: TipoTrilho
  px: Float32Array; py: Float32Array; pz: Float32Array
  n: number; L: number; passo: number; laco: boolean
}
/** Uma haste: a base de desenho (pro instanciado) e o trilho dela. */
export interface Haste {
  x: number; y: number; z: number // o topo (a ponta na pista)
  rumo: number // pra onde o pé vai (o rumo da pista)
  h: number // altura do pé até a ponta
  trilho: number // índice em `trilhos`
}

export interface Trilhos {
  lista: Trilho[]
  hastes: Haste[]
  grade: Map<number, number[]> // célula → [trilho, segmento, ...]
  cel: number
}

/** O desenho da haste, em unidades da altura: t de 0 (pé) a 1 (ponta). x = de lado, y = cima, z = pra frente (o rumo). */
export function formaHaste(t: number, o: { x: number; y: number; z: number; r: number }) {
  const H = GRIND.haste
  const s = t * t * (3 - 2 * t) // sai deitada do chão e chega deitada na pista: um "S" de raiz
  o.x = 0.03 * Math.sin(t * Math.PI) // um leve torcido de tentáculo
  o.y = s - 1 // a ponta em 0, o pé em -1
  o.z = H.alonga * (1 - t)
  o.r = H.raioPe + (H.raioTopo - H.raioPe) * t
  return o
}

const chave = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096)

function reamostrar(xs: number[], ys: number[], zs: number[], passo: number, laco: boolean, tipo: TipoTrilho): Trilho {
  const N = xs.length, M = laco ? N : N - 1
  const acc = new Float64Array(M + 1)
  for (let i = 0; i < M; i++) { const q = (i + 1) % N; acc[i + 1] = acc[i] + Math.hypot(xs[q] - xs[i], ys[q] - ys[i], zs[q] - zs[i]) }
  const L = acc[M], n = Math.max(2, Math.ceil(L / passo)), p = L / n, cnt = laco ? n : n + 1
  const px = new Float32Array(cnt), py = new Float32Array(cnt), pz = new Float32Array(cnt)
  for (let k = 0, i = 0; k < cnt; k++) {
    const s = Math.min(L, k * p)
    while (i < M - 1 && acc[i + 1] < s) i++
    const q = (i + 1) % N, f = (s - acc[i]) / Math.max(1e-6, acc[i + 1] - acc[i])
    px[k] = xs[i] + (xs[q] - xs[i]) * f; py[k] = ys[i] + (ys[q] - ys[i]) * f; pz[k] = zs[i] + (zs[q] - zs[i]) * f
  }
  return { tipo, px, py, pz, n: cnt, L, passo: p, laco }
}

/** Os pontos das hastes (os antigos pilares, a cada PASSO_PILAR_M, longe da torre central). */
export function pontosDasHastes(M: MundoDisco) {
  const H = GRIND.haste, out: { x: number; y: number; z: number; rumo: number; pe: number }[] = []
  const passo = Math.max(1, Math.round(PASSO_PILAR_M / 2)), r2 = SEM_PILAR_TORRE_M * SEM_PILAR_TORRE_M
  let i = 0
  for (const v of M.vias as Via[]) {
    if (v.tipo === "rua" && !v.rede?.ida) continue
    for (let k = 0; k < v.n; k += passo) {
      if (!(v.py[k] > -9 && (v.px[k] - CRATERA.x) ** 2 + (v.pz[k] - CRATERA.z) ** 2 > r2 && M.vao(v.px[k], v.pz[k], v.py[k]))) continue
      const lado = i++ % 2 ? 1 : -1
      const lat = (lado > 0 ? v.dir[k] : v.esq[k]) + lado * H.fora
      const x = v.px[k] - v.tz[k] * lat, z = v.pz[k] + v.tx[k] * lat
      const y = v.py[k] + H.acima, rumo = Math.atan2(v.tx[k], v.tz[k])
      const pe = M.chaoEm(x + Math.sin(rumo) * H.alonga * 30, z + Math.cos(rumo) * H.alonga * 30)
      if (y - pe < H.alturaMin) continue
      out.push({ x, y, z, rumo, pe })
    }
  }
  return out
}

/** Monta os trilhos do mundo: a viga da Linha 9 (laço) e uma haste curva por pilar. */
export function montarTrilhos(M: MundoDisco): Trilhos {
  const lista: Trilho[] = [], hastes: Haste[] = []
  const l9 = linha9De(M)
  lista.push({ tipo: "metro", px: l9.px, py: l9.py, pz: l9.pz, n: l9.n, L: l9.L, passo: l9.L / l9.n, laco: true })
  const H = GRIND.haste, f = { x: 0, y: 0, z: 0, r: 0 }
  for (const p of pontosDasHastes(M)) {
    // a altura: até o chão embaixo do pé (iterado uma vez, o pé fica a alonga × h à frente)
    let h = p.y - p.pe
    const pe2 = M.chaoEm(p.x + Math.sin(p.rumo) * H.alonga * h, p.z + Math.cos(p.rumo) * H.alonga * h)
    h = Math.max(H.alturaMin, p.y - pe2)
    const sx = Math.sin(p.rumo), cz = Math.cos(p.rumo), rx = cz, rz = -sx // o lado direito do rumo
    const xs: number[] = [], ys: number[] = [], zs: number[] = []
    const nA = Math.max(8, Math.ceil((H.alonga * h * 1.3) / H.passo))
    for (let k = 0; k <= nA; k++) {
      formaHaste(k / nA, f)
      // o topo do tubo (o desenho põe o centro um raio abaixo): no pé, rente ao chão (a raiz
      // entra na terra); na ponta, p.y (um pouco acima do asfalto)
      xs.push(p.x + (f.x * rx + f.z * sx) * h); zs.push(p.z + (f.x * rz + f.z * cz) * h)
      ys.push(p.y + f.y * h)
    }
    const t = reamostrar(xs, ys, zs, H.passo, false, "haste")
    hastes.push({ x: p.x, y: p.y, z: p.z, rumo: p.rumo, h, trilho: lista.length })
    lista.push(t)
  }
  // a grade dos segmentos (células de 32 m)
  const cel = 32, grade = new Map<number, number[]>()
  lista.forEach((t, ti) => {
    const segs = t.laco ? t.n : t.n - 1
    for (let i = 0; i < segs; i++) {
      const q = (i + 1) % t.n
      const x0 = Math.floor(Math.min(t.px[i], t.px[q]) / cel), x1 = Math.floor(Math.max(t.px[i], t.px[q]) / cel)
      const z0 = Math.floor(Math.min(t.pz[i], t.pz[q]) / cel), z1 = Math.floor(Math.max(t.pz[i], t.pz[q]) / cel)
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = chave(cx, cz); let l = grade.get(k); if (!l) grade.set(k, (l = [])); l.push(ti, i)
      }
    }
  })
  return { lista, hastes, grade, cel }
}

const GUARDADOS = new WeakMap<MundoDisco, Trilhos>()
export function trilhosDe(M: MundoDisco) {
  let t = GUARDADOS.get(M)
  if (!t) { t = montarTrilhos(M); GUARDADOS.set(M, t) }
  return t
}

/** O estado do grind (um por jogador). v = velocidade ao longo do trilho (+ = s crescendo). */
export interface EstadoGrind {
  ativo: boolean; trilho: number; s: number; v: number
  x: number; y: number; z: number; tx: number; ty: number; tz: number
  espera: number; ultimo: number; faisca: number; tempo: number
  /** 0 = 50-50 (reto), 1 = crooked (torto) */
  tipo: 0 | 1
  /** o equilíbrio (−1…1, + = pende pra direita do sentido) e o giro dele */
  bal: number; balW: number
}
export const novoGrind = (): EstadoGrind => ({ ativo: false, trilho: -1, s: 0, v: 0, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 1, espera: 0, ultimo: -1, faisca: 0, tempo: 0, tipo: 0, bal: 0, balW: 0 })
export const NOME_GRIND = ["50-50", "crooked"] as const

/** Ponto e tangente do trilho em s (sem alocar). Fora das pontas, prende na ponta. */
export function pontoTrilho(t: Trilho, s: number, o: { x: number; y: number; z: number; tx: number; ty: number; tz: number }) {
  let u: number
  if (t.laco) u = ((s % t.L) + t.L) % t.L
  else u = Math.max(0, Math.min(t.L - 1e-4, s))
  const x = u / t.passo, segs = t.laco ? t.n : t.n - 1
  const i = Math.min(segs - 1, Math.floor(x)), q = (i + 1) % t.n, f = x - i
  o.x = t.px[i] + (t.px[q] - t.px[i]) * f
  o.y = t.py[i] + (t.py[q] - t.py[i]) * f
  o.z = t.pz[i] + (t.pz[q] - t.pz[i]) * f
  const d = Math.hypot(t.px[q] - t.px[i], t.py[q] - t.py[i], t.pz[q] - t.pz[i]) || 1
  o.tx = (t.px[q] - t.px[i]) / d; o.ty = (t.py[q] - t.py[i]) / d; o.tz = (t.pz[q] - t.pz[i]) / d
  return o
}

/**
 * Tenta encaixar: a Kombi (a base em y, velocidade vx/vy/vz) perto de um trilho, na altura
 * dele e andando parecido com ele. Encaixou: liga `g` e devolve true. Não aloca.
 * @example if (tentarEncaixe(T, g, x, y, z, vx, vy, vz, hyper)) faiscas()
 */
export function tentarEncaixe(T: Trilhos, g: EstadoGrind, x: number, y: number, z: number, vx: number, vy: number, vz: number, hyper = false): boolean {
  if (g.ativo) return false
  const vh = Math.hypot(vx, vz)
  if (vh < GRIND.vMin) return false
  const R = hyper ? GRIND.raioHyper : GRIND.raio
  const cx0 = Math.floor((x - R) / T.cel), cx1 = Math.floor((x + R) / T.cel), cz0 = Math.floor((z - R) / T.cel), cz1 = Math.floor((z + R) / T.cel)
  let melhor = Infinity, mt = -1, ms = 0
  for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
    const l = T.grade.get(chave(cx, cz)); if (!l) continue
    for (let k = 0; k < l.length; k += 2) {
      const ti = l[k], i = l[k + 1]
      if (g.espera > 0 && ti === g.ultimo) continue
      const t = T.lista[ti], q = (i + 1) % t.n
      const ax = t.px[i], az = t.pz[i], bx = t.px[q] - ax, bz = t.pz[q] - az, by = t.py[q] - t.py[i]
      const bb = bx * bx + bz * bz
      const f = bb > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / bb)) : 0
      const dx = x - (ax + bx * f), dz = z - (az + bz * f), dh2 = dx * dx + dz * dz
      if (dh2 > R * R) continue
      const yr = t.py[i] + by * f, dy = y - yr
      if (dy > GRIND.tolY || dy < -GRIND.tolAbaixo) continue
      const bh = Math.sqrt(bb)
      if (bh < 1e-3) continue
      if (Math.abs((vx * bx + vz * bz) / (bh * vh)) < GRIND.cosEncaixe) continue
      const nota = dh2 + dy * dy * 2
      if (nota < melhor) { melhor = nota; mt = ti; ms = (i + f) * t.passo }
    }
  }
  if (mt < 0) return false
  const t = T.lista[mt]
  pontoTrilho(t, ms, g)
  // a velocidade: o que vinha, projetado no trilho (o sentido sai do rumo)
  const th = Math.hypot(g.tx, g.tz) || 1
  const al = (vx * g.tx + vz * g.tz) / (th * vh)
  const cosA = Math.min(1, Math.abs(al))
  const sent = al >= 0 ? 1 : -1
  g.ativo = true; g.trilho = mt; g.s = ms; g.tempo = 0; g.faisca = 0
  g.v = sent * vh * (GRIND.guardaBase + (1 - GRIND.guardaBase) * cosA)
  g.tipo = cosA >= GRIND.cos5050 ? 0 : 1
  // o desequilíbrio da chegada: pende pro lado pra onde ia (o embalo de lado; o produto vetorial no plano)
  const cruz = (g.tx * vz - g.tz * vx) * sent
  const E = GRIND.equilibrio
  g.bal = (cruz >= 0 ? 1 : -1) * (E.chute + (g.tipo ? E.chuteTorto * (1 - cosA) : 0)); g.balW = 0
  return true
}

export type SaidaGrind = null | "ponta" | "pulo" | "queda"

/**
 * Um passo da física no trilho: a gravidade ao longo da tangente (desce = acelera, sobe =
 * freia, e se parar subindo volta escorregando), o atrito, o freio. Passou da ponta (trilho
 * aberto) ou pulou: desliga e devolve o motivo (a velocidade de saída fica na tangente).
 * @example const saiu = passoGrind(T, g, dt, { pulo, freio, hyper })
 */
export function passoGrind(T: Trilhos, g: EstadoGrind, dt: number, o: { pulo?: boolean; freio?: boolean; hyper?: boolean; equilibrio?: boolean; lado?: number } = {}): SaidaGrind {
  if (!g.ativo) return null
  const t = T.lista[g.trilho]
  pontoTrilho(t, g.s, g)
  const sg = Math.sign(g.v) || 1
  g.v += -GRIND.gravidade * g.ty * dt
  const at = (o.hyper ? GRIND.atritoHyper : (g.tipo ? GRIND.atritoTorto : GRIND.atrito) + GRIND.arrasto * g.v * g.v) + (o.freio ? GRIND.freio : 0)
  const nv = Math.abs(g.v) - at * dt
  // o atrito não inverte o sentido (só a gravidade faz voltar)
  g.v = nv > 0 ? Math.sign(g.v) * nv : (Math.sign(g.v) !== sg ? g.v : 0)
  g.s += g.v * dt
  g.tempo += dt
  if (!t.laco && (g.s <= 0 || g.s >= t.L)) {
    g.s = Math.max(0, Math.min(t.L, g.s))
    pontoTrilho(t, g.s, g)
    desligar(g)
    return "ponta"
  }
  pontoTrilho(t, g.s, g)
  if (o.pulo) { desligar(g); return "pulo" }
  // o equilíbrio (skate 3): só com `equilibrio` (o jogo liga; os testes de física, não)
  if (o.equilibrio && !o.hyper) {
    const E = GRIND.equilibrio, k = E.instab * (g.tipo ? E.tortoInstab : 1)
    const lado = Math.max(-1, Math.min(1, o.lado ?? 0))
    g.balW += (k * g.bal + lado * E.corrige - E.amort * g.balW) * dt
    g.bal += g.balW * dt
    if (g.bal >= 1 || g.bal <= -1) { desligar(g); return "queda" }
  }
  return null
}

function desligar(g: EstadoGrind) {
  g.ativo = false; g.ultimo = g.trilho; g.espera = GRIND.esperaSaida
}

/** O tempo de espera depois de sair (chamar todo passo). */
export function esperarGrind(g: EstadoGrind, dt: number) { if (g.espera > 0) g.espera -= dt }

/** A velocidade de saída (m/s) em x, y, z: a do trilho na tangente, no sentido em que ia. */
export function velSaida(g: EstadoGrind, o: { x: number; y: number; z: number }) {
  o.x = g.tx * g.v; o.y = g.ty * g.v; o.z = g.tz * g.v
  return o
}

/** A direita do sentido em que anda no trilho (unitário, no plano): pra onde ele cai com bal > 0. */
export function direitaGrind(g: EstadoGrind, o: { x: number; z: number }) {
  const sg = g.v < 0 ? -1 : 1, fx = g.tx * sg, fz = g.tz * sg, h = Math.hypot(fx, fz) || 1
  o.x = -fz / h; o.z = fx / h // (a direita no three: frente × cima)
  return o
}
