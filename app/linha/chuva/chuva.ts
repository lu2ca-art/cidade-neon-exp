// A CHUVA TÓXICA (21/12, o dono: "temos que criar um fator perigo: a chuva que a
// torre central lança de tempos em tempos. Essa chuva é a tal da água (suja), ela
// é tipo o gás do Fortnite. A chuva tóxica faz a pessoa se mover pra direção que
// ela tem que ir. Se ela não se mover, vai ter que enfrentar uma chuva horrível,
// que não dá pra ver nem ouvir nada, e só para quando ela sai da área").
//
// Só a lógica, sem three nem React (testável no bun: scripts/chuva-conferir.ts).
// Quem anda o mundo (estrada/Corrida.tsx, no passo fixo) chama passoChuva com
// onde o jogador está; a cortina (ChuvaToxica.tsx), a tela suja e o som
// (ChuvaTela.tsx) só LEEM o CHUVA_ESTADO.
//
// A FORMA DA ZONA: duas bolas no chão (plano x,z).
//   - a FRENTE: sai da torre central (o meio do lago seco) e cresce até cobrir a
//     ilha inteira (raio rc, da torre);
//   - o REFÚGIO: a região da missão (o alvo), um círculo que começa grande e
//     vai se fechando até o raio final (raio rs, do alvo). Ao contrário do
//     Fortnite, o lugar seguro é o da missão.
//   Chove onde a frente já chegou E fora do refúgio. Assim a parede nasce na
//   torre, varre o mapa e empurra todo mundo pra missão.
//
// OS ESTADOS: calma → lancando (o aviso: sirene + ícone, a coluna sobe na
// torre) → avancando (a frente cresce, o refúgio fecha) → assentada (a posição
// final, segura um tempo) → dissipando (some rapidinho) → calma.
//
// (21/12, o dono, de novo: "Essa névoa aparece de tempos em tempos, ela
// enferruja a Kombi inteira, mas ela também passa. Depois de uns 2 minutos ela
// sempre passa. Mas ela serve pra te mover. A névoa não é marrom, ela é
// furta-cor, aurora boreal. Mas bem química, várias reações acontecendo na
// atmosfera. Isso dentro da névoa; a parte que ela não atingiu tem textura e
// clima normal.")
//   - a duração: do lançamento ao fim são SEMPRE `duracaoTotalS` (dissipar
//     incluído). Não espera mais o jogador entrar no refúgio;
//   - a ferrugem: com a Kombi dentro da névoa, `ferrugem` (0–1) sobe; fora
//     dela (ou depois que passou), desce até 0. A lataria (KombiHerbal, via
//     ferrugem.ts) lê esse número.
//
// Sem dano nem morte: o castigo é não ver nem ouvir, e a Kombi enferrujada.

import { CHAO_LUGARES, CRATERA } from "../disco/historia"

// ── os números (o designer ajusta aqui) ──
export const CHUVA_TOXICA = {
  // de quanto em quanto tempo de jogo a torre lança (s, sorteado entre os dois)
  intervaloMin: 240, // 4 min
  intervaloMax: 360, // 6 min
  // a pessoa enrolando: esse tempo (s) sem chegar `melhoraM` m mais perto do alvo
  // (e longe dele) e a torre lança antes da hora
  semIrS: 150,
  melhoraM: 80,
  avisoS: 8, // s: a sirene e a coluna subindo, antes da frente sair
  duracaoTotalS: 120, // s: do lançamento (aviso incluído) até sumir de vez — "depois de uns 2 minutos ela sempre passa"
  fecharS: 80, // s: da frente sair da torre até a zona assentar (assenta aos avisoS + fecharS = 88 s)
  frenteFracao: 0.7, // a frente chega no alcance com essa fração do fecharS (antes do refúgio fechar)
  alcance: 4300, // m da torre: cobre a ilha toda (ILHA.r 3300 + folga), o deserto de fora fica seco
  raioFinal: 240, // m: o refúgio assentado em volta do alvo
  raioInicialMin: 700, // m: o refúgio nunca começa menor que isso
  folgaTorre: 0.92, // o refúgio começa com essa fração da distância torre→alvo (a torre fica fora dele)
  borda: 70, // m: a faixa da frente em que a chuva vai de 0 a cheia (a parede não é uma faca)
  dissipaS: 7, // s: "some gradualmente, rapidinho ali" (começa em duracaoTotalS − dissipaS)
  // a ferrugem da Kombi (0–1): dentro da névoa cheia, de 0 a 1 em ferrugemSobeS;
  // fora dela, de 1 a 0 em ferrugemSomeS
  ferrugemSobeS: 25,
  ferrugemSomeS: 20,
  // a tela e o som seguem a intensidade no jogador com esse tempo (s)
  entraS: 1.2,
  saiS: 1.6,
  primeiraS: 180, // s de jogo até a primeira chuva (depois, o intervalo sorteado)
}

