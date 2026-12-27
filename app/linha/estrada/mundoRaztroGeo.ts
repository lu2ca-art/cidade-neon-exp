// O DESENHO DO MUNDO DO RAZTRO (24/12, disco/mundoRaztro.ts): as 18 obras, feitas só de contas.
// Barato de propósito:
//   - cada cidade vira UMA malha (3 obras juntas): 6 desenhos no mapa inteiro;
//   - a luz já vem assada na cor de cada vértice (MeshBasic: nenhuma luz da cena é paga);
//   - nada por quadro, nenhuma textura.
// A cara (o dono: "um mundo artificial perfeito, belíssimo, mas sem vida"): tudo limpo, branco e
// inteiro, as janelas todas acesas iguais, e ninguém.
//
// Cada obra é desenhada em volta de (0, 0), com o chão em y = 0, a frente pra +z (vira pra
// cratera) e as bases descendo até -PE m (as dunas não são planas).

import * as THREE from "three"
import { giroPraCratera } from "../disco/historia"
import { ARVORES_RAZTRO, CIDADES_RAZTRO, OBRAS_RAZTRO, type CidadeRaztro, type ObraId } from "../disco/mundoRaztro"
import { chaoEm } from "./chao"

type V3 = [number, number, number]
type Cor = [number, number, number]
type Tinta = { k: Cor; aceso?: boolean } | null
const PE = 14
const TAU = Math.PI * 2
const cor = (h: string): Cor => { const c = new THREE.Color(h); return [c.r, c.g, c.b] }
const BRANCO = cor("#dfe6f2"), PEROLA = cor("#b9c6dc"), GELO = cor("#7fb4d8"), VIDRO = cor("#31577c"), ACO = cor("#8796ad"), OURO = cor("#d9a441"), VERDE = cor("#2f7d5b"), AGUA = cor("#2b86a8"), LUZ = cor("#cfeaff"), ESCURO = cor("#1b2436")
const SOL = new THREE.Vector3(0.45, 0.75, 0.5).normalize()

