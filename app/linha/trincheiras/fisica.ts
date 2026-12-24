// A física e a corrida das trincheiras (T11 + T13), sem React nem three: o
// passo fixo do piloto (patins, BMX, skate), o grind, as manobras, o tombo e
// a corrida (contagem, portões, chegada, rivais, rastro do fantasma). O
// componente (Trincheiras.tsx) só chama isto e desenha; o teste também.

import {
  CHECKPOINTS, CORRIDA, CUM, L_VOLTA, RAIO_CHEGADA, RAIO_PORTAO, RASTRO_HZ,
  acompanhar, criarRivais, indiceEm, naVolta, passoRival, salvarRecorde,
  type Fisica, type Pose, type Recorde, type Rival, type Veiculo,
} from "./corrida"
import { DRIFT, batida, memDrift, passoDrift, type MemDrift } from "./drift"
import { FLUXO, embrulhaFluxo, naFluxo } from "./fluxo"
import { AVENIDAS, CURVA, LEITO, MEIA, SALAO_DESCIDA, SALAO_LARGADA, SALOES, TORRES, VOLTA, batenaTorre, ondeEsta } from "./mapa"
import { A0, A2, BANDA, HALFPIPE, PH, PLOOP, TRUQUES, acimaDaBeira, chaoEm, dentro, embrulha, TUBO, passoTruque, perimetroDe, secao, tetoEm, type Ponto, type Truque } from "./halfpipe"
import { tranco } from "./moto"
import { CONTROLE, lerToque, pedal, type MemToque } from "../estrada/controle"

export const PASSO = 1 / 120
export const G = 22 // gravidade (forte: o pulo é seco, como nos jogos de patins)
export const CONTAGEM = 3

export type Entrada = { frente: boolean; re: boolean; esq: boolean; dir: boolean; pulo: boolean; jato: boolean }
export type Estado = {
  x: number; z: number; y: number; vx: number; vz: number; vy: number; yaw: number
  ar: boolean; incl: number; nx: number; nz: number; dist: number; jatoT: number
  ant: { x: number; z: number; y: number; yaw: number }
  onde: ReturnType<typeof ondeEsta>; iVolta: number; voos: number
  // T13: as manobras, o grind, o tombo
  acaoAnt: boolean; manobra: { tipo: string; t: number } | null; limpas: number; giro: number; tombo: number
  grind: boolean; grindT: number; empurrando: boolean; paredeMax: number
  aviso: { txt: string; ate: number } | null; total: { manobras: number; grinds: number; tombos: number; paredes: number; pousos: number; flips: number }
  // T14: a moto. pitch = o nariz (rad, + pra cima, em relação ao horizonte); pitchChao = o do chão na direção em que anda;
  // parede = andando na parede (wall-ride), com a altura em y e a velocidade de subir em vy
  pitch: number; wPitch: number; pitchChao: number; rotAr: number; parede: boolean; paredeT: number; paredeMaxT: number; trancoT: number
  // (21/12) o drift (drift.ts): deriva = o nariz menos a direção em que anda (rad).
  // O hyperlapse: hyperD = onde está na volta (m), hyperLado = o lado (vai pro meio)
  deriva: number; drift: MemDrift; hyper: boolean; hyperT: number; hyperD: number; hyperLado: number
  gasNeutro: boolean // o acelerador segurado desde o chão não joga o peso pra frente no ar (só depois de soltar e apertar de novo)
  // (23/12) o HALF-PIPE (halfpipe.ts). muro = andando na parede curva: hp = metros do
  // perímetro desde a borda do leito, hv = a velocidade no perímetro (+ = subindo),
  // ht = ao longo do túnel, (ex, ez) = a borda do leito embaixo; (ux, uy, uz) = o "pra
  // cima" do piloto (a normal da superfície); loop = o impulso do loop pegou;
  // truque = a manobra no ar (o toque), fila = um toque esperando, truquesAr = as limpas no ar.
  // No hyperlapse, hyperLado é o perímetro p (0 = o meio do leito) e hyperV, a velocidade nele;
  // no ar do hyperlapse, (arL, arY) e (arVL, arVY) são na seção
  muro: boolean; hp: number; hv: number; ht: number; ex: number; ez: number; ux: number; uy: number; uz: number
  loop: boolean; loopD: number; truque: Truque | null; fila: number; truquesAr: number; arT: number
  hyperV: number; arL: number; arY: number; arVL: number; arVY: number
  // (23/12, o dono: "o pulo sempre cai na rampa certinho, com mais embalo") o pulo da beira
  // é mirado: arSec = voando na seção (arL, arY a partir da borda do leito), arDur = quanto
  // dura o voo, arV0 = a velocidade de quando saiu (o pouso devolve mais que isto)
  arSec: boolean; arDur: number; arV0: number
  // (23/12) o drift da Kombi no tubo: driftLado = o lado do drift (0 = com aderência),
  // giroD = o giro da carroceria (rad/s), driftSeg = há quanto tempo, turboT = o turbo
  driftLado: number; giroD: number; driftSeg: number; turboT: number; turboPum: number
}
export type Fase = "escolha" | "contagem" | "correndo" | "chegou" | "livre"
export type Corrida = {
  fase: Fase; conta: number; tempo: number; cp: number; parciais: number[]
  rivais: Rival[]; rastro: number[]; proxRastro: number
  fantasma: Recorde | null; recordeAntes: number | null; lugar: number; progresso: number
  volta: number; voltas: number // T14: a moto corre mais de uma volta
  resultado: { tempo: number; lugar: number; novo: boolean; rivais: { nome: string; cor: string; fim: number | null }[] } | null
}

