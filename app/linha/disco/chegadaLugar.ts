// (23/12, o dono: "crie uma animação que mostre a localização com destaque, e uma
// animação de entrada pela porta") A CHEGADA NUM LUGAR, em três partes:
//
//  1. o DESTAQUE: chegando perto de um lugar do chão (ANIM_CHEGADA.destaque.antes × o
//     raio da entrada automática), um feixe de luz na cor dele sobe e pulsa, um anel
//     corre pelo chão, a lanterna do píer acende e o nome passa no notch. Poucos
//     segundos. No lugar da missão de agora é mais forte (feixe mais largo, mais tempo).
//  2. o CORTE: no lugar da missão, quando o volante sai da pessoa (CONDUZ_MISSAO), a
//     câmera corta pra um ponto alto do lado de terra e mostra o lugar inteiro, como a
//     câmera da cena 0 (CAM_CHEGADA). Depois volta pra trás da Kombi até ela parar.
//  3. a PORTA: a Kombi parou (missão) ou o lugar abriu sozinho (ENTRADA_AUTO): a câmera
//     avança até a porta (um dolly de ~1 s), a porta acende e abre (uma porta de luz na
//     cor do lugar) e a tela vira luz dessa cor; a luz se desfaz por cima da página do
//     lugar. Ao sair, o inverso curto: a tela começa na luz e a câmera recua da porta.
//
// Todos os números ficam aqui (ANIM_CHEGADA). Quem desenha: disco/DestaqueLugar.tsx (o
// feixe, o anel, a lanterna e a porta: 4 malhas, invisíveis fora da chegada) e
// disco/PortaLuz.tsx (a luz na tela). Quem dispara: estrada/Corrida.tsx (o laço da
// chegada) e linha/page.tsx (a entrada automática e o fechar da janela).
// Sem alocação por quadro: o estado mora em objetos fixos deste módulo.
// O tempo é o relógio da página (performance.now, em s): a página e o quadro usam o mesmo.

import { CRATERA } from "./historia"

export const ANIM_CHEGADA = {
  destaque: {
    antes: 2.2, // × o raio da entrada automática: o destaque acende antes de o lugar abrir
    rearma: 1.4, // × o raio do destaque: saiu disso, pode acender de novo
    raioPadrao: 45, // m: os lugares sem entrada automática (a casa, a oficina, a torre...)
    segundos: 3.2, // quanto dura (normal)
    segundosForte: 4.8, // quanto dura no lugar da missão de agora
    sobe: 0.5, // s: o feixe sobe do chão até a altura toda
    pulso: 2.2, // Hz: o pulso do feixe (0 = sem pulso)
    feixe: { altura: 90, raio: 2.4, raioForte: 4.2, brilho: 0.5, brilhoForte: 0.85 },
    anel: { de: 3, ate: 24, ateForte: 38, brilho: 0.9, largura: 0.08 /* fração do raio */ },
    lanterna: { tamanho: 7, tamanhoForte: 12, brilho: 1 }, // m do brilho em volta da lanterna do píer
    notch: true, // o nome do lugar passa no notch do Nexo
  },
  corte: {
    segundos: 2.8, // quanto dura o plano antes de voltar pra trás da Kombi
    distancia: 48, // m do lugar até a câmera
    lado: 0.8, // quanto a câmera sai de lado (0 = atrás da Kombi; 1 = 45°)
    altura: 15, // m acima do chão (o mais alto entre a câmera e o lugar)
    sobe: 2.5, // m que ela sobe no plano (o travelling lento)
    aproxima: 7, // m que ela anda em direção ao lugar no plano
    olharAltura: 3, // m acima do lugar pra onde ela olha
    fov: 50, // a lente fixa do plano (graus)
  },
  porta: {
    dolly: 1.0, // s: a câmera avança até a porta
    respiro: 0.25, // s parada na porta, já acesa, antes de virar luz
    recuo: 4, // m: a porta fica a isso do ponto do lugar, pro lado de onde a Kombi veio
    para: 6, // m da porta onde a câmera termina
    lado: 1.5, // m de lado (pra câmera não atravessar a Kombi)
    altura: 2.8, // m acima do chão onde a câmera termina (passa por cima do teto da Kombi)
    olharAltura: 1.7, // m acima do chão: o meio da porta
    largura: 2.4, // m: a porta de luz
    alturaPorta: 3.6, // m
    brilho: 1.4, // a porta acesa (aditiva)
    luzComeca: 0.45, // fração do dolly em que a tela começa a virar luz
    revela: 0.6, // s: a luz se desfaz por cima da página
    sai: 0.7, // s: ao sair, a luz se desfaz e a câmera recua da porta
  },
  // prefers-reduced-motion: sem dolly, sem pulso, sem travelling; só a luz (mais curta)
  reduzido: { dolly: 0.35, revela: 0.3, sai: 0.3 },
}

