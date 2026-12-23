// AS TRINCHEIRAS (T11): o mapa dos túneis, as raízes da cidade-árvore.
// (05/11, o dono: "aumentar bem mais a dimensão dos túneis, criar mais trajeto")
// Era um triângulo de 3 rios (~1,7 km). Agora é uma rede: 5 rios secos em
// pentágono (a volta da corrida, ~3,9 km), uma galeria de atalho cortando por
// dentro e a rampa da descida (a porta de entrada, um beco sem saída). Os rios se
// encontram em SALÕES: as 3 torres (sobem pra rua), o salão do metrô (a linha 9,
// o trem parado na plataforma) e o salão do grafite. Mapa e lugares: docs/tuneis.md.
// Lá embaixo só a pé, de patins, skate, BMX ou a moto (a Kombi fica na porta).
//
// Este arquivo é só a geometria (sem React nem three), pra a corrida (T13) e
// as motos (T14) usarem o mesmo mapa: onde é chão, onde é parede, a altura em
// cada ponto e a volta inteira pra quem corre.
//
// A seção de cada rio é a de um rio canalizado: o leito plano no meio e, dos
// dois lados, a parede curva (meio-tubo) que dá pra subir de patins e, no fim,
// fica em pé. Em cima, o teto de vidro (areia e sol) com as raízes. Os salões
// têm o mesmo perfil girado em volta, com o teto bem mais alto.

// (21/12, o dono: "túneis em PÉTALA: são 3 entradas, cada uma um cano gigante na parede do
// lago seco. O rio seco do fundo é o centro da flor e os túneis são a borda das pétalas;
// cada pétala sai de uma boca, passa por baixo de uma torre e chega na boca seguinte")
// A rede foi reorganizada assim (o pentágono de antes já tinha "quase esse movimento"):
// as 3 bocas (BOCA 1–3, nos rumos de LAGO.bocas) mais pra dentro, as 3 torres na ponta de
// cada pétala (nos rumos das torres, LAGO.centrais), e a volta da corrida dá a flor inteira:
// TORRE 1 → BOCA 3 → TORRE 2 → BOCA 1 → METRÔ → TORRE 3 → BOCA 2 → GRAFITE → TORRE 1.
// O METRÔ e o GRAFITE ficam no meio de duas pétalas. Em planta, os rumos são os do mundo
// (rumo = atan2(z, x)); as distâncias são as do túnel (menores que as do lago).
import { LAGO } from "../disco/historia"

export type P2 = { x: number; z: number }

// medidas (metros). Antes: leito 8, curva 5,5, teto 11 (16 m de chão, 27 de parede a parede)
// (23/12, o dono: "o túnel tem que ser cilíndrico") o rio é um TUBO: a seção é um
// círculo de raio CURVA (o chão, as paredes e o teto são uma volta só, dá pra andar
// nela inteira). LEITO = 0: não há mais chão plano no rio (os salões seguem com chão
// plano e a parede curva de raio CURVA em volta)
export const LEITO = 0 // meia largura do leito plano (o tubo não tem)
export const CURVA = 15 // raio do tubo (30 m de diâmetro)
export const MEIA = LEITO + CURVA // meia largura de parede a parede (15 m)
export const SUBIDA_MAX = CURVA - 0.35 // até onde dá pra subir na parede (depois é em pé)
export const TETO = 2 * CURVA // o alto do tubo (30 m; nos salões, cada um tem o seu)
export const TORRE_R = 6 // raio da torre
export const TORRE_DESVIO = 26 // a torre fica no fundo do salão, pra fora do mapa
export const R_MAPA = 640 // do centro do pentágono até cada salão da volta
const PASSO = 2 // metros entre os pontos da linha do meio

export type TipoSalao = "torre" | "metro" | "grafite" | "descida"
export type Salao = { i: number; tipo: TipoSalao; nome: string; c: P2; r: number; alto: number; fora: P2; torre: P2 | null }
export type Avenida = { i: number; de: number; ate: number; nome: string; cor: string; volta: boolean; pts: P2[]; comp: number }

