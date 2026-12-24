// O HALF-PIPE DOS TÚNEIS (23/12, o dono: "quero que as paredes laterais sejam
// como as bordas de um half-pipe: a gente sobe lá, dá um pulinho e faz
// manobra, até no hyperlapse. Ou, numa velocidade alta, dá até pra dar a
// volta pelo teto"). Só a lógica, sem React nem three: a seção do rio virou um
// tubo fechado (o leito, a curva de baixo, a parede em pé, a curva de cima e o
// vidro do teto), medido por um "perímetro" p (0 no meio do leito, + pro lado
// direito da volta, ±PH no meio do vidro).
//
// As regras (a correção do dono, 23/12):
// - subir a curva é só andar: a gravidade puxa de volta pro leito;
// - passou da BEIRA (o fim da curva de baixo, onde a parede fica em pé) sem
//   o impulso: sai no ar (o pulinho do half-pipe), cai de volta na curva;
// - no ar, um TOQUE rápido na tela (ou espaço) faz uma manobra (giro, mortal,
//   parafuso, em sequência); (23/12) pousa SEMPRE limpo na rampa, com mais embalo;
// - na parede, rápido (≥ vLoop) e com um TOQUE: o impulso do LOOP, que gruda
//   e dá a volta pelo teto enquanto a velocidade aguentar; abaixo, solta e cai
//   (cai de pé, sem morte);
// - no hyperlapse vale o mesmo, na seção (o mesmo controle: virar leva pro lado).
// Tudo o que é gosto fica em HALFPIPE (o dono afina sem mexer no resto).
import { CURVA, LEITO, MEIA, TETO } from "./mapa"

export const HALFPIPE = {
  raioTeto: CURVA, // m: a curva de cima (23/12, o tubo: o mesmo raio da de baixo = um círculo)
  leitoAng: (50 * Math.PI) / 180, // rad: a faixa do chão (os cristais), do fundo do tubo até as plantas, de cada lado
  gCurva: 0.75, // × G: subindo a curva de baixo, a gravidade puxa assim pro leito
  gLoop: 0.35, // × G: grudado no loop, a gravidade pesa só isto (o arcade)
  vLoop: 40, // m/s (144 km/h): o loop só pega acima disto (precisa de drift)
  loopSubida: 0.8, // no impulso do loop, a velocidade vira pra cima até isto do total
  impulsoLoop: 6, // m/s: o impulso do toque no loop
  empurraAr: 1.2, // m/s: saindo da beira, um empurrãozinho pra longe da parede
  giroParede: 2.2, // rad/s: na parede, virar gira a direção (subir ou descer)
  rolarParede: 0.6, // m/s²: o atrito na parede
  toqueMax: 0.22, // s: um toque mais curto que isto é o toque da manobra (segurar = virar)
  durTruque: 0.42, // s: uma manobra
  // (23/12, o dono: "o player cai sempre certinho no chão com mais embalo; o pulo sempre cai na rampa")
  bonusPouso: 0.08, // o pulo limpo: pousa com +8% da velocidade de quando saiu
  bonusTruque: 0.06, // cada manobra fechada soma mais 6% (nunca tira; sem "pousou torto")
  pousoAlvo: 0.55, // rad: o pulo é mirado pra pousar aqui na curva de baixo (0 = a borda do leito, π/2 = a beira)
  arMin: 0.55, arMax: 1.15, // s: quanto dura o voo do pulo (cresce com o embalo de subida)
  // no hyperlapse
  ladoParedeHyper: 14, // m/s: virando na parede, anda no perímetro assim
  loopHyper: 34, // m/s: o impulso do loop no hyperlapse (dá a volta em ~3 s)
  gHyper: 0.6, // × G: solto na curva, escorrega de volta assim
} as const

export const TRUQUES = ["360", "MORTAL", "PARAFUSO"] as const
export type Truque = { tipo: (typeof TRUQUES)[number]; t: number }

