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
  // (23/12, o dono: "o drift vira um fluxo contínuo, trocando o equilíbrio de
  // um lado pro outro") o FLOW: cada troca de lado emendada (esquerda → direita
  // → …) soma 1 e o ganho fica (1 + flowBonus·flow) vezes maior
  flowBonus: 0.18, // +18% no ganho por troca emendada
  flowMax: 10, // o teto do flow
  trocaMin: 0.2, // s: o drift num lado precisa durar isto pra a troca contar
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
// da faixa, k = o ganho de agora, bom = está na faixa agora (o TURBO ligado);
// lado = o lado do drift de agora (-1/1), ladoT = há quanto tempo nele,
// flow = quantas trocas de lado emendadas
export type MemDrift = { t: number; fora: number; k: number; bom: boolean; lado: number; ladoT: number; flow: number }
export const memDrift = (): MemDrift => ({ t: 0, fora: DRIFT.junta, k: 0, bom: false, lado: 0, ladoT: 0, flow: 0 })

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
    const lado = ang > 0 ? 1 : -1
    if (lado !== m.lado) {
      // trocou de lado emendado: o flow sobe (o embalo não se perde)
      if (m.lado !== 0 && m.ladoT >= DRIFT.trocaMin) m.flow = Math.min(DRIFT.flowMax, m.flow + 1)
      m.lado = lado; m.ladoT = 0
    }
    m.ladoT += dt
    m.fora = 0
    m.t += dt
    m.k = ganhoK(m.t) * (1 + DRIFT.flowBonus * m.flow)
    return v * (1 + m.k * dt)
  }
  m.fora += dt
  if (m.fora <= DRIFT.junta) return v // emendando: o embalo (e o flow) espera
  m.t = 0
  m.k = 0
  m.flow = 0; m.lado = 0; m.ladoT = 0
  return v > vmax ? vmax + (v - vmax) * Math.exp(-DRIFT.perdaEmbalo * dt) : v
}

/** bateu no muro: corta o ganho e perde parte do embalo. Devolve a velocidade nova */
export function batida(v: number, vmax: number, m: MemDrift): number {
  m.t = 0
  m.k = 0
  m.bom = false
  m.flow = 0; m.lado = 0; m.ladoT = 0
  m.fora = DRIFT.junta + 1
  return v > vmax ? vmax + (v - vmax) * DRIFT.perdaBatida : v
}

/**
 * quanto tempo (s) de drift seguido, sem bater, leva pra ir de v0 até v1.
 * troca = de quantos em quantos segundos troca de lado (0 = um lado só); na
 * troca passa `meio` s fora da faixa (o nariz atravessando o meio)
 */
export function tempoAte(v0: number, v1: number, dt = 1 / 120, troca = 0, meio = 0.25): number {
  const m = memDrift()
  let v = v0, t = 0, lado = 1, noLado = 0
  while (v < v1 && t < 600) {
    noLado += dt
    if (troca > 0 && noLado >= troca) { lado = -lado; noLado = -meio }
    v = passoDrift(v, noLado < 0 ? 0 : lado * 30 * GRAU, noLado >= 0, v0, dt, m); t += dt
  }
  return t
}