const unit = (x: number, z: number): P2 => { const n = Math.hypot(x, z) || 1; return { x: x / n, z: z / n } }
const noRumo = (graus: number, r: number): P2 => ({ x: r * Math.cos((graus * Math.PI) / 180), z: r * Math.sin((graus * Math.PI) / 180) })
// (21/12) as pontas das pétalas (as torres) a R_MAPA do centro; as bocas, mais pra dentro
// (LAGO.petala: a fração; 0,5 = no meio do caminho até as torres)
const R_BOCA = R_MAPA * LAGO.petala
const torreN = (n: number) => noRumo(LAGO.centrais.rumos[n], R_MAPA)
const bocaN = (n: number) => noRumo(LAGO.bocas.rumos[n], R_BOCA)
const entre = (a: P2, b: P2): P2 => { const m = unit(a.x + b.x, a.z + b.z), r = (Math.hypot(a.x, a.z) + Math.hypot(b.x, b.z)) / 2; return { x: m.x * r, z: m.z * r } }

// os salões: r = raio até a parede em pé; alto = o vidro lá em cima
// (21/12) os índices de antes ficam (0 a largada, 1 metrô, 3 grafite, 5 a descida = a boca
// principal); as outras duas bocas entram no fim
const B_PRINC = LAGO.bocas.principal, B_OUTRAS = [0, 1, 2].filter((n) => n !== B_PRINC)
const SALOES_BASE: { tipo: TipoSalao; nome: string; c: P2; r: number; alto: number }[] = [
  { tipo: "torre", nome: "TORRE 1 · TÚNEIS", c: torreN(0), r: 48, alto: 36 },
  { tipo: "metro", nome: "SALÃO DO METRÔ", c: entre(bocaN(0), torreN(2)), r: 100, alto: 42 },
  { tipo: "torre", nome: "TORRE 2", c: torreN(1), r: 46, alto: 36 },
  { tipo: "grafite", nome: "SALÃO DO GRAFITE", c: entre(bocaN(1), torreN(0)), r: 88, alto: 38 },
  { tipo: "torre", nome: "TORRE 3", c: torreN(2), r: 46, alto: 36 },
  { tipo: "descida", nome: `A DESCIDA · BOCA ${B_PRINC + 1}`, c: bocaN(B_PRINC), r: 36, alto: 34 },
  ...B_OUTRAS.map((n) => ({ tipo: "descida" as const, nome: `BOCA ${n + 1}`, c: bocaN(n), r: 36, alto: 34 })),
]
export const SALOES: Salao[] = SALOES_BASE.map((b, i) => {
  // (21/12) a porta de cada boca fica do lado do centro (o cano sai pro lago seco)
  const fora = b.tipo === "descida" ? unit(-b.c.x, -b.c.z) : unit(b.c.x, b.c.z)
  const torre = b.tipo === "torre" ? { x: b.c.x + fora.x * TORRE_DESVIO, z: b.c.z + fora.z * TORRE_DESVIO } : null
  return { ...b, i, fora, torre }
})
export const TORRES = SALOES.filter((s): s is Salao & { torre: P2 } => !!s.torre)
export const SALAO_LARGADA = SALOES[0] // a corrida larga e chega na TORRE 1
export const SALAO_DESCIDA = SALOES[5] // a porta de entrada (o passeio começa aqui)
export const SALAO_METRO = SALOES[1]
export const SALAO_GRAFITE = SALOES[3]

// os rios: de/ate são salões. "volta" = faz parte da volta da corrida (em ordem)
// amp = o quanto serpenteia (com sinal); fase = a segunda onda
// (21/12) a flor: as 3 pétalas (boca → torre → boca), em ordem, fazem a volta inteira.
// Os rios curvam pra fora (a pétala abre); a galeria do atalho saiu (cruzava as pétalas)
const sb = (n: number) => (n === B_PRINC ? 5 : 6 + B_OUTRAS.indexOf(n)) // o salão da boca n
const AVENIDAS_BASE: { de: number; ate: number; nome: string; cor: string; volta: boolean; amp: number; fase: number }[] = [
  { de: 0, ate: sb(2), nome: "RIO SECO A", cor: "#ff3fb0", volta: true, amp: 60, fase: 0.3 },
  { de: sb(2), ate: 2, nome: "RIO SECO B", cor: "#2fe8ff", volta: true, amp: -60, fase: 1.4 },
  { de: 2, ate: sb(0), nome: "RIO SECO C", cor: "#ffc857", volta: true, amp: 60, fase: 2.2 },
  { de: sb(0), ate: 1, nome: "RIO SECO D", cor: "#7dffb0", volta: true, amp: -40, fase: 3.1 },
  { de: 1, ate: 4, nome: "RIO SECO E", cor: "#c08cff", volta: true, amp: -40, fase: 4.0 },
  { de: 4, ate: sb(1), nome: "RIO SECO F", cor: "#ff7a3c", volta: true, amp: 60, fase: 0.9 },
  { de: sb(1), ate: 3, nome: "RIO SECO G", cor: "#ffcf8a", volta: true, amp: -40, fase: 2.6 },
  { de: 3, ate: 0, nome: "RIO SECO H", cor: "#9bff5d", volta: true, amp: -40, fase: 1.1 },
]