export type EstadoChuva = "calma" | "lancando" | "avancando" | "assentada" | "dissipando"
export interface Ponto { x: number; z: number }
export interface Zona { torre: Ponto; alvo: Ponto; rc: number; rs: number }

// a torre central: o meio do lago seco (a cratera)
export const TORRE_CHUVA: Ponto = { x: CRATERA.x, z: CRATERA.z }
// sem missão nenhuma, o refúgio é o bar (o Copo, ep. 1: um lugar que todo mundo conhece)
export const REFUGIO_PADRAO: Ponto = { x: CHAO_LUGARES.bar.x, z: CHAO_LUGARES.bar.z }

export const CHUVA_ESTADO = {
  estado: "calma" as EstadoChuva,
  t: 0, // s no estado atual
  lancadaT: 0, // s desde que a torre lançou (aviso incluído): o `t` de dentroDaChuva
  alvo: { ...REFUGIO_PADRAO } as Ponto, // o refúgio congelado na hora do lançamento
  rs0: CHUVA_TOXICA.raioInicialMin,
  rc: 0,
  rs: 0,
  f: 0, // o fator geral (0–1): sobe no aviso, cai no dissipar
  k: 0, // a intensidade no jogador, suavizada (a tela e o som leem esta)
  kBruto: 0,
  proxima: CHUVA_TOXICA.primeiraS, // s até o próximo lançamento
  semIr: 0, // s sem se aproximar do alvo
  melhor: Infinity, // a menor distância ao alvo desde a última vez que contou
  alvoAgora: null as Ponto | null, // o alvo que o jogo diz agora (a missão ou a sugerida)
  semente: 22122026,
  lancou: 0, // quantas vezes lançou (o aviso escuta)
  ferrugem: 0, // 0–1: a ferrugem na lataria da Kombi (ferrugem.ts lê)
}

// o sorteio (determinístico: o teste repete)
function sorteio() {
  CHUVA_ESTADO.semente = (CHUVA_ESTADO.semente * 1664525 + 1013904223) >>> 0
  return CHUVA_ESTADO.semente / 4294967296
}
const suave = (a: number) => { const u = Math.max(0, Math.min(1, a)); return u * u * (3 - 2 * u) }
const dist = (a: Ponto, x: number, z: number) => Math.hypot(x - a.x, z - a.z)

/** o raio inicial do refúgio pra um alvo (a torre fica fora dele) */
export function raioInicial(alvo: Ponto) {
  return Math.max(CHUVA_TOXICA.raioInicialMin, CHUVA_TOXICA.raioFinal, dist(TORRE_CHUVA, alvo.x, alvo.z) * CHUVA_TOXICA.folgaTorre)
}

/** a zona `t` s depois do lançamento (o aviso conta: a frente sai em avisoS) */
export function zonaNoTempo(alvo: Ponto, t: number, rs0 = raioInicial(alvo)): Zona {
  const C = CHUVA_TOXICA
  const u = (t - C.avisoS) / C.fecharS
  const rc = u <= 0 ? 0 : C.alcance * suave(u / C.frenteFracao)
  const rs = rs0 + (C.raioFinal - rs0) * suave(u)
  return { torre: TORRE_CHUVA, alvo, rc, rs }
}

/** a intensidade (0–1) num ponto, pra uma zona (sem o fator do aviso/dissipar) */
export function intensidadeNaZona(z: Zona, x: number, zz: number) {
  const b = CHUVA_TOXICA.borda
  const dentroFrente = z.rc - dist(z.torre, x, zz) // > 0: a frente já passou daqui
  const foraRefugio = dist(z.alvo, x, zz) - z.rs // > 0: fora do refúgio
  return suave(Math.min(dentroFrente, foraRefugio) / b)
}

/** chove aqui? 0–1. `t` = s desde o lançamento (padrão: agora). Fora de uma chuva, 0 */
export function dentroDaChuva(x: number, z: number, t = CHUVA_ESTADO.lancadaT) {
  const E = CHUVA_ESTADO
  if (E.estado === "calma") return 0
  return intensidadeNaZona(zonaNoTempo(E.alvo, t, E.rs0), x, z) * E.f
}

/** a torre lança agora (o teste, a mesa e o "enrolando" chamam) */
export function lancarChuva(alvo: Ponto | null = CHUVA_ESTADO.alvoAgora) {
  const E = CHUVA_ESTADO
  E.alvo = alvo ? { x: alvo.x, z: alvo.z } : { ...REFUGIO_PADRAO }
  E.rs0 = raioInicial(E.alvo)
  E.estado = "lancando"; E.t = 0; E.lancadaT = 0; E.f = 0
  E.rc = 0; E.rs = E.rs0
  E.lancou++
}

