// O DRIFT É A ONDA (21/12, o dono: "se fizer drift certinho, a velocidade
// aumenta exponencialmente [...] por enquanto a única onda do jogo é a
// velocidade"). Só a lógica, sem React nem three: a corrida dos túneis
// (fisica.ts) chama isto no passo fixo; o teste (scripts/drift-conferir.ts) também.
//
// - drift bem feito = o nariz fora da direção em que anda, dentro da faixa boa
//   (angMin–angMax), sem encostar no muro: a velocidade cresce v *= 1 + k·dt,
//   e o k cresce com o tempo de drift seguido (k = k0 + kCresce·t, até kMax);
// - saiu da faixa por pouco (menos que `junta`): o embalo (t) espera o próximo
//   drift (dá pra emendar um lado no outro, em zigue-zague);
// - saiu de vez: o que passou da máxima do veículo vai voltando devagar;
// - bateu no muro: corta o ganho e perde parte do embalo (não zera de vez);
// - passou de multHyper × a máxima: entra no hyperlapse (fisica.ts).
// Tudo o que é gosto fica aqui (o dono afina sem mexer no resto).

const GRAU = Math.PI / 180
export const DRIFT = {
  vMin: 12, // m/s (43 km/h): abaixo disso virar não solta a traseira
  giro: 1.7, // rad/s: no drift o nariz gira isto (não cai com a velocidade)
  aderencia: 2.4, // 1/s: no drift a direção em que anda segue o nariz devagar
  atritoLado: 0.35, // 1/s: um pouco do andar de lado vira atrito
  angMin: 12 * GRAU, // a faixa boa do ângulo do drift
  angMax: 50 * GRAU,
  k0: 0.06, // 1/s: o ganho logo que o drift começa
  kCresce: 0.02, // 1/s²: o ganho sobe com o tempo de drift seguido
  kMax: 0.35, // 1/s: o teto do ganho
  junta: 1.0, // s: fora da faixa por menos que isto, o drift seguido não se perde
  perdaEmbalo: 0.12, // 1/s: fora do drift, o que passou da máxima vai voltando
  perdaBatida: 0.55, // bateu: fica com isto do que passou da máxima
  // o hyperlapse (o estado de sonho)
  multHyper: 3, // × a máxima do veículo: daqui entra (patins ~250 km/h, moto ~380)
  kHyper: 0.08, // 1/s: lá dentro a velocidade segue subindo, mansa
  vHyperMax: 1100, // m/s: o teto lá dentro (~4000 km/h: uma volta de 4 km em ~4 s)
  freioHyper: 0.9, // 1/s: freando lá dentro, a velocidade cai assim
  saiHyper: 0.8, // abaixo de saiHyper × (multHyper × máxima), sai do hyperlapse
} as const

// a memória do drift: t = tempo de drift seguido, fora = há quanto tempo saiu
// da faixa, k = o ganho de agora, bom = está na faixa agora
export type MemDrift = { t: number; fora: number; k: number; bom: boolean }
export const memDrift = (): MemDrift => ({ t: 0, fora: DRIFT.junta, k: 0, bom: false })

/** o ganho do drift: o k de agora em função do tempo de drift seguido */
export const ganhoK = (t: number) => Math.min(DRIFT.kMax, DRIFT.k0 + DRIFT.kCresce * t)

/**
 * Um passo do drift. v = a velocidade (m/s, ≥ 0); ang = o ângulo entre o nariz
 * e a direção em que anda (rad); driftando = virando rápido (a traseira solta);
 * vmax = a máxima do veículo empurrando. Devolve a velocidade nova.
 */
export function passoDrift(v: number, ang: number, driftando: boolean, vmax: number, dt: number, m: MemDrift): number {
  const a = Math.abs(ang)
  m.bom = driftando && v >= DRIFT.vMin && a >= DRIFT.angMin && a <= DRIFT.angMax
  if (m.bom) {
    m.fora = 0
    m.t += dt
    m.k = ganhoK(m.t)
    return v * (1 + m.k * dt)
  }
  m.fora += dt
  if (m.fora <= DRIFT.junta) return v // emendando: o embalo espera
  m.t = 0
  m.k = 0
  return v > vmax ? vmax + (v - vmax) * Math.exp(-DRIFT.perdaEmbalo * dt) : v
}

/** bateu no muro: corta o ganho e perde parte do embalo. Devolve a velocidade nova */
export function batida(v: number, vmax: number, m: MemDrift): number {
  m.t = 0
  m.k = 0
  m.bom = false
  m.fora = DRIFT.junta + 1
  return v > vmax ? vmax + (v - vmax) * DRIFT.perdaBatida : v
}

/** quanto tempo (s) de drift seguido, sem bater, leva pra ir de v0 até v1 */
export function tempoAte(v0: number, v1: number, dt = 1 / 120): number {
  const m = memDrift()
  let v = v0, t = 0
  while (v < v1 && t < 600) { v = passoDrift(v, 30 * GRAU, true, v0, dt, m); t += dt }
  return t
}
