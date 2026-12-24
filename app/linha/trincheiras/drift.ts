// O DRIFT É A ONDA (21/12, o dono: "se fizer drift certinho, a velocidade
// aumenta exponencialmente [...] por enquanto a única onda do jogo é a
// velocidade"). Só a lógica, sem React nem three: a corrida dos túneis
// (fisica.ts) chama isto no passo fixo; o teste (scripts/drift-conferir.ts) também.
//
// (23/12, o dono: a CURVA do drift) só se chega no hyperlapse driftando:
// - 10 s de drift seguido (o zigue-zague emendado conta como seguido) = +50%
//   sobre a máxima do veículo (1,5×);
// - mais 10 s (20 s no total) = entra no hyperlapse (2× a máxima);
// - lá dentro a velocidade dobra a cada dobraHyper s (insano) até frear.
// - drift bem feito = o nariz fora da direção em que anda, dentro da faixa boa
//   (angMin–angMax), sem encostar no muro: o tempo de drift seguido (t) corre e
//   a velocidade segue a curva fatorDrift(t) × a máxima (se estiver abaixo,
//   alcança com acelDrift; acima, não perde);
// - saiu da faixa por pouco (menos que `junta`): emendando, o tempo continua
//   correndo (o zigue-zague é um drift só) e cada troca de lado soma o FLOW;
// - saiu de vez: o que passou da máxima do veículo vai voltando devagar;
// - bateu no muro: corta o drift seguido e perde parte do embalo (não zera de vez);
// - t chegou a tHyper: entra no hyperlapse (fisica.ts).
// Tudo o que é gosto fica aqui (o dono afina sem mexer no resto).

const GRAU = Math.PI / 180
export const DRIFT = {
  vMin: 12, // m/s (43 km/h): abaixo disso virar não solta a traseira
  giro: 1.7, // rad/s: no drift o nariz gira isto (não cai com a velocidade)
  aderencia: 2.4, // 1/s: no drift a direção em que anda segue o nariz devagar
  atritoLado: 0.35, // 1/s: um pouco do andar de lado vira atrito
  angMin: 12 * GRAU, // a faixa boa do ângulo do drift
  angMax: 50 * GRAU,
  angTeto: 42 * GRAU, // segurando a direção, o nariz para aqui (dentro da faixa boa)
  tMeio: 10, // s de drift seguido até fatorMeio × a máxima
  fatorMeio: 1.5,
  tHyper: 20, // s de drift seguido: entra no hyperlapse, a fatorHyper × a máxima
  fatorHyper: 2,
  acelDrift: 10, // m/s²: abaixo da curva, a velocidade alcança ela assim
  junta: 1.0, // s: fora da faixa por menos que isto, o drift seguido não se perde
  // (23/12, o dono: "o drift vira um fluxo contínuo, trocando o equilíbrio de
  // um lado pro outro") o FLOW: cada troca de lado emendada (esquerda → direita
  // → …) soma 1 (aparece no painel; a curva é a mesma)
  flowMax: 10, // o teto do flow
  trocaMin: 0.2, // s: o drift num lado precisa durar isto pra a troca contar
  perdaEmbalo: 0.12, // 1/s: fora do drift, o que passou da máxima vai voltando
  perdaBatida: 0.55, // bateu: fica com isto do que passou da máxima
  // o hyperlapse (o estado de sonho): um fluxo constante até frear
  vHyper: 300, // m/s (~1080 km/h): a velocidade de entrada lá dentro
  // (23/12, o dono: "o hyperlapse insanamente mais rápido com o passar do tempo")
  // lá dentro a velocidade dobra a cada dobraHyper s, até tetoHyper × vHyper
  dobraHyper: 6,
  tetoHyper: 4, // ~1200 m/s (~4 300 km/h) em ~12 s (24/12, o dono: a 9 700 o boneco ficava sem controle)
  rampaHyper: 2.5, // s: da entrada até vHyper (suave)
  freioHyper: 0.9, // 1/s: freando lá dentro, a velocidade cai assim
  saiHyper: 0.8, // abaixo de saiHyper × (fatorHyper × máxima), sai do hyperlapse
  ladoHyper: 9, // m/s: virando lá dentro, anda pro lado assim (o mesmo controle)
  derivaHyper: 0.45, // rad: o nariz de lado no drift lá dentro
} as const

// a memória do drift: t = tempo de drift seguido, fora = há quanto tempo saiu
// da faixa, k = o ganho de agora (1/s, pro painel), bom = está na faixa agora (o TURBO ligado);
// lado = o lado do drift de agora (-1/1), ladoT = há quanto tempo nele,
// flow = quantas trocas de lado emendadas
export type MemDrift = { t: number; fora: number; k: number; bom: boolean; lado: number; ladoT: number; flow: number }
export const memDrift = (): MemDrift => ({ t: 0, fora: DRIFT.junta, k: 0, bom: false, lado: 0, ladoT: 0, flow: 0 })

/** a curva do drift: quantas vezes a máxima do veículo depois de t s de drift seguido */
export function fatorDrift(t: number): number {
  const D = DRIFT
  if (t <= D.tMeio) return 1 + (D.fatorMeio - 1) * (t / D.tMeio)
  return D.fatorMeio + (D.fatorHyper - D.fatorMeio) * Math.min(1, (t - D.tMeio) / (D.tHyper - D.tMeio))
}
/** o ganho (1/s) da curva em t: o quanto ela sobe por segundo, relativo */
export const ganhoK = (t: number) => (fatorDrift(t + 0.01) - fatorDrift(t)) / 0.01 / fatorDrift(t)

/** segue a curva: abaixo dela alcança com acelDrift; acima, não perde */
function naCurva(v: number, vmax: number, t: number, dt: number): number {
  const alvo = vmax * fatorDrift(t)
  return v >= alvo ? v : Math.min(alvo, v + DRIFT.acelDrift * dt)
}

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
    m.k = ganhoK(m.t)
    return naCurva(v, vmax, m.t, dt)
  }
  m.fora += dt
  // emendando (o nariz atravessando o meio no zigue-zague): o drift seguido
  // continua correndo, e a velocidade na curva
  if (m.fora <= DRIFT.junta) { m.t += dt; return naCurva(v, vmax, m.t, dt) }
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
 * quanto tempo (s) de drift seguido, sem bater, leva pra ir de v0 até v1
 * (vmax = a máxima do veículo; v1 = Infinity: até o hyperlapse, t ≥ tHyper).
 * troca = de quantos em quantos segundos troca de lado (0 = um lado só); na
 * troca passa `meio` s fora da faixa (o nariz atravessando o meio)
 */
export function tempoAte(v0: number, v1: number, vmax = v0, dt = 1 / 120, troca = 0, meio = 0.25): number {
  const m = memDrift()
  let v = v0, t = 0, lado = 1, noLado = 0
  while (v < v1 && m.t < DRIFT.tHyper && t < 600) {
    noLado += dt
    if (troca > 0 && noLado >= troca) { lado = -lado; noLado = -meio }
    v = passoDrift(v, noLado < 0 ? 0 : lado * 30 * GRAU, noLado >= 0, vmax, dt, m); t += dt
  }
  return t
}
