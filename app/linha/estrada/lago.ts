// O LAGO SECO (21/12, o dono: "a cratera é um lago muito profundo que secou porque
// as centrais de sucção puxam a água pra cidade"). A cratera vira um buraco de
// verdade: um cone irregular que segue a beira (historia.ts, beiraLago: redonda desde 22/12),
// fundo plano no meio (o rio seco, o centro da flor) e, na parede, as 3 bocas dos
// túneis (os canos gigantes) com um patamar plano na frente de cada uma.
// Os números moram em historia.ts (LAGO): é lá que o painel do dono mexe.
//
// Uma malha só (polar: gomos em volta × anéis do centro até a beira), montada uma
// vez e juntada no chão (chao.ts, geoChao). A física lê ESSA malha (os mesmos
// triângulos interpolados), então a Kombi pisa exatamente no que se vê: nunca
// atravessa o chão nem fica no ar. Os anéis da parede têm o mesmo degrau de
// profundidade (mais juntos na beira, onde cai a pique; mais soltos no fundo).
// Só contas (sem React).

import * as THREE from "three"
import { CRATERA, LAGO, beiraLago, bocaDoLago, fundoLagoEm } from "../disco/historia"
import { normaisDiretas } from "./normais"

// a resolução da malha (não é do painel: é desempenho)
export const LAGO_MALHA = {
  gomos: 480, // em volta (0,75°: ~9 m nas bocas, ~18 m na beira mais longe)
  parede: 72, // anéis da parede (420 m / 72 ≈ 6 m de degrau)
  saia: [22, 58], // anéis pra fora da beira (m): a saia que cobre a emenda com o chão de fora
  baixa: 0.6, // m: a saia fica um tico abaixo do chão de fora (ele ganha onde os dois se cobrem)
}

const NA = LAGO_MALHA.gomos
// os anéis: "d" (m do centro, o fundo plano), "u" (fração da parede), "b" (m além da beira)
type Anel = { t: "d" | "u" | "b"; v: number }
const ANEIS: Anel[] = (() => {
  const a: Anel[] = []
  const F = LAGO.fundoPlano
  for (const d of [0, F * 0.12, F * 0.37, F * 0.67]) a.push({ t: "d", v: d })
  // a parede: o mesmo degrau de profundidade em cada anel ((1-u)^forma = 1 - j/N)
  for (let j = 0; j <= LAGO_MALHA.parede; j++) a.push({ t: "u", v: 1 - Math.pow(1 - j / LAGO_MALHA.parede, 1 / LAGO.forma) })
  for (const e of LAGO_MALHA.saia) a.push({ t: "b", v: e })
  return a
})()
const NK = ANEIS.length
const K_BEIRA = 4 + LAGO_MALHA.parede // o anel da beira (u = 1)
const raioAnel = (k: number, B: number) => {
  const r = ANEIS[k]
  return r.t === "d" ? r.v : r.t === "u" ? LAGO.fundoPlano + r.v * (B - LAGO.fundoPlano) : B + r.v
}
const profAnel = (k: number) => {
  const r = ANEIS[k]
  return r.t === "d" ? LAGO.fundo : r.t === "u" ? LAGO.fundo * Math.pow(1 - r.v, LAGO.forma) : 0
}

// as bocas (o rumo, a frente, o chão) e o desvio do chão em volta delas
const BOCAS = LAGO.bocas.rumos.map((_, n) => bocaDoLago(n))
export const bocasDoLago = () => BOCAS
// s: pra dentro da parede (0 na frente da boca, negativo pro meio do lago); v: de lado
export function naBocaDoLago(b: (typeof BOCAS)[number], x: number, z: number) {
  const dx = x - b.x, dz = z - b.z
  return { s: dx * b.ax + dz * b.az, v: -dx * b.az + dz * b.ax }
}
const suave = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// quanto o chão vira o patamar da boca (0–1)
function pesoBoca(s: number, v: number) {
  const R = LAGO.bocas.diametro / 2
  if (s >= 0) return (1 - suave(R + 2, R + 12, Math.abs(v))) * (1 - suave(LAGO.bocas.entra + 4, LAGO.bocas.entra + 22, s))
  return (1 - suave(R + 4, R + 20, Math.abs(v))) * (1 - suave(LAGO.bocas.patamar, LAGO.bocas.patamar + 30, -s))
}

