// (24/12, o dono: "não quero atravessar nada, nem a cúpula central. Física também nos canos
// de água e localidades do mapa") OS SÓLIDOS DO MAPA-DISCO: o que a Kombi (moto, patins) não
// atravessa mais, no chão e no voo, além dos prédios (os colisores de Corrida.tsx/Campo.tsx).
//
// Barato de propósito (regra do dono: desempenho máximo):
//   - formas simples numa lista estática (Float64Array), montada uma vez por mundo:
//     CAIXA girada (x, z, rumo, meia largura, meio fundo, de y0 a y1) e CILINDRO em pé;
//   - uma grade de CEL m: a consulta só olha as células em volta de quem anda;
//   - nada alocado por quadro (o empurrão sai num Float64Array de fora).
// A resposta: empurra pra fora e quem chama tira a velocidade contra a parede (o grudar
// de Corrida.tsx: desliza, não trava). Em cima de um sólido dá pra pousar (tetoSolido).
//
// A CÚPULA (chuva/cupula.ts) é à parte: uma casca de esfera (a calota), sólida dos dois
// lados, com o ÓCULO aberto no alto (dá pra entrar voando) e PORTAIS onde uma via cruza a
// casca (hoje nenhuma: a rotatória da torre, r 180, fica toda dentro; as outras pistas não
// chegam a 300 m do centro). Medidas e liga/desliga: SOLIDOS, abaixo.

import { CHAO_LUGARES, CRATERA, GIRO_BAR, GIRO_PALCO_DESERTO, LAGO, beiraLago, giroPraCratera, type LugarChao } from "./historia"
import { MUNDO_RAZTRO, OBRAS_RAZTRO, solidosDaObra } from "./mundoRaztro"
import { CUPULA, esferaDaCupula } from "../chuva/cupula"
import { chaoEm } from "../estrada/chao"
import { bocasDoLago, yDaBoca } from "../estrada/lago"
import type { MundoDisco } from "../estrada/mundoDisco"

// TUDO que dá pra afinar mora aqui
export const SOLIDOS = {
  ligado: true,
  cupula: true, // a casca da cúpula (false = volta só a barreira do chão, cupula.ts)
  degrau: 0.9, // m: quem está até isto abaixo do topo de um sólido sobe nele (pousa), não bate
  altKombi: 2.0, // m: a altura de quem anda (bate no que estiver entre o pé e a cabeça; passa embaixo do deck do píer, 2,1 m)
  // as localidades do chão: a caixa do prédio [meia largura, meio fundo, altura] (m), centrada
  // no ponto do lugar e virada como o modelo (a porta pra cratera). A chegada é por raio
  // (RAIO_CHAO, 22 m): a frente da caixa fica a ~4,5 m do ponto, a porta segue alcançável
  lugar: [6, 4.5, 9] as [number, number, number],
  palco: [7, 4.5, 9] as [number, number, number],
  // os que NÃO ganham caixa: a quadra (é um piso), os túneis (a porta é a boca do cano),
  // a feira (a rua das barracas: a Kombi passa no meio) e os achados (peças soltas no chão)
  semCaixa: ["quadra", "tuneis", "feira"] as string[],
  // os lugares das pistas (NA_MARGEM): o prédio ao lado da pista (Lugares.tsx: FUNDO 10 × 16)
  lugarPista: [5, 8, 12] as [number, number, number],
  // os píeres: o deck (pier.ts), de `deck` m abaixo do topo das tábuas até o topo
  deck: 0.5,
  // o cano das centrais: caixas seguindo o cano a cada `passoCano` m (o cano: LAGO.centrais.cano)
  passoCano: 12,
  // a casca da cúpula: a grossura da parede pra contar a batida (m, além do raio de quem anda)
  casca: 0.6,
  portal: 14, // m: o raio do buraco na casca onde uma via cruza
}

