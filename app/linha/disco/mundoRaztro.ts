// O MUNDO DO RAZTRO (24/12, palavras do dono): "simulando que o Raztro recriou um mundo
// artificial perfeito com arquiteturas belíssimas mas sem vida. Ele pegou um caminho errado,
// vamos redirecionar ele quando retomarmos o controle da cidade."
//
// 18 obras de 6 cidades de verdade, no deserto atrás das missões, em volta da cratera inteira
// (um sexto da volta pra cada cidade). Só as contas e os textos (sem three, sem React).
// O desenho: estrada/mundoRaztroGeo.ts. A colisão: solidosDoRaztro, lida por disco/solidos.ts.
// Onde cada uma cabe: scripts/mundo-raztro-lugar.ts (confere e propõe).

/** `false` tira tudo do mapa (desenho e colisão) */
export const MUNDO_RAZTRO = true

export type CidadeRaztro = "singapura" | "copenhague" | "dubai" | "pequim" | "valencia" | "paris"
export const CIDADES_RAZTRO: { id: CidadeRaztro; nome: string }[] = [
  { id: "singapura", nome: "Singapura" },
  { id: "copenhague", nome: "Copenhague" },
  { id: "dubai", nome: "Dubai" },
  { id: "pequim", nome: "Pequim" },
  { id: "valencia", nome: "Valência" },
  { id: "paris", nome: "Paris" },
]

// onde fica cada uma [x, z] (scripts/mundo-raztro-lugar.ts --propor)
const ONDE = {
  marina: [1440, -619], supertrees: [1515, 131], jewel: [1515, -319],
  copenhill: [1140, 806], superkilen: [915, 1031], oito: [615, 1181],
  museu: [90, 1106], burj: [-135, 1031], moldura: [-285, 881],
  cctv: [-1110, -94], ninho: [-960, -319], galaxy: [-660, 356],
  hemisferic: [-60, -1444], palau: [240, -1294], oceano: [-360, -1219],
  vuitton: [840, -1219], pompidou: [1065, -1069], arche: [615, -1294],
} satisfies Record<string, [number, number]>
export type ObraId = keyof typeof ONDE

export type Obra = { id: ObraId; cidade: CidadeRaztro; nome: string; x: number; z: number; raio: number; alto: number }
// raio: m do centro até onde a obra vai; alto: m. As medidas são do jogo, não as reais: o Burj
// (828 m de verdade) encolheu mais que as outras, pra caber no céu sem sumir na névoa
const O = (id: ObraId, cidade: CidadeRaztro, nome: string, raio: number, alto: number): Obra => ({ id, cidade, nome, raio, alto, x: ONDE[id][0], z: ONDE[id][1] })
export const OBRAS_RAZTRO: Obra[] = [
  O("marina", "singapura", "Marina Bay Sands", 135, 150),
  O("supertrees", "singapura", "Supertrees", 80, 75),
  O("jewel", "singapura", "Jewel", 85, 48),
  O("copenhill", "copenhague", "CopenHill", 110, 100),
  O("superkilen", "copenhague", "Superkilen", 120, 12),
  O("oito", "copenhague", "8 House", 105, 42),
  O("museu", "dubai", "Museu do Futuro", 60, 90),
  O("burj", "dubai", "Burj Khalifa", 65, 440),
  O("moldura", "dubai", "Dubai Frame", 55, 150),
  O("cctv", "pequim", "CCTV", 75, 165),
  O("ninho", "pequim", "Ninho de Pássaro", 115, 58),
  O("galaxy", "pequim", "Galaxy SOHO", 100, 60),
  O("hemisferic", "valencia", "L'Hemisfèric", 90, 36),
  O("palau", "valencia", "Palau de les Arts", 95, 72),
  O("oceano", "valencia", "L'Oceanogràfic", 65, 26),
  O("vuitton", "paris", "Fondation Louis Vuitton", 85, 55),
  O("pompidou", "paris", "Centre Pompidou", 90, 48),
  O("arche", "paris", "Grande Arche", 75, 110),
]

