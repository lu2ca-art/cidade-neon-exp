// (23/12, o dono: "os túneis ainda não funcionam as entradas pelos canos") simula, sem
// tela, a Kombi dirigindo até cada boca do lago seco por vários caminhos, com as MESMAS
// regras do chão da Corrida (estrada/Corrida.tsx, o laço do chão no disco): no chão segue
// chaoEm; o chão caiu mais rápido que a gravidade a mais de 20 m/s → sai do chão; no ar
// cai com G_KOMBI (a gravidade da Kombi, 23/12) e, sem o propulsor, plana (desce no máx. 10 m/s); pousa quando y ≤ chão.
// O gatilho é o da Corrida (de 150 em 150 ms): pertoDoChao("tuneis", x, z, y) (= naBoca).
//   bun scripts/tuneis-canos-sim.ts           (sai 1 se alguma chegada falha)
//   bun scripts/tuneis-canos-sim.ts --antigo  (o gatilho de antes: 20 m na frente, só no chão)
import { CRATERA, LAGO, beiraLago, bocaDoLago } from "../app/linha/disco/historia"
import { chaoEm, naBoca } from "../app/linha/estrada/chao"
import { bocasDoLago, naBocaDoLago, yDaBoca } from "../app/linha/estrada/lago"
import { G_KOMBI } from "../app/linha/estrada/atropelo"
import { CONTROLE } from "../app/linha/estrada/controle"

const G = 24, DT = 1 / 60, V = CONTROLE.vChao
const ANTIGO = process.argv.includes("--antigo")
// o gatilho de antes (até 23/12): a faixa de 20 m na frente do cano, e só no chão
const antigo = (x: number, z: number, ar: boolean) => !ar && bocasDoLago().some((b) => { const { s, v } = naBocaDoLago(b, x, z); return s > -16 && s < 4 && Math.abs(v) < LAGO.bocas.diametro / 2 - 3 })
type Caminho = { nome: string; x0: number; z0: number; rumo: number }
// dirige em linha reta (o rumo fixo, sem freio) até passar do alvo; devolve se o gatilho disparou
function dirigir(c: Caminho, alvo: { x: number; z: number }, maxT = 60) {
  let x = c.x0, z = c.z0, y = chaoEm(x, z), vy = 0, ar = false, t = 0, acc = 0
  let menorD = 1e9, arNaBoca = 0, hMin = 1e9
  while (t < maxT) {
    x += Math.sin(c.rumo) * V * DT; z += Math.cos(c.rumo) * V * DT
    const yc = chaoEm(x, z)
    if (ar) {
      vy -= G_KOMBI * DT; vy = Math.max(vy, -10); y += vy * DT
      if (y <= yc) { ar = false; y = yc }
    } else {
      const vyP = Math.max(-40, Math.min(40, (yc - y) / DT))
      if (vyP < vy - G * DT * 2.2 && V > 20) ar = true
      else { vy = vyP; y = yc }
    }
    t += DT; acc += DT
    if (acc >= 0.15) {
      acc = 0
      if (ANTIGO ? antigo(x, z, ar) : naBoca(x, z, y)) return { ok: true, t, ar, alt: y - chaoEm(x, z), menorD }
      const bn = bocasDoLago().find((b) => naBoca(x, z) && Math.abs(naBocaDoLago(b, x, z).v) < 40)
      if (bn) { arNaBoca++; hMin = Math.min(hMin, y - yDaBoca(bn.n)) }
    }
    const d = Math.hypot(x - alvo.x, z - alvo.z)
    menorD = Math.min(menorD, d)
    if (d > menorD + 150) break // passou
  }
  return { ok: false, t, alt: y - chaoEm(x, z), menorD, arNaBoca, hMin }
}

let falhas = 0
for (let n = 0; n < LAGO.bocas.rumos.length; n++) {
  const b = bocaDoLago(n), frente = { x: b.x - b.ax * 8, z: b.z - b.az * 8 }
  const B = beiraLago(b.a)
  const rumoPara = (x: number, z: number) => Math.atan2(frente.x - x, frente.z - z)
  const caminhos: Caminho[] = []
  // da beira, descendo a parede no rumo da boca (por trás do cano)
  { const x = CRATERA.x + b.ax * (B + 30), z = CRATERA.z + b.az * (B + 30); caminhos.push({ nome: "da beira, reto pro cano", x0: x, z0: z, rumo: rumoPara(x, z) }) }
  // da beira, de lado (40° e -40° do rumo da boca)
  for (const g of [-12, 12]) { const a = b.a + (g * Math.PI) / 180, Ba = beiraLago(a), x = CRATERA.x + Math.cos(a) * (Ba + 30), z = CRATERA.z + Math.sin(a) * (Ba + 30); caminhos.push({ nome: `da beira, ${g > 0 ? "+" : ""}${g}° de lado`, x0: x, z0: z, rumo: rumoPara(x, z) }) }
  // do fundo do lago subindo pro patamar
  { const x = CRATERA.x, z = CRATERA.z; caminhos.push({ nome: "do fundo, subindo", x0: x, z0: z, rumo: rumoPara(x, z) }) }
  // pela parede, na altura da boca (de lado, 250 m)
  for (const s of [-1, 1]) { const x = frente.x + -b.az * 250 * s - b.ax * 60, z = frente.z + b.ax * 250 * s - b.az * 60; caminhos.push({ nome: `pela parede, do lado ${s > 0 ? "+" : "-"}`, x0: x, z0: z, rumo: rumoPara(x, z) }) }
  for (const c of caminhos) {
    const r = dirigir(c, frente)
    // passou voando ACIMA da beira (por cima do lago, não pela boca): não conta, de propósito
    const porCima = !r.ok && !ANTIGO && (r.hMin ?? 0) > b.fundo
    if (!r.ok && !porCima) falhas++
    if (porCima) { console.log(`ok   boca ${n} (${LAGO.bocas.rumos[n]}°) ${c.nome}: passou por cima do lago, ${(r.hMin! - b.fundo).toFixed(0)} m acima da beira (não é entrar)`); continue }
    console.log(`${r.ok ? "ok   " : "FALHA"} boca ${n} (${LAGO.bocas.rumos[n]}°) ${c.nome}: ${r.ok ? `entrou em ${r.t.toFixed(1)} s${r.ar ? ` (no ar, ${r.alt.toFixed(0)} m acima do chão)` : " (no chão)"}` : `não entrou (passou a ${r.menorD.toFixed(0)} m da frente; ${r.arNaBoca} leituras no ar em cima da boca)`}`)
  }
}
console.log(falhas ? `\n${falhas} chegada(s) falharam` : "\ntodas as chegadas entram")
process.exit(falhas ? 1 : 0)