/** junta triângulos soltos, com a luz assada na cor */
class Massa {
  p: number[] = []
  c: number[] = []
  /** `aceso`: a cor crua, sem sombra (janela, neon, água) */
  tri(a: V3, b: V3, d: V3, k: Cor, aceso = false) {
    let l = 1
    if (!aceso) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, n = Math.hypot(nx, ny, nz) || 1
      // a malha é DoubleSide: o lado de trás recebe um pouco também
      const s = (nx * SOL.x + ny * SOL.y + nz * SOL.z) / n
      l = 0.42 + 0.58 * (s > 0 ? s : -s * 0.35)
    }
    this.p.push(...a, ...b, ...d)
    for (let i = 0; i < 3; i++) this.c.push(k[0] * l, k[1] * l, k[2] * l)
  }
  quad(a: V3, b: V3, d: V3, e: V3, k: Cor, aceso = false) { this.tri(a, b, d, k, aceso); this.tri(a, d, e, k, aceso) }
  /** caixa: centro x/z, de y0 a y1, meias medidas, giro em y; `topo` encolhe ou desloca a tampa */
  caixa(x: number, z: number, y0: number, y1: number, hw: number, hd: number, k: Cor, giro = 0, topo: { e?: number; dx?: number; dz?: number } = {}) {
    const ca = Math.cos(giro), sa = Math.sin(giro), e = topo.e ?? 1
    const v = (sx: number, sz: number, alto: boolean): V3 => {
      const lx = sx * hw * (alto ? e : 1) + (alto ? topo.dx ?? 0 : 0), lz = sz * hd * (alto ? e : 1) + (alto ? topo.dz ?? 0 : 0)
      return [x + lx * ca + lz * sa, alto ? y1 : y0, z - lx * sa + lz * ca]
    }
    const S: [number, number][] = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
    for (let i = 0; i < 4; i++) { const a = S[i], b = S[(i + 1) % 4]; this.quad(v(a[0], a[1], false), v(b[0], b[1], false), v(b[0], b[1], true), v(a[0], a[1], true), k) }
    this.quad(v(-1, 1, true), v(1, 1, true), v(1, -1, true), v(-1, -1, true), k)
    if (y0 > 0) this.quad(v(-1, -1, false), v(1, -1, false), v(1, 1, false), v(-1, 1, false), k)
  }
  /** casca de uma função (u, v em 0..1) → ponto; `pinta` escolhe a cor de cada célula (null = furo) */
  casca(nu: number, nv: number, f: (u: number, v: number) => V3, pinta: (i: number, j: number) => Tinta) {
    const P: V3[][] = []
    for (let j = 0; j <= nv; j++) { P.push([]); for (let i = 0; i <= nu; i++) P[j].push(f(i / nu, j / nv)) }
    // (a ordem dos cantos faz a frente olhar pra fora nos tornos)
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = pinta(i, j); if (q) this.quad(P[j][i], P[j + 1][i], P[j + 1][i + 1], P[j][i + 1], q.k, q.aceso) }
  }
  /** torno: o perfil [raio, y] girado em volta de (x, z); ex/ez achatam a planta */
  torno(x: number, z: number, perfil: [number, number][], n: number, k: Cor | ((i: number, j: number) => Tinta), ex = 1, ez = 1) {
    const N = perfil.length - 1
    this.casca(n, N, (u, v) => { const j = Math.round(v * N), a = u * TAU; return [x + Math.cos(a) * perfil[j][0] * ex, perfil[j][1], z + Math.sin(a) * perfil[j][0] * ez] }, typeof k === "function" ? k : () => ({ k }))
  }
  /** uma barra de seção quadrada, de a até b */
  barra(a: V3, b: V3, r: number, k: Cor, aceso = false) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (d.lengthSq() < 1e-6) return
    d.normalize()
    const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), w = new THREE.Vector3().crossVectors(d, u)
    const o = [0, 1, 2, 3].map((q) => { const t = (q / 4) * TAU; return u.clone().multiplyScalar(Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r) })
    const m = (p: V3, q: THREE.Vector3): V3 => [p[0] + q.x, p[1] + q.y, p[2] + q.z]
    for (let q = 0; q < 4; q++) this.quad(m(a, o[q]), m(a, o[(q + 1) % 4]), m(b, o[(q + 1) % 4]), m(b, o[q]), k, aceso)
  }
  /** disco deitado (água, telhado) */
  disco(x: number, z: number, y: number, r: number, n: number, k: Cor, aceso = false, ex = 1, ez = 1) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; this.tri([x, y, z], [x + Math.cos(b) * r * ex, y, z + Math.sin(b) * r * ez], [x + Math.cos(a) * r * ex, y, z + Math.sin(a) * r * ez], k, aceso) }
  }
  /** espelho d'água com borda branca */
  espelho(r: number, ex = 1, ez = 1) {
    this.torno(0, 0, [[r + 3, -PE], [r + 3, 1.6], [r, 1.6], [r, 1]], 36, BRANCO, ex, ez)
    this.disco(0, 0, 1.1, r, 36, AGUA, true, ex, ez)
  }
}

// andares: linha sim, linha não acesa (as janelas todas iguais: ninguém mora)
const andares = (parede: Cor, janela: Cor = GELO) => (_i: number, j: number): Tinta => (j % 2 ? { k: janela, aceso: true } : { k: parede })
const ACESO = (k: Cor) => (): Tinta => ({ k, aceso: true })

