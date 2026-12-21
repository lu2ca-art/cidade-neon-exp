// O CONTROLE DOS VEÍCULOS (21/12, o dono: "trocar as acrobacias que podemos
// fazer com o carro e com os veículos, para freio"). Só a lógica, sem React nem
// three: os números da velocidade no chão e o que os dois lados da tela querem
// dizer. A Corrida (estrada/Corrida.tsx) lê isto no passo fixo; o teste também.

// (21/12, o dono: "no chão a Kombi vai até 140 km/h") a máxima fora das pistas.
// Nas pistas continua a regra km/h = 2 × BPM da faixa (velPista, não mexe aqui).
// O turbo fica na mesma proporção de antes (69,4 → 88 m/s, +27%): ~178 km/h.
// A moto e o patins baixam na mesma proporção (×0,56): moto 185 → 104 km/h,
// patins 150 → 84 km/h. A ré não muda (15 m/s).
const PROPORCAO = 140 / 250
export const CONTROLE = {
  vChao: 140 / 3.6, // m/s (38,9)
  vTurbo: (140 / 3.6) * (88 / 69.4), // m/s (~49,3 = ~178 km/h)
  vMoto: (185 / 3.6) * PROPORCAO, // m/s (~28,8 = ~104 km/h)
  vPatins: (150 / 3.6) * PROPORCAO, // m/s (~23,3 = ~84 km/h)
  // o soco do Horizon continua 30 m/s² (suavizando até a máxima): no chão, 0 → 90%
  // da máxima em ~3 s e ~95% em ~3,9 s; nas pistas segue igual a antes
  acel: 30,
  freio: 30,
  vRe: 15, // ré: m/s
  // a câmera na ré: dá a volta pra frente da Kombi quando ela anda de ré a mais
  // que isto (m/s), e volta pra trás quando passa disto pra frente
  reLiga: 1,
  reDesliga: 0.5,
  reGiroS: 0.9, // quanto tempo (s) a câmera leva pra dar a meia-volta
} as const

export type AcaoToque = "acelera" | "freia" | "re" | "solto"
// freou = os dois lados ficaram apertados juntos e ainda tem dedo na tela
export type MemToque = { freou: boolean }
export type SaidaToque = { acao: AcaoToque; vira: -1 | 0 | 1; freio: boolean; semGas: boolean }

/**
 * Os dois lados da tela (21/12, o dono):
 * - os dois apertados = freia; parada e ainda segurando = dá ré;
 * - soltou um lado depois de frear: segue no embalo desacelerando (sem
 *   acelerar) e o lado que ficou apertado vira pra ele;
 * - tirou todos os dedos: volta o acelerador automático do celular;
 * - um lado só (sem ter freado) = acelera e vira pra aquele lado.
 * v = a velocidade agora (m/s, negativa de ré), pra dizer se freia ou dá ré.
 */
export function lerToque(esq: boolean, dir: boolean, v: number, mem: MemToque): SaidaToque {
  if (esq && dir) {
    mem.freou = true
    return { acao: v > 0.8 ? "freia" : "re", vira: 0, freio: true, semGas: true }
  }
  if (!esq && !dir) mem.freou = false
  const vira = esq ? -1 : dir ? 1 : 0
  return { acao: mem.freou ? "solto" : "acelera", vira, freio: false, semGas: mem.freou }
}

/**
 * O pedal num passo (o mesmo do jogo): acelerador, freio e ré, ou solto.
 * Devolve a velocidade nova. vmax = a máxima de agora (chão, pista, turbo...).
 */
export function pedal(v: number, gas: boolean, freio: boolean, vmax: number, dt: number, acel: number = CONTROLE.acel): number {
  if (freio) return v > 0.8 ? Math.max(0, v - CONTROLE.freio * dt) : Math.max(-CONTROLE.vRe, v - 9 * dt)
  if (gas) return v < 0 ? Math.min(0, v + CONTROLE.freio * dt) : v + acel * Math.max(0, 1 - v / vmax) * dt
  // solto: vai perdendo embalo sozinha (pra frente ou de ré)
  const atrito = (2.2 + 0.006 * v * v) * dt
  return Math.abs(v) <= atrito ? 0 : v - Math.sign(v) * atrito
}

/** a câmera está na ré? (com folga pra não piscar perto de parar) */
export function cameraDeRe(antes: boolean, v: number): boolean {
  if (v < -CONTROLE.reLiga) return true
  if (v > CONTROLE.reDesliga) return false
  return antes
}
