// confere a lógica pura do drift dos túneis (21/12: o drift é a onda):
// bun scripts/drift-conferir.ts (sai com código 1 se algo falhar)
import { DRIFT, batida, ganhoK, memDrift, passoDrift, tempoAte } from "../app/linha/trincheiras/drift"

const GRAU = Math.PI / 180, dt = 1 / 120
let falhas = 0
const ok = (cond: boolean, txt: string) => { console.log(cond ? "ok  " : "FALHOU", txt); if (!cond) falhas++ }

// 1. drift bom e seguido: cresce exponencialmente (o ganho por segundo aumenta)
{
  const m = memDrift(); let v = 30; const marcas: number[] = []
  for (let i = 0; i < 120 * 9; i++) { v = passoDrift(v, 30 * GRAU, true, 30, dt, m); if (i % 360 === 359) marcas.push(v) }
  const r1 = marcas[1] / marcas[0], r2 = marcas[2] / marcas[1]
  ok(r2 > r1 && r1 > 1, `exponencial: a cada 3 s ×${r1.toFixed(2)} e depois ×${r2.toFixed(2)} (k agora ${m.k.toFixed(3)})`)
  ok(ganhoK(1e6) === DRIFT.kMax, `o k tem teto (${DRIFT.kMax}/s)`)
}
// 2. fora da faixa (ângulo pequeno ou grande demais) não ganha
{
  const a = memDrift(), b = memDrift()
  ok(passoDrift(30, 5 * GRAU, true, 30, dt, a) === 30, "ângulo pequeno (5°): não ganha")
  ok(passoDrift(30, 70 * GRAU, true, 30, dt, b) === 30, "ângulo grande (70°): não ganha")
  ok(passoDrift(8, 30 * GRAU, true, 30, dt, memDrift()) === 8, `devagar (abaixo de ${DRIFT.vMin} m/s): não ganha`)
}
// 3. emendar: sair da faixa por menos que `junta` não perde o drift seguido
{
  const m = memDrift(); let v = 30
  for (let i = 0; i < 240; i++) v = passoDrift(v, 30 * GRAU, true, 30, dt, m)
  const t = m.t
  for (let i = 0; i < Math.floor(DRIFT.junta * 120) - 2; i++) v = passoDrift(v, 0, true, 30, dt, m)
  ok(m.t === t, `emendou em menos de ${DRIFT.junta} s: o drift seguido continua (${t.toFixed(1)} s)`)
  for (let i = 0; i < 60; i++) v = passoDrift(v, 0, false, 30, dt, m)
  ok(m.t === 0, "parou de vez: o drift seguido zera")
}
// 4. sem drift, o embalo volta devagar pra máxima (não cai de vez)
{
  const m = memDrift(); m.fora = 99; let v = 90
  for (let i = 0; i < 120; i++) v = passoDrift(v, 0, false, 30, dt, m)
  ok(v < 90 && v > 80, `sem drift: 90 → ${v.toFixed(1)} m/s em 1 s (perde devagar)`)
}
// 5. bateu: perde parte do embalo e o ganho, mas não zera
{
  const m = memDrift(); m.t = 5; m.k = 0.2
  const v = batida(90, 30, m)
  ok(v > 30 && v < 90 && m.t === 0 && m.k === 0, `bateu a 90 m/s: fica com ${v.toFixed(1)} m/s e o ganho zera`)
}
// 6. os números que o dono vai sentir
const vh = (v: number) => tempoAte(v, DRIFT.multHyper * v)
console.log(`drift seguido até o hyperlapse (${DRIFT.multHyper}× a máxima): patins/BMX ~${vh(30).toFixed(1)} s, moto ~${vh(35).toFixed(1)} s`)
process.exit(falhas ? 1 : 0)