// o rio serpenteia: zero e reto nas duas pontas (sai e chega no salão reto)
const desvio = (t: number, amp: number, fase: number) => amp * Math.sin(Math.PI * t) ** 2 * (Math.sin(2 * Math.PI * t) + 0.3 * Math.sin(4 * Math.PI * t + fase))

// (23/12, o dono: "tem pontos que o túnel está super quebrado, suaviza tudo") a linha
// do meio de cada rio: os rios curtos serpenteavam com raio de 13 a 19 m, menor que
// a meia largura do túnel — a parede de dentro da curva se dobrava por cima dela
// mesma (os pontos quebrados). Agora: a curva nunca fecha mais que RAIO_MIN (a
// amplitude da serpente encolhe até caber) e os pontos ficam a PASSO m exatos uns
// dos outros (reamostrada pelo comprimento numa linha densa), sem degrau nas emendas
export const RAIO_MIN = 48 // m: o menor raio de curva da linha do meio (> 3× o raio do tubo)
function linhaRio(a: P2, c: P2, amp: number, fase: number, densa = 0.25): P2[] {
  const dx = c.x - a.x, dz = c.z - a.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux
  const n = Math.ceil(L / densa), out: P2[] = []
  for (let k = 0; k <= n; k++) { const t = k / n, s = t * L, o = desvio(t, amp, fase); out.push({ x: a.x + ux * s + nx * o, z: a.z + uz * s + nz * o }) }
  return out
}
/** o menor raio de curva de uma linha (pelos ângulos entre segmentos vizinhos) */
export function raioMinimo(p: P2[], salto = 1): number {
  let r = Infinity
  for (let k = salto; k < p.length - salto; k++) {
    const a = p[k - salto], b = p[k], c = p[k + salto]
    const ax = b.x - a.x, az = b.z - a.z, bx = c.x - b.x, bz = c.z - b.z
    const d = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz))
    if (d > 1e-9) r = Math.min(r, (Math.hypot(ax, az) + Math.hypot(bx, bz)) / 2 / d)
  }
  return r
}
/** reamostra pelo comprimento: pontos a exatamente `passo` m (o último cai na ponta) */
function reamostrar(d: P2[], passo: number): P2[] {
  const cum = [0]
  for (let k = 1; k < d.length; k++) cum.push(cum[k - 1] + Math.hypot(d[k].x - d[k - 1].x, d[k].z - d[k - 1].z))
  const total = cum[cum.length - 1], n = Math.max(1, Math.round(total / passo)), out: P2[] = []
  let j = 0
  for (let k = 0; k <= n; k++) {
    const s = (k / n) * total
    while (j < d.length - 2 && cum[j + 1] < s) j++
    const f = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j])
    out.push({ x: d[j].x + (d[j + 1].x - d[j].x) * f, z: d[j].z + (d[j + 1].z - d[j].z) * f })
  }
  return out
}

