// O DESERTO SOLITÁRIO (21/12). Primeiro o dono pediu "os prédios do subúrbio [...] bem mais
// espalhados pelo mapa, no deserto mesmo [...] não tem cidade, não é próximo, não é uma vila".
// Depois corrigiu: "acho que não precisava tirar as casas nem diminuir o lixo — só espalhar mais
// pelo mapa, bem menos concentrado, distribuído por igual".
//
// Então tudo volta na conta de antes (as ~1300 casinhas do anel, as 200 peças das ruínas, os 101
// prédios do bloco do subúrbio e as 1468 peças do lixão), mas cada coisa num ponto de UMA grade
// só, espalhada por igual na ilha inteira: sem anel, sem bairro, sem aglomerado.
//
// Como: uma grade com sacudida (jittered grid). O passo sai da conta (quantas coisas / área que
// sobra): busca o passo em que cabem todas, e cada ponto sai um pouco do centro da célula (pra
// não parecer xadrez). A ordem das células segue a curva de Hilbert, e o tipo de cada ponto
// (ruína, casa, prédio, carro, pneu) é distribuído em proporção ao longo dela: cada tipo também
// fica espalhado por igual. Fora do lago seco, da pista e das torres (M.livre), da rua da corrida
// e de cima dos lugares do chão (missões, achados). Semente fixa: igual em toda máquina.
// Só as contas (sem three).

import { CHAO_LUGARES, CHAO_PONTAS, CRATERA, ILHA, beiraCratera } from "../disco/historia"
import { CANTOS_RUA } from "../disco/corridaRua"

export const DESERTO_CFG = {
  // quantas de cada (as contas de antes do deserto solitário, conferidas em 5576082)
  ruinas: 200, // as peças do kit do Blender (ruinas.ts; o traçado TRACO_RUINAS, na ordem)
  casas: 1300, // as casinhas do anel (casasAnel.ts)
  predios: 101, // o bloco dos 101 prédios do subúrbio (suburbio.glb, PrediosDeserto.tsx)
  carros: 855, // o lixão: carros velhos (batem, com o rebote reduzido)
  pneus: 613, // o lixão: pneus (só enfeite, sem colisão)
  folgaLugar: 60, // m de qualquer lugar do chão (missão, achado, a casa da D-Bee, os palcos)
  folgaRua: 40, // m da rua da corrida de rua
  folgaPista: 28, // m do centro do ponto até a borda do asfalto e o pé das torres (M.livre)
  margemLago: 40, // m depois da beira do lago seco
  margemIlha: 260, // m antes da beira da ilha (lá o vento empurra a Kombi de volta)
  sacode: 0.5, // quanto o ponto sai do centro da célula (fração do passo; a vizinha fica a ≥ 1 - sacode passos)
  semente: 0x0de5e7,
}

export type TipoDeserto = "ruina" | "casa" | "predio" | "carro" | "pneu"
export type PontoDeserto = { x: number; z: number; tipo: TipoDeserto; i: number } // i: o número dele dentro do tipo
type MundoMin = { livre: (x: number, z: number, folga: number) => boolean }

export function semente(s: number) {
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// a distância até a rua da corrida (o traçado fechado de CANTOS_RUA)
export function ateRua(x: number, z: number) {
  let m = Infinity
  for (let i = 0; i < CANTOS_RUA.length; i++) {
    const [ax, az] = CANTOS_RUA[i], [bx, bz] = CANTOS_RUA[(i + 1) % CANTOS_RUA.length]
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return m
}

// quantos metros fora da beira do lago seco (negativo: dentro)
export function foraDoLago(x: number, z: number) {
  const dx = x - CRATERA.x, dz = z - CRATERA.z
  return Math.hypot(dx, dz) - beiraCratera(Math.atan2(dz, dx))
}

const LUGARES: { x: number; z: number }[] = [...Object.values(CHAO_LUGARES), ...CHAO_PONTAS]
// onde pode ter coisa do deserto (o conferir usa a mesma conta pra medir a área)
export function cabeNoDeserto(M: MundoMin, x: number, z: number) {
  const C = DESERTO_CFG
  if (Math.hypot(x - ILHA.x, z - ILHA.z) > ILHA.r - C.margemIlha) return false
  if (foraDoLago(x, z) < C.margemLago) return false
  for (const l of LUGARES) if (Math.hypot(l.x - x, l.z - z) < C.folgaLugar) return false
  if (ateRua(x, z) < C.folgaRua) return false
  return M.livre(x, z, C.folgaPista)
}

// a posição na curva de Hilbert da célula (x, y) numa grade n × n (n potência de 2)
function hilbert(n: number, x: number, y: number) {
  let d = 0
  for (let s = n >> 1; s > 0; s >>= 1) {
    const rx = (x & s) > 0 ? 1 : 0, ry = (y & s) > 0 ? 1 : 0
    d += s * s * ((3 * rx) ^ ry)
    if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y } const t = x; x = y; y = t }
  }
  return d
}

