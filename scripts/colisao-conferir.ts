// (24/12) confere a colisão sólida do mapa-disco no bun, sem navegador: bun scripts/colisao-conferir.ts
// Um "carrinho" simples anda em linha reta (no chão ou voando) contra cada sólido, com a mesma
// resposta do jogo (empurra pra fora e tira a velocidade contra a parede), no passo fixo de 1/120 s:
//   - a cúpula pela lateral (de toda volta, no chão e no meio da casca) não passa;
//   - pelo óculo, caindo do alto, passa;
//   - os canos e as casas das centrais, as torneiras, as torres, os lugares e os píeres não deixam passar;
//   - a porta de cada lugar continua alcançável (chega a menos de RAIO_CHAO do ponto, pela frente).
import { montarMundoDisco, NA_MARGEM } from "../app/linha/estrada/mundoDisco"
import { CHAO_LUGARES, CRATERA, LAGO, RAIO_CHAO, beiraLago, giroPraCratera, GIRO_BAR, GIRO_PALCO_DESERTO, type LugarChao } from "../app/linha/disco/historia"
import { CUPULA, esferaDaCupula, yDaCupula } from "../app/linha/chuva/cupula"
import { chaoEm } from "../app/linha/estrada/chao"
import { SOLIDOS, baterCupula, baterSolidos, montarSolidos, rumoDoTopo, tetoSolido } from "../app/linha/disco/solidos"
import { OBRAS_RAZTRO } from "../app/linha/disco/mundoRaztro"
import { pieresDoMundo } from "../app/linha/estrada/pier"
import { bocasDoLago, yDaBoca } from "../app/linha/estrada/lago"
import { poseLugar } from "../app/linha/estrada/Lugares"
import { LUGARES, type LugarId } from "../app/linha/lugares"

