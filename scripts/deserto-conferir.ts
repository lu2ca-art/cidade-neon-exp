// (21/12, o deserto solitário, corrigido) confere no bun, sem navegador: bun scripts/deserto-conferir.ts
// - as contas de antes voltaram (200 peças de ruína, 1300 casinhas, os 101 prédios, 855 carros e 613 pneus)
// - nada no lago seco, na pista/torre, na rua da corrida nem em cima de um lugar do chão
// - espalhado por igual: a vizinha mais perto quase igual pra todos (coeficiente de variação baixo)
//   e a mesma densidade em cada setor da ilha (por área que cabe)
import { CHAO_LUGARES, CHAO_PONTAS, ILHA } from "../app/linha/disco/historia"
import { lixoNoChao } from "../app/linha/estrada/chao"
import { casasDoAnel } from "../app/linha/estrada/casasAnel"
import { DESERTO_CFG, ateRua, cabeNoDeserto, foraDoLago, passoDoDeserto, pontosDoDeserto } from "../app/linha/estrada/desertoSolitario"
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { prediosNoDeserto } from "../app/linha/estrada/prediosNoDeserto"
import { ruinasNoMundo } from "../app/linha/estrada/ruinas"

let falhas = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "ok  " : "FALHA"} ${msg}`); if (!cond) falhas++ }
const M = montarMundoDisco()
const C = DESERTO_CFG
const t0 = performance.now()
const pts = pontosDoDeserto(M)
console.log(`a grade: ${pts.length} pontos, passo ${passoDoDeserto(M).toFixed(1)} m (${(performance.now() - t0).toFixed(0)} ms)`)

// 1. as contas de antes (conferidas em 5576082, antes do deserto solitário)
const ru = ruinasNoMundo(M).postas, ca = casasDoAnel(M, ruinasNoMundo(M).colisores).casas, pr = prediosNoDeserto(M).postos
const lx = lixoNoChao(M)
ok(ru.length === 200, `ruínas: ${ru.length} peças (antes 200)`)
ok(ca.length === 1300, `casinhas: ${ca.length} (antes 1300)`)
ok(pr.length === 101, `prédios do bloco: ${pr.length} (antes 101)`)
ok(lx.carros.length === 855 && lx.pneus.length === 613, `lixo: ${lx.carros.length} carros + ${lx.pneus.length} pneus = ${lx.carros.length + lx.pneus.length} (antes 855 + 613 = 1468)`)
ok(lx.colisores.length === lx.carros.length * 9, `cada carro velho bate (${lx.colisores.length / 9} caixas)`)

// 2. nada onde não pode
const todas = [
  ...ru.map((p) => ({ x: p.x, z: p.z, t: "ruína" })), ...ca.map((c) => ({ x: c.x, z: c.z, t: "casa" })), ...pr.map((p) => ({ x: p.x, z: p.z, t: "prédio" })),
  ...pts.filter((p) => p.tipo === "carro" || p.tipo === "pneu").map((p) => ({ x: p.x, z: p.z, t: p.tipo as string })),
]
const lugares = [...Object.values(CHAO_LUGARES), ...CHAO_PONTAS]
let ruins = 0
for (const c of todas) {
  const onde = `${c.t} em ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`
  if (foraDoLago(c.x, c.z) < C.margemLago - 0.01) { ruins++; console.log(`FALHA ${onde} no lago seco`) }
  if (!M.livre(c.x, c.z, C.folgaPista - 0.01)) { ruins++; console.log(`FALHA ${onde} na pista/torre`) }
  if (ateRua(c.x, c.z) < C.folgaRua - 0.01) { ruins++; console.log(`FALHA ${onde} na rua da corrida`) }
  if (lugares.some((l) => Math.hypot(l.x - c.x, l.z - c.z) < C.folgaLugar - 0.01)) { ruins++; console.log(`FALHA ${onde} em cima de um lugar do chão`) }
}
falhas += ruins
ok(ruins === 0, `nada no lago, na pista/torre, na rua da corrida nem a menos de ${C.folgaLugar} m de um lugar do chão (${todas.length} coisas)`)

// 3. espalhado por igual: a vizinha mais perto (grade de busca)
const CEL = 200, g = new Map<number, number[]>(), ch = (a: number, b: number) => (a + 512) * 1024 + (b + 512)
todas.forEach((p, i) => { const k = ch(Math.floor(p.x / CEL), Math.floor(p.z / CEL)); const l = g.get(k); if (l) l.push(i); else g.set(k, [i]) })
const viz = todas.map((p, i) => {
  let m = Infinity
  const cx = Math.floor(p.x / CEL), cz = Math.floor(p.z / CEL)
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of g.get(ch(cx + a, cz + b)) ?? []) if (j !== i) m = Math.min(m, Math.hypot(todas[j].x - p.x, todas[j].z - p.z))
  return m
})
const min = Math.min(...viz), media = viz.reduce((s, v) => s + v, 0) / viz.length
const cv = Math.sqrt(viz.reduce((s, v) => s + (v - media) ** 2, 0) / viz.length) / media
const passo = passoDoDeserto(M)
console.log(`a vizinha mais perto: mín. ${min.toFixed(1)} m, média ${media.toFixed(1)} m, máx. ${Math.max(...viz).toFixed(1)} m`)
ok(min >= passo * (1 - C.sacode) - 0.5, `ninguém colado: mín. ${min.toFixed(1)} m (≥ ${(passo * (1 - C.sacode)).toFixed(1)} m)`)
ok(cv < 0.25, `a distância da vizinha quase igual pra todos: coef. de variação ${cv.toFixed(3)} (alvo < 0,25; ao acaso daria ~0,52)`)

// 4. a mesma densidade em cada setor: 8 rumos × 2 anéis de área igual (contando só a área que cabe)
const R = ILHA.r - C.margemIlha, S = 16, area: number[] = new Array(S).fill(0), conta: number[] = new Array(S).fill(0)
const setor = (x: number, z: number) => {
  const dx = x - ILHA.x, dz = z - ILHA.z, a = (Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI), d = Math.hypot(dx, dz)
  return Math.min(7, Math.floor(a * 8)) * 2 + (d < R / Math.SQRT2 ? 0 : 1)
}
const A = 25
for (let x = ILHA.x - R; x < ILHA.x + R; x += A) for (let z = ILHA.z - R; z < ILHA.z + R; z += A) if (cabeNoDeserto(M, x + A / 2, z + A / 2)) area[setor(x + A / 2, z + A / 2)] += A * A
for (const p of todas) conta[setor(p.x, p.z)]++
const usa = area.map((a) => a > 2e5)
const dens = area.map((a, i) => conta[i] / (a / 1e6)).filter((_, i) => usa[i])
const dMin = Math.min(...dens), dMax = Math.max(...dens)
console.log(`por km² em cada setor (${dens.length} setores): ${dens.map((d) => d.toFixed(0)).join(" ")}`)
ok(dMax / dMin < 1.3, `a mesma densidade na ilha toda: maior/menor = ${(dMax / dMin).toFixed(2)} (alvo < 1,3)`)
// e cada tipo também espalhado: em cada setor, quantos dá a área (desvio em σ de Poisson)
const aTot = area.reduce((s, a, i) => s + (usa[i] ? a : 0), 0)
for (const t of ["ruína", "casa", "prédio", "carro", "pneu"]) {
  const ct: number[] = new Array(S).fill(0)
  for (const p of todas) if (p.t === t) ct[setor(p.x, p.z)]++
  const n = ct.reduce((s, v, i) => s + (usa[i] ? v : 0), 0)
  const pior = Math.max(...area.map((a, i) => (usa[i] ? Math.abs(ct[i] - (n * a) / aTot) / Math.max(1, Math.sqrt((n * a) / aTot)) : 0)))
  ok(pior < 4, `${t}: espalhado por igual nos setores (desvio pior ${pior.toFixed(1)} σ)`)
}

// cada lugar do chão (missão, achado) longe dos outros: em destaque, sozinho
{
  const E = Object.entries(CHAO_LUGARES)
  let m = Infinity, par = ""
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const d = Math.hypot(E[i][1].x - E[j][1].x, E[i][1].z - E[j][1].z); if (d < m) { m = d; par = `${E[i][0]} e ${E[j][0]}` } }
  ok(m >= 180, `os dois lugares do chão mais perto um do outro: ${par}, a ${m.toFixed(0)} m (alvo ≥ 180)`)
}
console.log(falhas ? `${falhas} falha(s)` : "tudo certo")
process.exit(falhas ? 1 : 0)
