// (21/12, o deserto solitário) confere no bun, sem navegador: bun scripts/deserto-conferir.ts
// quantas construções sobraram no deserto, a distância entre elas, nenhuma em cima de
// pista/torre/lago e nenhuma colada num lugar do chão (missão, achado, a casa, os palcos)
import { CHAO_LUGARES } from "../app/linha/disco/historia"
import { lixoNoChao } from "../app/linha/estrada/chao"
import { casasDoAnel } from "../app/linha/estrada/casasAnel"
import { DESERTO_CFG, foraDoLago, pontosDoDeserto } from "../app/linha/estrada/desertoSolitario"
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { ruinasNoMundo } from "../app/linha/estrada/ruinas"

let falhas = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "ok  " : "FALHA"} ${msg}`); if (!cond) falhas++ }
const M = montarMundoDisco()
const pts = pontosDoDeserto(M)
const ru = ruinasNoMundo(M).postas, ca = casasDoAnel(M, ruinasNoMundo(M).colisores).casas
const todas = [...ru.map((p) => ({ x: p.x, z: p.z, t: "ruína" })), ...ca.map((c) => ({ x: c.x, z: c.z, t: "barraco" }))]
console.log(`construções: ${todas.length} (${ru.length} ruínas, ${ca.length} barracos; pontos sorteados ${pts.length}; antes: 200 peças de ruína + 1300 casinhas + o bloco de 101 prédios)`)
ok(todas.length >= 30 && todas.length <= 90, `algumas dezenas de construções (${todas.length})`)
// a distância até a vizinha mais perto de cada uma
const viz = todas.map((a, i) => Math.min(...todas.filter((_, j) => j !== i).map((b) => Math.hypot(a.x - b.x, a.z - b.z))))
const min = Math.min(...viz), media = viz.reduce((s, v) => s + v, 0) / viz.length
ok(min >= DESERTO_CFG.distMin - 0.01, `a vizinha mais perto: mín. ${min.toFixed(0)} m, média ${media.toFixed(0)} m (alvo ≥ ${DESERTO_CFG.distMin})`)
for (const c of todas) {
  if (!M.livre(c.x, c.z, 16)) ok(false, `${c.t} em ${c.x.toFixed(0)}, ${c.z.toFixed(0)} em cima de pista/torre`)
  if (foraDoLago(c.x, c.z) < DESERTO_CFG.margemLago - 0.01) ok(false, `${c.t} em ${c.x.toFixed(0)}, ${c.z.toFixed(0)} no lago`)
}
ok(true, `nenhuma em cima de pista/torre nem no lago (as falhas aparecem acima)`)
let pior = Infinity, quem = ""
for (const [id, l] of Object.entries(CHAO_LUGARES)) for (const c of todas) { const d = Math.hypot(l.x - c.x, l.z - c.z); if (d < pior) { pior = d; quem = id } }
ok(pior >= DESERTO_CFG.folgaLugar - 20, `o lugar do chão com construção mais perto: ${quem}, a ${pior.toFixed(0)} m (alvo ≥ ${DESERTO_CFG.folgaLugar})`)
// o lixo: espalhado, e cada carro velho com a caixa dele (o rebote reduzido)
{
  const l = lixoNoChao((x, z) => M.livre(x, z, 3))
  console.log(`lixo: ${l.carros.length} carros velhos, ${l.pneus.length} pneus (antes 855 e 613)`)
  ok(l.colisores.length === l.carros.length * 9, `cada carro velho bate (${l.colisores.length / 9} caixas)`)
  ok(l.carros.length + l.pneus.length < 300, `o lixo espalhado (${l.carros.length + l.pneus.length} peças)`)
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