// a linha de cada rio (densa), ainda reta e radial nas pontas (do meio de um salão ao outro)
const DENSAS = AVENIDAS_BASE.map((b) => {
  const a = SALOES[b.de].c, c = SALOES[b.ate].c
  let amp = b.amp, densa = linhaRio(a, c, amp, b.fase)
  for (let it = 0; it < 12; it++) {
    const r = raioMinimo(densa, 8) // 8 × 0,25 = 2 m de base (a mesma escala do PASSO)
    if (r >= RAIO_MIN) break
    amp *= Math.max(0.5, (r / RAIO_MIN) * 0.97)
    densa = linhaRio(a, c, amp, b.fase)
  }
  return densa
})
// (23/12, o dono: "os canos parem de quebrar, fluxo livre por toda a superfície") o tubo
// NÃO acaba no salão: a linha do meio atravessa cada salão numa curva lisa (Hermite) que
// passa pelo meio dele, tangente ao rio que chega e ao que sai. A volta inteira vira um
// tubo só, sem boca, sem aro, sem degrau; o salão fica em volta (o enfeite, fora do tubo).
// JUNTA_R = até onde (do meio do salão) a curva da junta vai
export const JUNTA_R = (s: Salao) => s.r * JUNTA.k
export const JUNTA = { k: 4, teto: 0.48, alisa: 1000 } // teto: a fração do rio (de meio a meio) que cada junta pode pegar
const corteDe = (d: P2[], c: P2, R: number, doFim: boolean) => {
  // o índice onde a linha passa de R m do meio do salão (do começo ou do fim)
  if (!doFim) { let k = 0; while (k < d.length - 2 && Math.hypot(d[k].x - c.x, d[k].z - c.z) < R) k++; return k }
  let k = d.length - 1; while (k > 1 && Math.hypot(d[k].x - c.x, d[k].z - c.z) < R) k--; return k
}
const dirEm = (d: P2[], k: number) => unit(d[Math.min(d.length - 1, k + 4)].x - d[Math.max(0, k - 4)].x, d[Math.min(d.length - 1, k + 4)].z - d[Math.max(0, k - 4)].z)
function hermite(p0: P2, t0: P2, p1: P2, t1: P2, passo = 0.25): P2[] {
  const L = Math.hypot(p1.x - p0.x, p1.z - p0.z), n = Math.max(2, Math.ceil((L * 1.3) / passo)), out: P2[] = []
  for (let j = 0; j <= n; j++) {
    const t = j / n, t2 = t * t, t3 = t2 * t
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2
    out.push({ x: h00 * p0.x + h10 * L * t0.x + h01 * p1.x + h11 * L * t1.x, z: h00 * p0.z + h10 * L * t0.z + h01 * p1.z + h11 * L * t1.z })
  }
  return out
}
const CORTES = AVENIDAS_BASE.map((b, i) => {
  const d = DENSAS[i], de = SALOES[b.de], ate = SALOES[b.ate]
  const L = Math.hypot(ate.c.x - de.c.x, ate.c.z - de.c.z) * JUNTA.teto
  const k0 = corteDe(d, de.c, Math.min(L, JUNTA_R(de)), false), k1 = corteDe(d, ate.c, Math.min(L, JUNTA_R(ate)), true)
  return { k0, k1, t0: dirEm(d, k0), t1: dirEm(d, k1) }
})
// no meio de cada salão, o rumo da junta: a bissetriz entre o rio que chega e o que sai
// (a curva passa pelo meio do salão: a largada, a torre, o elevador e a porta seguem ali)
const RUMO_JUNTA = SALOES.map((s) => {
  const ent = AVENIDAS_BASE.findIndex((b) => b.ate === s.i), sai = AVENIDAS_BASE.findIndex((b) => b.de === s.i)
  if (ent < 0 || sai < 0) return null
  return unit(CORTES[ent].t1.x + CORTES[sai].t0.x, CORTES[ent].t1.z + CORTES[sai].t0.z)
})
// a junta inteira de cada salão (o fim do rio que chega + o começo do que sai), alisada:
// a curva se espalha pela junta toda (sem pico de curva no meio do salão, onde as duas
// metades se encontram); as pontas ficam presas no corte (tangentes ao rio)
const JUNTAS = SALOES.map((s, si) => {
  const r = RUMO_JUNTA[si]
  if (!r) return null
  const ent = AVENIDAS_BASE.findIndex((b) => b.ate === s.i), sai = AVENIDAS_BASE.findIndex((b) => b.de === s.i)
  const ce = CORTES[ent], cs = CORTES[sai]
  const a = reamostrar(hermite(DENSAS[ent][ce.k1], ce.t1, s.c, r), 1), b = reamostrar(hermite(s.c, r, DENSAS[sai][cs.k0], cs.t0), 1)
  const J = [...a, ...b.slice(1)].map((p) => ({ ...p })), n = J.length - 1, m = a.length - 1
  for (let it = 0; it < JUNTA.alisa; it++) {
    const L = J.map((p, k) => (k === 0 || k === n ? { x: 0, z: 0 } : { x: (J[k - 1].x + J[k + 1].x) / 2 - p.x, z: (J[k - 1].z + J[k + 1].z) / 2 - p.z }))
    for (let k = 1; k < n; k++) { const w = Math.sin((Math.PI * k) / n) ** 4 * 0.5; J[k].x += L[k].x * w; J[k].z += L[k].z * w }
  }
  return { chega: J.slice(1, m + 1), sai: J.slice(m, n) }
})
export const AVENIDAS: Avenida[] = AVENIDAS_BASE.map((b, i) => {
  const d = DENSAS[i], { k0, k1 } = CORTES[i], j0 = JUNTAS[b.de], j1 = JUNTAS[b.ate]
  const ini = j0 ? j0.sai : d.slice(0, k0)
  const fim = j1 ? j1.chega : d.slice(k1 + 1)
  const pts = reamostrar([...ini, ...d.slice(k0, k1 + 1), ...fim], PASSO)
  let comp = 0
  for (let k = 1; k < pts.length; k++) comp += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z)
  return { i, de: b.de, ate: b.ate, nome: b.nome, cor: b.cor, volta: b.volta, pts, comp }
})
export const AVENIDAS_VOLTA = AVENIDAS.filter((a) => a.volta)

