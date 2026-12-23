// O VOO MAIS LIVRE (24/12, o dono: "conseguir mirar a ponta da Kombi pra baixo ou
// pra cima e quando eu cair numa rampa, na cratera por exemplo, a velocidade é
// aumentada, um embalo. vamos transformar esse jogo num playground de física")
//
// Três peças, todas puras (o Corrida.tsx só chama; scripts/voo-conferir.ts testa):
//   1. o PITCH no ar: seta pra cima levanta o bico, seta pra baixo (ou o botão do
//      freio no celular) abaixa. Volta sozinho pro reto quando solta.
//   2. o pitch muda a direção do voo: mergulhar troca altura por velocidade (acelera),
//      subir troca velocidade por altura (freia). A conta é a da energia: a
//      gravidade puxa ao longo do bico.
//   3. o EMBALO da rampa: pousou num declive no sentido da descida, a velocidade de
//      queda vira velocidade pra frente (a parte dela ao longo do chão), em vez de
//      parar seco.
// Os números moram aqui pra afinar sem mexer no código.

export const VOO_AR = {
  pitchMax: 0.75, // rad (~43°): o quanto o bico inclina no máximo
  pitchVel: 1.8, // rad/s: o quanto ele gira segurando a seta
  pitchVolta: 1.2, // rad/s: soltou, ele volta pro reto nessa velocidade
  // a gravidade ao longo do bico (fração da G): mergulhando acelera, subindo freia
  ganhoG: 0.9,
  // o quanto a velocidade vertical segue a direção do bico (1/s): o "leme"
  guia: 2.4,
  // mergulhando, o planeio (−10 m/s) não segura: a queda pode ir até isso
  quedaMax: 90,
  vMin: 0, // subindo não dá ré
}

export const EMBALO_RAMPA = {
  // quanto da velocidade ao longo do chão fica no pouso (o resto vira tranco)
  guarda: 0.92,
  // declive mínimo (m/m) pra contar como rampa (o chão plano não dá embalo)
  declMin: 0.06,
  // o ganho máximo de um pouso (m/s), pra não virar canhão
  ganhoMax: 60,
}

const sat = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x)

/** o bico: entrada +1 (levanta), −1 (abaixa), 0 (volta pro reto) */
export function passoPitch(p: number, entrada: number, dt: number): number {
  if (entrada !== 0) return sat(p + entrada * VOO_AR.pitchVel * dt, -VOO_AR.pitchMax, VOO_AR.pitchMax)
  const d = VOO_AR.pitchVolta * dt
  return Math.abs(p) <= d ? 0 : p - Math.sign(p) * d
}

/**
 * o voo com o bico inclinado: devolve a velocidade pra frente (v) e a vertical (vy).
 * Com p = 0 não muda nada. g = a gravidade do veículo.
 */
export function aplicaPitch(v: number, vy: number, p: number, g: number, dt: number): { v: number; vy: number } {
  if (p === 0 || v <= 0) return { v, vy }
  const s = Math.sin(p)
  // a gravidade ao longo do bico: bico pra baixo (s < 0) acelera, pra cima freia
  const nv = Math.max(VOO_AR.vMin, v - g * VOO_AR.ganhoG * s * dt)
  // a vertical segue o bico (o leme), sem passar da queda máxima
  const alvo = nv * Math.tan(p)
  const nvy = sat(vy + (alvo - vy) * Math.min(1, VOO_AR.guia * Math.abs(s) * dt * 2), -VOO_AR.quedaMax, Infinity)
  return { v: nv, vy: nvy }
}

/** o chão do planeio com o bico pra baixo: mergulhando, cai mais rápido que os 10 m/s */
export function pisoPlaneio(v: number, p: number, piso = -10): number {
  if (p >= 0) return piso
  return Math.max(-VOO_AR.quedaMax, Math.min(piso, v * Math.tan(p)))
}

/**
 * o embalo do pouso: `decl` = a inclinação do chão no sentido do movimento (m/m;
 * negativo = descendo), v = pra frente (≥ 0), vy = vertical (negativa caindo).
 * Devolve a velocidade nova pra frente (nunca menor que a de antes).
 */
export function embaloDoPouso(v: number, vy: number, decl: number): number {
  if (decl > -EMBALO_RAMPA.declMin || vy >= 0) return v
  // a velocidade ao longo do chão: a projeção de (v, vy) na tangente (1, decl)
  const ao = (v + vy * decl) / Math.sqrt(1 + decl * decl)
  const nova = ao * EMBALO_RAMPA.guarda
  return nova > v ? Math.min(v + EMBALO_RAMPA.ganhoMax, nova) : v
}
