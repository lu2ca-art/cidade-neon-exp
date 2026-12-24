// O TÚNEL DO FLUXO (24/12, o dono: "o fluxo visual podia poupar algumas curvas e
// transformar o hyperlapse num túnel mais fluxo, com menos variações nos eixos de
// visão"). A volta de verdade tem curvas fechadas nos salões (~110° a cada 100 m):
// a 1 000 m/s isso é um tranco por segundo. No hyperlapse o piloto sai da volta e
// corre num túnel só dele: uma volta enorme (raio FLUXO.R), longe e no alto, sem
// nada em volta, com curvas largas e suaves (FLUXO.ondas ondas de FLUXO.onda m pro
// lado). O metro da volta (hyperD) segue contando a volta de verdade; saindo do
// hyperlapse o piloto volta pro tubo onde a volta de verdade estaria.
import type { Pose } from "./corrida"
import { CURVA } from "./mapa"

export const FLUXO = {
  R: 20000, // m: o raio da volta do fluxo (curva quase reta)
  y: 1500, // m: no alto, longe da cidade (a névoa do hyperlapse esconde tudo)
  onda: 200, // m pro lado: as curvas largas (a 4 300 km/h o nariz gira no máximo ~20°/s)
  ondas: 24, // ondas na volta inteira (~5 km cada: a 1 200 m/s, uma a cada ~4 s)
  // (24/12, o dono: "o boneco flutuando, sem sentir o piso") o piloto voa a
  // raio × CURVA do eixo, sem tocar a parede; um balanço leve de boia
  raio: 0.5,
  boia: 0.6, boiaHz: 0.27,
} as const

/** o ponto do túnel do fluxo a "d" metros (o chão do tubo, como naVolta com lado 0) */
export function naFluxo(d: number, out: Pose): Pose {
  const F = FLUXO, th = d / F.R, k = F.ondas
  const r = F.R + F.onda * Math.sin(k * th), dr = F.onda * k * Math.cos(k * th)
  const sn = Math.sin(th), cs = Math.cos(th)
  const tx0 = dr * sn + r * cs, tz0 = dr * cs - r * sn, L = Math.hypot(tx0, tz0) || 1
  const tx = tx0 / L, tz = tz0 / L
  out.x = r * sn; out.z = r * cs; out.y = F.y
  out.yaw = Math.atan2(tx, tz); out.incl = 0
  out.nx = tz; out.nz = -tx // a direita de quem anda
  return out
}

const VOLTA_TUBO = 2 * Math.PI * CURVA
/** o lado (m na volta do tubo) de volta pro meio: −VOLTA_TUBO/2..VOLTA_TUBO/2 */
export function embrulhaFluxo(p: number): number {
  return ((((p + VOLTA_TUBO / 2) % VOLTA_TUBO) + VOLTA_TUBO) % VOLTA_TUBO) - VOLTA_TUBO / 2
}