// a volta inteira (TORRE 1 → metrô → TORRE 2 → grafite → TORRE 3 → TORRE 1),
// pela linha do meio: o piloto automático e a corrida (T13)
export const VOLTA: P2[] = AVENIDAS_VOLTA.flatMap((a) => a.pts.slice(0, -1))

// ── os trechos: cada rio cortado em pedaços de ~200 m (a colisão procura só nos
// pedaços em volta; o desenho monta só os pedaços perto de quem anda) ──
export const PONTOS_TRECHO = 100
export type TrechoRio = { av: number; k0: number; k1: number; min: P2; max: P2 }
export const TRECHOS_RIO: TrechoRio[] = AVENIDAS.flatMap((a) => {
  const out: TrechoRio[] = [], n = a.pts.length - 1
  for (let k0 = 0; k0 < n; k0 += PONTOS_TRECHO) {
    const k1 = Math.min(n, k0 + PONTOS_TRECHO)
    const min = { x: Infinity, z: Infinity }, max = { x: -Infinity, z: -Infinity }
    for (let k = k0; k <= k1; k++) { const p = a.pts[k]; min.x = Math.min(min.x, p.x); min.z = Math.min(min.z, p.z); max.x = Math.max(max.x, p.x); max.z = Math.max(max.z, p.z) }
    out.push({ av: a.i, k0, k1, min, max })
  }
  return out
})

// os limites do mapa inteiro (o mapinha)
export const LIMITES = (() => {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (const a of AVENIDAS) for (const p of a.pts) { x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); x1 = Math.max(x1, p.x); z1 = Math.max(z1, p.z) }
  for (const s of SALOES) { x0 = Math.min(x0, s.c.x - s.r); z0 = Math.min(z0, s.c.z - s.r); x1 = Math.max(x1, s.c.x + s.r); z1 = Math.max(z1, s.c.z + s.r) }
  return { x0: x0 - MEIA, z0: z0 - MEIA, x1: x1 + MEIA, z1: z1 + MEIA }
})()

// a altura da parede curva a "e" metros depois do fim do leito, e a inclinação
export function perfil(e: number): { y: number; incl: number } {
  if (e <= 0) return { y: 0, incl: 0 }
  const k = Math.min(e, SUBIDA_MAX), r = Math.sqrt(CURVA * CURVA - k * k)
  return { y: CURVA - r, incl: k / r }
}

// onde o ponto está: "e" é quanto passou do leito (<= 0: no chão plano; > 0:
// subindo a parede), (nx, nz) aponta pra fora (pra parede), e "onde" diz se é
// um salão ("praca") ou um rio ("avenida"), e "s", quantos metros dele
// (23/12, o tubo) no rio: (px, pz) o ponto da linha do meio mais perto e (tx, tz) o rumo dela
export type Onde = { e: number; nx: number; nz: number; tipo: "praca" | "avenida"; i: number; s: number; px?: number; pz?: number; tx?: number; tz?: number }

