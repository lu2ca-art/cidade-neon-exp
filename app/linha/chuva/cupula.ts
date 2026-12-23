// A CÚPULA E A CHUVA DA TORRE (23/12, o dono: "a central vira uma cúpula de vidro", a
// referência é a cúpula com a cachoeira caindo do furo do topo num funil até um lago
// redondo). Os números num lugar só (sem three nem React: o bun lê nos scripts).
//
// O desenho (medidas em m, a partir do centro da cratera, CRATERA em historia.ts):
//   - a torre central continua no meio (prédio r 52, topo 52, a rotatória a 30 m, r 180);
//   - a CÚPULA envolve tudo: uma calota de esfera, a base no chão do lago a `raio` do
//     centro e o topo a `topo`; no alto, o ÓCULO (o furo) de raio `oculo`;
//   - a CHUVA cai do óculo num funil em volta da torre (`funil`: o raio em cada altura),
//     encosta no prédio sem tocar e abre embaixo, no pé (a casa das bombas, r 99);
//   - o LAGO TÓXICO: raso, redondo, em volta da base (raio `lago`, desde 23/12 até a base
//     da cúpula). A cúpula é IMPENETRÁVEL no chão (`barreira`): ninguém chega no lago.
// As bocas dos túneis estão a 438–501 m: o lago (200 + a borda) e a cúpula (300) ficam antes.

export const CUPULA = {
  raio: 300, // a base da cúpula, no chão do lago (o chão lá: ~-116 m)
  topo: 140, // m (mundo): o alto da calota, se não tivesse o furo
  base: -118, // m (mundo): a altura de projeto da base (o último anel desce até o chão de verdade)
  oculo: 78, // o raio do furo no topo (de onde a chuva cai)
  gomos: 40, // triângulos em volta (na base, ~47 m cada; no óculo, ~12 m)
  aneis: 11, // fileiras de triângulos do óculo até a base
  fio: 0.7, // m: a espessura das barras da treliça
  fioAro: 2.2, // m: o aro do óculo e o da base (mais grossos)
  // as cores (o diretor de arte troca aqui)
  corTrelica: "#bfe8ff", // as barras: um branco-azulado aceso (sem luz, toneMapped false)
  forcaTrelica: 0.55, // o quanto acende (multiplica a cor)
  corVidro: "#8fd0ff",
  vidroFrente: 0.03, // a opacidade do vidro olhando de frente (quase nada: não esconde a torre)
  vidroRasante: 0.22, // olhando rasante (a borda da cúpula aparece, como vidro de verdade)
  // A CHUVA (o funil), de cima pra baixo: [raio, altura do mundo]
  funil: [
    [78, 132], // a boca do óculo
    [70, 100],
    [64, 60], // a cintura, logo acima do topo do prédio (52)
    [70, 20],
    [84, -60],
    [104, -130],
    [116, -152], // o pé, no chão do lago (o fundo: -152)
  ] as [number, number][],
  // O LAGO TÓXICO em volta da base (raso: um espelho d'água seguindo o chão)
  // (23/12, o dono: "deixa a chuva chegar até a distância da cúpula") o lago vai até a
  // base da cúpula (era 200): o meio-fio aceso fica logo dentro do vidro
  lago: 292, // o raio (até aqui a chuva pega cheio; a borda da chuva acaba na base, 300)
  aroLago: 1.6, // m: a espessura do meio-fio aceso na borda do lago
  // (23/12, o dono: "e é impenetrável por enquanto") A BARREIRA: no chão ninguém entra
  // (Kombi, moto, patins). Bate na base da cúpula e desliza, como no campo de força dos
  // prédios (Corrida.tsx, no passo fixo). As pistas elevadas passam (andam nas vias, não aqui)
  barreira: {
    ligada: true, // false = dá pra entrar (e aí a chuva enferruja: chuva.ts, CHAFARIZ.penetravel)
    altura: 14, // m acima do chão: até aqui a barreira segura (voando mais alto, passa por cima)
    faixa: 24, // m pra dentro da base: quem está nesta faixa sai pela base, na hora
    expulsa: 18, // m/s: quem caiu lá dentro (de uma pista) é empurrado devagar pra fora
  },
} as const

/**
 * (23/12) a barreira da cúpula no chão: x, z, y de quem anda, `raio` dele (m) e o chão ali.
 * Devolve o empurrão [ex, ez] (m, já pra aplicar) ou null. dt: o passo (a expulsão de dentro).
 */
export function barreiraCupula(cx: number, cz: number, x: number, z: number, y: number, chao: number, raio: number, dt: number): [number, number] | null {
  const B = CUPULA.barreira
  if (!B.ligada || y > chao + B.altura) return null
  const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), lim = CUPULA.raio + raio
  if (d >= lim) return null
  const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0
  // na faixa da base: sai pela base agora (o encosto); mais fundo: o vento leva pra fora
  const m = d > CUPULA.raio - B.faixa ? lim - d : Math.min(lim - d, B.expulsa * dt)
  return [nx * m, nz * m]
}

/** a calota: o raio da esfera e a altura do centro dela (pra base e o topo baterem) */
export function esferaDaCupula() {
  const h = CUPULA.topo - CUPULA.base, Rb = CUPULA.raio
  const S = (Rb * Rb + h * h) / (2 * h)
  return { S, yc: CUPULA.topo - S }
}
/** a altura da casca da cúpula a r m do centro (null fora dela) */
export function yDaCupula(r: number) {
  const { S, yc } = esferaDaCupula()
  return r > CUPULA.raio ? null : yc + Math.sqrt(Math.max(0, S * S - r * r))
}
/** o raio do funil da chuva na altura y (m, mundo) */
export function raioDoFunil(y: number) {
  const F = CUPULA.funil
  if (y >= F[0][1]) return F[0][0]
  for (let i = 1; i < F.length; i++) if (y >= F[i][1]) {
    const [r0, y0] = F[i - 1], [r1, y1] = F[i], t = (y - y0) / (y1 - y0)
    return r0 + (r1 - r0) * t
  }
  return F[F.length - 1][0]
}