let falhas = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "ok  " : "FALHA"} ${msg}`); if (!cond) falhas++ }
const H = 1 / 120

const M = montarMundoDisco()
const lugaresPista = Object.keys(NA_MARGEM).map((k) => { const id = k.replace("lugar:", "") as LugarId, p = poseLugar(M, LUGARES[id]); return { id, x: p.centro.x, z: p.centro.z, y: p.chao, rumo: p.rumo } })
const pieres = pieresDoMundo(M)
const S = montarSolidos(M, { pieres, lugaresPista })
const conta: Record<string, number> = {}
for (const n of S.nomes) { const t = n.split(":")[0]; conta[t] = (conta[t] ?? 0) + 1 }
console.log(`sólidos: ${S.n} (${Object.entries(conta).map(([k, v]) => `${k} ${v}`).join(", ")}); portais na cúpula: ${S.portais.length / 3}`)

// o carrinho: anda (vx, vz, vy) por `t` s; devolve a menor distância (no plano) até (ax, az) e a posição final
const out = new Float64Array(6)
function andar(x: number, y: number, z: number, vx: number, vz: number, vy: number, t: number, ax = 0, az = 0, g = 0) {
  let menor = Infinity
  const chao = y - chaoEm(x, z) < 0.5 // começou no chão: anda nele
  for (let s = 0; s < t; s += H) {
    vy -= g * H
    x += vx * H; z += vz * H; y += vy * H
    // o chão (a Kombi não afunda nele): quem anda no chão segue o chão
    const ch = chaoEm(x, z)
    if (y < ch || (g === 0 && vy === 0 && chao)) { y = ch; if (vy < 0) vy = 0 }
    if (baterSolidos(S, x, z, y, 1.6, out)) {
      x += out[0]; z += out[1]
      const L = Math.hypot(out[0], out[1]), nx = out[0] / L, nz = out[1] / L, vn = vx * nx + vz * nz
      if (vn < 0) { vx -= vn * nx; vz -= vn * nz }
    }
    if (baterCupula(S, x, z, y, 1.6, out)) {
      x += out[0]; z += out[1]; y += out[2]
      const vn = vx * out[3] + vz * out[4] + vy * out[5]
      if (vn < 0) { vx -= vn * out[3]; vz -= vn * out[4]; vy -= vn * out[5] }
    }
    menor = Math.min(menor, Math.hypot(x - ax, z - az))
  }
  return { x, y, z, menor }
}

// 1) A CÚPULA pela lateral: de 24 rumos, no chão (logo fora da base) e no meio da casca, a 60 m/s pro centro
{
  const { S: R, yc } = esferaDaCupula()
  let entrou = 0, testes = 0
  for (let g = 0; g < 360; g += 15) {
    const a = (g * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a)
    for (const [r0, y0] of [[CUPULA.raio + 30, chaoEm(CRATERA.x + ca * (CUPULA.raio + 5), CRATERA.z + sa * (CUPULA.raio + 5)) + 0.2], [330, yDaCupula(250)! - 1], [330, yDaCupula(150)! - 1]] as [number, number][]) {
      const f = andar(CRATERA.x + ca * r0, y0, CRATERA.z + sa * r0, -ca * 60, -sa * 60, 0, 8)
      const d = Math.hypot(f.x - CRATERA.x, f.y + 1 - yc, f.z - CRATERA.z)
      testes++
      if (d < R) entrou++
    }
  }
  ok(entrou === 0, `cúpula pela lateral: ${testes} tentativas a 60 m/s (chão, meio e alto da casca), ${entrou} entraram`)
  // por dentro também: quem está dentro não sai pela lateral
  let saiu = 0
  for (let g = 0; g < 360; g += 30) {
    const a = (g * Math.PI) / 180, f = andar(CRATERA.x + Math.cos(a) * 200, 20, CRATERA.z + Math.sin(a) * 200, Math.cos(a) * 60, Math.sin(a) * 60, 0, 6)
    if (Math.hypot(f.x - CRATERA.x, f.y + 1 - yc, f.z - CRATERA.z) > R) saiu++
  }
  ok(saiu === 0, `cúpula por dentro: 12 tentativas de sair pela lateral, ${saiu} saíram`)
  // 2) o óculo: caindo do alto, no furo, passa
  let passou = 0
  for (const r of [0, 30, 60]) {
    const f = andar(CRATERA.x + r, 220, CRATERA.z, 0, 0, -40, 3, 0, 0)
    if (f.y < 100) passou++
  }
  ok(passou === 3, `óculo: caindo do alto a 0, 30 e 60 m do meio (o furo tem ${CUPULA.oculo}), ${passou}/3 passaram pra dentro`)
  const fora = andar(CRATERA.x + 200, 220, CRATERA.z, 0, 0, -40, 6)
  { const { S: R2, yc: yc2 } = esferaDaCupula(); const dF = Math.hypot(fora.x - CRATERA.x, fora.y + 1 - yc2, fora.z - CRATERA.z)
  ok(dF >= R2, `fora do óculo (a 200 m do meio) caindo do alto: bate na casca e escorrega por fora (termina a ${(Math.hypot(fora.x - CRATERA.x, fora.z - CRATERA.z)).toFixed(0)} m do meio, y ${fora.y.toFixed(0)})`) }
}

// travessia: de um lado pro outro de um sólido (no rumo `giro` de quem anda, a v m/s, na altura y); true = passou
function atravessa(cx: number, cz: number, y: number, rumo: number, v = 40, longe = 60) {
  const dx = Math.sin(rumo), dz = Math.cos(rumo)
  const f = andar(cx - dx * longe, y, cz - dz * longe, dx * v, dz * v, 0, (longe * 2) / v)
  return (f.x - cx) * dx + (f.z - cz) * dz > 0
}

// 3) OS CANOS e as casas das centrais
{
  let passou = 0, n = 0
  for (const g of LAGO.centrais.rumos) {
    const a = (g * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), B = beiraLago(a)
    for (const d of [B + 80, B + 150, B + 230, B - 60]) {
      const x = CRATERA.x + ca * d, z = CRATERA.z + sa * d, y = chaoEm(x, z) + 0.2
      // atravessando o cano de lado (rumo perpendicular a ele), nos dois sentidos
      for (const s of [1, -1]) { n++; if (atravessa(x, z, y, Math.atan2(-sa * s, ca * s))) passou++ }
    }
    const xb = CRATERA.x + ca * (B + 28), zb = CRATERA.z + sa * (B + 28)
    n++; if (atravessa(xb, zb, chaoEm(xb, zb) + 0.2, Math.atan2(-ca, -sa))) passou++
  }
  ok(passou === 0, `canos e casas das centrais: ${n} travessias, ${passou} passaram`)
}
// torneiras: voando na altura do cano que sobe, de lado
{
  let passou = 0, n = 0
  for (const b of bocasDoLago()) { const y = yDaBoca(b.n) + 50; n++; if (atravessa(b.x + b.ax * 4, b.z + b.az * 4, y, Math.atan2(-b.az, b.ax), 30)) passou++ }
  ok(passou === 0, `torneiras: ${n} travessias voando no cano que sobe, ${passou} passaram`)
}

// 4) AS TORRES: voando a 40 m/s, na altura do prédio (as 4, de 4 lados)
{
  let passou = 0, n = 0
  for (const t of M.torres) for (let g = 0; g < 4; g++) { n++; if (atravessa(t.x, t.z, t.topo, (g * Math.PI) / 2 + 0.3, 40, 150)) passou++ }
  ok(passou === 0, `torres: ${n} travessias na altura do anel, ${passou} passaram`)
}

// 5) OS LUGARES: atravessar o prédio pelos lados não passa; a porta (pela frente) chega a menos de RAIO_CHAO
{
  let passou = 0, n = 0, semPorta: string[] = []
  for (const id of Object.keys(CHAO_LUGARES) as LugarChao[]) {
    const nome = `lugar:${id}`
    if (!S.nomes.includes(nome)) continue
    const l = CHAO_LUGARES[id], y = chaoEm(l.x, l.z) + 0.2
    const giro = id === "bar" ? GIRO_BAR : id === "palcoDeserto" ? GIRO_PALCO_DESERTO : giroPraCratera(l.x, l.z)
    // de lado (o eixo x local) e por trás
    for (const r of [giro + Math.PI / 2, giro - Math.PI / 2, giro]) { n++; if (atravessa(l.x, l.z, y, r, 25, 40)) passou++ }
    // a porta: chega pela frente, vindo de 40 m (um pouco de lado, pra não vir em cima do píer)
    const ar = giro + 0.5, dx = Math.sin(ar), dz = Math.cos(ar)
    const f = andar(l.x + dx * 40, y, l.z + dz * 40, -dx * 20, -dz * 20, 0, 3, l.x, l.z)
    if (f.menor > RAIO_CHAO) semPorta.push(`${id} (${f.menor.toFixed(1)} m)`)
  }
  for (const l of lugaresPista) { for (const r of [l.rumo, l.rumo + Math.PI / 2]) { n++; if (atravessa(l.x, l.z, l.y + 1, r, 25, 40)) passou++ } }
  ok(passou === 0, `lugares (${S.nomes.filter((x) => x.startsWith("lugar:")).length}): ${n} travessias, ${passou} passaram`)
  ok(semPorta.length === 0, `a porta de cada lugar do chão continua alcançável (< ${RAIO_CHAO} m)${semPorta.length ? ": faltou " + semPorta.join(", ") : ""}`)
}
// 6) OS PÍERES: atravessar o deck de lado, na altura dele, não passa; embaixo (no chão, perto da porta) passa
{
  let passou = 0, n = 0, embaixo = 0
  for (const p of pieres) {
    const u = Math.min(20, p.comp / 3), x = p.x + p.dx * u, z = p.z + p.dz * u
    n++; if (atravessa(x, z, p.y - 1.2, Math.atan2(-p.dz, p.dx), 20, 20)) passou++
    const yc = chaoEm(p.x + p.dx * 2, p.z + p.dz * 2)
    if (p.y - yc > SOLIDOS.altKombi + SOLIDOS.deck && atravessa(p.x + p.dx * 2, p.z + p.dz * 2, yc + 0.1, Math.atan2(-p.dz, p.dx), 10, 10)) embaixo++
  }
  ok(passou === 0, `píeres: ${n} travessias com a Kombi na altura do deck (o pé 1,2 m abaixo do topo), ${passou} passaram (embaixo do deck, perto da porta, ${embaixo} passaram)`)
  const p = pieres[0], u = p.comp / 2
  const t = tetoSolido(S, p.x + p.dx * u, p.z + p.dz * u, p.y + 0.5)
  ok(t !== null && Math.abs(t - p.y) < 0.01, `dá pra pousar no deck do píer ${p.id} (topo ${t?.toFixed(1)} = ${p.y.toFixed(1)})`)
}

// 6b) (27/12) A PISTA DA COPENHILL: a colisão é a mesma superfície do desenho (sem degrau), descer
// rodando não bate em nada, a inclinação confere e a lateral continua sólida
{
  const o = OBRAS_RAZTRO.find((x) => x.id === "copenhill")!, g = giroPraCratera(o.x, o.z), ca = Math.cos(g), sa = Math.sin(g), y0 = chaoEm(o.x, o.z)
  const em = (x: number, z: number) => [o.x + x * ca + z * sa, o.z - x * sa + z * ca], h = (u: number) => 14 + 66 * Math.pow(u, 1.25)
  const desenho = (x: number) => { const q = ((x + 95) / 190) * 20, i = Math.min(19, Math.floor(q)); return h(i / 20) + (h((i + 1) / 20) - h(i / 20)) * (q - i) }
  let pior = 0, degrau = 0, bateu = 0, furos = 0, rumoRuim = 0, ant = NaN
  const r = new Float64Array(2)
  for (let x = 94; x > -94; x -= 0.25) {
    const [wx, wz] = em(x, 8), alvo = y0 + desenho(x), t = tetoSolido(S, wx, wz, alvo + 0.05)
    if (t === null) { furos++; continue }
    pior = Math.max(pior, Math.abs(t - alvo)); if (ant === ant) degrau = Math.max(degrau, Math.abs(t - ant)); ant = t
    if (baterSolidos(S, wx, wz, t + 0.02, 1.6, out)) bateu++
    const passo = desenho(x + 0.01) - desenho(x - 0.01)
    if (!rumoDoTopo(S, wx, wz, t, r) || (Math.abs(((x + 95) / 9.5) % 1 - 0.5) < 0.45 && Math.abs(r[0] * ca - r[1] * sa - passo / 0.02) > 1e-3)) rumoRuim++
  }
  ok(!furos && pior < 0.01 && degrau < 0.13, `CopenHill: a pista é a do desenho (diferença máx ${pior.toFixed(3)} m, ${furos} furos), maior passo ${degrau.toFixed(2)} m em 0,25 m`)
  ok(!bateu && !rumoRuim, `CopenHill: descer rodando não bate (${bateu}) e a inclinação confere (${rumoRuim} erros)`)
  let entrou = 0
  for (const x of [-60, 0, 60]) for (const l of [-1, 1]) { const [wx, wz] = em(x, l * 20); if (!baterSolidos(S, wx, wz, y0 + 3, 1.6, out)) entrou++ }
  ok(entrou === 0, `CopenHill: por baixo da pista segue sólida (${entrou} entraram)`)
}

// 7) o custo: 200 mil consultas no meio da cidade
{
  const t0 = performance.now()
  for (let i = 0; i < 200000; i++) { const a = i * 0.001, r = 200 + (i % 900); baterSolidos(S, CRATERA.x + Math.cos(a) * r, CRATERA.z + Math.sin(a) * r, 0, 1.6, out); baterCupula(S, CRATERA.x + Math.cos(a) * r, CRATERA.z + Math.sin(a) * r, 0, 1.6, out) }
  const us = ((performance.now() - t0) / 200000) * 1000
  ok(us < 20, `custo: ${us.toFixed(2)} µs por consulta (sólidos + cúpula)`)
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\ntudo ok")
process.exit(falhas ? 1 : 0)