/** as árvores de Singapura: x, z, altura (o desenho e a colisão leem daqui) */
export const ARVORES_RAZTRO: [number, number, number][] = [[0, 0, 74], [34, 18, 60], [-30, 24, 56], [-38, -20, 64], [28, -34, 52], [58, -14, 44], [-8, 52, 46], [-4, -56, 48]]

// ── A COLISÃO ("nada se atravessa", o dono, 23/12): caixas e cilindros por obra, em volta de (0, 0),
// com y a partir do chão dela. Os vãos ficam abertos de propósito: a moldura, o arco e o anel se
// atravessam voando, e no ninho dá pra entrar por cima.
// rampa: quanto o topo sobe por metro no x da caixa (y1 = o topo no meio dela); sem = plano
export type SolidoObra = { cil: boolean; x: number; z: number; giro: number; hw: number; hd: number; y0: number; y1: number; rampa?: number }
const FUNDO = -14
export function solidosDaObra(id: ObraId): SolidoObra[] {
  const L: SolidoObra[] = [], TAU = Math.PI * 2
  const cx = (x: number, z: number, hw: number, hd: number, y0: number, y1: number, giro = 0, rampa = 0) => { L.push({ cil: false, x, z, giro, hw, hd, y0, y1, rampa }) }
  const ci = (x: number, z: number, r: number, y0: number, y1: number) => { L.push({ cil: true, x, z, giro: 0, hw: r, hd: r, y0, y1 }) }
  // o espelho d'água: a elipse em 9 faixas
  const agua = (r: number, ez: number) => { for (let i = 0; i < 9; i++) { const x = ((i + 0.5) / 9) * 2 - 1; cx(x * r, 0, r / 9, Math.sqrt(1 - x * x) * r * ez, FUNDO, 1.6) } }
  switch (id) {
    case "marina":
      for (const x of [-78, 0, 78]) { cx(x, 7, 24, 22, FUNDO, 50); cx(x, 1, 24, 13, 50, 136) }
      cx(7, 0, 122, 18, 136, 146); break
    case "supertrees":
      for (const [x, z, h] of ARVORES_RAZTRO) { ci(x, z, 4.4, FUNDO, h * 0.8); ci(x, z, h * 0.2, h * 0.8, h * 0.9); ci(x, z, h * 0.34, h * 0.9, h) }
      break
    case "jewel": ci(0, 0, 75, FUNDO, 18); ci(0, 0, 64, 18, 34); ci(0, 0, 46, 34, 45); break
    case "copenhill": {
      // a pista do telhado: as mesmas 20 rampas do desenho (mundoRaztroGeo.ts), sem degrau
      // (27/12: eram 100 degraus, e a Kombi descia quicando)
      const N = 20, P = 95, h = (u: number) => 14 + 66 * Math.pow(u, 1.25)
      for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, a = h(i / N), b = h((i + 1) / N); cx(-P + u * 2 * P, 0, P / N, 26 + 12 * u, FUNDO, (a + b) / 2, 0, (b - a) / ((2 * P) / N)) }
      ci(74, -20, 6, 60, 100); break
    }
    case "superkilen": break // é chão
    case "oito":
      for (let i = 0; i < 56; i++) {
        const em = (t: number) => [Math.sin(t * TAU) * 88, Math.sin(2 * t * TAU) * 42], [x0, z0] = em(i / 56), [x1, z1] = em((i + 1) / 56)
        cx((x0 + x1) / 2, (z0 + z1) / 2, 9, Math.hypot(x1 - x0, z1 - z0) / 2 + 1, FUNDO, 14 + 26 * (0.5 - 0.5 * Math.cos(((i + 0.5) / 56 + 0.1) * TAU)), Math.atan2(x1 - x0, z1 - z0))
      }
      break
    case "museu":
      ci(0, 0, 48, FUNDO, 3); ci(0, 0, 36, 3, 7.5); ci(0, 0, 20, 7.5, 13)
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = 9 + 3 * Math.cos(a + 0.6), y = 53 + Math.sin(a) * 29.4; cx(Math.cos(a) * 28.5, 0, r, r + 3, y - r, y + r) }
      break
    case "burj":
      ci(0, 0, 9.3, FUNDO, 344); ci(0, 0, 5, 344, 382)
      for (let w = 0; w < 3; w++) for (let k = 0; k < 8; k++) { const a = (w / 3) * TAU + Math.PI / 2, d = 6 + k * 6.2; cx(Math.cos(a) * d, Math.sin(a) * d, 7.2 - k * 0.25, 5, FUNDO, 70 + (7 - k) * 38 + w * 12.6, -a + Math.PI / 2) }
      break
    case "moldura":
      for (const s of [-1, 1]) cx(s * 39, 0, 7.5, 5.4, FUNDO, 150)
      cx(0, 0, 32, 5.4, 136, 150); cx(0, 0, 32, 5.4, FUNDO, 11); break
    case "cctv":
      for (let j = 0; j < 6; j++) { const v = (j + 0.5) / 6, y0 = j ? j * 19.67 : FUNDO, y1 = (j + 1) * 19.67; cx(-34 + 9 * v, -30 + 8 * v, 21, 19, y0, y1); cx(36 - 9 * v, 32 - 8 * v, 19, 17, y0, y1) }
      cx(-34, 14, 21, 26, FUNDO, 26); cx(8, 32, 26, 17, FUNDO, 26); cx(4, -24, 48, 17, 118, 160); cx(34, 6, 18, 38, 118, 160); break
    case "ninho":
      ci(0, 0, 76, FUNDO, 3)
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * TAU, x = Math.cos(a), z = Math.sin(a), g = Math.atan2(x, z), h = 46 + 9 * Math.cos(2 * a)
        cx(x * 100, z * 82, 11, 8, FUNDO, h, g); cx(x * 72, z * 57, 9, 23, 48, 52, g)
      }
      break
    case "galaxy": {
      const ovos = [[-46, -30, 36, 60], [42, -36, 33, 54], [48, 38, 35, 58], [-40, 42, 32, 50]]
      for (const [x, z, r, h] of ovos) for (const [f, a, b] of [[0.98, FUNDO / h, 0.55], [0.8, 0.55, 0.78], [0.55, 0.78, 0.93]]) ci(x, z, r * f, a * h, b * h)
      for (let i = 0; i < 4; i++) { const a = ovos[i], b = ovos[(i + 1) % 4]; for (const y of [18, 32]) cx(((a[0] + b[0]) / 2) * 1.2, ((a[1] + b[1]) / 2) * 1.2, 4, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, y - 2.2, y + 2.2, Math.atan2(b[0] - a[0], b[1] - a[1])) }
      break
    }
    case "hemisferic": agua(84, 0.62); cx(0, 0, 52, 23, 1.6, 14); cx(0, 0, 40, 18, 14, 25); cx(0, 0, 22, 10, 25, 33); break
    case "palau":
      agua(90, 0.55)
      for (let i = 0; i < 12; i++) { const t = ((i + 0.5) / 12) * 2 - 1, w = 34 * Math.pow(1 - t * t, 0.6), h = 54 * Math.pow(1 - t * t * 0.85, 0.7); cx(t * 78, 0, 6.5, w, 1.6, h * 0.6); cx(t * 78, 0, 6.5, w * 0.6, h * 0.6, h * 0.95) }
      ci(-82, 0, 2, 0, 52); break
    case "oceano": agua(60, 1); ci(0, 0, 29, 1.6, 14); break
    case "vuitton": agua(80, 0.6); cx(-2, 0, 58, 26, 1.6, 34); cx(0, 0, 40, 18, 34, 48); break
    case "pompidou": cx(0, 0, 81, 34, FUNDO, 46); break
    case "arche": for (const s of [-1, 1]) cx(s * 45, 0, 9.4, 50, FUNDO, 110); cx(0, 0, 36, 50, 92, 110); cx(0, 0, 36, 50, FUNDO, 5); break
  }
  return L
}