// ── a seção (meia, do meio do leito até o meio do vidro) ──
const R = CURVA, RT = HALFPIPE.raioTeto
export const A0 = LEITO // o fim do leito
export const A1 = A0 + (Math.PI * R) / 2 // a BEIRA: o fim da curva de baixo
export const A2 = A1 + (TETO - R - RT) // o fim da parede em pé
export const A3 = A2 + (Math.PI * RT) / 2 // o começo do vidro
export const PH = A3 + (MEIA - RT) // o meio do vidro (meio perímetro)
export const PLOOP = 2 * PH - 2 * LEITO // da borda do leito, a volta inteira até a outra borda
/** (23/12, o tubo) a faixa do chão, em metros de perímetro de cada lado do fundo (o "leito" do tubo) */
export const BANDA = LEITO + CURVA * HALFPIPE.leitoAng
/** a lateral de um ponto do tubo na altura y (o lado de dentro da parede) */
export const lateralEm = (y: number) => LEITO + Math.sqrt(Math.max(0, CURVA * CURVA - (y - CURVA) ** 2))

export type Ponto = { l: number; y: number; tl: number; ty: number }
function meia(p: number, o: Ponto): Ponto {
  if (p <= A0) { o.l = p; o.y = 0; o.tl = 1; o.ty = 0 }
  else if (p <= A1) { const f = (p - A0) / R; o.l = LEITO + R * Math.sin(f); o.y = R * (1 - Math.cos(f)); o.tl = Math.cos(f); o.ty = Math.sin(f) }
  else if (p <= A2) { o.l = MEIA; o.y = R + (p - A1); o.tl = 0; o.ty = 1 }
  else if (p <= A3) { const f = (p - A2) / RT; o.l = MEIA - RT + RT * Math.cos(f); o.y = TETO - RT + RT * Math.sin(f); o.tl = -Math.sin(f); o.ty = Math.cos(f) }
  else { o.l = MEIA - RT - (p - A3); o.y = TETO; o.tl = -1; o.ty = 0 }
  return o
}
/** o perímetro p dá a volta (−PH, PH] */
export const embrulha = (p: number) => { let q = ((p + PH) % (2 * PH) + 2 * PH) % (2 * PH) - PH; if (q <= -PH) q += 2 * PH; return q }
/** o ponto da seção no perímetro p (l: lateral, + à direita; y: altura) e a tangente no sentido de p crescente. A normal pra dentro é (−ty, tl) */
export function secao(p: number, o: Ponto = { l: 0, y: 0, tl: 1, ty: 0 }): Ponto {
  const q = embrulha(p)
  if (q >= 0) return meia(q, o)
  meia(-q, o); o.l = -o.l; o.ty = -o.ty
  return o
}
/** o perímetro do ponto da seção mais perto de (l, y) */
export function perimetroDe(l: number, y: number): number {
  const al = Math.abs(l), cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  let best = Infinity, p = 0
  const tenta = (d: number, q: number) => { if (d < best) { best = d; p = q } }
  { const x = cl(al, 0, LEITO); tenta(Math.hypot(al - x, y), x) }
  { const f = cl(Math.atan2(al - LEITO, R - y), 0, Math.PI / 2); tenta(Math.hypot(al - (LEITO + R * Math.sin(f)), y - R * (1 - Math.cos(f))), A0 + R * f) }
  { const yy = cl(y, R, TETO - RT); tenta(Math.hypot(al - MEIA, y - yy), A1 + yy - R) }
  { const f = cl(Math.atan2(y - (TETO - RT), al - (MEIA - RT)), 0, Math.PI / 2); tenta(Math.hypot(al - (MEIA - RT + RT * Math.cos(f)), y - (TETO - RT + RT * Math.sin(f))), A2 + RT * f) }
  { const x = cl(al, 0, MEIA - RT); tenta(Math.hypot(al - x, y - TETO), A3 + (MEIA - RT - x)) }
  return l < 0 ? -p : p
}
/** o chão (a curva de baixo) e o teto (a curva de cima) na lateral |l| */
export function chaoEm(al: number) { return al <= LEITO ? 0 : al >= MEIA ? R : R - Math.sqrt(Math.max(0, R * R - (al - LEITO) ** 2)) }
export function tetoEm(al: number, alto = TETO, comCurva = true) {
  if (!comCurva || al <= MEIA - RT) return alto
  return TETO - RT + Math.sqrt(Math.max(0, RT * RT - (al - (MEIA - RT)) ** 2))
}
/** (l, y) está dentro do tubo? */
export const dentro = (l: number, y: number) => { const al = Math.abs(l); return al < MEIA && y > chaoEm(al) && y < tetoEm(al) }
/** acima da beira (a parede em pé, a curva de cima ou o vidro): sem grudar, solta */
export const acimaDaBeira = (p: number) => { const a = Math.abs(embrulha(p)); return a > A1 + 1e-6 }