/** o jogo diz qual é o alvo agora (a missão ativa, ou a sugerida; null = nenhum) */
export function definirAlvoChuva(p: Ponto | null) {
  const E = CHUVA_ESTADO
  const mudou = !p !== !E.alvoAgora || (p && E.alvoAgora && dist(p, E.alvoAgora.x, E.alvoAgora.z) > 1)
  E.alvoAgora = p ? { x: p.x, z: p.z } : null
  if (mudou) { E.melhor = Infinity; E.semIr = 0 } // missão nova: o relógio do "enrolando" zera
}

/** volta tudo pra calma (sair do jogo, trocar de save) */
export function zerarChuva(proxima = CHUVA_TOXICA.primeiraS) {
  const E = CHUVA_ESTADO
  E.estado = "calma"; E.t = 0; E.lancadaT = 0; E.f = 0; E.k = 0; E.kBruto = 0; E.rc = 0; E.rs = 0; E.ferrugem = 0
  E.proxima = proxima; E.semIr = 0; E.melhor = Infinity
}

function trocar(e: EstadoChuva) { CHUVA_ESTADO.estado = e; CHUVA_ESTADO.t = 0 }

/**
 * Um passo (dt em s, o passo fixo). x, z = onde o jogador está.
 * protegido = a chuva não pega nele agora (no hyperlapse ele é intangível; numa
 * sala, numa cena). A zona continua andando; só a tela e o som ficam limpos.
 * parado = o jogo está pausado: nos túneis, numa sala, numa missão na tela (o
 * relógio da chuva não anda e ali ela não existe)
 */
export function passoChuva(dt: number, x: number, z: number, protegido = false, parado = false) {
  const C = CHUVA_TOXICA, E = CHUVA_ESTADO
  // pausado (os túneis, uma sala, uma missão na tela): o relógio da chuva para e
  // ali dentro ela não existe (a tela e o som limpam rapidinho)
  if (parado) { E.kBruto = 0; E.k = Math.max(0, E.k - dt / C.saiS); return E.k }
  E.t += dt
  if (E.estado === "calma") {
    E.f = 0
    E.proxima -= dt
    // a pessoa enrolando: longe do alvo e sem chegar mais perto
    const a = E.alvoAgora
    if (a && !protegido) {
      const d = dist(a, x, z)
      if (d < E.melhor - C.melhoraM || E.melhor === Infinity) { E.melhor = d; E.semIr = 0 }
      else if (d > C.raioFinal * 2) E.semIr += dt
      if (d < C.raioFinal) E.semIr = 0
    }
    if (E.proxima <= 0 || E.semIr >= C.semIrS) lancarChuva(E.alvoAgora)
  } else {
    E.lancadaT += dt
    const zn = zonaNoTempo(E.alvo, E.lancadaT, E.rs0)
    E.rc = zn.rc; E.rs = zn.rs
    if (E.estado === "lancando") {
      E.f = Math.min(1, E.t / C.avisoS)
      if (E.lancadaT >= C.avisoS) trocar("avancando")
    } else if (E.estado === "avancando") {
      E.f = 1
      if (E.lancadaT >= C.avisoS + C.fecharS) trocar("assentada")
    } else if (E.estado === "assentada") {
      E.f = 1
      // "depois de uns 2 minutos ela sempre passa": não espera o jogador
      if (E.lancadaT >= C.duracaoTotalS - C.dissipaS) trocar("dissipando")
    } else if (E.estado === "dissipando") {
      E.f = Math.max(0, 1 - E.t / C.dissipaS)
      if (E.f <= 0 || E.lancadaT >= C.duracaoTotalS) {
        E.f = 0
        trocar("calma")
        E.lancadaT = 0; E.rc = 0; E.rs = 0
        E.proxima = C.intervaloMin + (C.intervaloMax - C.intervaloMin) * sorteio()
        E.semIr = 0; E.melhor = Infinity
      }
    }
  }
  // a intensidade no jogador (a tela e o som), suavizada
  E.kBruto = protegido ? 0 : dentroDaChuva(x, z)
  const s = E.kBruto > E.k ? dt / C.entraS : dt / C.saiS
  E.k += Math.max(-s, Math.min(s, E.kBruto - E.k))
  // a ferrugem: sobe com a névoa na Kombi (proporcional), desce fora dela
  if (E.kBruto > 0.05) E.ferrugem = Math.min(1, E.ferrugem + (dt / C.ferrugemSobeS) * E.kBruto)
  else E.ferrugem = Math.max(0, E.ferrugem - dt / C.ferrugemSomeS)
  return E.k
}
