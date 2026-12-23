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
  // (24/12, o dono: "o subir do bico e descer do bico da kombi tem que ser mais leve")
  // o bico vira uma mola criticamente amortecida (sem tranco no aperto, sem parada
  // seca na volta). Antes: pitchMax 0,75 / giro linear 1,8 rad/s / volta linear 1,2 rad/s
  pitchMax: 0.6, // rad (~34°): o quanto o bico inclina no máximo (era 0,75 ≈ 43°)
  pitchVel: 1.1, // rad/s: o giro mais rápido possível (era 1,8, e já no primeiro quadro)
  resposta: 3.2, // 1/s: a mola segurando a seta (~83% do máximo em 1 s, ~99% em 2 s)
  pitchVolta: 2.2, // 1/s: a mola da volta pro reto quando solta (era 1,2 rad/s linear)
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

/** o estado do bico: p = ângulo (rad, + = pra cima), w = giro (rad/s) */
export type Bico = { p: number; w: number }

/**
 * o bico: entrada +1 (levanta), −1 (abaixa), 0 (volta pro reto). Uma mola
 * criticamente amortecida puxa p pro alvo (entrada × pitchMax): começa e chega
 * devagar, sem tranco. Mexe em `b` e devolve o p novo. Nada alocado.
 */
export function passoPitch(b: Bico, entrada: number, dt: number): number {
  const alvo = sat(entrada, -1, 1) * VOO_AR.pitchMax
  const om = entrada !== 0 ? VOO_AR.resposta : VOO_AR.pitchVolta
  b.w = sat(b.w + (om * om * (alvo - b.p) - 2 * om * b.w) * dt, -VOO_AR.pitchVel, VOO_AR.pitchVel)
  b.p = sat(b.p + b.w * dt, -VOO_AR.pitchMax, VOO_AR.pitchMax)
  // soltou e já está quase reto: encosta no zero (aplicaPitch só age com p ≠ 0)
  if (entrada === 0 && Math.abs(b.p) < 0.002 && Math.abs(b.w) < 0.01) { b.p = 0; b.w = 0 }
  return b.p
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

// A CÂMERA DO VOO (24/12, o dono: "a camera subir e ver sempre a kombi de cima. para
// podermos ver o que tem por trás, senão você sobe e só vê céu, não dá pra ter noção
// do que acontece"). No ar, a câmera sobe e deita: olha a Kombi de cima e de trás
// (35°–55° pra baixo), o chão e o caminho na tela. Quanto mais alto e mais rápido,
// mais alta e mais longe, com a Kombi sempre no quadro. O bico não arrasta o olhar
// pro céu (o rumo é o do plano). O Corrida.tsx mistura com a câmera do chão (vooMix).
export const CAM_VOO = {
  hMin: 1.5, // m acima do chão: abaixo disso é pulo, a câmera é a do chão
  hRampa: 8, // m: de hMin até hMin + hRampa a câmera do voo entra toda
  entra: 1.6, // 1/s: o quanto ela entra (sem pulo de câmera)
  sai: 1.2, // 1/s: o quanto ela volta pro chão depois do pouso
  dist: 13, // m: o braço perto do chão
  distAlt: 16, // m a mais lá no alto (cheio em hCheia)
  distVel: 9, // m a mais na velocidade cheia (vCheia)
  hCheia: 120, // m de altura pro braço e o ângulo cheios
  vCheia: 340, // m/s (a barreira do som)
  angMin: 0.68, // rad (~39°) o braço perto do chão (olhando ~36° pra baixo)
  angMax: 0.96, // rad (~55°) lá no alto (olhando ~50° pra baixo)
  frente: 0.1, // × o braço: o olhar um pouco à frente da Kombi (o caminho aparece)
  suave: 2.5, // 1/s: o braço e o ângulo não pulam quando a altura muda de repente
}

/** o enquadramento do voo: escreve em `o` o braço (m), o ângulo (rad) e o olhar à frente (m) */
export function enquadraVoo(hAr: number, v: number, o: { dist: number; ang: number; frente: number }): void {
  const kH = sat(hAr / CAM_VOO.hCheia, 0, 1), kV = sat(Math.abs(v) / CAM_VOO.vCheia, 0, 1)
  const eH = kH * (2 - kH) // sobe rápido no começo
  o.dist = CAM_VOO.dist + CAM_VOO.distAlt * eH + CAM_VOO.distVel * kV
  o.ang = CAM_VOO.angMin + (CAM_VOO.angMax - CAM_VOO.angMin) * eH
  o.frente = o.dist * CAM_VOO.frente
}

/** o quanto a câmera do voo vale (0–1, antes de suavizar): no ar e acima de hMin */
export function vooMixAlvo(noAr: boolean, hAr: number): number {
  return noAr ? sat((hAr - CAM_VOO.hMin) / CAM_VOO.hRampa, 0, 1) : 0
}