type Celula = [number, number, number, number] // i, k, x, z (o centro)
const cache = new WeakMap<object, PontoDeserto[]>()
export function pontosDoDeserto(M: MundoMin): PontoDeserto[] {
  const ja = cache.get(M)
  if (ja) return ja
  const C = DESERTO_CFG
  const quantos: [TipoDeserto, number][] = [["ruina", C.ruinas], ["casa", C.casas], ["predio", C.predios], ["carro", C.carros], ["pneu", C.pneus]]
  const total = quantos.reduce((s, [, n]) => s + n, 0)
  const R = ILHA.r - C.margemIlha, x0 = ILHA.x - R, z0 = ILHA.z - R
  // as células em que o centro cabe, com o passo p
  const celulas = (p: number) => {
    const n = Math.ceil((2 * R) / p), out: Celula[] = []
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      const x = x0 + (i + 0.5) * p, z = z0 + (k + 0.5) * p
      if (cabeNoDeserto(M, x, z)) out.push([i, k, x, z])
    }
    return out
  }
  // o passo: começa na conta (área que sobra / total) e acha o maior em que cabem todas
  const amostra = 80, nA = celulas(amostra).length
  let lo = amostra * Math.sqrt(nA / total) * 0.9, hi = lo / 0.8
  let cel = celulas(lo)
  while (cel.length < total) { lo *= 0.95; cel = celulas(lo) }
  for (let it = 0; it < 10; it++) { const m = (lo + hi) / 2, c = celulas(m); if (c.length >= total) { lo = m; cel = c } else hi = m }
  const passo = lo
  // na ordem da curva de Hilbert (vizinhas na lista = vizinhas no chão)
  let N = 1; while (N < Math.ceil((2 * R) / passo)) N <<= 1
  const ord = cel.map((c) => ({ c, h: hilbert(N, c[0], c[1]) })).sort((a, b) => a.h - b.h).map((o) => o.c)
  // sobrou célula: tira as de mais, espaçadas por igual ao longo da curva
  const usar: Celula[] = []
  for (let q = 0; q < total; q++) usar.push(ord[Math.floor((q * ord.length) / total)])
  // o tipo de cada uma: o mais atrasado na proporção (cada tipo espalhado por igual na curva)
  const r = semente(C.semente), feitos = quantos.map(() => 0), out: PontoDeserto[] = []
  for (let q = 0; q < usar.length; q++) {
    let melhor = 0, atraso = -Infinity
    for (let t = 0; t < quantos.length; t++) { const a = ((q + 1) * quantos[t][1]) / total - feitos[t]; if (a > atraso) { atraso = a; melhor = t } }
    const [, , cx, cz] = usar[q]
    // sacode dentro da célula; se o ponto sacudido não cabe, tenta de novo e, no fim, fica no centro
    let x = cx, z = cz
    for (let tent = 0; tent < 4; tent++) {
      const sx = cx + (r() - 0.5) * passo * C.sacode, sz = cz + (r() - 0.5) * passo * C.sacode
      if (cabeNoDeserto(M, sx, sz)) { x = sx; z = sz; break }
    }
    out.push({ x, z, tipo: quantos[melhor][0], i: feitos[melhor] })
    feitos[melhor]++
  }
  PASSO.set(M, passo)
  cache.set(M, out)
  return out
}
// o passo da grade que saiu (pro conferir)
const PASSO = new WeakMap<object, number>()
export const passoDoDeserto = (M: MundoMin) => { pontosDoDeserto(M); return PASSO.get(M) ?? 0 }

// os pontos de um tipo, na ordem (i = 0, 1, 2…)
export const pontosDoTipo = (M: MundoMin, tipo: TipoDeserto) => pontosDoDeserto(M).filter((p) => p.tipo === tipo)