// cada sólido: tipo (0 caixa, 1 cilindro), x, z, tx, tz, meia largura (raio no cilindro), meio fundo, y0, y1
export const SOL_PASSO = 9
const CEL = 32
// rampa (27/12), por sólido: quanto o topo sobe por metro no x da caixa (0 = plano; o y1 é o do meio)
export type Solidos = { d: Float64Array; n: number; grade: Map<number, number[]>; portais: Float64Array; nomes: string[]; rampa: Float64Array }
const chave = (a: number, b: number) => (a + 32768) * 65536 + (b + 32768)

/** monta a lista (uma vez por mundo) */
export function montarSolidos(M: MundoDisco, extras?: { pieres?: { x: number; z: number; dx: number; dz: number; y: number; comp: number; id: string }[]; lugaresPista?: { id: string; x: number; z: number; y: number; rumo: number }[] }): Solidos {
  const L: number[] = [], nomes: string[] = [], rampas = new Map<number, number>()
  const caixa = (nome: string, x: number, z: number, giro: number, hw: number, hd: number, y0: number, y1: number) => { L.push(0, x, z, Math.sin(giro), Math.cos(giro), hw, hd, y0, y1); nomes.push(nome) }
  const cil = (nome: string, x: number, z: number, r: number, y0: number, y1: number) => { L.push(1, x, z, 0, 1, r, r, y0, y1); nomes.push(nome) }

  // 3) AS LOCALIDADES do chão
  for (const id of Object.keys(CHAO_LUGARES) as LugarChao[]) {
    if (SOLIDOS.semCaixa.includes(id) || ["painel", "lavadora", "ventilador", "radio", "agua1", "agua2", "agua3", "torre", "casa", "torresFinal"].includes(id)) continue
    const l = CHAO_LUGARES[id], y = chaoEm(l.x, l.z)
    const giro = id === "bar" ? GIRO_BAR : id === "palcoDeserto" ? GIRO_PALCO_DESERTO : giroPraCratera(l.x, l.z)
    const [hw, hd, h] = id === "palco" || id === "palcoDeserto" ? SOLIDOS.palco : SOLIDOS.lugar
    caixa(`lugar:${id}`, l.x, l.z, giro, hw, hd, y - 2, y + h)
  }
  // os das pistas (a pose vem de fora: Lugares.tsx usa three)
  for (const l of extras?.lugaresPista ?? []) { const [hw, hd, h] = SOLIDOS.lugarPista; caixa(`lugar:${l.id}`, l.x, l.z, l.rumo, hw, hd, l.y - 0.5, l.y + h) }
  // os píeres: o deck da porta até a ponta (as estacas ficam de fora: finas)
  for (const p of extras?.pieres ?? []) caixa(`pier:${p.id}`, p.x + (p.dx * p.comp) / 2, p.z + (p.dz * p.comp) / 2, Math.atan2(p.dx, p.dz), 2.1, p.comp / 2, p.y - SOLIDOS.deck, p.y)

  // 2) AS CENTRAIS DE SUCÇÃO (LagoSeco.tsx): o cano, a casa e as 2 torres de sucção
  const rc = LAGO.centrais.cano
  for (const g of LAGO.centrais.rumos) {
    const a = (g * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), B = beiraLago(a), giro = Math.atan2(ca, sa)
    const yc = (d: number) => chaoEm(CRATERA.x + ca * d, CRATERA.z + sa * d) + rc * 0.8
    const P = SOLIDOS.passoCano
    for (let d = LAGO.fundoPlano * 0.85; d < B + 260 - 1; d += P) {
      const d1 = Math.min(B + 260, d + P), ya = yc(d), yb = yc(d1), ym = yc((d + d1) / 2), dm = (d + d1) / 2
      caixa(`cano:${g}`, CRATERA.x + ca * dm, CRATERA.z + sa * dm, giro, rc, (d1 - d) / 2 + 0.5, Math.min(ya, yb, ym) - rc, Math.max(ya, yb, ym) + rc)
    }
    const xb = CRATERA.x + ca * (B + 28), zb = CRATERA.z + sa * (B + 28), yb = chaoEm(xb, zb)
    caixa(`central:${g}`, xb, zb, giro, 35, 19, yb - 2, yb + 26)
    // as torres de sucção: local x = (cos giro, -sin giro) = (sa, -ca)
    cil(`central:${g}`, xb - sa * 22, zb + ca * 22, 11, yb - 2, yb + 64)
    cil(`central:${g}`, xb + sa * 22, zb - ca * 22, 11, yb - 2, yb + 52)
  }
  // AS GRANDES TORNEIRAS das bocas (LagoSeco.tsx): o cano que sobe, o volante, o bico e a ponta
  {
    const R = LAGO.bocas.diametro / 2, mg = (LAGO.bocas.mergulho * Math.PI) / 180, T = LAGO.bocas.torneira
    const topo = 2 * R + T.altura, pe = 2 * R * Math.cos(mg) - 4 * Math.sin(mg) - 2
    for (const b of bocasDoLago()) {
      const y = yDaBoca(b.n), x = b.x + b.ax * 4, z = b.z + b.az * 4
      cil("torneira", x, z, 4.6, y + pe, y + topo)
      cil("torneira", x, z, T.volante + 0.9, y + topo, y + topo + 3.5)
      caixa("torneira", b.x + b.ax * (4 - T.bico / 2), b.z + b.az * (4 - T.bico / 2), Math.atan2(b.ax, b.az), 2.6, T.bico / 2, y + topo - 6.6, y + topo - 1.4)
      cil("torneira", b.x + b.ax * (4 - T.bico), b.z + b.az * (4 - T.bico), 3.2, y + topo - 10, y + topo - 4)
    }
  }

  // 4) AS TORRES (Torre.tsx): o prédio (do chão de antes, -12, até o anel + 22), e na central
  // o pilar que nasce no fundo do lago e o pé dele (a casa das bombas)
  const CHAO_TORRE = -12
  for (const t of M.torres) {
    cil("torre", t.x, t.z, t.nucleo * 1.08, CHAO_TORRE - 1, t.topo + 22 + 1)
    const fundo = Math.min(CHAO_TORRE, chaoEm(t.x, t.z) - 3)
    if (fundo < CHAO_TORRE - 20) {
      cil("torre", t.x, t.z, t.nucleo * 1.45, fundo, CHAO_TORRE)
      cil("torre", t.x, t.z, t.nucleo * 1.9, fundo - 1, fundo + 14)
    }
  }

  // 5) O MUNDO DO RAZTRO (24/12, mundoRaztro.ts): as 18 obras, viradas pra cratera como o desenho
  if (MUNDO_RAZTRO) for (const o of OBRAS_RAZTRO) {
    const g = giroPraCratera(o.x, o.z), ca = Math.cos(g), sa = Math.sin(g), y = chaoEm(o.x, o.z)
    for (const s of solidosDaObra(o.id)) {
      const x = o.x + s.x * ca + s.z * sa, z = o.z - s.x * sa + s.z * ca
      if (s.cil) cil(`raztro:${o.id}`, x, z, s.hw, y + s.y0, y + s.y1)
      else caixa(`raztro:${o.id}`, x, z, g + s.giro, s.hw, s.hd, y + s.y0, y + s.y1)
      if (s.rampa) rampas.set(nomes.length - 1, s.rampa)
    }
  }

  const d = new Float64Array(L), n = L.length / SOL_PASSO, grade = new Map<number, number[]>()
  for (let i = 0; i < n; i++) {
    const k = i * SOL_PASSO, ext = Math.hypot(d[k + 5], d[k + 6]) + 2
    for (let a = Math.floor((d[k + 1] - ext) / CEL); a <= Math.floor((d[k + 1] + ext) / CEL); a++)
      for (let b = Math.floor((d[k + 2] - ext) / CEL); b <= Math.floor((d[k + 2] + ext) / CEL); b++) { const c = chave(a, b); let l = grade.get(c); if (!l) grade.set(c, (l = [])); l.push(k) }
  }
  const rampa = new Float64Array(n)
  rampas.forEach((v, i) => { rampa[i] = v })
  return { d, n, grade, portais: portaisDaCupula(M), nomes, rampa }
}

