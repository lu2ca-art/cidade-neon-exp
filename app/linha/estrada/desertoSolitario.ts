// O DESERTO SOLITÁRIO (21/12, o dono: "os prédios do subúrbio [...] bem mais espalhados pelo
// mapa, no deserto mesmo. Cada estabelecimento [...] em destaque isolado no deserto, assim como
// cada item. Não tem cidade, não é próximo, não é uma vila, é o deserto. Tá todo mundo vivendo
// seu inferno particular ali, ninguém consegue se ajudar ou ajudar o outro")
//
// Onde cada construção do deserto mora: as ruínas (o kit do Blender, ruinas.ts) e os barracos
// (as caixas, casasAnel.ts) deixam de ser um bairro e um anel denso e viram poucas construções
// soltas pela ilha inteira, cada uma longe de tudo. Um sorteio só pras duas (a distância mínima
// vale entre todas), com semente fixa: igual em toda máquina. Fora do lago seco, da pista e das
// torres (M.livre), da rua da corrida e bem longe de cada lugar do chão (as missões e os
// achados ficam em destaque, sem vizinho). Só as contas (sem three).

import { CHAO_LUGARES, CHAO_PONTAS, CRATERA, ILHA, beiraCratera } from "../disco/historia"
import { CANTOS_RUA } from "../disco/corridaRua"

export const DESERTO_CFG = {
  ruinas: 26, // os prédios em ruína (o kit do Blender)
  barracos: 30, // os barracos (caixas baixas)
  distMin: 230, // m entre duas construções (o vazio entre elas)
  folgaLugar: 170, // m de qualquer lugar do chão (missão, achado, a casa da D-Bee, os palcos)
  folgaRua: 30, // m da rua da corrida de rua
  folgaPista: 12, // m além da borda do asfalto e do pé das torres (M.livre)
  margemLago: 80, // m depois da beira do lago seco
  margemIlha: 260, // m antes da beira da ilha (lá o vento empurra a Kombi de volta)
  tentativas: 30000,
  semente: 0x0de5e7,
  gente: 0.12, // a fração da gente na rua do subúrbio que sobra (VidaSuburbio.tsx): rara e isolada
}

export type PontoDeserto = { x: number; z: number; tipo: "ruina" | "barraco" }
type MundoMin = { livre: (x: number, z: number, folga: number) => boolean }

export function semente(s: number) {
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// a distância até a rua da corrida (o traçado fechado de CANTOS_RUA)
export function ateRua(x: number, z: number) {
  let m = Infinity
  for (let i = 0; i < CANTOS_RUA.length; i++) {
    const [ax, az] = CANTOS_RUA[i], [bx, bz] = CANTOS_RUA[(i + 1) % CANTOS_RUA.length]
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return m
}

// quantos metros fora da beira do lago seco (negativo: dentro)
export function foraDoLago(x: number, z: number) {
  const dx = x - CRATERA.x, dz = z - CRATERA.z
  return Math.hypot(dx, dz) - beiraCratera(Math.atan2(dz, dx))
}

const cache = new WeakMap<object, PontoDeserto[]>()
export function pontosDoDeserto(M: MundoMin): PontoDeserto[] {
  const ja = cache.get(M)
  if (ja) return ja
  const C = DESERTO_CFG, r = semente(C.semente), out: PontoDeserto[] = []
  const lugares: { x: number; z: number }[] = [...Object.values(CHAO_LUGARES), ...CHAO_PONTAS]
  const total = C.ruinas + C.barracos
  let nr = 0, nb = 0
  for (let i = 0; i < C.tentativas && out.length < total; i++) {
    // uniforme na área da ilha (sqrt: o miolo não fica mais cheio que a borda)
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (ILHA.r - C.margemIlha)
    const x = ILHA.x + Math.cos(a) * d, z = ILHA.z + Math.sin(a) * d
    if (foraDoLago(x, z) < C.margemLago) continue
    if (lugares.some((l) => Math.hypot(l.x - x, l.z - z) < C.folgaLugar)) continue
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < C.distMin)) continue
    if (ateRua(x, z) < C.folgaRua) continue
    if (!M.livre(x, z, 16 + C.folgaPista)) continue
    // ruína ou barraco: o que estiver mais atrasado na conta (as duas se misturam pela ilha)
    const tipo = nr / C.ruinas <= nb / C.barracos ? "ruina" : "barraco"
    if (tipo === "ruina") nr++; else nb++
    out.push({ x, z, tipo })
  }
  cache.set(M, out)
  return out
}
