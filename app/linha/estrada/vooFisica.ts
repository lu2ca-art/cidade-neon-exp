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

// A FOGUETADA (24/12, o dono: "a kombi tem um poder muito maior, tipo um jato que se
// move supersonicamente. não pode ser um levitar leve, tem que ser uma foguetada").
// Com o voo livre (zonas.ts, VOO_KOMBI: vSubida e empuxoExtra), segurar o propulsor:
//   - o CHUTE: no quadro em que aperta, a vertical pula pra `chute` (e pra frente
//     ganha `chuteFrente`), com o soco da câmera (FOV) e o tremor;
//   - no ar, o jato empurra pra frente com a curva de `acelFoguete` até `vAr`
//     (supersônico: o som é 343 m/s); passou de `boom`, o estrondo (SomFoguete.tsx).
export const FOGUETE = {
  chute: 55, // m/s: a vertical no primeiro quadro
  chuteFrente: 30, // m/s somados pra frente no primeiro quadro (já voando)
  acel: 160, // m/s²: o empurrão pra frente parado
  vAr: 380, // m/s: o teto pra frente no jato (~1370 km/h)
  boom: 340, // m/s: a barreira do som
  shakeChute: 1.1, // o tremor do chute
  shakeVoo: 0.22, // o tremor de fundo enquanto o jato empurra
}

/** o empurrão pra frente do jato (m/s²): forte parado, morre perto do teto (vAr) */
export function acelFoguete(v: number): number {
  const k = Math.max(0, v) / FOGUETE.vAr
  return k >= 1 ? 0 : FOGUETE.acel * (1 - k * k)
}

/**
 * a subida no propulsor (sem a gravidade, que o Corrida.tsx tira depois): o empuxo
 * começa equilibrando o peso (g) e cresce com `suave` (0–1) até `cheio`, morrendo
 * perto do teto. Devolve a vertical nova (nunca passa de `teto`).
 */
export function subidaPropulsor(vy: number, suave: number, teto: number, cheio: number, g: number, dt: number): number {
  const empuxo = g + 0.8 + (cheio - g - 0.8) * suave * (1 - Math.max(0, vy) / (teto * 1.3))
  return Math.min(teto, vy + empuxo * dt)
}