// onde uma via atravessa a casca da cúpula (x, y, z por portal): ali a casca fica aberta
function portaisDaCupula(M: MundoDisco): Float64Array {
  const { S, yc } = esferaDaCupula(), out: number[] = []
  const lado = (x: number, y: number, z: number) => Math.hypot(x - CRATERA.x, y - yc, z - CRATERA.z) < S
  for (const V of M.vias) {
    for (let i = 1; i < V.n; i++) {
      const a = lado(V.px[i - 1], V.py[i - 1], V.pz[i - 1]), b = lado(V.px[i], V.py[i], V.pz[i])
      if (a !== b && V.py[i] > CUPULA.base && Math.hypot(V.px[i] - CRATERA.x, V.pz[i] - CRATERA.z) > CUPULA.oculo) out.push(V.px[i], V.py[i], V.pz[i])
    }
  }
  return new Float64Array(out)
}

// a altura do topo no ponto (o x da caixa, preso nas bordas dela)
function topoEm(S: Solidos, k: number, x: number, z: number) {
  const d = S.d, r = S.rampa[k / SOL_PASSO]
  if (r === 0) return d[k + 8]
  const lx = (x - d[k + 1]) * d[k + 4] - (z - d[k + 2]) * d[k + 3], hw = d[k + 5]
  return d[k + 8] + r * (lx < -hw ? -hw : lx > hw ? hw : lx)
}