export function estadoInicial(onde: "largada" | "descida" | number = "largada"): Estado {
  // a corrida começa na TORRE 1, virado pro rio A; o passeio, na DESCIDA (a porta
  // de entrada, lá no fundo), virado pra rampa que leva à TORRE 1
  // (elevadores, 06/11) um número (1–3): desceu pelo elevador, na frente da TORRE N, de costas pra ela
  const el = typeof onde === "number" ? TORRES[onde - 1] : undefined
  const desc = onde === "descida", t = el ? el.c : desc ? SALAO_DESCIDA.c : SALAO_LARGADA.c
  const rampa = AVENIDAS.find((a) => a.de === SALAO_DESCIDA.i)!
  const a = el ? el.c : desc ? rampa.pts[20] : AVENIDAS[0].pts[20]
  const yaw = Math.atan2(a.x - t.x, a.z - t.z)
  return {
    x: t.x, z: t.z, y: 0, vx: 0, vz: 0, vy: 0, yaw, ar: false, incl: 0, nx: 0, nz: 1, dist: 0, jatoT: 0, ant: { x: t.x, z: t.z, y: 0, yaw }, onde: ondeEsta(t.x, t.z), iVolta: 0, voos: 0,
    acaoAnt: false, manobra: null, limpas: 0, giro: 0, tombo: 0, grind: false, grindT: 0, empurrando: false, paredeMax: 0, aviso: null, total: { manobras: 0, grinds: 0, tombos: 0, paredes: 0, pousos: 0, flips: 0 },
    pitch: 0, wPitch: 0, pitchChao: 0, rotAr: 0, parede: false, paredeT: 0, paredeMaxT: 0, trancoT: 0, gasNeutro: true,
    deriva: 0, drift: memDrift(), hyper: false, hyperT: 0, hyperD: 0, hyperLado: 0,
    muro: false, hp: 0, hv: 0, ht: 0, ex: 0, ez: 0, ux: 0, uy: 1, uz: 0, loop: false, loopD: 0, truque: null, fila: 0, truquesAr: 0, arT: 0,
    hyperV: 0, arL: 0, arY: 0, arVL: 0, arVY: 0, arSec: false, arDur: 0, arV0: 0,
    driftLado: 0, giroD: 0, driftSeg: 0, turboT: 0, turboPum: 0,
  }
}
export function corridaInicial(fase: Fase, veiculo: Veiculo = "patins"): Corrida {
  return { fase, conta: CONTAGEM, tempo: 0, cp: 0, parciais: [], rivais: criarRivais(veiculo), rastro: [], proxRastro: 0, fantasma: null, recordeAntes: null, lugar: 1, progresso: 0, resultado: null, volta: 1, voltas: CORRIDA.voltas }
}

// o piloto automático: mira à frente na linha do meio da volta. (21/12) Com
// drift = true ele vira pela direção em que anda (não pelo nariz) e solta a
// direção quando o nariz já passou da faixa boa: zigue-zague de drift
export function piloto(s: Estado, drift = false): Entrada {
  const vel = Math.hypot(s.vx, s.vz)
  const olha = drift ? 11 + Math.round(Math.min(30, vel * 0.25)) : 11
  const alvo = VOLTA[(s.iVolta + olha) % VOLTA.length]
  const rumo = drift && vel > 1 ? Math.atan2(s.vx, s.vz) : s.yaw
  const dif = ang(Math.atan2(alvo.x - s.x, alvo.z - s.z) - rumo)
  let esq = dif > 0.04, dir = dif < -0.04
  if (drift && vel > DRIFT.vMin) {
    // zigue-zague de drift: fica virando pra um lado até a direção em que anda
    // passar do alvo, aí troca; o nariz não passa da faixa boa
    let lado = LADO_PILOTO.get(s) ?? 1
    if (dif * lado < -0.12) lado = -lado
    LADO_PILOTO.set(s, lado)
    const d = ang(s.yaw - rumo)
    esq = lado > 0 && d < DRIFT.angMax * 0.8
    dir = lado < 0 && d > -DRIFT.angMax * 0.8
  }
  return { frente: true, re: false, esq, dir, pulo: false, jato: false }
}
const LADO_PILOTO = new WeakMap<Estado, number>()
export const PARADO: Entrada = { frente: false, re: false, esq: false, dir: false, pulo: false, jato: false }

export function avisar(s: Estado, txt: string, agora: number, dur = 1.4) { s.aviso = { txt, ate: agora + dur } }