const PERTO = MEIA + 40 // a folga da caixa de cada trecho
function rioMaisPerto(a: Avenida, x: number, z: number, ka: number, kb: number, melhor: Onde): Onde {
  const p = a.pts
  let kc = ka, db = Infinity
  for (let k = ka; k <= kb; k += 4) { const d = (p[k].x - x) ** 2 + (p[k].z - z) ** 2; if (d < db) { db = d; kc = k } }
  let best = { d2: Infinity, px: 0, pz: 0, k: 0, f: 0 }
  for (let k = Math.max(0, kc - 5); k < Math.min(p.length - 1, kc + 5); k++) {
    const ax = p[k].x, az = p[k].z, bx = p[k + 1].x - ax, bz = p[k + 1].z - az
    const f = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)))
    const px = ax + bx * f, pz = az + bz * f, d2 = (x - px) ** 2 + (z - pz) ** 2
    if (d2 < best.d2) best = { d2, px, pz, k, f }
  }
  const d = Math.sqrt(best.d2) || 1e-6, e = d - LEITO
  if (!(e < melhor.e)) return melhor
  const sx = p[best.k + 1].x - p[best.k].x, sz = p[best.k + 1].z - p[best.k].z, sl = Math.hypot(sx, sz) || 1
  return { e, nx: (x - best.px) / d, nz: (z - best.pz) / d, tipo: "avenida", i: a.i, s: (best.k + best.f) * PASSO, px: best.px, pz: best.pz, tx: sx / sl, tz: sz / sl }
}

export function ondeEsta(x: number, z: number): Onde {
  let melhor: Onde = { e: Infinity, nx: 0, nz: 1, tipo: "praca", i: 0, s: 0 }
  // os salões (um círculo; a torre e o trem são obstáculos à parte)
  for (const t of SALOES) {
    const dx = x - t.c.x, dz = z - t.c.z, r = Math.hypot(dx, dz) || 1e-6
    // (23/12, o tubo) do começo do tubo pra fora, quem manda é o rio (e = Infinity aqui
    // deixa o rio ganhar; se não houver rio perto, a parede do salão segue valendo)
    const e = r - (t.r - CURVA)
    if (e < melhor.e) melhor = { e, nx: dx / r, nz: dz / r, tipo: "praca", i: t.i, s: 0 }
  }
  const salao = melhor
  // (23/12, a junta) o tubo atravessa o salão: dentro do raio do tubo, quem manda é o rio
  melhor = { ...salao, e: Infinity }
  // os rios: só os trechos em volta do ponto (de 4 em 4 e refina)
  let achou = false
  for (const tr of TRECHOS_RIO) {
    if (x < tr.min.x - PERTO || x > tr.max.x + PERTO || z < tr.min.z - PERTO || z > tr.max.z + PERTO) continue
    achou = true
    const a = AVENIDAS[tr.av]
    melhor = rioMaisPerto(a, x, z, Math.max(0, tr.k0 - 4), Math.min(a.pts.length - 1, tr.k1 + 4), melhor)
  }
  // longe de tudo (a câmera, um teste): procura em todos
  if (!achou) for (const a of AVENIDAS) melhor = rioMaisPerto(a, x, z, 0, a.pts.length - 1, melhor)
  // fora do corredor do rio (passou do raio do tubo) volta pra parede do salão
  if (melhor.tipo === "avenida" && melhor.e > CURVA && salao.e < melhor.e) return salao
  if (melhor.e === Infinity) return salao
  return melhor
}
/** (23/12, o tubo) onde o tubo de um rio começa, a partir do meio do salão (o pé da parede curva) */
export const inicioTubo = (s: Salao) => s.r - CURVA - 0.5