/** qual sólido bateu por último (o índice na lista; -1 = a cúpula) */
export const SOLIDO_BATEU = { k: 0 }

/**
 * bater nos sólidos: x, z, y (o pé de quem anda) e o raio dele. Escreve o empurrão (m, já pra
 * aplicar) em out[0], out[1] e devolve se bateu. Quem está no topo (até SOLIDOS.degrau abaixo)
 * não bate: pousa (tetoSolido)
 */
export function baterSolidos(S: Solidos, x: number, z: number, y: number, raio: number, out: Float64Array): boolean {
  out[0] = 0; out[1] = 0
  if (!SOLIDOS.ligado) return false
  const d = S.d, cx = Math.floor(x / CEL), cz = Math.floor(z / CEL)
  let bateu = false, fundo = 0
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const lk = S.grade.get(chave(cx + a, cz + b))
    if (lk) for (const k of lk) {
      // só uma vez por sólido: ele mora em várias células; conta na célula do canto mais baixo dele que esteja no 3×3
      if (y >= topoEm(S, k, x, z) - SOLIDOS.degrau || y + SOLIDOS.altKombi <= d[k + 7]) continue
      const ext = Math.hypot(d[k + 5], d[k + 6]) + 2
      const a0 = Math.max(cx - 1, Math.floor((d[k + 1] - ext) / CEL)), b0 = Math.max(cz - 1, Math.floor((d[k + 2] - ext) / CEL))
      if (cx + a !== a0 || cz + b !== b0) continue
      const dx = x + out[0] - d[k + 1], dz = z + out[1] - d[k + 2]
      let px: number, pz: number, m: number
      if (d[k] === 1) {
        const r = d[k + 5], dd = Math.hypot(dx, dz)
        if (dd >= r + raio) continue
        px = dd > 1e-4 ? dx / dd : 1; pz = dd > 1e-4 ? dz / dd : 0; m = r + raio - dd
      } else {
        const tx = d[k + 3], tz = d[k + 4], hw = d[k + 5], hd = d[k + 6]
        const lx = dx * tz - dz * tx, lz = dx * tx + dz * tz
        const qx = Math.max(-hw, Math.min(hw, lx)), qz = Math.max(-hd, Math.min(hd, lz))
        let ex = lx - qx, ez = lz - qz, dd = Math.hypot(ex, ez)
        if (dd >= raio) continue
        if (dd < 1e-4) {
          const sx = hw - Math.abs(lx), sz = hd - Math.abs(lz)
          if (sx < sz) { ex = Math.sign(lx) || 1; ez = 0; dd = -sx } else { ex = 0; ez = Math.sign(lz) || 1; dd = -sz }
        } else { ex /= dd; ez /= dd }
        px = ex * tz + ez * tx; pz = -ex * tx + ez * tz; m = raio - dd
      }
      out[0] += px * m; out[1] += pz * m; bateu = true
      if (m > fundo) { fundo = m; SOLIDO_BATEU.k = k }
    }
  }
  return bateu
}