const ang = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * O controle novo dos túneis (21/12, o dono: "dentro dos túneis vamos ter a
 * mesma mecânica de direção do carro lá em cima"): a mesma lógica da Kombi
 * (estrada/controle.ts, lerToque). Acelerador automático; um lado da tela (ou
 * ←/→) vira pra ele; os dois lados juntos (ou ↓) freiam e, parado, dão ré.
 * ↑ só garante o acelerador (que já é automático).
 */
export function entradaControle(toqueE: boolean, toqueD: boolean, t: { cima: boolean; baixo: boolean; esq: boolean; dir: boolean }, v: number, mem: MemToque): Entrada {
  const l = lerToque(toqueE, toqueD, v, mem)
  const re = l.freio || t.baixo
  const esq = !re && (l.vira < 0 || (t.esq && !t.dir)), dir = !re && (l.vira > 0 || (t.dir && !t.esq))
  return { frente: !re && (!l.semGas || t.cima), re, esq, dir, pulo: false, jato: false }
}

// AS MANOBRAS SAÍRAM (21/12, o dono: "manobras a gente coloca na fase 2 do
// game: skate parks, surf"). Barspin, tailwhip, superman, kickflip, heelflip,
// o grind, o 360 que dava embalo, o embalo do skate na parede, o jato do
// patins, o pulo e o voo da borda, e (moto.ts) o empinar, o peso no ar e o
// wall-ride: tudo isso volta na fase 2. O código antigo está no git (cf43d0b,
// fisica.ts passo/passoGrind; moto.ts segue no repositório, sem uso na corrida).
// Agora todos os veículos andam igual (muda só a máxima, o empurrão e a aderência
// de cada um, em FISICA) e a única onda é a velocidade: o drift (drift.ts).

/**
 * (23/12, o dono: "o drift não está funcionando, desliza liso") O NÚCLEO da direção
 * e do drift, o mesmo no chão e na parede curva do half-pipe: um plano com o
 * rumo (a direção em que anda) e o nariz (rad, virar à esquerda = +). Virando
 * rápido a traseira solta: o nariz gira DRIFT.giro e o rumo segue devagar
 * (DRIFT.aderencia), o ângulo entre os dois é o drift (s.deriva) e passoDrift
 * acelera. Devolve o rumo, o nariz e a velocidade (a ≥ 0).
 */
function dirigir(s: Estado, e: Entrada, dt: number, V: Fisica, travado: boolean, vel: number, rumo: number, nariz0: number, empurra: number, congela = false) {
  // pra frente ou de ré (o nariz contra a direção em que anda)
  let v = vel > 0.3 && Math.cos(ang(nariz0 - rumo)) < 0 ? -vel : vel
  const virar = (e.esq ? 1 : 0) - (e.dir ? 1 : 0)
  // a finta: virando rápido, a traseira solta (o drift não tem botão, como na Kombi)
  const solta = virar !== 0 && v > DRIFT.vMin && !travado
  let yaw = nariz0 + virar * (solta ? DRIFT.giro : 2.6 / (1 + Math.abs(v) / 22) + 0.5) * dt
  // o pedal: o mesmo da Kombi (controle.ts) pra frear e dar ré; o empurrão é o do veículo
  const v0 = v, teto = V.vmax
  s.empurrando = false
  if (travado) v -= Math.sign(v) * Math.min(Math.abs(v), 26 * dt)
  else if (e.re) v = pedal(v, false, true, teto, dt)
  else if (e.frente) {
    if (v < 0) v = Math.min(0, v + CONTROLE.freio * dt)
    else if (v < teto) { v = Math.min(teto, v + V.acel * empurra * (1 - v / (teto * 1.08)) * dt); s.empurrando = true }
  } else v -= Math.sign(v) * Math.min(Math.abs(v), V.rolar * dt)
  // a aderência: a direção em que anda segue o nariz (no drift, devagar)
  const nariz = v >= 0 ? yaw : yaw + Math.PI
  if (vel <= 0.3 || Math.sign(v) !== Math.sign(v0)) rumo = nariz
  else rumo += ang(nariz - rumo) * (1 - Math.exp(-(solta ? DRIFT.aderencia : V.aderencia) * dt))
  s.deriva = v > 0 ? ang(yaw - rumo) : 0
  // (23/12, o dono: "quero conseguir atingir o hyperlapse") segurando a direção, o nariz
  // não passa da faixa boa (nem a gravidade da parede curva vira o rumo pra fora dela):
  // segurar um lado já é drift; trocar de lado emenda
  if (solta && Math.abs(s.deriva) > DRIFT.angTeto) { s.deriva = Math.sign(s.deriva) * DRIFT.angTeto; yaw = rumo + s.deriva }
  let a = Math.abs(v)
  a *= Math.exp(-DRIFT.atritoLado * Math.sin(s.deriva) ** 2 * dt)
  // O DRIFT É A ONDA: na faixa boa, a velocidade cresce exponencialmente
  if (v > 0 && !travado && !congela) a = passoDrift(a, s.deriva, solta, teto, dt, s.drift)
  a = Math.min(a, teto * DRIFT.fatorHyper)
  if (v < 0) { rumo = ang(rumo); yaw = ang(yaw) }
  return { rumo, nariz: yaw, a }
}

/** um passo do piloto (patins, BMX, skate e moto): direção da Kombi + drift */
export function passo(s: Estado, e: Entrada, dt: number, V: Fisica, travado: boolean, agora: number) {
  s.ant = { x: s.x, z: s.z, y: s.y, yaw: s.yaw }
  if (s.hyper) { passoHyper(s, e, dt, V, agora); return }
  // (23/12) no tubo: o cilindro (passoTubo), no chão e no pulo
  if (s.muro && noTubo(s.onde)) {
    passoTubo(s, e, dt, V, travado, agora)
    s.dist += Math.abs(s.ht) * dt
    s.iVolta = acompanhar(s.iVolta, s.x, s.z)
    if (!s.ar) entrarHyper(s, travado, agora)
    return
  }
  // (23/12) o half-pipe: na parede curva e no ar o drift fica parado (não quebra a corrente)
  if (s.ar || s.muro) {
    if (s.ar) (s.arSec ? passoArSec : passoAr)(s, e, dt, agora); else passoParede(s, e, dt, V, travado, agora)
    // (23/12, o dono: "quero conseguir atingir o hyperlapse") o pulo emenda o drift: no ar o tempo segue
    if (s.ar && s.drift.t > 0 && !travado) s.drift.t += dt
    s.dist += Math.hypot(s.vx, s.vz, s.vy) * dt
    s.iVolta = acompanhar(s.iVolta, s.x, s.z)
    if (s.muro) entrarHyper(s, travado, agora) // (23/12, o tubo) no rio quase tudo é "parede"
    return
  }
  const vel = Math.hypot(s.vx, s.vz)
  const d = dirigir(s, e, dt, V, travado, vel, vel > 0.3 ? Math.atan2(s.vx, s.vz) : s.yaw, s.yaw, 1 / (1 + s.incl * s.incl))
  s.yaw = d.nariz
  const rumo = d.rumo, a = d.a, teto = V.vmax
  s.vx = Math.sin(rumo) * a; s.vz = Math.cos(rumo) * a
  s.x += s.vx * dt; s.z += s.vz * dt
  let o = ondeEsta(s.x, s.z)
  let bateu = false
  // (23/12) passou do leito: sobe a parede curva (o half-pipe; não é mais muro)
  if (o.e > 0) {
    entrarParede(s, o)
    s.dist += a * dt
    s.iVolta = acompanhar(s.iVolta, s.x, s.z)
    return
  }
  // a torre é obstáculo
  const bt = batenaTorre(s.x, s.z)
  if (bt) {
    s.x = bt.x; s.z = bt.z
    const u = s.vx * bt.nx + s.vz * bt.nz
    if (u < 0) { s.vx -= bt.nx * u * 1.3; s.vz -= bt.nz * u * 1.3; if (u < -2) bateu = true }
    o = ondeEsta(s.x, s.z)
  }
  if (bateu) {
    const vv = Math.hypot(s.vx, s.vz)
    const nv = batida(vv, teto, s.drift)
    if (vv > 0.01) { s.vx *= nv / vv; s.vz *= nv / vv }
    
  }
  s.onde = o
  s.ar = false; s.y = 0; s.incl = 0; s.vy = 0
  s.ux = 0; s.uy = 1; s.uz = 0
  s.nx = o.nx; s.nz = o.nz
  s.dist += Math.hypot(s.vx, s.vz) * dt
  s.iVolta = acompanhar(s.iVolta, s.x, s.z)
  entrarHyper(s, travado, agora)
}

function entrarHyper(s: Estado, travado: boolean, agora: number) {
  // (23/12) só o drift leva ao hyperlapse: tHyper s de drift seguido (o zigue-zague conta)
  if (!travado && s.drift.t >= DRIFT.tHyper) {
    const p = VOLTA[s.iVolta], q = VOLTA[(s.iVolta + 1) % VOLTA.length], L = Math.hypot(q.x - p.x, q.z - p.z) || 1
    const lado = ((s.x - p.x) * (q.z - p.z) - (s.z - p.z) * (q.x - p.x)) / L
    if (Math.abs(lado) < MEIA) {
      s.hyper = true; s.hyperT = 0; s.hyperD = CUM[s.iVolta]; s.hyperLado = lado; s.hyperV = 0; s.loop = false
      if (s.muro) {
        // (23/12, o tubo) entra de onde está na volta do tubo (pela posição: os dois quadros não têm o mesmo lado)
        naVolta(CUM[s.iVolta], 0, POSE)
        const l = (s.x - POSE.x) * POSE.nx + (s.z - POSE.z) * POSE.nz, y = s.y - POSE.y - (s.ar ? s.arY * s.uy : 0)
        s.hyperLado = perimetroDe(l, y)
        s.muro = false; s.ar = false; s.arSec = false
      }
    }
  }
}

// ── O HALF-PIPE (23/12, halfpipe.ts) ──
const SEC: Ponto = { l: 0, y: 0, tl: 1, ty: 0 }
const rot = (s: Estado, a: number) => { const c = Math.cos(a), n = Math.sin(a), t = s.ht * c - s.hv * n; s.hv = s.ht * n + s.hv * c; s.ht = t }

/** (23/12, o tubo) no rio, o quadro é a linha do meio: (ex, ez) nela e n = a normal fixa
 * dela (t = (−nz, nx) é o rumo do rio); hp é o perímetro com sinal (0 = o fundo) */
const noTubo = (o: Estado["onde"]) => o.tipo === "avenida" && o.tx !== undefined
function quadroTubo(s: Estado, o: Estado["onde"]) {
  s.ex = o.px!; s.ez = o.pz!; s.nx = o.tz!; s.nz = -o.tx!; s.onde = o
}
/** do chão (ou do ar) pra parede curva: decompõe a velocidade no perímetro e ao longo do túnel */
function entrarParede(s: Estado, o: Estado["onde"], vy = 0) {
  if (noTubo(o)) {
    quadroTubo(s, o)
    const l = (s.x - s.ex) * s.nx + (s.z - s.ez) * s.nz, f = Math.asin(Math.max(-1, Math.min(1, l / CURVA)))
    s.ht = s.vx * -s.nz + s.vz * s.nx
    s.hv = (s.vx * s.nx + s.vz * s.nz) * Math.cos(f) + vy * Math.sin(f)
    s.hp = CURVA * f
  } else {
    const tx = -o.nz, tz = o.nx, e = Math.max(0, Math.min(CURVA - 1e-3, o.e)), f = Math.asin(e / CURVA)
    s.ht = s.vx * tx + s.vz * tz
    s.hv = (s.vx * o.nx + s.vz * o.nz) * Math.cos(f) + vy * Math.sin(f)
    s.hp = CURVA * f; s.ex = s.x - o.nx * o.e; s.ez = s.z - o.nz * o.e
    s.nx = o.nx; s.nz = o.nz; s.onde = o
  }
  s.muro = true; s.ar = false
  poseParede(s)
}
/** anda o quadro ao longo do túnel (ht) e reencaixa na linha do meio; false = a seção mudou (a boca) */
function seguirQuadro(s: Estado, dt: number): boolean {
  s.ex += -s.nz * s.ht * dt; s.ez += s.nx * s.ht * dt
  if (noTubo(s.onde)) {
    const o = ondeEsta(s.ex, s.ez)
    if (!noTubo(o) || o.e > 2) return false
    const nx = o.tz!, nz = -o.tx!
    if (nx * s.nx + nz * s.nz < 0) { s.hp = -s.hp; s.hv = -s.hv; s.ht = -s.ht } // outro rio, o sentido contrário: vira o quadro
    quadroTubo(s, o)
    return true
  }
  const qx = s.ex - s.nx * 0.5, qz = s.ez - s.nz * 0.5, o = ondeEsta(qx, qz)
  if (Math.abs(o.e + 0.5) > 1.5 || o.nx * s.nx + o.nz * s.nz < 0.5) return false
  s.ex = qx - o.nx * o.e; s.ez = qz - o.nz * o.e; s.nx = o.nx; s.nz = o.nz; s.onde = o
  return true
}
/** a pose de quem está na parede: a posição, a velocidade 3D e o "pra cima" */
function poseParede(s: Estado) {
  const c = secao(LEITO + s.hp, SEC), nx = s.nx, nz = s.nz, tx = -nz, tz = nx
  s.x = s.ex + nx * (c.l - LEITO); s.z = s.ez + nz * (c.l - LEITO); s.y = c.y
  s.vx = tx * s.ht + nx * c.tl * s.hv; s.vz = tz * s.ht + nz * c.tl * s.hv; s.vy = c.ty * s.hv
  s.ux = -nx * c.ty; s.uy = c.tl; s.uz = -nz * c.ty
  s.incl = 0
  if (Math.hypot(s.vx, s.vz) > 1) s.yaw = Math.atan2(s.vx, s.vz) + s.deriva
}
/**
 * solta da parede (a beira sem impulso, ou o loop sem velocidade): sai no ar.
 * (23/12) Da parede do rio (até a parede em pé), o voo é MIRADO na rampa: na seção,
 * um arco que sobe e volta pra curva de baixo (HALFPIPE.pousoAlvo), sempre do
 * mesmo lado; ao longo do túnel segue com o embalo. mira = false (uma boca, o teto
 * do loop): o ar do mundo resolve
 */
function sairNoAr(s: Estado, mira = true) {
  poseParede(s)
  const H = HALFPIPE, q = embrulha(LEITO + s.hp)
  s.muro = false; s.loop = false; s.ar = true; s.arT = 0; s.truquesAr = 0; s.truque = null; s.fila = 0; s.voos++
  s.arV0 = Math.hypot(s.ht, s.hv)
  const sg = Math.sign(q) || 1
  if (mira && (q > 0 || noTubo(s.onde)) && Math.abs(q) <= A2 + 1) {
    const c = secao(q, SEC), alvo = secao(sg * (A0 + CURVA * H.pousoAlvo), { l: 0, y: 0, tl: 1, ty: 0 })
    const T = Math.max(H.arMin, Math.min(H.arMax, (Math.max(0, s.hv * sg) * Math.abs(c.ty) + H.empurraAr) * 2 / G))
    s.arSec = true; s.arDur = T
    s.arL = c.l; s.arY = c.y
    s.arVL = (alvo.l - c.l) / T; s.arVY = (alvo.y - c.y + 0.5 * G * T * T) / T
    s.vy = s.arVY
    return
  }
  s.arSec = false
  const k = H.empurraAr
  s.vx += s.ux * k; s.vy += s.uy * k; s.vz += s.uz * k
}
/** o pulo mirado, na seção: ao longo do túnel com ht, na seção o arco; pousa na rampa */
function passoArSec(s: Estado, e: Entrada, dt: number, agora: number) {
  s.arT += dt
  if (e.pulo) tocarTruque(s)
  passoTruques(s, dt)
  s.arVY -= G * dt
  s.arL += s.arVL * dt; s.arY += s.arVY * dt
  const hp0 = s.hp
  if (!seguirQuadro(s, dt)) {
    // a seção mudou de vez (uma boca): vira o ar do mundo, com a mesma velocidade
    s.arSec = false; s.vx = -s.nz * s.ht + s.nx * s.arVL; s.vz = s.nx * s.ht + s.nz * s.arVL; s.vy = s.arVY
    return
  }
  if (s.hp !== hp0) { s.arL = -s.arL; s.arVL = -s.arVL; s.hp = hp0 } // o quadro virou (outro rio)
  const lx = s.arL - LEITO
  s.x = s.ex + s.nx * lx; s.z = s.ez + s.nz * lx; s.y = s.arY
  s.vx = -s.nz * s.ht + s.nx * s.arVL; s.vz = s.nx * s.ht + s.nz * s.arVL; s.vy = s.arVY
  if (s.arT < s.arDur) return
  // POUSOU NA RAMPA, de pé com a superfície, descendo; com MAIS embalo que na saída
  const H = HALFPIPE, f = pouso(s, agora)
  const vNovo = s.arV0 * (1 + H.bonusPouso) * f
  const sg = Math.sign(s.arL) || 1
  s.hp = sg * CURVA * H.pousoAlvo
  const ht = Math.sign(s.ht || 1) * Math.min(Math.abs(s.ht) * (1 + H.bonusPouso) * f, vNovo * 0.98)
  s.ht = ht; s.hv = -sg * Math.sqrt(Math.max(0, vNovo * vNovo - ht * ht))
  s.ar = false; s.arSec = false; s.arT = 0; s.muro = true
  poseParede(s)
}
/** volta pro leito, na borda (lado = 1) ou na outra borda (lado = -1, depois do loop) */
function voltarAoChao(s: Estado, l: number) {
  const nx = s.nx, nz = s.nz
  s.x = s.ex + nx * l; s.z = s.ez + nz * l; s.y = 0
  s.vx = -nz * s.ht + nx * s.hv; s.vz = nx * s.ht + nz * s.hv; s.vy = 0
  s.muro = false; s.loop = false; s.ux = 0; s.uy = 1; s.uz = 0
  if (Math.hypot(s.vx, s.vz) > 0.3) s.yaw = Math.atan2(s.vx, s.vz) + s.deriva // o drift segue no chão
  s.onde = ondeEsta(s.x, s.z)
}
/** o toque no ar: uma manobra (se já tem uma girando, a próxima espera) */
function tocarTruque(s: Estado) {
  if (!s.truque) s.truque = { tipo: TRUQUES[s.truquesAr % TRUQUES.length], t: 0 }
  else s.fila = 1
}
function passoTruques(s: Estado, dt: number) {
  const r = passoTruque(s.truque, dt)
  s.truque = r.tr
  if (r.fechou) { s.truquesAr++; s.total.manobras++; if (s.fila) { s.fila = 0; s.truque = { tipo: TRUQUES[s.truquesAr % TRUQUES.length], t: 0 } } }
}
/**
 * pousou (23/12, o dono: "o player cai sempre certinho, com mais embalo quando acerta um
 * pulo ou manobra, não diminui a velocidade"): sempre limpo, de pé. A manobra que ainda
 * girava fecha no pouso (conta). Devolve o fator da velocidade (≥ 1): cada manobra soma
 * bonusTruque (fração); o pulo em si soma bonusPouso (em passoArSec)
 */
function pouso(s: Estado, agora: number): number {
  s.total.pousos++
  if (s.truque) { s.truquesAr++; s.total.manobras++ }
  const n = s.truquesAr + (s.fila ? 1 : 0)
  if (s.fila) s.total.manobras++
  const f = 1 + HALFPIPE.bonusTruque * n
  void agora // (23/12, o dono) sem texto de pulo/manobra na tela
  s.truque = null; s.fila = 0; s.truquesAr = 0
  return f
}

/**
 * (23/12) um passo NO TUBO: o cilindro. ht = a velocidade ao longo do túnel (o sinal é
 * o do quadro), hp = onde está na volta do tubo (0 = o fundo; + = a esquerda de quem anda
 * com ht > 0), hv = a velocidade na volta. Virar leva pro lado DO PILOTO (no teto
 * também: o "pra cima" dele é o centro do tubo). No pulo (s.ar), arY = a altura sobre
 * a superfície, pra dentro do tubo.
 */
function passoTubo(s: Estado, e: Entrada, dt: number, V: Fisica, travado: boolean, agora: number) {
  const T = TUBO
  const virar = (e.esq ? 1 : 0) - (e.dir ? 1 : 0)
  const sg = s.ht >= 0 ? 1 : -1
  let u = Math.abs(s.ht)
  // o embalo: o acelerador é automático (↓ / os dois lados freiam)
  s.empurrando = false
  if (travado) u = Math.max(0, u - 26 * dt)
  else if (e.re) u = Math.max(0, u - CONTROLE.freio * dt)
  else if (u < V.vmax) { u = Math.min(V.vmax, u + V.acel * (1 - u / (V.vmax * 1.08)) * dt); s.empurrando = true }
  // O DRIFT DA KOMBI (TUBO): virando rápido a traseira solta; a carroceria gira (giroD)
  // e o embalo leva de lado, atrasado. w > 0 = pro lado esquerdo do piloto
  let w = s.hv * sg
  if (s.turboT > 0) { s.turboT -= dt; if (!travado) u += T.turboEmpurra * dt }
  if (!s.driftLado && virar !== 0 && u > DRIFT.vMin && !s.ar && !travado) {
    s.driftLado = virar; s.giroD = virar * T.giroEntrada; s.driftSeg = 0
  }
  if (s.driftLado) {
    const d = s.driftLado
    const torque = (virar === d ? T.torqueDentro : virar === -d ? -T.torqueContra : 0) * d - s.deriva * (virar === d ? T.voltaDentro : T.voltaSolto)
    s.giroD += (torque - s.giroD * T.amortGiro) * dt
    s.deriva += s.giroD * dt
    if (Math.abs(s.deriva) > T.derivaMax) { s.deriva = Math.sign(s.deriva) * T.derivaMax; s.giroD *= -0.2 }
    w += (Math.sin(s.deriva) * u * T.ladoDeriva - w) * Math.min(1, dt * T.segueLado)
    const ang = d * s.deriva
    if (ang > 0.2) s.driftSeg += dt
    const turbo = () => {
      if (s.driftSeg > T.turboMin) {
        s.turboT = Math.max(s.turboT, Math.min(T.turboT, 0.5 + s.driftSeg * 0.6))
        u += Math.min(T.turboTranco, s.driftSeg * 3.5)
        s.turboPum++
      }
      s.driftSeg = 0
    }
    // soltou ou contraesterçou: o turbo pega NA HORA (o "deu drift, o turbo aciona")
    if (virar !== d) turbo()
    if (ang < 0.05 && virar === -d && -d * s.giroD > 1.0 && u > DRIFT.vMin) s.driftLado = -d // o pêndulo
    else if ((ang < 0.05 && virar !== d) || u < 10 || s.ar || travado) { turbo(); s.driftLado = 0; s.giroD = 0 }
  } else {
    // com aderência: virar leva pro lado direto; o nariz volta pro rumo
    if (virar !== 0) w += (virar * T.lado - w) * (1 - Math.exp(-T.resposta * dt))
    else w *= Math.exp(-1.2 * dt)
    s.deriva *= Math.exp(-T.voltaNariz * dt)
  }
  // a gravidade: devagar puxa de leve pro fundo (o pêndulo); rápido, gruda em qualquer lugar
  if (!s.ar) {
    const gk = T.g * Math.max(0, 1 - u / T.vGruda)
    w -= sg * G * gk * Math.sin(s.hp / CURVA) * dt
  }
  // O DRIFT É A ONDA (drift.ts): o tempo de drift leva ao +50% e ao hyperlapse; no pulo segue
  if (!travado) {
    if (s.ar) { if (s.drift.t > 0) s.drift.t += dt }
    else u = passoDrift(u, s.deriva, s.driftLado !== 0, V.vmax, dt, s.drift)
  }
  u = Math.min(u, V.vmax * DRIFT.fatorHyper)
  s.ht = sg * u; s.hv = sg * w
  // o pulo: um toque sai pra dentro do tubo; no ar, cada toque é uma manobra
  if (e.pulo && !travado) {
    if (!s.ar) { s.ar = true; s.arSec = true; s.arT = 0; s.arY = 0.01; s.arVY = T.pulo; s.arV0 = u; s.truquesAr = 0; s.truque = null; s.fila = 0; s.voos++ }
    else tocarTruque(s)
  }
  if (s.ar) {
    s.arT += dt
    passoTruques(s, dt)
    s.arVY -= G * T.gPulo * dt
    s.arY += s.arVY * dt
    if (s.arY <= 0) {
      // pousou: sempre limpo, com mais embalo (o pulo +8%, cada manobra +6%)
      const f = pouso(s, agora)
      u = Math.max(u, s.arV0) * (1 + HALFPIPE.bonusPouso) * f
      s.ht = sg * Math.min(u, V.vmax * DRIFT.fatorHyper)
      s.ar = false; s.arSec = false; s.arY = 0; s.arVY = 0; s.arT = 0
    }
  }
  s.hp = embrulha(s.hp + s.hv * dt)
  s.loop = false
  if (!seguirQuadro(s, dt)) {
    // saiu do tubo (não devia: a volta é um tubo só): segue no chão
    poseParede(s); s.muro = false; s.ar = false; s.arSec = false; s.y = Math.max(0, s.y); s.vy = 0; s.ux = 0; s.uy = 1; s.uz = 0; s.onde = ondeEsta(s.x, s.z)
    return
  }
  poseParede(s)
  if (s.ar) { s.x += s.ux * s.arY; s.y += s.uy * s.arY; s.z += s.uz * s.arY }
}

/** um passo na parede curva (fora do hyperlapse) */
export function passoParede(s: Estado, e: Entrada, dt: number, V: Fisica, travado: boolean, agora: number) {
  const H = HALFPIPE
  // (23/12) na parede curva o MESMO drift do chão: no plano da parede (ht ao longo do
  // túnel, hv subindo), o nariz é o rumo + s.deriva; a gravidade puxa o rumo pra baixo
  // e o nariz fica: a traseira escorrega de verdade (não desliza liso)
  const vel0 = Math.hypot(s.ht, s.hv), rumo0 = vel0 > 0.3 ? Math.atan2(s.hv, s.ht) : 0
  const d = dirigir(s, e, dt, V, travado, vel0, rumo0, rumo0 + s.deriva, 1, s.loop) // no loop a corrente fica parada (não quebra)
  const av = Math.max(0, d.a - H.rolarParede * dt)
  s.ht = Math.cos(d.rumo) * av; s.hv = Math.sin(d.rumo) * av
  let v: number
  v = Math.hypot(s.ht, s.hv)
  const praca = s.onde.tipo === "praca"
  // O TOQUE na parede, rápido: o impulso do loop (vira pra cima e gruda)
  if (e.pulo && !s.loop && !praca && v >= H.vLoop) {
    s.loop = true; s.loopD = 0
    const sobe = Math.max(s.hv, v * H.loopSubida)
    s.ht = Math.sign(s.ht || 1) * Math.sqrt(Math.max(0, v * v - sobe * sobe)); s.hv = sobe + H.impulsoLoop
    s.total.paredes++
  }
  const grudado = s.loop && v >= H.vLoop && !praca
  const c = secao(LEITO + s.hp, SEC)
  s.hv -= G * (grudado ? H.gLoop : H.gCurva) * c.ty * dt
  s.hp += s.hv * dt
  if (s.loop) s.loopD += Math.abs(s.hv) * dt
  // a borda do leito (no tubo, a linha do meio) anda ao longo do túnel e se ajusta à curva do rio
  if (!seguirQuadro(s, dt)) {
    // a seção mudou de vez (a boca do tubo, o salão): rente ao chão, segue no chão; senão o ar resolve
    if (s.y < 0.6 && !s.loop) { poseParede(s); s.muro = false; s.y = 0; s.vy = 0; s.ux = 0; s.uy = 1; s.uz = 0; s.onde = ondeEsta(s.x, s.z); return }
    sairNoAr(s, false); return
  }
  if (noTubo(s.onde)) {
    // (23/12, o tubo) a volta inteira é chão: o perímetro dá a volta (sem voltar pro "leito")
    if (s.hp > PH) s.hp -= 2 * PH; else if (s.hp < -PH) s.hp += 2 * PH
    if (s.loop && s.loopD >= 2 * PH - BANDA && Math.abs(s.hp) <= BANDA) { s.loop = false }
  } else {
    if (s.hp <= 0) { voltarAoChao(s, s.hp); return }
    if (s.hp >= PLOOP) { voltarAoChao(s, -2 * LEITO + (s.hp - PLOOP)); return }
  }
  // acima da beira: só grudado no loop (e, no salão, nem assim depois da parede em pé)
  // (23/12, o dono: "os canos parem de quebrar, fluxo livre por toda a superfície") no tubo
  // ninguém cai: a volta inteira é chão (a gravidade só freia subindo e devolve descendo)
  if (!noTubo(s.onde) && acimaDaBeira(LEITO + s.hp) && (!grudado || (praca && Math.abs(embrulha(LEITO + s.hp)) > A2))) { sairNoAr(s); return }
  poseParede(s)
}

/** um passo no ar (fora do hyperlapse): a gravidade, a parede, o teto e o pouso */
export function passoAr(s: Estado, e: Entrada, dt: number, agora: number) {
  s.arT += dt
  if (e.pulo) tocarTruque(s)
  passoTruques(s, dt)
  s.vy -= G * dt
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
  const o = ondeEsta(s.x, s.z)
  s.onde = o; s.nx = o.nx; s.nz = o.nz
  // a parede em pé (não passa)
  if (o.e > CURVA - 0.3) {
    const d = o.e - (CURVA - 0.3); s.x -= o.nx * d; s.z -= o.nz * d
    const u = s.vx * o.nx + s.vz * o.nz
    if (u > 0) { s.vx -= o.nx * u; s.vz -= o.nz * u }
    o.e = CURVA - 0.3
  }
  const al = LEITO + o.e, praca = o.tipo === "praca"
  const teto = tetoEm(al, praca ? SALOES[o.i].alto : undefined, !praca) - 0.4
  if (s.y > teto) { s.y = teto; s.vy = Math.min(0, s.vy) }
  if (s.y > chaoEm(al) || s.vy > 0) return
  // pousou
  const f = pouso(s, agora)
  s.vx *= f; s.vz *= f; s.vy *= f
  s.ar = false; s.arT = 0
  if (o.e <= 0) {
    s.y = 0; s.vy = 0; s.ux = 0; s.uy = 1; s.uz = 0
    if (Math.hypot(s.vx, s.vz) > 0.3) s.yaw = Math.atan2(s.vx, s.vz) + s.deriva
  } else entrarParede(s, o, s.vy)
}

/**
 * O HYPERLAPSE nos túneis (21/12, o dono: "entra num hyperlapse dentro do
 * túnel [...] fica intangível"): segue a volta sozinho, sem muro, sem torre,
 * sem rival (atravessa tudo). (23/12) É um FLUXO CONSTANTE: a velocidade vai
 * até vHyper e fica firme até frear (os dois lados ou ↓); abaixo de saiHyper
 * volta pro mundo. O mesmo controle continua: virar leva pro lado do túnel com
 * o nariz de lado (o drift), e o drift segue contando (o flow no painel).
 * (23/12, o half-pipe) virar leva pelo perímetro da seção: o leito, a curva e,
 * passando da beira sem impulso, o pulinho (com as manobras do toque); um
 * toque na parede dá o impulso do loop (a volta pelo teto).
 */
export function passoHyper(s: Estado, e: Entrada, dt: number, V: Fisica, agora: number) {
  let vv = Math.hypot(s.vx, s.vz)
  // (23/12, o dono: "insanamente mais rápido com o passar do tempo") a velocidade dobra
  // a cada DRIFT.dobraHyper s lá dentro, até o teto
  s.hyperT += dt
  const alvoH = DRIFT.vHyper * Math.min(DRIFT.tetoHyper, 2 ** (s.hyperT / DRIFT.dobraHyper))
  vv = e.re ? vv * Math.exp(-DRIFT.freioHyper * dt) : vv < DRIFT.vHyper ? vv + (alvoH - vv) * (1 - Math.exp(-dt / DRIFT.rampaHyper)) : alvoH
  s.hyperD += vv * dt
  const virar = e.re ? 0 : (e.esq ? 1 : 0) - (e.dir ? 1 : 0)
  // o nariz de lado (o drift) enquanto vira; o drift segue contando
  s.deriva += (virar * DRIFT.derivaHyper - s.deriva) * (1 - Math.exp(-5 * dt))
  passoDrift(vv, s.deriva, virar !== 0, V.vmax, dt, s.drift)
  // (23/12, o tubo) o mesmo cilindro: virar leva pro lado do piloto pela volta inteira
  // (pelo teto também, sem cair); um toque pula pra dentro do tubo, no ar cada toque é manobra
  const T = TUBO
  // (23/12, o dono: "o controle no hyperlapse está sem liberdade") o lado tem embalo:
  // segurando acelera pela volta; soltando, para logo (24/12: firme, o boneco onde você quer)
  if (virar) s.hyperV = Math.max(-T.ladoHyperMax, Math.min(T.ladoHyperMax, s.hyperV - virar * T.ladoHyperAcel * dt * (s.hyperV * -virar < 0 ? T.ladoHyperContra : 1)))
  else s.hyperV *= Math.exp(-T.ladoHyperPlana * dt)
  if (e.pulo) {
    if (!s.ar) { s.ar = true; s.arSec = true; s.arT = 0; s.arY = 0.01; s.arVY = T.puloHyper; s.truquesAr = 0; s.truque = null; s.fila = 0; s.voos++ }
    else tocarTruque(s)
  }
  if (s.ar) {
    s.arT += dt
    passoTruques(s, dt)
    s.arVY -= G * T.gHyper * dt; s.arY += s.arVY * dt
    if (s.arY <= 0) { pouso(s, agora); s.ar = false; s.arSec = false; s.arY = 0; s.arVY = 0; s.arT = 0 }
  }
  // (24/12, o dono: "o boneco flutuando, sem sentir o piso, mais voando") no túnel do
  // fluxo (fluxo.ts) o piloto voa a FLUXO.raio do eixo; o lado gira em volta do eixo,
  // o pulo leva pro meio e um balanço leve de boia
  s.hyperLado = embrulhaFluxo(s.hyperLado + s.hyperV * dt)
  const fi = s.hyperLado / CURVA, sf = Math.sin(fi), cf = Math.cos(fi)
  const rr = Math.max(1.5, CURVA * FLUXO.raio + FLUXO.boia * Math.sin(s.hyperT * FLUXO.boiaHz * 2 * Math.PI) - (s.ar ? s.arY : 0))
  naFluxo(s.hyperD, POSE)
  const l = rr * sf, y = CURVA - rr * cf
  s.x = POSE.x + POSE.nx * l; s.z = POSE.z + POSE.nz * l; s.y = POSE.y + y; s.incl = 0
  s.yaw += ang(POSE.yaw + s.deriva - s.yaw) * (1 - Math.exp(-6 * dt))
  s.vx = Math.sin(POSE.yaw) * vv; s.vz = Math.cos(POSE.yaw) * vv; s.vy = 0
  s.ux = POSE.nx * -sf; s.uy = cf; s.uz = POSE.nz * -sf // em cima = pro eixo do tubo
  s.muro = false
  // o resto do jogo (a corrida, o mapa) vê o piloto na volta de verdade
  naVolta(s.hyperD, 0, POSE)
  s.onde = ondeEsta(POSE.x, POSE.z); s.nx = s.onde.nx; s.nz = s.onde.nz
  s.dist += vv * dt
  s.iVolta = indiceEm(s.hyperD)
  if (vv < DRIFT.saiHyper * DRIFT.fatorHyper * V.vmax) {
    s.hyper = false; s.hyperT = 0
    Object.assign(s.drift, memDrift())
    // (23/12, o tubo) volta pro cilindro de onde estava, com a velocidade de agora
    s.ar = false; s.arSec = false; s.arY = 0; s.loop = false
    // (24/12) sai do túnel do fluxo: volta pro chão do tubo onde a volta de verdade está
    naVolta(s.hyperD, 0, POSE)
    s.x = POSE.x; s.z = POSE.z; s.y = POSE.y
    const o = ondeEsta(s.x, s.z)
    if (noTubo(o)) {
      quadroTubo(s, o)
      const fx = Math.sin(POSE.yaw), fz = Math.cos(POSE.yaw), sg = fx * -s.nz + fz * s.nx >= 0 ? 1 : -1
      s.hp = perimetroDe((s.x - s.ex) * s.nx + (s.z - s.ez) * s.nz, s.y - POSE.y)
      s.ht = sg * Math.min(vv, V.vmax * DRIFT.fatorMeio); s.hv = 0; s.muro = true
      poseParede(s)
    } else { s.y = POSE.y; s.ux = 0; s.uy = 1; s.uz = 0 }
    s.hyperLado = 0; s.hyperV = 0; s.driftLado = 0; s.giroD = 0; s.driftSeg = 0
  }
}
const POSE: Pose = { x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 }
const POSE_C: Pose = { x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 }

// a corrida a cada passo: a contagem, o relógio, os portões, a chegada, os rivais, o rastro
export function passoCorrida(c: Corrida, s: Estado, dt: number, veiculo: Veiculo, mudouFase: (f: Fase) => void) {
  // (24/12) no hyperlapse o piloto voa no túnel do fluxo: a corrida o vê na volta de verdade
  const RP = s.hyper ? naVolta(s.hyperD, 0, POSE_C) : null
  const px = RP ? RP.x : s.x, pz = RP ? RP.z : s.z, py = RP ? RP.y : s.y
  if (c.fase === "contagem") {
    c.conta -= dt
    if (c.conta <= 0) { c.fase = "correndo"; c.tempo = 0; mudouFase("correndo") }
  } else if (c.fase === "correndo") {
    c.tempo += dt
    if (c.tempo >= c.proxRastro && c.rastro.length < CORRIDA.rastroMax * 4) { c.rastro.push(+px.toFixed(2), +pz.toFixed(2), +py.toFixed(2), +s.yaw.toFixed(3)); c.proxRastro += 1 / RASTRO_HZ }
    if (c.cp < CHECKPOINTS.length) {
      const g = CHECKPOINTS[c.cp]
      if (Math.hypot(px - g.x, pz - g.z) < RAIO_PORTAO) {
        c.parciais.push(c.tempo); c.cp++
        avisar(s, `${g.nome} · ${c.cp}/${CHECKPOINTS.length}`, c.tempo + CONTAGEM, 1.6)
      }
    } else if (Math.hypot(px - SALAO_LARGADA.c.x, pz - SALAO_LARGADA.c.z) < RAIO_CHEGADA && c.volta < c.voltas) {
      // T14: mais uma volta (a moto)
      c.volta++; c.cp = 0
      avisar(s, `VOLTA ${c.volta}/${c.voltas}`, c.tempo + CONTAGEM, 1.6)
    } else if (Math.hypot(px - SALAO_LARGADA.c.x, pz - SALAO_LARGADA.c.z) < RAIO_CHEGADA) {
      c.fase = "chegou"
      const novo = c.recordeAntes == null || c.tempo < c.recordeAntes
      const lugar = 1 + c.rivais.filter((r) => r.fim != null).length
      c.lugar = lugar
      c.resultado = { tempo: c.tempo, lugar, novo, rivais: c.rivais.map((r) => ({ nome: r.nome, cor: r.cor, fim: r.fim })) }
      if (novo) { c.rastro.push(+px.toFixed(2), +pz.toFixed(2), +py.toFixed(2), +s.yaw.toFixed(3)); salvarRecorde(veiculo, { ms: Math.round(c.tempo * 1000), rastro: c.rastro }) }
      mudouFase("chegou")
    }
  }
  // o progresso do jogador na volta (pra a posição): antes do 1º portão,
  // voltar pra trás não conta como estar no fim; depois do último, já é o fim
  let prog = CUM[s.iVolta]
  if (c.cp === 0 && prog > L_VOLTA / 2) prog -= L_VOLTA
  if (c.cp === CHECKPOINTS.length && prog < L_VOLTA / 2) prog += L_VOLTA
  prog += (c.volta - 1) * L_VOLTA
  c.progresso = prog
  const correndo = c.fase === "correndo" || c.fase === "chegou"
  for (const r of c.rivais) passoRival(r, dt, c.tempo, prog, correndo, c.voltas)
  if (veiculo === "moto" && c.fase === "correndo" && !s.hyper) tranco(s, c.rivais, c.tempo + CONTAGEM)
  if (c.fase === "correndo") c.lugar = 1 + c.rivais.filter((r) => r.fim != null || r.d > prog).length
}