export const agora = () => (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000
const suave = (k: number) => { const t = k < 0 ? 0 : k > 1 ? 1 : k; return t * t * (3 - 2 * t) }

// ── o destaque ──
export const DESTAQUE = {
  ativo: false, id: "", forte: false, t0: 0, dur: 0, cor: "#ffffff", seq: 0,
  x: 0, y: 0, z: 0,
  // a ponta do píer (a lanterna); sem píer, temLanterna = false
  temLanterna: false, lx: 0, ly: 0, lz: 0,
}
export function mostrarDestaque(id: string, forte: boolean, x: number, y: number, z: number, cor: string, lanterna?: { x: number; y: number; z: number } | null, t = agora()) {
  const D = ANIM_CHEGADA.destaque
  DESTAQUE.ativo = true; DESTAQUE.id = id; DESTAQUE.forte = forte; DESTAQUE.t0 = t
  DESTAQUE.dur = forte ? D.segundosForte : D.segundos
  DESTAQUE.cor = cor; DESTAQUE.x = x; DESTAQUE.y = y; DESTAQUE.z = z; DESTAQUE.seq++
  DESTAQUE.temLanterna = !!lanterna
  if (lanterna) { DESTAQUE.lx = lanterna.x; DESTAQUE.ly = lanterna.y; DESTAQUE.lz = lanterna.z }
}
/** 0..1 do destaque agora (0 = apagado; desliga sozinho no fim) */
export function kDestaque(t = agora()): number {
  if (!DESTAQUE.ativo) return 0
  const k = (t - DESTAQUE.t0) / DESTAQUE.dur
  if (k >= 1) { DESTAQUE.ativo = false; return 0 }
  return k < 0 ? 0 : k
}
// quem já acendeu e ainda não saiu de perto (fica entre as pausas: voltar de uma janela
// dentro do raio não acende de novo)
const ACESOS = new Set<string>()
/**
 * Confere (no laço de 150 ms da Corrida) se a Kombi entrou no raio do destaque de um
 * lugar. Devolve o id que acabou de acender (uma vez por chegada) ou null.
 * raio = o raio da entrada automática (m) ou undefined (usa o raioPadrao)
 */
export function conferirDestaque(id: string, px: number, pz: number, lx: number, lz: number, raio: number | undefined, forte: boolean): boolean {
  const D = ANIM_CHEGADA.destaque
  const r = forte ? Math.max(raio ?? D.raioPadrao, 1) : (raio ?? D.raioPadrao) * D.antes
  const dx = px - lx, dz = pz - lz, d2 = dx * dx + dz * dz
  if (ACESOS.has(id)) { const rr = r * D.rearma; if (d2 > rr * rr) ACESOS.delete(id); return false }
  if (d2 > r * r) return false
  ACESOS.add(id)
  return true
}
/** (testes) esquece quem já acendeu */
export function zerarDestaques() { ACESOS.clear(); DESTAQUE.ativo = false; CORTE.ativo = false; PORTA.fase = "nada" }

// ── o corte (só o lugar da missão) ──
export const CORTE = { ativo: false, t0: 0, cx: 0, cy: 0, cz: 0, vx: 0, vz: 0, ox: 0, oy: 0, oz: 0 }
/** a Kombi entrou na chegada conduzida: o plano que mostra o lugar inteiro (l = o lugar, k = a Kombi) */
export function iniciarCorte(lx: number, ly: number, lz: number, kx: number, kz: number, chaoEm: (x: number, z: number) => number, t = agora()) {
  const C = ANIM_CHEGADA.corte
  let ax = kx - lx, az = kz - lz
  const n = Math.hypot(ax, az) || 1
  ax /= n; az /= n
  // de lado: pro lado de terra (o mais longe do centro da cratera), com o lago atrás do lugar
  const escolhe = (s: number) => { const x = ax - az * C.lado * s, z = az + ax * C.lado * s, m = Math.hypot(x, z) || 1; return [lx + (x / m) * C.distancia, lz + (z / m) * C.distancia] as const }
  const a = escolhe(1), b = escolhe(-1)
  const fora = (p: readonly [number, number]) => Math.hypot(p[0] - CRATERA.x, p[1] - CRATERA.z)
  const [cx, cz] = fora(a) >= fora(b) ? a : b
  CORTE.ativo = true; CORTE.t0 = t
  CORTE.cx = cx; CORTE.cz = cz; CORTE.cy = Math.max(chaoEm(cx, cz), ly) + C.altura
  const vn = Math.hypot(lx - cx, lz - cz) || 1
  CORTE.vx = (lx - cx) / vn; CORTE.vz = (lz - cz) / vn
  CORTE.ox = lx; CORTE.oy = ly + C.olharAltura; CORTE.oz = lz
}
/** 0..1 do plano (0 = acabou) */
export function kCorte(t = agora()): number {
  if (!CORTE.ativo) return 0
  const k = (t - CORTE.t0) / ANIM_CHEGADA.corte.segundos
  if (k >= 1 || PORTA.fase !== "nada") { CORTE.ativo = false; return 0 }
  return Math.max(0.0001, k)
}

// ── a porta ──
export type FasePorta = "nada" | "entra" | "segura" | "sai"
export const PORTA = {
  fase: "nada" as FasePorta, t0: 0, id: "", cor: "#ffffff", mantem: false, reduz: false,
  // a porta (no chão) e a direção pra fora dela (pra onde a Kombi estava)
  x: 0, y: 0, z: 0, ax: 0, az: 1,
  // onde a câmera termina
  cx: 0, cy: 0, cz: 0,
}
/**
 * a última chegada que a Corrida mandou (chao:<id>): de onde a Kombi chegou e o chão do
 * lugar. A página lê isto pra começar a porta da entrada automática (ela não sabe onde a Kombi está)
 */
export const CHEGOU = { id: "", kx: 0, kz: 0, ly: 0, em: 0, chaoEm: null as ((x: number, z: number) => number) | null }
export function marcarChegada(id: string, kx: number, kz: number, ly: number, chaoEm: (x: number, z: number) => number, t = agora()) {
  CHEGOU.id = id; CHEGOU.kx = kx; CHEGOU.kz = kz; CHEGOU.ly = ly; CHEGOU.chaoEm = chaoEm; CHEGOU.em = t
}
export type AvisoPorta = { tipo: "acende" | "revela" | "sai" | "apaga"; cor: string; seg: number; espera: number }
const ouvintes = new Set<(a: AvisoPorta) => void>()
export function ouvirPorta(f: (a: AvisoPorta) => void) { ouvintes.add(f); return () => { ouvintes.delete(f) } }
const avisar = (a: AvisoPorta) => ouvintes.forEach((f) => f(a))
const reduzido = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
export const segDolly = (reduz = PORTA.reduz) => (reduz ? ANIM_CHEGADA.reduzido.dolly : ANIM_CHEGADA.porta.dolly)
/** quanto esperar desde entrarPorta até abrir a página (o dolly + o respiro na porta acesa) */
export const segAtePagina = (reduz = PORTA.reduz) => segDolly(reduz) + (reduz ? 0 : ANIM_CHEGADA.porta.respiro)
/**
 * Começa a entrada pela porta: o lugar (l) e de onde a Kombi chega (k). Devolve
 * quantos segundos esperar até abrir a página (revelarPorta).
 */
export function entrarPorta(id: string, cor: string, lx: number, ly: number, lz: number, kx: number, kz: number, chaoEm: ((x: number, z: number) => number) | null, t = agora(), reduz = reduzido()): number {
  const P = ANIM_CHEGADA.porta
  let ax = kx - lx, az = kz - lz
  const n = Math.hypot(ax, az)
  if (n < 0.01) { ax = 0; az = 1 } else { ax /= n; az /= n }
  PORTA.fase = "entra"; PORTA.t0 = t; PORTA.id = id; PORTA.cor = cor; PORTA.mantem = false; PORTA.reduz = reduz
  PORTA.x = lx + ax * P.recuo; PORTA.z = lz + az * P.recuo
  PORTA.y = chaoEm ? chaoEm(PORTA.x, PORTA.z) : ly
  PORTA.ax = ax; PORTA.az = az
  PORTA.cx = PORTA.x + ax * P.para - az * P.lado; PORTA.cz = PORTA.z + az * P.para + ax * P.lado
  PORTA.cy = (chaoEm ? Math.max(chaoEm(PORTA.cx, PORTA.cz), PORTA.y) : PORTA.y) + P.altura
  CORTE.ativo = false
  const d = segDolly(reduz)
  avisar({ tipo: "acende", cor, seg: d * (1 - P.luzComeca) + (reduz ? 0 : P.respiro), espera: d * P.luzComeca })
  return segAtePagina(reduz)
}
/**
 * A página do lugar abriu: a luz se desfaz por cima dela. mantem = a câmera fica na
 * porta até sairPorta (a janela por cima do jogo); senão ela volta já (atrás da luz)
 */
export function revelarPorta(mantem: boolean, t = agora()) {
  if (PORTA.fase === "nada") return
  const seg = PORTA.reduz ? ANIM_CHEGADA.reduzido.revela : ANIM_CHEGADA.porta.revela
  avisar({ tipo: "revela", cor: PORTA.cor, seg, espera: 0 })
  if (mantem) { PORTA.fase = "segura"; PORTA.mantem = true }
  else { PORTA.fase = "sai"; PORTA.t0 = t }
}
/** fechou a página do lugar: o inverso curto (a tela na luz que se desfaz, a câmera recua) */
export function sairPorta(t = agora()) {
  if (PORTA.fase !== "segura") return
  const seg = PORTA.reduz ? ANIM_CHEGADA.reduzido.sai : ANIM_CHEGADA.porta.sai
  PORTA.fase = "sai"; PORTA.t0 = t
  avisar({ tipo: "sai", cor: PORTA.cor, seg, espera: 0 })
}
/** desistiu no meio (o lugar não abriu nada): apaga a luz e solta a câmera */
export function cancelarPorta(t = agora()) {
  if (PORTA.fase === "nada") return
  avisar({ tipo: "apaga", cor: PORTA.cor, seg: 0.25, espera: 0 })
  PORTA.fase = "sai"; PORTA.t0 = t
}
/** 0..1: quanto a câmera está na porta agora (e a porta acesa). Volta pra "nada" sozinho */
export function kPorta(t = agora()): number {
  const f = PORTA.fase
  if (f === "nada") return 0
  if (f === "segura") return 1
  if (f === "entra") return suave((t - PORTA.t0) / segDolly())
  const seg = PORTA.reduz ? ANIM_CHEGADA.reduzido.sai : ANIM_CHEGADA.porta.sai
  const k = (t - PORTA.t0) / seg
  if (k >= 1) { PORTA.fase = "nada"; return 0 }
  return 1 - suave(k)
}

// ── a câmera ── (a Corrida chama depois da câmera de perseguição; sem alocar)
type V3 = { x: number; y: number; z: number }
type Cam = { position: V3 & { set(x: number, y: number, z: number): unknown }; up: { set(x: number, y: number, z: number): unknown }; lookAt(x: number, y: number, z: number): void }
/**
 * Escreve a câmera da chegada por cima da de perseguição. olhar = pra onde a de
 * perseguição olha agora. Devolve 0 (nada), 1 (a porta) ou 2 (o corte, lente fixa)
 */
export function camChegadaLugar(cam: Cam, olhar: V3, t = agora()): 0 | 1 | 2 {
  const kp = kPorta(t)
  if (kp > 0) {
    // o dolly: da câmera de perseguição até a frente da porta (sem mexer, no reduzido)
    const m = PORTA.reduz ? 0 : kp, p = cam.position
    cam.position.set(p.x + (PORTA.cx - p.x) * m, p.y + (PORTA.cy - p.y) * m, p.z + (PORTA.cz - p.z) * m)
    // o olhar vai pra porta antes (na primeira metade)
    const mo = PORTA.reduz ? 0 : Math.min(1, kp * 1.8), oy = PORTA.y + ANIM_CHEGADA.porta.olharAltura
    cam.up.set(0, 1, 0)
    cam.lookAt(olhar.x + (PORTA.x - olhar.x) * mo, olhar.y + (oy - olhar.y) * mo, olhar.z + (PORTA.z - olhar.z) * mo)
    return 1
  }
  const kc = kCorte(t)
  if (kc > 0) {
    const C = ANIM_CHEGADA.corte, e = PORTA.reduz || reduzidoCache ? 0 : suave(kc)
    cam.position.set(CORTE.cx + CORTE.vx * C.aproxima * e, CORTE.cy + C.sobe * e, CORTE.cz + CORTE.vz * C.aproxima * e)
    cam.up.set(0, 1, 0)
    cam.lookAt(CORTE.ox, CORTE.oy, CORTE.oz)
    return 2
  }
  return 0
}
// (lido uma vez: o corte não pergunta ao navegador a cada quadro)
const reduzidoCache = reduzido()