const DESENHO: Record<ObraId, (m: Massa) => void> = {
  // ── SINGAPURA ──
  marina(m) {
    // três torres de duas lâminas que se abrem no pé, e o navio em cima
    for (const x of [-78, 0, 78]) for (const s of [1, -1]) {
      const N = 18
      for (let j = 0; j < N; j++) {
        const y0 = (j / N) * 134, y1 = ((j + 1) / N) * 134, abre = (y: number) => s * (5 + 20 * Math.pow(1 - y / 134, 2.2) * (s > 0 ? 1 : 0.35))
        const z0 = abre(y0), z1 = abre(y1)
        m.caixa(x, z0, j ? y0 : -PE, y1, 24, 5, j % 2 ? VIDRO : BRANCO, 0, { dz: z1 - z0 })
        m.quad([x - 23, y0 + 1.5, z0 + s * 5.4], [x + 23, y0 + 1.5, z0 + s * 5.4], [x + 23, y0 + 4, z0 + s * 5.4], [x - 23, y0 + 4, z0 + s * 5.4], LUZ, true)
      }
    }
    // o SkyPark: um casco comprido, de ponta fina, passando da última torre
    const larg = (u: number) => 19 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94)), 0.45)
    m.casca(28, 8, (u, v) => { const a = Math.PI + v * Math.PI; return [-118 + u * 250, 146 + Math.sin(a) * 10, Math.cos(a) * larg(u)] }, () => ({ k: BRANCO }))
    m.casca(28, 1, (u, v) => [-118 + u * 250, 146, (v * 2 - 1) * larg(u)], (i) => (i > 6 && i < 20 ? { k: AGUA, aceso: true } : { k: VERDE }))
  },
  supertrees(m) {
    for (const [x, z, h] of ARVORES_RAZTRO) {
      const c = h * 0.36, neon = cor("#ff8be0")
      m.torno(x, z, [[4.4, -PE], [3.4, h * 0.3], [3, h * 0.62], [4, h * 0.76]], 10, (i, j) => (j === 1 && i % 2 ? { k: cor("#c04fd8"), aceso: true } : { k: VERDE }))
      // a copa: varas que abrem como uma taça, e dois aros acesos
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU, q = (r: number, y: number): V3 => [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
        m.barra(q(3.6, h * 0.62), q(c * 0.5, h * 0.88), 0.45, PEROLA); m.barra(q(c * 0.5, h * 0.88), q(c, h), 0.4, PEROLA)
      }
      m.torno(x, z, [[c, h], [c + 0.9, h + 0.7]], 24, ACESO(neon))
      m.torno(x, z, [[c * 0.5, h * 0.88], [c * 0.5 + 0.7, h * 0.88 + 0.6]], 20, ACESO(neon))
    }
    // a passarela suspensa entre as árvores
    const N = 22, P = (i: number): V3 => { const a = 0.5 + (i / N) * 3.6; return [Math.cos(a) * 36, 30, Math.sin(a) * 30] }
    for (let i = 0; i < N; i++) m.barra(P(i), P(i + 1), 1.3, cor("#ffd35c"), true)
  },
  jewel(m) {
    // a rosquinha de vidro: a treliça triangular e a cachoeira caindo do furo
    const R = 80, H = 46, nu = 30, nv = 9
    const f = (u: number, v: number): V3 => { const a = u * TAU, t = v * Math.PI * 0.94, r = 10 + (R - 10) * (0.5 + 0.5 * Math.cos(t)); return [Math.cos(a) * r, Math.sin(Math.min(t, 1.9)) * H * (t > 1.9 ? 1 - (t - 1.9) * 0.28 : 1), Math.sin(a) * r * 0.86] }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const d0 = (j % 2) * 0.5, d1 = ((j + 1) % 2) * 0.5
      const a = f((i + d0) / nu, j / nv), b = f((i + 1 + d0) / nu, j / nv), c = f((i + 0.5 + (d0 ? 0.5 : 0) + (d0 ? 0 : d1 - 0.5)) / nu, (j + 1) / nv)
      m.barra(a, b, 0.45, BRANCO); m.barra(a, c, 0.45, BRANCO); m.barra(b, c, 0.45, BRANCO)
      if ((i + j) % 2) m.tri(a, c, b, GELO)
    }
    m.torno(0, 0, [[R, -PE], [R + 1, 1.5]], 36, BRANCO, 1, 0.86)
    for (let k = 0; k < 4; k++) m.torno(0, 0, [[66 - k * 11, k * 4], [66 - k * 11, 4 + k * 4], [55 - k * 11, 4 + k * 4]], 24, VERDE, 1, 0.86)
    m.torno(0, 0, [[9, 36], [6.5, 26], [6, 2]], 14, ACESO(LUZ))
    m.disco(0, 0, 17, 20, 20, AGUA, true)
  },
  // ── COPENHAGUE ──
  copenhill(m) {
    // a cunha: o telhado é uma pista verde que desce em curva; a chaminé do lado alto
    const L = 95, N = 20, h = (u: number) => 14 + 66 * Math.pow(u, 1.25), w = (u: number) => 26 + 12 * u
    const verde = [cor("#3f9b5f"), cor("#57b36f"), cor("#2f7d5b")]
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N, x0 = -L + u0 * 2 * L, x1 = -L + u1 * 2 * L
      for (const s of [1, -1]) for (let j = 0; j < 7; j++) {
        // a fachada de tijolos de alumínio, com a janela entre um e outro
        const y = (u: number, q: number) => (q === 0 ? -PE : (h(u) * q) / 7), z0 = s * w(u0), z1 = s * w(u1)
        m.quad([x0, y(u0, j), z0], [x1, y(u1, j), z1], [x1, y(u1, j + 1), z1], [x0, y(u0, j + 1), z0], (i + j) % 2 ? PEROLA : VIDRO)
      }
      for (let q = 0; q < 3; q++) { const z = (u: number, t: number) => -w(u) + (2 * w(u) * t) / 3; m.quad([x0, h(u0), z(u0, q)], [x0, h(u0), z(u0, q + 1)], [x1, h(u1), z(u1, q + 1)], [x1, h(u1), z(u1, q)], verde[(q + (i >> 2)) % 3]) }
    }
    m.quad([L, -PE, -38], [L, 80, -38], [L, 80, 38], [L, -PE, 38], PEROLA)
    m.quad([-L, -PE, -26], [-L, -PE, 26], [-L, 14, 26], [-L, 14, -26], PEROLA)
    m.torno(74, -20, [[6, 60], [5, 98], [3.6, 100]], 12, BRANCO)
  },
  superkilen(m) {
    // três praças seguidas: a vermelha, a preta (as linhas brancas) e a verde. É chão: montarCidade deita nas dunas
    const N = 24, W = 26
    const verm = [cor("#e2342f"), cor("#ff6a4d"), cor("#c2185b")], verd = [cor("#3f9b5f"), cor("#79c267")]
    for (let i = 0; i < N; i++) for (let j = 0; j < 8; j++) {
      const x0 = -115 + (i / N) * 230, x1 = -115 + ((i + 1) / N) * 230, z0 = -W + (j / 8) * 2 * W, z1 = z0 + W / 4
      const k = i < 8 ? verm[(i * 3 + j) % 3] : i < 16 ? ((j + Math.round(2 * Math.sin(i * 0.9)) + 4) % 2 ? BRANCO : ESCURO) : verd[(i + j) % 2]
      m.quad([x0, 0.5, z0], [x0, 0.5, z1], [x1, 0.5, z1], [x1, 0.5, z0], k, true)
    }
    // os objetos do mundo todo: postes, arcos e montes
    for (let i = 0; i < 7; i++) { const x = -108 + i * 11, z = i % 2 ? 14 : -14; m.barra([x, 0, z], [x, 9, z], 0.4, BRANCO); m.barra([x, 9, z], [x + 4, 9, z], 0.4, cor("#ff8a65"), true) }
    for (let i = 0; i < 5; i++) { const x = -30 + i * 14; m.barra([x, 0, 0], [x + 5, 10, 0], 0.5, BRANCO); m.barra([x + 5, 10, 0], [x + 10, 0, 0], 0.5, BRANCO) }
    for (const [x, z, r] of [[52, -8, 12], [78, 10, 14], [100, -10, 10]]) m.torno(x, z, [[r, -2], [r * 0.7, 3], [r * 0.3, 5], [0.1, 5.6]], 14, VERDE)
  },
  oito(m) {
    // o 8: um anel que se cruza no meio; o telhado sobe em rampa, de um lado baixo a um alto
    const N = 56, at = (t: number): [number, number] => { const a = t * TAU; return [Math.sin(a) * 88, Math.sin(2 * a) * 42] }
    const H = (t: number) => 14 + 26 * (0.5 - 0.5 * Math.cos((t + 0.1) * TAU))
    const corte = (q: number) => { const t = q / N, [x, z] = at(t), [x1, z1] = at(t + 0.002), d = Math.hypot(x1 - x, z1 - z), nx = -(z1 - z) / d, nz = (x1 - x) / d; return { a: [x + nx * 9, z + nz * 9], b: [x - nx * 9, z - nz * 9], h: H(t) } }
    for (let i = 0; i < N; i++) {
      const p = corte(i), q = corte(i + 1)
      for (const s of ["a", "b"] as const) for (let j = 0; j < 8; j++) {
        const y = (h: number, k: number) => (k === 0 ? -PE : (h * k) / 8)
        m.quad([p[s][0], y(p.h, j), p[s][1]], [q[s][0], y(q.h, j), q[s][1]], [q[s][0], y(q.h, j + 1), q[s][1]], [p[s][0], y(p.h, j + 1), p[s][1]], j % 2 ? GELO : BRANCO, j % 2 === 1)
      }
      m.quad([p.a[0], p.h, p.a[1]], [q.a[0], q.h, q.a[1]], [q.b[0], q.h, q.b[1]], [p.b[0], p.h, p.b[1]], cor("#79c267"))
    }
  },
  // ── DUBAI ──
  museu(m) {
    // o anel oval, vazado (dá pra atravessar voando), com a escrita acesa na pele de aço
    m.torno(0, 0, [[52, -PE], [46, 4], [30, 10], [18, 13]], 28, VERDE)
    m.disco(0, 0, 13, 18, 28, VERDE)
    m.casca(48, 16, (u, v) => {
      const a = u * TAU, b = v * TAU, r = 12 + 3.5 * Math.cos(a + 0.6), d = 30 + Math.cos(b) * r
      return [Math.cos(a) * d * 0.95, 53 + Math.sin(a) * d * 0.98, Math.sin(b) * (r + 3)]
    }, (i, j) => (Math.sin(i * 1.7 + Math.sin(j * 1.3) * 2.2) + Math.sin(j * 2.1 + i * 0.45) > 0.95 ? { k: LUZ, aceso: true } : { k: ACO }))
  },
  burj(m) {
    // a planta em Y: três asas que param em alturas diferentes, até a agulha
    for (let w = 0; w < 3; w++) {
      const a = (w / 3) * TAU + Math.PI / 2
      for (let k = 0; k < 8; k++) {
        const y1 = 70 + (7 - k) * 38 + w * 12.6, d = 6 + k * 6.2
        m.caixa(Math.cos(a) * d, Math.sin(a) * d, -PE, y1, 7.2 - k * 0.25, 5, k % 2 ? PEROLA : ACO, -a + Math.PI / 2)
        // as linhas de luz subindo cada degrau
        m.barra([Math.cos(a) * (d + 5.4), 4, Math.sin(a) * (d + 5.4)], [Math.cos(a) * (d + 5.4), y1, Math.sin(a) * (d + 5.4)], 0.5, LUZ, true)
      }
    }
    m.torno(0, 0, [[9, -PE], [9, 340], [6, 348], [5, 380], [2.4, 384], [1.6, 425], [0.2, 440]], 10, (_i, j) => ({ k: j > 3 ? BRANCO : ACO }))
    for (let i = 1; i < 24; i++) m.torno(0, 0, [[9.3, i * 14], [9.3, i * 14 + 2]], 10, ACESO(GELO))
  },
  moldura(m) {
    // a moldura dourada: atravessar voando é o convite
    const claro = cor("#ffe2a0")
    for (const s of [-1, 1]) m.caixa(s * 39, 0, -PE, 150, 7.5, 5, OURO)
    m.caixa(0, 0, 136, 150, 32, 5, OURO)
    m.caixa(0, 0, -PE, 11, 32, 5, OURO)
    for (const z of [-5.4, 5.4]) {
      // a pele: linhas em X, claras; e o contorno de luz do vão
      for (const s of [-1, 1]) for (let j = 0; j < 12; j++) { const y = 4 + j * 12; m.barra([s * 33, y, z], [s * 45, y + 12, z], 0.4, claro, true); m.barra([s * 45, y, z], [s * 33, y + 12, z], 0.4, claro, true) }
      for (const y of [11, 136]) m.barra([-31.5, y, z], [31.5, y, z], 0.5, LUZ, true)
      for (const x of [-31.5, 31.5]) m.barra([x, 11, z], [x, 136, z], 0.5, LUZ, true)
    }
  },
  // ── PEQUIM ──
  cctv(m) {
    // o laço: duas torres inclinadas, o L no chão e o L no ar
    const T = 118
    m.caixa(-34, -30, -PE, T, 21, 19, VIDRO, 0, { dx: 9, dz: 8, e: 0.9 })
    m.caixa(36, 32, -PE, T, 19, 17, VIDRO, 0, { dx: -9, dz: -8, e: 0.9 })
    m.caixa(-34, 14, -PE, 26, 21, 26, VIDRO); m.caixa(8, 32, -PE, 26, 26, 17, VIDRO)
    m.caixa(4, -24, T, 160, 48, 17, VIDRO); m.caixa(34, 6, T, 160, 18, 38, VIDRO)
    // a malha de losangos na pele (a estrutura à mostra)
    const X = (a: V3, b: V3, c: V3, d: V3, nu: number, nv: number) => {
      const p = (u: number, v: number): V3 => [0, 1, 2].map((q) => (a[q] * (1 - u) + b[q] * u) * (1 - v) + (d[q] * (1 - u) + c[q] * u) * v) as V3
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { m.barra(p(i / nu, j / nv), p((i + 1) / nu, (j + 1) / nv), 0.5, BRANCO); m.barra(p((i + 1) / nu, j / nv), p(i / nu, (j + 1) / nv), 0.5, BRANCO) }
    }
    X([-55, 26, -10], [-13, 26, -10], [-6, T, -4.5], [-44, T, -4.5], 3, 6)
    X([17, 0, 49.5], [55, 0, 49.5], [44.5, T, 39.7], [10, T, 39.7], 3, 8)
    X([-44, T, -6.6], [16, T, -6.6], [16, 160, -6.6], [-44, 160, -6.6], 5, 3)
    X([16, T, 44.4], [52, T, 44.4], [52, 160, 44.4], [16, 160, 44.4], 3, 3)
    X([52.4, T, 44], [52.4, T, -41], [52.4, 160, -41], [52.4, 160, 44], 6, 3)
    X([-44, T, -41.4], [52, T, -41.4], [52, 160, -41.4], [-44, 160, -41.4], 7, 3)
  },
  ninho(m) {
    // o ninho: a sela (a beirada sobe e desce), os fios de aço cruzados e o vermelho aceso dentro
    const h = (a: number) => 46 + 9 * Math.cos(2 * a), f = (a: number, v: number): V3 => { const r = 84 + 20 * Math.sin(v * Math.PI * 0.62); return [Math.cos(a) * r * 1.08, v * h(a), Math.sin(a) * r * 0.88] }
    m.torno(0, 0, [[82, -PE], [82, 6], [94, 36]], 40, ACESO(cor("#a82a25")), 1.08, 0.88)
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU, d = (rnd() - 0.5) * 0.75; for (let q = 0; q < 3; q++) m.barra(f(a + (d * q) / 3, q / 3), f(a + (d * (q + 1)) / 3, (q + 1) / 3), 1.1, i % 3 ? BRANCO : ACO) }
    // o teto: fios tangentes ao furo do meio
    const furo = (a: number): V3 => [Math.cos(a) * 46, 50, Math.sin(a) * 34]
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; m.barra(f(a, 1), furo(a + 1.15), 1, BRANCO); m.barra(f(a, 1), furo(a - 1.15), 1, PEROLA) }
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, b = ((i + 1) / 40) * TAU; m.barra(furo(a), furo(b), 1.4, BRANCO); m.barra(f(a, 1), f(b, 1), 1.4, BRANCO) }
    m.disco(0, 0, 3, 80, 30, VERDE, false, 1.08, 0.88)
  },
  galaxy(m) {
    // quatro ovos em camadas, sem nenhuma quina, ligados por pontes
    const ovos: [number, number, number, number][] = [[-46, -30, 36, 60], [42, -36, 33, 54], [48, 38, 35, 58], [-40, 42, 32, 50]]
    for (const [x, z, r, h] of ovos) {
      const n = 22, perfil: [number, number][] = [[r * 0.9, -PE]]
      for (let j = 0; j <= n; j++) { const v = j / n; perfil.push([Math.max(0.1, r * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(v - 0.3) / 0.7, 2.4)))), v * h]) }
      m.torno(x, z, perfil, 28, andares(BRANCO, VIDRO))
    }
    for (let i = 0; i < 4; i++) for (const y of [18, 32]) {
      const a = ovos[i], b = ovos[(i + 1) % 4], N = 8
      const p = (t: number): V3 => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, c = 1 + 0.22 * Math.sin(Math.PI * t); return [x * c, y, z * c] }
      for (let q = 0; q < N; q++) m.barra(p(q / N), p((q + 1) / N), 3, q % 2 ? BRANCO : PEROLA)
    }
  },
  // ── VALÊNCIA ──
  hemisferic(m) {
    // o olho: a pálpebra de costelas por cima da esfera, no espelho d'água
    m.espelho(84, 1, 0.62)
    m.torno(0, 0, [[20, 1], [19, 12], [13, 20], [0.1, 24]], 24, (i, j) => (j === 1 && i % 2 ? { k: LUZ, aceso: true } : { k: GELO }))
    const arco = (t: number, w: number): V3 => [-62 + 124 * t, 2 + 32 * Math.sin(Math.PI * t) * Math.cos(w * 0.9), 30 * Math.sin(Math.PI * t) * Math.sin(w)]
    for (const s of [1, -1]) {
      m.casca(28, 4, (u, v) => arco(u, s * v * 0.75), () => ({ k: BRANCO }))
      for (let i = 1; i < 28; i++) { const t = i / 28, a = arco(t, s * 0.75); m.barra(a, [a[0], 1, s * (30 * Math.sin(Math.PI * t) + 3)], 0.5, BRANCO) }
    }
  },
  palau(m) {
    // o casco: duas conchas brancas e a pluma por cima, suspensa
    m.espelho(90, 1, 0.55)
    for (const s of [1, -1]) m.casca(24, 9, (u, v) => {
      const t = u * 2 - 1, b = Math.max(0, 1 - t * t), a = v * Math.PI * 0.5
      return [t * 78, 2 + Math.sin(a) * 54 * Math.pow(Math.max(0, 1 - t * t * 0.85), 0.7), s * (34 * Math.pow(b, 0.6) * Math.cos(a) + 1.5)]
    }, (i, j) => (j === 1 && i > 4 && i < 19 ? { k: LUZ, aceso: true } : (j === 3 || j === 5) && i > 3 && i < 20 ? { k: VERDE } : { k: BRANCO }))
    m.casca(30, 4, (u, v) => { const t = u * 2 - 1; return [-8 + t * 82, 70 - 18 * t * t + (u > 0.8 ? (u - 0.8) * 26 : 0), (v * 2 - 1) * 9 * Math.sqrt(Math.max(0, 1 - t * t))] }, () => ({ k: PEROLA }))
    m.barra([-82, 1, 0], [-82, 52, 0], 2, BRANCO)
  },
  oceano(m) {
    // a flor de lótus: oito pétalas finas de concreto pousadas na água
    m.espelho(60)
    m.casca(64, 7, (u, v) => {
      const a = u * TAU, c = Math.abs(Math.cos(4 * a)), r = 3 + v * (30 + 12 * c)
      return [Math.cos(a) * r, 5 + 9.75 * Math.pow(1 - v, 0.6) + v * v * (c * 20 - (1 - c) * 4), Math.sin(a) * r]
    }, () => ({ k: BRANCO }))
    m.torno(0, 0, [[25, 1.2], [22, 7]], 32, ACESO(GELO))
  },
  // ── PARIS ──
  vuitton(m) {
    // o iceberg branco e as doze velas de vidro
    m.espelho(80, 1, 0.6)
    for (const [x, z, h, w, g] of [[-30, 0, 30, 14, 0.3], [-6, -8, 40, 15, -0.2], [20, 4, 34, 13, 0.4], [40, -4, 24, 11, -0.3]] as const) m.caixa(x, z, -PE, h, w, w * 0.8, BRANCO, g, { e: 0.82, dx: 3 })
    for (let i = 0; i < 12; i++) {
      const x = -58 + i * 10.5, lado = i % 2 ? 1 : -1, h = 22 + 20 * Math.sin((i / 11) * Math.PI) + (i % 3) * 3, g = lado * 0.35 + (i - 5.5) * 0.05
      const vela = (u: number, v: number): V3 => {
        const lx = (u - 0.5) * 26 * (1 - v * 0.45), barriga = Math.sin(Math.PI * u) * 9 * (0.4 + v * 0.8), lz = lado * (22 - v * 13 + barriga)
        return [x + lx * Math.cos(g) + v * 7, 6 + v * h, lz + lx * Math.sin(g)]
      }
      m.casca(6, 8, vela, (a, b) => ({ k: (a + b) % 2 ? GELO : PEROLA }))
      for (let q = 0; q < 8; q++) for (const u of [0, 1]) m.barra(vela(u, q / 8), vela(u, (q + 1) / 8), 0.5, BRANCO)
    }
  },
  pompidou(m) {
    // o prédio do avesso: a grade branca, os canos coloridos atrás e a escada-lagarta na frente
    const W = 80, D = 26, H = 44, F = D + 4
    m.caixa(0, 0, -PE, H, W, D, VIDRO)
    for (let j = 0; j <= 6; j++) for (const s of [1, -1]) m.barra([-W, (j * H) / 6, s * F], [W, (j * H) / 6, s * F], 0.7, BRANCO)
    for (let i = 0; i <= 13; i++) for (const s of [1, -1]) {
      const x = -W + (i * 2 * W) / 13
      m.barra([x, -PE, s * F], [x, H + 2, s * F], 0.7, BRANCO)
      if (i < 13) for (let j = 0; j < 6; j += 2) m.barra([x, (j * H) / 6, s * F], [x + (2 * W) / 13, ((j + 2) * H) / 6, s * F], 0.35, PEROLA)
    }
    const canos = [cor("#2a6fd6"), cor("#2fa45a"), cor("#f2c230"), cor("#e2342f")]
    for (let i = 0; i < 22; i++) { const x = -W + 5 + i * 7.1; m.torno(x, -D - 8, [[2.1, -PE], [2.1, H + 3 + (i % 4) * 2]], 8, canos[i % 4]) }
    for (let i = 0; i < 5; i++) m.torno(-56 + i * 28, -8, [[4, H - 1], [4, H + 3], [6, H + 4]], 12, i % 2 ? canos[0] : BRANCO)
    // a lagarta: sobe em degraus pela frente, um tubo aceso
    const lag = cor("#ff5a4d")
    for (let j = 0; j < 5; j++) { const x0 = -70 + j * 27, y0 = 4 + j * 8; m.barra([x0, y0, F + 3], [x0 + 20, y0 + 8, F + 3], 2.4, lag, true); m.barra([x0 + 20, y0 + 8, F + 3], [x0 + 27, y0 + 8, F + 3], 2.4, lag, true) }
  },
  arche(m) {
    // o cubo oco: dá pra passar voando pelo meio
    const L = 54, E = 9, P = 50, V = L - 2 * E
    for (const s of [-1, 1]) m.caixa(s * (L - E), 0, -PE, 110, E, P, BRANCO)
    m.caixa(0, 0, 92, 110, V, P, BRANCO); m.caixa(0, 0, -PE, 5, V, P, PEROLA)
    // a grade de janelas nas faces de fora, todas acesas iguais
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
      const z0 = -P + 5 + i * 15.4, y0 = 8 + j * 14, x = s * (L + 0.4)
      m.quad([x, y0, z0], [x, y0, z0 + 12], [x, y0 + 11, z0 + 12], [x, y0 + 11, z0], j % 2 ? VIDRO : GELO, true)
    }
    for (const z of [-P - 0.4, P + 0.4]) { for (const x of [-V, V]) m.barra([x, 5, z], [x, 92, z], 0.5, LUZ, true); m.barra([-V, 92, z], [V, 92, z], 0.5, LUZ, true) }
  },
}

