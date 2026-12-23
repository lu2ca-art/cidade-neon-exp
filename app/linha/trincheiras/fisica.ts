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
import { AVENIDAS, LEITO, MEIA, SALAO_DESCIDA, SALAO_LARGADA, SUBIDA_MAX, TORRES, VOLTA, batenaTorre, ondeEsta, perfil } from "./mapa"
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
  const desc = onde === "descida", t = el ? { x: el.torre.x - el.fora.x * 12, z: el.torre.z - el.fora.z * 12 } : desc ? SALAO_DESCIDA.c : SALAO_LARGADA.c
  const rampa = AVENIDAS.find((a) => a.de === SALAO_DESCIDA.i)!
  const a = el ? el.c : desc ? rampa.pts[20] : AVENIDAS[0].pts[20]
  const yaw = Math.atan2(a.x - t.x, a.z - t.z)
  return {
    x: t.x, z: t.z, y: 0, vx: 0, vz: 0, vy: 0, yaw, ar: false, incl: 0, nx: 0, nz: 1, dist: 0, jatoT: 0, ant: { x: t.x, z: t.z, y: 0, yaw }, onde: ondeEsta(t.x, t.z), iVolta: 0, voos: 0,
    acaoAnt: false, manobra: null, limpas: 0, giro: 0, tombo: 0, grind: false, grindT: 0, empurrando: false, paredeMax: 0, aviso: null, total: { manobras: 0, grinds: 0, tombos: 0, paredes: 0, pousos: 0, flips: 0 },
    pitch: 0, wPitch: 0, pitchChao: 0, rotAr: 0, parede: false, paredeT: 0, paredeMaxT: 0, trancoT: 0, gasNeutro: true,
    deriva: 0, drift: memDrift(), hyper: false, hyperT: 0, hyperD: 0, hyperLado: 0,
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

/** um passo do piloto (patins, BMX, skate e moto): direção da Kombi + drift */
export function passo(s: Estado, e: Entrada, dt: number, V: Fisica, travado: boolean, agora: number) {
  s.ant = { x: s.x, z: s.z, y: s.y, yaw: s.yaw }
  if (s.hyper) { passoHyper(s, e, dt, V, agora); return }
  const vel = Math.hypot(s.vx, s.vz)
  let rumo = vel > 0.3 ? Math.atan2(s.vx, s.vz) : s.yaw
  // pra frente ou de ré (o nariz contra a direção em que anda)
  let v = vel > 0.3 && Math.cos(ang(s.yaw - rumo)) < 0 ? -vel : vel
  const virar = (e.esq ? 1 : 0) - (e.dir ? 1 : 0)
  // a finta: virando rápido, a traseira solta (o drift não tem botão, como na Kombi)
  const solta = virar !== 0 && v > DRIFT.vMin && !travado
  s.yaw += virar * (solta ? DRIFT.giro : 2.6 / (1 + Math.abs(v) / 22) + 0.5) * dt
  // o pedal: o mesmo da Kombi (controle.ts) pra frear e dar ré; o empurrão é o do veículo
  const v0 = v, teto = V.vmax
  const empurra = 1 / (1 + s.incl * s.incl) // subindo a parede, empurra menos
  s.empurrando = false
  if (travado) v -= Math.sign(v) * Math.min(Math.abs(v), 26 * dt)
  else if (e.re) v = pedal(v, false, true, teto, dt)
  else if (e.frente) {
    if (v < 0) v = Math.min(0, v + CONTROLE.freio * dt)
    else if (v < teto) { v = Math.min(teto, v + V.acel * empurra * (1 - v / (teto * 1.08)) * dt); s.empurrando = true }
  } else v -= Math.sign(v) * Math.min(Math.abs(v), V.rolar * dt)
  // a aderência: a direção em que anda segue o nariz (no drift, devagar)
  const nariz = v >= 0 ? s.yaw : s.yaw + Math.PI
  if (vel <= 0.3 || Math.sign(v) !== Math.sign(v0)) rumo = nariz
  else rumo += ang(nariz - rumo) * (1 - Math.exp(-(solta ? DRIFT.aderencia : V.aderencia) * dt))
  s.deriva = v > 0 ? ang(s.yaw - rumo) : 0
  let a = Math.abs(v)
  a *= Math.exp(-DRIFT.atritoLado * Math.sin(s.deriva) ** 2 * dt)
  // O DRIFT É A ONDA: na faixa boa, a velocidade cresce exponencialmente
  if (v > 0 && !travado) a = passoDrift(a, s.deriva, solta, teto, dt, s.drift)
  a = Math.min(a, teto * DRIFT.fatorHyper)
  s.vx = Math.sin(rumo) * a; s.vz = Math.cos(rumo) * a
  // subindo a parede curva, a gravidade puxa de volta pro leito
  if (s.onde.e > 0) {
    const { incl } = perfil(s.onde.e)
    const g = G * 0.75 * (incl / (1 + incl * incl))
    s.vx -= s.onde.nx * g * dt; s.vz -= s.onde.nz * g * dt
  }
  s.x += s.vx * dt; s.z += s.vz * dt
  let o = ondeEsta(s.x, s.z)
  let bateu = false
  // a parede em pé: não passa (o voo da borda saiu: bateu é bateu)
  if (o.e > SUBIDA_MAX) {
    s.x -= o.nx * (o.e - SUBIDA_MAX); s.z -= o.nz * (o.e - SUBIDA_MAX)
    const u = s.vx * o.nx + s.vz * o.nz
    if (u > 0) { s.vx -= o.nx * u; s.vz -= o.nz * u; if (u > 2) bateu = true }
    o = ondeEsta(s.x, s.z)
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
    const vv = Math.hypot(s.vx, s.vz), tinha = s.drift.t > 0.3 || vv > teto * 1.05
    const nv = batida(vv, teto, s.drift)
    if (vv > 0.01) { s.vx *= nv / vv; s.vz *= nv / vv }
    if (tinha) avisar(s, "BATEU · perdeu o embalo", agora, 1)
  }
  s.onde = o
  const chao = perfil(o.e)
  s.ar = false; s.y = chao.y; s.incl = chao.incl
  s.nx = o.nx; s.nz = o.nz
  s.dist += Math.hypot(s.vx, s.vz) * dt
  s.iVolta = acompanhar(s.iVolta, s.x, s.z)
  // (23/12) só o drift leva ao hyperlapse: tHyper s de drift seguido (o zigue-zague conta)
  if (!travado && s.drift.t >= DRIFT.tHyper) {
    const p = VOLTA[s.iVolta], q = VOLTA[(s.iVolta + 1) % VOLTA.length], L = Math.hypot(q.x - p.x, q.z - p.z) || 1
    const lado = ((s.x - p.x) * (q.z - p.z) - (s.z - p.z) * (q.x - p.x)) / L
    if (Math.abs(lado) < MEIA) {
      s.hyper = true; s.hyperT = 0; s.hyperD = CUM[s.iVolta]; s.hyperLado = lado
      avisar(s, "HYPERLAPSE", agora, 2.5)
    }
  }
}

/**
 * O HYPERLAPSE nos túneis (21/12, o dono: "entra num hyperlapse dentro do
 * túnel [...] fica intangível"): segue a volta sozinho, sem muro, sem torre,
 * sem rival (atravessa tudo). (23/12) É um FLUXO CONSTANTE: a velocidade vai
 * até vHyper e fica firme até frear (os dois lados ou ↓); abaixo de saiHyper
 * volta pro mundo. O mesmo controle continua: virar leva pro lado do túnel com
 * o nariz de lado (o drift), e o drift segue contando (o flow no painel).
 */
export function passoHyper(s: Estado, e: Entrada, dt: number, V: Fisica, agora: number) {
  let vv = Math.hypot(s.vx, s.vz)
  vv = e.re ? vv * Math.exp(-DRIFT.freioHyper * dt) : vv + (DRIFT.vHyper - vv) * (1 - Math.exp(-dt / DRIFT.rampaHyper))
  s.hyperT += dt
  s.hyperD += vv * dt
  const virar = e.re ? 0 : (e.esq ? 1 : 0) - (e.dir ? 1 : 0)
  if (virar) s.hyperLado = Math.max(-LEITO * 0.9, Math.min(LEITO * 0.9, s.hyperLado - virar * DRIFT.ladoHyper * dt))
  else s.hyperLado *= Math.exp(-0.6 * dt) // solto, volta pro meio devagar
  // o nariz de lado (o drift) enquanto vira; o drift segue contando
  s.deriva += (virar * DRIFT.derivaHyper - s.deriva) * (1 - Math.exp(-5 * dt))
  passoDrift(vv, s.deriva, virar !== 0, V.vmax, dt, s.drift)
  naVolta(s.hyperD, s.hyperLado, POSE)
  s.x = POSE.x; s.z = POSE.z; s.y = POSE.y; s.incl = Math.min(POSE.incl, 1)
  s.yaw += ang(POSE.yaw + s.deriva - s.yaw) * (1 - Math.exp(-6 * dt))
  s.vx = Math.sin(POSE.yaw) * vv; s.vz = Math.cos(POSE.yaw) * vv
  s.ar = false
  s.onde = ondeEsta(s.x, s.z); s.nx = s.onde.nx; s.nz = s.onde.nz
  s.dist += vv * dt
  s.iVolta = indiceEm(s.hyperD)
  if (vv < DRIFT.saiHyper * DRIFT.fatorHyper * V.vmax) {
    s.hyper = false; s.hyperT = 0
    Object.assign(s.drift, memDrift())
    avisar(s, "de volta", agora, 1.2)
  }
}
const POSE: Pose = { x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 }

// a corrida a cada passo: a contagem, o relógio, os portões, a chegada, os rivais, o rastro
export function passoCorrida(c: Corrida, s: Estado, dt: number, veiculo: Veiculo, mudouFase: (f: Fase) => void) {
  if (c.fase === "contagem") {
    c.conta -= dt
    if (c.conta <= 0) { c.fase = "correndo"; c.tempo = 0; mudouFase("correndo") }
  } else if (c.fase === "correndo") {
    c.tempo += dt
    if (c.tempo >= c.proxRastro && c.rastro.length < CORRIDA.rastroMax * 4) { c.rastro.push(+s.x.toFixed(2), +s.z.toFixed(2), +s.y.toFixed(2), +s.yaw.toFixed(3)); c.proxRastro += 1 / RASTRO_HZ }
    if (c.cp < CHECKPOINTS.length) {
      const g = CHECKPOINTS[c.cp]
      if (Math.hypot(s.x - g.x, s.z - g.z) < RAIO_PORTAO) {
        c.parciais.push(c.tempo); c.cp++
        avisar(s, `${g.nome} · ${c.cp}/${CHECKPOINTS.length}`, c.tempo + CONTAGEM, 1.6)
      }
    } else if (Math.hypot(s.x - SALAO_LARGADA.c.x, s.z - SALAO_LARGADA.c.z) < RAIO_CHEGADA && c.volta < c.voltas) {
      // T14: mais uma volta (a moto)
      c.volta++; c.cp = 0
      avisar(s, `VOLTA ${c.volta}/${c.voltas}`, c.tempo + CONTAGEM, 1.6)
    } else if (Math.hypot(s.x - SALAO_LARGADA.c.x, s.z - SALAO_LARGADA.c.z) < RAIO_CHEGADA) {
      c.fase = "chegou"
      const novo = c.recordeAntes == null || c.tempo < c.recordeAntes
      const lugar = 1 + c.rivais.filter((r) => r.fim != null).length
      c.lugar = lugar
      c.resultado = { tempo: c.tempo, lugar, novo, rivais: c.rivais.map((r) => ({ nome: r.nome, cor: r.cor, fim: r.fim })) }
      if (novo) { c.rastro.push(+s.x.toFixed(2), +s.z.toFixed(2), +s.y.toFixed(2), +s.yaw.toFixed(3)); salvarRecorde(veiculo, { ms: Math.round(c.tempo * 1000), rastro: c.rastro }) }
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