/** a manobra no ar: avança e diz quantas fechou (o resto = a que está no meio) */
export function passoTruque(tr: Truque | null, dt: number): { tr: Truque | null; fechou: boolean } {
  if (!tr) return { tr, fechou: false }
  tr.t += dt
  if (tr.t >= HALFPIPE.durTruque) return { tr: null, fechou: true }
  return { tr, fechou: false }
}
/** o ângulo da manobra de agora (rad, 0 → 2π) */
export const anguloTruque = (tr: Truque | null) => (tr ? (Math.min(1, tr.t / HALFPIPE.durTruque) ** 0.8) * Math.PI * 2 : 0)

// (23/12, o dono: "nem o embalo, nem o drift funcionam, nem os pulos e manobras, e o
// teto está invertendo a direção") O TUBO, simples: andar no tubo é andar num
// cilindro. Pra frente o embalo automático (e o drift, que acende o turbo); virar
// leva pro lado do piloto pela volta do tubo (dá a volta inteira, pelo teto, sem
// cair); um toque (ou espaço) pula pra dentro do tubo e, no ar, cada toque é uma
// manobra; pousa sempre limpo, mais rápido. Tudo o que é gosto fica aqui.
export const TUBO = {
  lado: 9, // m/s: virando devagar (sem drift), anda pro lado assim
  ladoDrift: 16, // m/s: no drift, anda pro lado assim (dá a volta no tubo em ~6 s)
  resposta: 5, // 1/s: quão rápido o lado responde ao dedo
  angDrift: (32 * Math.PI) / 180, // rad: no drift o nariz fica assim de lado
  giraDrift: 7, // 1/s: o nariz vai pro lado assim
  voltaNariz: 5, // 1/s: soltou, o nariz volta pro rumo assim
  g: 0.35, // × G: devagar, a gravidade puxa de leve pro fundo (o pêndulo)
  vGruda: 30, // m/s: acima disto a gravidade não puxa mais (gruda em qualquer lugar)
  pulo: 9, // m/s: o pulo sai pra dentro do tubo assim
  gPulo: 1.1, // × G: no pulo, a força que traz de volta pra superfície
  // (23/12, o dono: "o drift ainda não tá rolando") O DRIFT DA KOMBI (estrada/Corrida.tsx):
  // virar rápido solta a traseira; a carroceria GIRA pra dentro (giro/torque, não fica
  // presa num ângulo) e o embalo continua levando pra onde ia: anda de lado, atrasado.
  // Segurar sustenta (~40°), contraesterçar joga pro outro lado (o pêndulo), soltar
  // endireita. Acabou (ou trocou de lado) depois de turboMin s: o TURBO dá o tranco.
  torqueDentro: 1.7, torqueContra: 2.6, voltaDentro: 2.4, voltaSolto: 7, amortGiro: 3,
  giroEntrada: 2.2, // rad/s: o giro da carroceria quando a traseira solta
  derivaMax: (55 * Math.PI) / 180,
  ladoDeriva: 0.6, // o lado anda a sin(deriva) × velocidade × isto
  segueLado: 1.8, // 1/s: o andar de lado segue o nariz assim (atrasado: escorrega)
  turboMin: 0.6, // s de drift pra o turbo pegar
  turboT: 1.8, // s: o turbo mais longo
  turboTranco: 12, // m/s: o tranco mais forte (driftT × 3,5, até isto)
  turboEmpurra: 16, // m/s²: enquanto o turbo dura
  // (23/12, o dono: "no hyperlapse o controle está meio sem liberdade") lá dentro o lado
  // segurando acelera pela volta até ladoHyperMax; soltando, para em ~1 s (24/12, o dono: "sem controle")
  ladoHyperAcel: 90, ladoHyperMax: 30, ladoHyperPlana: 2.2, ladoHyperContra: 3,
  puloHyper: 12, gHyper: 0.45, // o pulo lá dentro é mais alto e flutua
  // (24/12, o dono: "flutua livremente, como se não houvesse chão") no hyperlapse não pousa:
  // voa a flutua m da parede (mola macia + boia); cada toque = manobra + impulso pro meio
  flutua: 3.2, flutuaMax: 11, molaFlutua: 5, amortFlutua: 3.2, puloFlutua: 7, boia: 0.5, boiaHz: 0.3,
} as const
