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

// (24/12, segunda volta, o dono: "o voo tá estranho, vê se faz engenharia reversa em
// algum jogo de avião e de carro legal") as regras dos arcades (ver o relatório):
//   - a seta manda na VELOCIDADE do giro, não no ângulo (Godot "Arcade-style
//     Airplane": pitch_speed 0,5 rad/s; Rocket League no ar): segurou, o bico vai
//     subindo devagar; soltou, ele NIVELA sozinho, devagar (o auto-level do Rogue
//     Squadron / Ace Combat), sem mola, sem tranco;
//   - a direção do voo segue o bico aos poucos (o "lift": a velocidade alinha com o
//     nariz numa taxa fixa), então o bico é o volante de verdade, não enfeite;
//   - virando no ar, ela DEITA pro lado (o banco), proporcional à seta, e desdeita
//     quando solta (Godot: lerp com level_speed 3/s, roll ∝ turn_input).
// Antes: alvo de ângulo (mola, pitchMax 0,6, resposta 3,2/s, volta 2,2/s, leme ∝ |sen p|).
export const VOO_AR = {
  // (24/12, o dono: "a flutuação, o tempo que leva pra cair") sem propulsor a Kombi cai pesada:
  // a gravidade dobra caindo e o bico só guia a vertical com a seta segura (antes o "lift"
  // puxava a queda pra zero com o bico quase reto, e ela pairava)
  gQueda: 3.5, // × a G da Kombi descendo sem propulsor (24/12: "mais alta ainda"; era 2,2)

  pitchMax: 0.62, // rad (~36°): o máximo do bico (era 0,6)
  taxa: 0.75, // rad/s: o giro com a seta segura (Godot 0,5; era 1,1 e o alvo pulava)
  resposta: 5, // 1/s: o giro chega na taxa em ~0,4 s (a inércia do nariz)
  nivela: 1.1, // 1/s: soltou, o bico volta pro reto (63% em ~0,9 s, sem passar)
  pitchVel: 0.9, // rad/s: teto do giro (nunca mais rápido que isso)
  // a gravidade ao longo do bico (fração da G): mergulhando acelera, subindo freia
  ganhoG: 0.9,
  // o quanto a velocidade vertical segue a direção do bico (1/s): o "lift". Fixo
  // (antes era × |sen p|: no bico quase reto a Kombi não obedecia)
  guia: 2.2,
  // mergulhando, o planeio (−10 m/s) não segura: a queda pode ir até isso
  quedaMax: 90,
  vMin: 0, // subindo não dá ré
  // o banco (deitar pro lado virando no ar) e a curva no ar
  bancoMax: 0.55, // rad (~32°) com a seta toda (Godot: até 1 rad; aqui uma Kombi)
  bancoSuave: 3, // 1/s: deita e desdeita (Godot level_speed 3)
  giroAr: 1.0, // rad/s: a curva no ar com a seta toda (era 1,1, seco)
  giroSuave: 2.5, // 1/s: a curva entra e sai devagar (sem virar no quadro)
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
 * o bico (arcade): entrada +1 (levanta), −1 (abaixa), 0 (nivela). A entrada pede uma
 * VELOCIDADE de giro (taxa); o giro chega nela com inércia (resposta). Sem entrada,
 * o pedido é voltar pro reto devagar (nivela × p). Mexe em `b` e devolve o p novo.
 */
export function passoPitch(b: Bico, entrada: number, dt: number): number {
  const e = sat(entrada, -1, 1)
  const wAlvo = e !== 0 ? e * VOO_AR.taxa : -b.p * VOO_AR.nivela
  b.w += (wAlvo - b.w) * Math.min(1, VOO_AR.resposta * dt)
  b.w = sat(b.w, -VOO_AR.pitchVel, VOO_AR.pitchVel)
  b.p += b.w * dt
  if (b.p > VOO_AR.pitchMax) { b.p = VOO_AR.pitchMax; if (b.w > 0) b.w = 0 }
  else if (b.p < -VOO_AR.pitchMax) { b.p = -VOO_AR.pitchMax; if (b.w < 0) b.w = 0 }
  // soltou e já está quase reto: encosta no zero (aplicaPitch só age com p ≠ 0)
  if (e === 0 && Math.abs(b.p) < 0.003 && Math.abs(b.w) < 0.01) { b.p = 0; b.w = 0 }
  return b.p
}

/** o estado da curva no ar: banco (rad, + = deita pra direita), giro (rad/s do rumo) */
export type Curva = { banco: number; giro: number }

/**
 * a curva no ar: `steer` (−1…1, + = direita, como j.steer). Escreve em `c` o banco
 * (o quanto deita) e o giro do rumo (rad/s; o Corrida.tsx faz rumo −= giro·dt).
 */
export function passoCurva(c: Curva, steer: number, dt: number): void {
  const s = sat(steer, -1, 1)
  c.banco += (s * VOO_AR.bancoMax - c.banco) * Math.min(1, VOO_AR.bancoSuave * dt)
  c.giro += (s * VOO_AR.giroAr - c.giro) * Math.min(1, VOO_AR.giroSuave * dt)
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
  const nvy = sat(vy + (alvo - vy) * Math.min(1, VOO_AR.guia * dt), -VOO_AR.quedaMax, Infinity)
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
  // (24/12, segunda volta) o chute não é mais um teleporte da vertical: o impulso
  // entra em `chuteDura` com a curva easeOut (forte no começo, morrendo), como o
  // boost do Rocket League (a força entra em poucos quadros, não num quadro só)
  chute: 55, // m/s: o total da vertical do chute
  chuteFrente: 30, // m/s: o total pra frente (já voando)
  chuteDura: 0.35, // s: o tempo do chute
  acel: 160, // m/s²: o empurrão pra frente parado
  vAr: 380, // m/s: o teto pra frente no jato (~1370 km/h)
  boom: 340, // m/s: a barreira do som
  shakeChute: 0.8, // o tremor do chute (era 1,1)
  shakeVoo: 0.06, // o tremor de fundo do jato (era 0,22: o tremor fica só no boost)
  shakeBoom: 0.9, // o tremor da barreira do som (era 1,3)
}

/** a fração do chute que entra neste quadro (t = segundos desde o aperto): easeOut quadrático */
export function fracChute(t: number, dt: number): number {
  const T = FOGUETE.chuteDura
  if (t >= T) return 0
  const F = (x: number) => { const u = sat(x / T, 0, 1); return 1 - (1 - u) * (1 - u) }
  return F(t + dt) - F(t)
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

// A CÂMERA DO VOO (24/12, segunda volta). As regras que vieram dos jogos:
//   - Rocket League (os pros: distância 270, altura 100, ângulo −3°, FOV 110 horizontal,
//     rigidez 0,35–0,5): o braço fica ATRÁS e um pouco acima (atan(100/270) ≈ 20°),
//     a ~2,3 Kombis; a rigidez < 1 é o atraso da posição (a mola do braço);
//   - "50 Game Camera Mistakes" (John Nesky, GDC 2014): a câmera segue a intenção do
//     jogador (o rumo, não o bico), nunca corta, nunca gira o horizonte sozinha, e
//     mostra pra onde você vai (olhar à frente na direção da velocidade);
//   - o dono: "ver sempre a Kombi de cima" e o chão: no ar o olhar desce 22°–32° (o
//     chão e o horizonte juntos; antes era 36°–50°, o chão tomava a tela e o
//     horizonte sumia, o voo parecia mapa).
// Mais rápido, mais longe (a velocidade aparece no chão passando, não na Kombi).
export const CAM_VOO = {
  hMin: 1.5, // m acima do chão: abaixo disso é pulo, a câmera é a do chão
  hRampa: 8, // m: de hMin até hMin + hRampa a câmera do voo entra toda
  entra: 2.5, // 1/s: entra rápido e sem pulo
  sai: 1.2, // 1/s: o quanto ela volta pro chão depois do pouso
  dist: 10, // m: o braço, fixo (perto, a Kombi grande na tela)
  distAlt: 0, // (24/12, o dono: "a camera que afasta fica horrivel") não afasta mais com a altura
  distVel: 0, // nem com a velocidade
  hCheia: 120, // m de altura pro ângulo cheio
  vCheia: 340, // m/s (a barreira do som)
  angMin: 0.5, // rad (~29°) o braço perto do chão: o olhar desce ~22° (era 0,68)
  angMax: 0.5, // rad: igual ao de baixo (o ângulo não muda com a altura)
  frente: 0.15, // × o braço: o olhar um pouco à frente
  frenteVy: 0.18, // s: subindo/mergulhando, o olhar vai junto (vy × isso, com teto)
  frenteVyMax: 0, // m (24/12: zerado, a câmera não sobe/desce sozinha na queda)
  suave: 2.5, // 1/s: o braço e o ângulo não pulam quando a altura muda de repente
  rolaBanco: 0.25, // o horizonte deita isso × o banco da Kombi (Ace Combat: a câmera acompanha pouco)
  // o FOV no ar (vertical; o FOV 110 horizontal do RL é ~78° vertical em 16:9)
  fovBase: 62,
  fovVel: 8, // ° a mais na barreira do som (era 16: parecia afastar)
  fovMax: 72,
}

/** o enquadramento do voo: escreve em `o` o braço (m), o ângulo (rad) e o olhar à frente (m) */
export function enquadraVoo(hAr: number, v: number, o: { dist: number; ang: number; frente: number }): void {
  const kH = sat(hAr / CAM_VOO.hCheia, 0, 1), kV = sat(Math.abs(v) / CAM_VOO.vCheia, 0, 1)
  const eH = kH * (2 - kH) // sobe rápido no começo
  const eV = kV * (2 - kV)
  o.dist = CAM_VOO.dist + CAM_VOO.distAlt * eH + CAM_VOO.distVel * eV
  o.ang = CAM_VOO.angMin + (CAM_VOO.angMax - CAM_VOO.angMin) * eH
  o.frente = o.dist * CAM_VOO.frente
}

/** o olhar acompanha a subida e o mergulho (m, + = pra cima), com teto */
export function olharVertical(vy: number): number {
  return sat(vy * CAM_VOO.frenteVy, -CAM_VOO.frenteVyMax, CAM_VOO.frenteVyMax)
}

/** o FOV do voo (graus, vertical): abre com a velocidade, com teto */
export function fovVoo(v: number): number {
  const k = sat(Math.abs(v) / CAM_VOO.vCheia, 0, 1)
  return Math.min(CAM_VOO.fovMax, CAM_VOO.fovBase + CAM_VOO.fovVel * k * (2 - k))
}

/** o quanto a câmera do voo vale (0–1, antes de suavizar): no ar e acima de hMin */
export function vooMixAlvo(noAr: boolean, hAr: number): number {
  return noAr ? sat((hAr - CAM_VOO.hMin) / CAM_VOO.hRampa, 0, 1) : 0
}

// O POUSO TORTO (24/12, skate 3: o ângulo da prancha contra o chão na hora do pouso decide se
// o skatista cai; soltou o flick a tempo, a prancha volta e ele pousa). Aqui a "prancha" é o
// bico da Kombi (passoPitch nivela sozinho quando solta a seta): pousar com o bico muito
// diferente do chão bate. Mergulhar NUMA DESCIDA no mesmo ângulo é limpo (e dá o embalo)
export const POUSO = {
  torto: 0.5, // rad (~29°) de diferença entre o bico e o chão: daqui pra cima bate (o bico vai até 0,62)
  tMin: 0.35, // s no ar: pulinho não bate
  guarda: 0.4, // a velocidade que sobra da batida
}

/**
 * o pouso bateu? `p` = o bico (rad, + = pra cima), `decl` = a inclinação do chão no sentido
 * do movimento (m/m, negativo = descida), `tempoAr` em s.
 */
export function pousoTorto(p: number, decl: number, tempoAr: number): boolean {
  if (tempoAr < POUSO.tMin) return false
  return Math.abs(p - Math.atan(decl)) > POUSO.torto
}