// ── os obstáculos: as torres (redondas) e o trem parado no salão do metrô (uma caixa) ──
export type Caixa = { c: P2; ax: number; az: number; meioC: number; meioL: number; alto: number }
const metroC = SALAO_METRO.c, metroF = SALAO_METRO.fora
// o trem: encostado na plataforma, do lado de fora do salão (longe das bocas dos rios)
export const TREM: Caixa = { c: { x: metroC.x + metroF.x * 62, z: metroC.z + metroF.z * 62 }, ax: -metroF.z, az: metroF.x, meioC: 31, meioL: 2.3, alto: 4.6 }
// as trincheiras de verdade: 3 muros baixos no fundo do salão do grafite (o grafite dos dois lados)
// (21/12) na flor os rios chegam no salão por outros lados: os muros vão pro meio do maior
// arco livre entre as bocas dos rios (antes ficavam no lado de fora e travavam a passagem)
function arcoLivre(sl: Salao) {
  const angs = AVENIDAS.filter((a) => a.de === sl.i || a.ate === sl.i).map((a) => {
    const p = a.de === sl.i ? a.pts[Math.min(a.pts.length - 1, 40)] : a.pts[Math.max(0, a.pts.length - 41)]
    return Math.atan2(p.z - sl.c.z, p.x - sl.c.x)
  }).sort((x, y) => x - y)
  if (!angs.length) return Math.atan2(sl.fora.z, sl.fora.x)
  let melhor = 0, meio = 0
  for (let i = 0; i < angs.length; i++) {
    const a = angs[i], b = i + 1 < angs.length ? angs[i + 1] : angs[0] + Math.PI * 2
    if (b - a > melhor) { melhor = b - a; meio = (a + b) / 2 }
  }
  return meio
}
const grafC = SALAO_GRAFITE.c, grafA = arcoLivre(SALAO_GRAFITE)
export const MUROS: Caixa[] = [-1, 0, 1].map((j) => {
  const a = grafA + j * 0.42, d = j === 0 ? 56 : 46
  return { c: { x: grafC.x + Math.cos(a) * d, z: grafC.z + Math.sin(a) * d }, ax: -Math.sin(a), az: Math.cos(a), meioC: 7, meioL: 0.6, alto: 3.6 }
})
// a porta de entrada: no fundo da descida, de pé no pé da parede (sobe pro subúrbio)
// (21/12) uma em cada boca (sobe pro cano na parede do lago seco); PORTA é a da principal
const portaDe = (s: Salao): Caixa => {
  const d = s.r - CURVA + 0.4
  return { c: { x: s.c.x + s.fora.x * d, z: s.c.z + s.fora.z * d }, ax: -s.fora.z, az: s.fora.x, meioC: 5, meioL: 0.4, alto: 10 }
}
export const PORTAS: Caixa[] = SALOES.filter((s) => s.tipo === "descida").map(portaDe)
export const PORTA: Caixa = PORTAS[0]
export const portaDoSalao = (s: Salao) => PORTAS[SALOES.filter((x) => x.tipo === "descida").indexOf(s)] ?? PORTA
export const CAIXAS: Caixa[] = [TREM, ...MUROS, ...PORTAS]

// bateu numa torre ou no trem: devolve o ponto empurrado pra fora e a normal (ou null)
export function batenaTorre(x: number, z: number, folga = 0.6): { x: number; z: number; nx: number; nz: number } | null {
  for (const t of TORRES) {
    const dx = x - t.torre.x, dz = z - t.torre.z, r = Math.hypot(dx, dz), min = TORRE_R + folga
    if (r < min) { const nx = dx / (r || 1e-6), nz = dz / (r || 1e-6); return { x: t.torre.x + nx * min, z: t.torre.z + nz * min, nx, nz } }
  }
  for (const b of CAIXAS) {
    const dx = x - b.c.x, dz = z - b.c.z
    const u = dx * b.ax + dz * b.az, v = dx * -b.az + dz * b.ax // ao longo e de lado
    const pu = b.meioC + folga - Math.abs(u), pv = b.meioL + folga - Math.abs(v)
    if (pu <= 0 || pv <= 0) continue
    if (pv < pu) { const s = Math.sign(v) || 1, nv = s * (b.meioL + folga); return { x: b.c.x + b.ax * u - b.az * nv, z: b.c.z + b.az * u + b.ax * nv, nx: -b.az * s, nz: b.ax * s } }
    const s = Math.sign(u) || 1, nu = s * (b.meioC + folga)
    return { x: b.c.x + b.ax * nu - b.az * v, z: b.c.z + b.az * nu + b.ax * v, nx: b.ax * s, nz: b.az * s }
  }
  return null
}

// os nomes (RASCUNHO: o dono escolhe)
export const NOME_SALAO = SALOES.map((s) => s.nome)
export const NOME_AVENIDA = AVENIDAS.map((a) => a.nome)
export const COR_AVENIDA = AVENIDAS.map((a) => a.cor)
export const COR_TORRE = "#9b8cff" // a cor dos TÚNEIS no mapa do subúrbio (T02)