// (23/12) a boca afunda no chão: dentro do cano (s > 0) o chão desce no ângulo do mergulho
const TAN_MERGULHO = Math.tan((LAGO.bocas.mergulho * Math.PI) / 180)
export const rampaBoca = (s: number) => (s > 0 ? s * TAN_MERGULHO : 0)

// ── a malha: as posições (x, z) são contas; as alturas, guardadas (a física interpola) ──
type Malha = { pos: Float32Array; prof: Float32Array }
let MALHA: Malha | null = null
let BASE: ((x: number, z: number) => number) | null = null
let yBocas: number[] = []
// o chão sem o lago (as dunas): chao.ts passa a dele antes de pedir a altura
export function definirBaseDoLago(base: (x: number, z: number) => number) { BASE = base }
function malha(): Malha {
  if (MALHA) return MALHA
  const base = BASE ?? (() => -12)
  yBocas = BOCAS.map((b) => base(b.x, b.z) - b.fundo)
  const pos = new Float32Array(NK * NA * 3), prof = new Float32Array(NK * NA)
  for (let i = 0; i < NA; i++) {
    const a = (i / NA) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), B = beiraLago(a)
    for (let k = 0; k < NK; k++) {
      const r = raioAnel(k, B), x = CRATERA.x + ca * r, z = CRATERA.z + sa * r
      let y = base(x, z) - profAnel(k)
      if (ANEIS[k].t === "b") y -= LAGO_MALHA.baixa
      else for (let n = 0; n < BOCAS.length; n++) {
        const { s, v } = naBocaDoLago(BOCAS[n], x, z), w = pesoBoca(s, v)
        if (w > 0) y += (yBocas[n] - rampaBoca(s) - y) * w
      }
      const o = (k * NA + i) * 3
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z
      prof[k * NA + i] = profAnel(k)
    }
  }
  return (MALHA = { pos, prof })
}
// a altura do chão no patamar da boca n (m, mundo)
export function yDaBoca(n: number) { malha(); return yBocas[n] }

// está dentro do lago (da beira pra dentro)?
export function dentroDoLago(x: number, z: number, folga = 0) {
  const dx = x - CRATERA.x, dz = z - CRATERA.z
  return Math.hypot(dx, dz) < beiraLago(Math.atan2(dz, dx)) + folga
}
// a profundidade "de projeto" num ponto (m, sem as bocas e sem as dunas): pros pilares e afins
export function fundoLago(x: number, z: number) {
  const dx = x - CRATERA.x, dz = z - CRATERA.z
  return fundoLagoEm(Math.atan2(dz, dx), Math.hypot(dx, dz))
}

// os triângulos de um quadrado (i, k) da malha: (a, c, b) e (b, c, d), como no índice do desenho
const TRI = new Int32Array(6)
function quadrado(i: number, k: number) {
  const i1 = (i + 1) % NA
  const a = k * NA + i, b = k * NA + i1, c = (k + 1) * NA + i, d = (k + 1) * NA + i1
  TRI[0] = a; TRI[1] = c; TRI[2] = b; TRI[3] = b; TRI[4] = c; TRI[5] = d
}
// a altura interpolada no triângulo (p, q, r) se (x, z) cair dentro dele (null se não)
function noTriangulo(P: Float32Array, p: number, q: number, r: number, x: number, z: number, eps: number) {
  const x1 = P[p * 3], z1 = P[p * 3 + 2], x2 = P[q * 3], z2 = P[q * 3 + 2], x3 = P[r * 3], z3 = P[r * 3 + 2]
  const det = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3)
  if (Math.abs(det) < 1e-9) return null
  const l1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / det
  const l2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / det
  const l3 = 1 - l1 - l2
  if (l1 < -eps || l2 < -eps || l3 < -eps) return null
  return l1 * P[p * 3 + 1] + l2 * P[q * 3 + 1] + l3 * P[r * 3 + 1]
}
// A ALTURA DO CHÃO DO LAGO (a física): a malha interpolada, igual ao desenho.
// null fora da malha (além da saia)
export function alturaLago(x: number, z: number): number | null {
  const P = malha().pos
  const dx = x - CRATERA.x, dz = z - CRATERA.z, d = Math.hypot(dx, dz)
  let a = Math.atan2(dz, dx); if (a < 0) a += Math.PI * 2
  const f = (a / (Math.PI * 2)) * NA, i = Math.floor(f) % NA, t = f - Math.floor(f)
  const Bi = beiraLago((i / NA) * Math.PI * 2), Bj = beiraLago(((i + 1) / NA) * Math.PI * 2)
  // o anel aproximado (o raio de cada anel interpolado no rumo do ponto)
  if (d > raioAnel(NK - 1, Bi * (1 - t) + Bj * t)) return null
  let k = 0
  for (let lo = 0, hi = NK - 1; lo <= hi;) {
    const m = (lo + hi) >> 1
    if (raioAnel(m, Bi) * (1 - t) + raioAnel(m, Bj) * t <= d) { k = m; lo = m + 1 } else hi = m - 1
  }
  // procura no quadrado do anel e nos vizinhos (de lado também: a beira entre dois gomos é reta)
  for (const eps of [1e-6, 0.02]) for (const dk of [0, -1, 1]) for (const di of [0, -1, 1]) {
    const kk = k + dk
    if (kk < 0 || kk >= NK - 1) continue
    quadrado((i + di + NA) % NA, kk)
    const h = noTriangulo(P, TRI[0], TRI[1], TRI[2], x, z, eps) ?? noTriangulo(P, TRI[3], TRI[4], TRI[5], x, z, eps)
    if (h !== null) return h
  }
  // (não devia chegar aqui) o anel mais perto
  return P[(Math.min(NK - 1, k) * NA + i) * 3 + 1]
}