/** uma obra sozinha, em volta de (0, 0): posições e cores soltas (o conferidor usa) */
export function desenharObra(id: ObraId) {
  const m = new Massa()
  DESENHO[id](m)
  return m
}

/** a cidade inteira numa malha só, já no lugar */
export function montarCidade(cidade: CidadeRaztro) {
  const obras = OBRAS_RAZTRO.filter((o) => o.cidade === cidade), massas = obras.map((o) => desenharObra(o.id))
  const total = massas.reduce((s, m) => s + m.p.length, 0), pos = new Float32Array(total), c = new Float32Array(total)
  let k = 0
  obras.forEach((o, n) => {
    const { p, c: q } = massas[n], g = giroPraCratera(o.x, o.z), ca = Math.cos(g), sa = Math.sin(g), y0 = chaoEm(o.x, o.z)
    for (let i = 0; i < p.length; i += 3, k += 3) {
      const x = o.x + p[i] * ca + p[i + 2] * sa, z = o.z - p[i] * sa + p[i + 2] * ca
      pos[k] = x; pos[k + 2] = z
      // o Superkilen é chão: deita nas dunas (as outras são prédio: retas)
      pos[k + 1] = (o.id === "superkilen" ? chaoEm(x, z) : y0) + p[i + 1]
      for (let j = 0; j < 3; j++) c[k + j] = q[i + j]
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
  geo.setAttribute("color", new THREE.BufferAttribute(c, 3))
  geo.computeBoundingSphere()
  return geo
}

/** todas as cidades (uma malha cada) */
export const montarMundoRaztro = () => CIDADES_RAZTRO.map((c) => ({ id: c.id, geo: montarCidade(c.id) }))

/** as mesmas, montadas uma vez por visita (a tela inicial adianta, a Corrida remonta; as contas não) */
let PRONTAS: ReturnType<typeof montarMundoRaztro> | null = null
export const mundoRaztroPronto = () => (PRONTAS ??= montarMundoRaztro())
