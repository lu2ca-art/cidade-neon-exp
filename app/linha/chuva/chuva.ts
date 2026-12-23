// O CHAFARIZ TÓXICO (23/12, o dono: a chuva tóxica cai SÓ em volta da torre central,
// parada, "como um espelho d'água, um chafariz tóxico", tomando praticamente o centro
// da cratera; acaba a parede de gás estilo Fortnite que varria o mapa).
//
// Antes (21/12) a torre lançava de tempos em tempos uma frente que crescia até cobrir a
// ilha e um refúgio que fechava em volta da missão. Isso saiu: agora a zona é FIXA, um
// círculo em volta do centro da cratera (raio RAIO_CHAFARIZ_M, mapaCratera.ts), sempre
// chovendo. As bocas dos túneis (os canos, LAGO.bocas) ficam protegidas: em volta de
// cada uma, uma bolha seca (CHAFARIZ.secoBoca), pra entrada ser sempre livre.
// O visual furta-cor (a névoa química, aurora boreal) continua: ChuvaToxica.tsx desenha
// a chuva caindo do óculo da cúpula num funil em volta da torre e o lago tóxico raso no
// chão; ChuvaTela.tsx o véu e o som quando a Kombi está dentro.
// (23/12, a cúpula: chuva/cupula.ts) a zona agora é O LAGO em volta da base da torre
// (raio 200, era 330): onde a chuva cai é onde a Kombi enferruja.
//
// Só a lógica, sem three nem React (testável no bun: scripts/chuva-conferir.ts).
// Quem anda o mundo (estrada/Corrida.tsx, no passo fixo) chama passoChuva com onde o
// jogador está; o resto só LÊ o CHUVA_ESTADO.
//
// A ferrugem: com a Kombi dentro, `ferrugem` (0–1) sobe; fora, desce. Se ela passar de
// CHAFARIZ.quebraEm, a Kombi QUEBRA (`presa`): a ferrugem fica em 1 até o conserto na
// oficina (quem salva e conserta: page.tsx, com disco/quebra.ts).

import { CRATERA, bocaDoLago, LAGO } from "../disco/historia"
import { RAIO_CHAFARIZ_M } from "../estrada/mapaCratera"

// ── os números (o designer ajusta aqui) ──
export const CHAFARIZ = {
  raio: RAIO_CHAFARIZ_M, // m do centro da cratera: até aqui chove cheio (mapaCratera.ts)
  borda: 8, // m: pra fora do raio (a borda do lago) a chuva vai de cheia a 0, acabando na base da cúpula (lago 292 + 8 = 300)
  // (23/12, o dono: "impenetrável por enquanto") a cúpula barra no chão (cupula.ts, barreira):
  // ninguém entra, e a ferrugem não sobe. true = volta a enferrujar quem entra
  penetravel: false,
  secoBoca: 95, // m em volta da frente de cada boca dos túneis: seco, sempre (o patamar tem 46)
  // a ferrugem (0–1): dentro da chuva cheia, de 0 a 1 em ferrugemSobeS; fora, de 1 a 0 em ferrugemSomeS
  ferrugemSobeS: 3,
  ferrugemSomeS: 20,
  quebraEm: 0.6, // a ferrugem passou disto: a Kombi quebrou (só conserta na oficina)
  quebraVel: 0.45, // quebrada: a fração da velocidade máxima que sobra (sem turbo nem voo)
  // a tela e o som seguem a intensidade no jogador com esse tempo (s)
  entraS: 0.8,
  saiS: 1.4,
}

export interface Ponto { x: number; z: number }

// a torre central: o meio do lago seco (a cratera)
export const TORRE_CHUVA: Ponto = { x: CRATERA.x, z: CRATERA.z }
// as bocas dos túneis (a frente de cada cano): a bolha seca
export const BOCAS_SECAS: Ponto[] = LAGO.bocas.rumos.map((_, n) => { const b = bocaDoLago(n); return { x: b.x, z: b.z } })

export const CHUVA_ESTADO = {
  k: 0, // a intensidade no jogador, suavizada (a tela e o som leem esta)
  kBruto: 0,
  ferrugem: 0, // 0–1: a ferrugem na lataria da Kombi (ferrugem.ts lê)
  quebrou: 0, // quantas vezes a chuva quebrou a Kombi (quem escuta compara)
  presa: false, // a Kombi está quebrada (a ferrugem fica em 1); page.tsx liga pelo save e desliga no conserto
}

const suave = (a: number) => { const u = Math.max(0, Math.min(1, a)); return u * u * (3 - 2 * u) }

/** chove aqui? 0–1. Fixo: o círculo do chafariz, menos as bolhas secas das bocas */
export function dentroDaChuva(x: number, z: number) {
  const C = CHAFARIZ
  const d = Math.hypot(x - TORRE_CHUVA.x, z - TORRE_CHUVA.z)
  let k = suave((C.raio + C.borda - d) / C.borda)
  if (k <= 0) return 0
  for (let i = 0; i < BOCAS_SECAS.length; i++) {
    const b = BOCAS_SECAS[i], db = Math.hypot(x - b.x, z - b.z)
    k *= suave((db - C.secoBoca) / C.borda)
  }
  return k
}

/** a Kombi quebrada (true, vem do save) ou consertada (false, a oficina) */
export function definirKombiPresa(presa: boolean) {
  const E = CHUVA_ESTADO
  E.presa = presa
  E.ferrugem = presa ? 1 : 0
}

/** volta a tela e a ferrugem pro começo (sair do jogo, trocar de save). A quebra vem do save */
export function zerarChuva() {
  const E = CHUVA_ESTADO
  E.k = 0; E.kBruto = 0; E.ferrugem = E.presa ? 1 : 0
}

/**
 * Um passo (dt em s, o passo fixo). x, z = onde o jogador está.
 * protegido = a chuva não pega nele agora (no hyperlapse; numa sala, numa cena).
 * parado = o jogo está pausado (os túneis, uma sala): a tela e o som limpam.
 * Devolve true no passo em que a Kombi quebrou.
 */
export function passoChuva(dt: number, x: number, z: number, protegido = false, parado = false) {
  const C = CHAFARIZ, E = CHUVA_ESTADO
  if (parado) { E.kBruto = 0; E.k = Math.max(0, E.k - dt / C.saiS); return false }
  E.kBruto = protegido ? 0 : dentroDaChuva(x, z)
  const s = E.kBruto > E.k ? dt / C.entraS : dt / C.saiS
  E.k += Math.max(-s, Math.min(s, E.kBruto - E.k))
  if (E.presa) { E.ferrugem = 1; return false }
  // impenetrável: ninguém chega na chuva cheia; se cair dentro (de uma pista), não enferruja
  if (!C.penetravel) { E.ferrugem = Math.max(0, E.ferrugem - dt / C.ferrugemSomeS); return false }
  if (E.kBruto > 0.05) E.ferrugem = Math.min(1, E.ferrugem + (dt / C.ferrugemSobeS) * E.kBruto)
  else E.ferrugem = Math.max(0, E.ferrugem - dt / C.ferrugemSomeS)
  if (E.ferrugem >= C.quebraEm) { E.presa = true; E.ferrugem = 1; E.quebrou++; return true }
  return false
}