// a cor do barro rachado: claro na beira, escuro lá no fundo (as faixas e as
// rachaduras são do material: estrada/areia.ts, a máscara negativa = lago)
// (23/12) um tom abaixo: agora a face aparece e a luz assada pega (antes a normal ia pra baixo)
const C_BEIRA = new THREE.Color("#74624c"), C_MEIO = new THREE.Color("#4c3c30"), C_FUNDO = new THREE.Color("#241b17")
function hash(a: number, b: number) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }
// O DESENHO: a malha do lago com position, normal, uv, color e areia (o mesmo jeito do
// chão, pra juntar numa malha só). corFora pinta a saia (o chão de fora, igual ao dele)
export function geoLago(corFora: (x: number, z: number, y: number, nx: number, ny: number, nz: number, cor: Float32Array, i: number, mascara: Float32Array) => void) {
  const { pos, prof } = malha()
  const geo = new THREE.BufferGeometry()
  geo.setAttribute("position", new THREE.BufferAttribute(pos.slice(), 3))
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(NK * NA * 2), 2))
  const idx: number[] = []
  for (let k = 0; k < NK - 1; k++) for (let i = 0; i < NA; i++) {
    quadrado(i, k)
    // (o anel do meio é um ponto só: o primeiro triângulo de cada quadrado ali é vazio)
    // (23/12, o chão transparente) a ordem é (a, b, c) e (b, d, c): a face da frente pra CIMA.
    // Antes era (a, c, b): todo triângulo do lago virado pra baixo, o material (FrontSide)
    // descartava o chão e a parede e via-se através deles o cone roxo da ilha por baixo
    if (k > 0) idx.push(TRI[0], TRI[2], TRI[1])
    idx.push(TRI[3], TRI[5], TRI[4])
  }
  geo.setIndex(idx)
  normaisDiretas(geo)
  const nor = geo.attributes.normal, n = NK * NA
  const cor = new Float32Array(n * 3), mascara = new Float32Array(n), c = new THREE.Color()
  for (let v = 0; v < n; v++) {
    const k = Math.floor(v / NA), x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]
    if (k > K_BEIRA) { corFora(x, z, y, nor.getX(v), nor.getY(v), nor.getZ(v), cor, v, mascara); continue }
    const f = prof[v] / LAGO.fundo
    c.copy(C_BEIRA).lerp(C_MEIO, Math.min(1, f * 1.6)).lerp(C_FUNDO, Math.max(0, (f - 0.55) / 0.45))
    // manchas (o barro mais claro e mais escuro) e a luz do sol baixo assada (como no chão)
    const m = 0.88 + 0.24 * hash(Math.round(x / 40), Math.round(z / 40))
    const luz = Math.max(0, nor.getX(v) * -0.55 + nor.getY(v) * 0.62 + nor.getZ(v) * -0.56)
    const kk = m * (0.62 + 0.5 * luz)
    cor[v * 3] = c.r * kk; cor[v * 3 + 1] = c.g * kk; cor[v * 3 + 2] = c.b * kk
    // a máscara negativa: o lago (o material desenha as rachaduras e as marcas da água)
    mascara[v] = -1
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cor, 3))
  geo.setAttribute("areia", new THREE.BufferAttribute(mascara, 1))
  return geo
}