/** o topo do sólido mais alto embaixo de (x, z) em que dá pra pousar estando em y (null = nenhum) */
export function tetoSolido(S: Solidos, x: number, z: number, y: number): number | null {
  if (!SOLIDOS.ligado) return null
  const lk = S.grade.get(chave(Math.floor(x / CEL), Math.floor(z / CEL)))
  if (!lk) return null
  const d = S.d
  let melhor: number | null = null
  PISO.k = -1
  for (const k of lk) {
    const t = topoEm(S, k, x, z)
    if (y < t - SOLIDOS.degrau || (melhor !== null && t <= melhor)) continue
    const dx = x - d[k + 1], dz = z - d[k + 2]
    if (d[k] === 1) { if (dx * dx + dz * dz > d[k + 5] * d[k + 5]) continue }
    else { const tx = d[k + 3], tz = d[k + 4]; if (Math.abs(dx * tz - dz * tx) > d[k + 5] + 0.01 || Math.abs(dx * tx + dz * tz) > d[k + 6] + 0.01) continue /* (1 cm: a emenda de duas caixas não tem furo) */ }
    melhor = t; PISO.k = k
  }
  return melhor
}
const PISO = { k: -1 } // o sólido do último tetoSolido

/** em cima de um sólido (até `perto` m do topo): quanto ele sobe por metro em x e em z (out[0], out[1]); fora, false */
export function rumoDoTopo(S: Solidos, x: number, z: number, y: number, out: Float64Array, perto = 0.3): boolean {
  const t = tetoSolido(S, x, z, y)
  if (t === null || Math.abs(y - t) > perto) return false
  const r = S.rampa[PISO.k / SOL_PASSO]
  out[0] = r * S.d[PISO.k + 4]; out[1] = -r * S.d[PISO.k + 3]
  return true
}

/**
 * a casca da cúpula: x, z, y (o pé) e o raio de quem anda. Escreve o empurrão em out[0..2]
 * (x, z, y) e a normal da casca, pra fora de onde ele está, em out[3..5]. Devolve se bateu.
 * Sólida dos dois lados; aberta no óculo e nos portais. Abaixo da base não existe (é chão)
 */
export function baterCupula(S: Solidos, x: number, z: number, y: number, raio: number, out: Float64Array): boolean {
  if (!SOLIDOS.ligado || !SOLIDOS.cupula) return false
  const yM = y + SOLIDOS.altKombi * 0.5 // o meio de quem anda
  const dx = x - CRATERA.x, dz = z - CRATERA.z, rh2 = dx * dx + dz * dz
  if (rh2 > (CUPULA.raio + raio + 4) ** 2) return false // longe: a conta mais comum para aqui
  if (yM < CUPULA.base - 4 || rh2 < CUPULA.oculo * CUPULA.oculo) return false
  const { S: R, yc } = esferaDaCupula()
  const dy = yM - yc, d = Math.sqrt(rh2 + dy * dy), w = raio + SOLIDOS.casca
  if (Math.abs(d - R) >= w) return false
  const P = S.portais, rp = SOLIDOS.portal * SOLIDOS.portal
  for (let i = 0; i < P.length; i += 3) { const a = x - P[i], b = yM - P[i + 1], c = z - P[i + 2]; if (a * a + b * b + c * c < rp) return false }
  const fora = d >= R, s = fora ? 1 : -1, m = fora ? R + w - d : d - (R - w)
  const nx = (dx / d) * s, ny = (dy / d) * s, nz = (dz / d) * s
  out[0] = nx * m; out[1] = nz * m; out[2] = ny * m; out[3] = nx; out[4] = nz; out[5] = ny
  SOLIDO_BATEU.k = -1
  return true
}
