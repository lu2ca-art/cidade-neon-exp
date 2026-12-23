// confere a lógica pura do drift dos túneis (21/12: o drift é a onda):
// bun scripts/drift-conferir.ts (sai com código 1 se algo falhar)
import { estadoInicial, passo, type Entrada } from "../app/linha/trincheiras/fisica"
import { FISICA } from "../app/linha/trincheiras/corrida"
import { AVENIDAS, ondeEsta } from "../app/linha/trincheiras/mapa"
import { DRIFT, batida, fatorDrift, memDrift, passoDrift, tempoAte } from "../app/linha/trincheiras/drift"

const GRAU = Math.PI / 180, dt = 1 / 120
let falhas = 0
const ok = (cond: boolean, txt: string) => { console.log(cond ? "ok  " : "FALHOU", txt); if (!cond) falhas++ }

// 1. (23/12) a curva do dono: 10 s de drift seguido = 1,5× a máxima; 20 s = hyperlapse
{
  const vmax = 30, m = memDrift(); let v = vmax
  for (let i = 0; i < 120 * 10; i++) v = passoDrift(v, 30 * GRAU, true, vmax, dt, m)
  ok(Math.abs(v / vmax - 1.5) < 0.01, `10 s de drift: ${(v / vmax).toFixed(3)}× a máxima (quer 1,5×)`)
  for (let i = 0; i < 120 * 10; i++) v = passoDrift(v, 30 * GRAU, true, vmax, dt, m)
  ok(m.t >= DRIFT.tHyper - 1e-6, `20 s de drift: t = ${m.t.toFixed(2)} s ≥ ${DRIFT.tHyper} s, entra no hyperlapse (a ${(v / vmax).toFixed(2)}× a máxima)`)
  ok(fatorDrift(0) === 1 && fatorDrift(10) === 1.5 && fatorDrift(20) === DRIFT.fatorHyper, "a curva: 1× → 1,5× (10 s) → 2× (20 s)")
  const w = memDrift(); let q = vmax
  for (let i = 0; i < 120 * 9.9; i++) q = passoDrift(q, 30 * GRAU, true, vmax, dt, w)
  ok(w.t < DRIFT.tHyper, "antes dos 20 s não entra")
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
  ok(m.t > t, `emendou em menos de ${DRIFT.junta} s: o drift seguido continua correndo (${t.toFixed(1)} → ${m.t.toFixed(1)} s)`)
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
// 6. (23/12) o zigue-zague: trocar de lado emendado é um fluxo contínuo que
// guarda o embalo e ainda soma o FLOW (o ganho fica maior a cada troca)
{
  const m = memDrift(); let v = 30, lado = 1, minimo = Infinity
  const trocar = (n: number) => { for (let i = 0; i < n; i++) v = passoDrift(v, 0, true, 30, dt, m) } // o nariz atravessando o meio
  const deLado = (s: number) => { for (let i = 0; i < s * 120; i++) { v = passoDrift(v, lado * 30 * GRAU, true, 30, dt, m); minimo = Math.min(minimo, m.t) } }
  deLado(1.2)
  for (let i = 0; i < 6; i++) { trocar(30); lado = -lado; deLado(1.2) }
  ok(m.flow === 6, `6 trocas emendadas: flow ${m.flow}`)
  ok(m.t > 7, `o drift seguido não zerou no zigue-zague (${m.t.toFixed(1)} s)`)
  ok(Math.abs(m.t - (1.2 * 7 + 6 * 0.25)) < 0.05, `o zigue-zague conta como drift seguido: ${m.t.toFixed(2)} s de drift = o tempo todo`)
  // 10 s de zigue-zague (troca a cada 1,2 s) = 1,5× também
  const z = memDrift(); let vzz = 30, ld = 1, noLado = 0
  for (let i = 0; i < 1200; i++) { noLado += dt; if (noLado >= 1.2) { ld = -ld; noLado = -0.25 } vzz = passoDrift(vzz, noLado < 0 ? 0 : ld * 30 * GRAU, noLado >= 0, 30, dt, z) }
  ok(Math.abs(vzz / 30 - 1.5) < 0.01, `10 s de zigue-zague: ${(vzz / 30).toFixed(3)}× a máxima`)
  // troca rápida demais (menos que trocaMin) não conta
  const r = memDrift(); let q = 30
  for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) q = passoDrift(q, (j % 2 ? -1 : 1) * 30 * GRAU, true, 30, dt, r)
  ok(r.flow === 0, `tremer de um lado pro outro (${(10 / 120).toFixed(2)} s) não conta flow`)
  // parou de vez: o flow zera; bateu: também
  trocar(Math.ceil(DRIFT.junta * 120) + 2)
  ok(m.flow === 0, "parou de vez: o flow zera")
  const b = memDrift(); b.flow = 4; batida(90, 30, b)
  ok(b.flow === 0, "bateu: o flow zera")
}
// 7. os números que o dono vai sentir
console.log(`drift seguido até o hyperlapse: ~${tempoAte(30, Infinity).toFixed(1)} s (um lado só), ~${tempoAte(30, Infinity, 30, dt, 1.2).toFixed(1)} s (zigue-zague)`)

// (23/12, o dono: "o drift não está funcionando, desliza liso") pela física de
// verdade (fisica.passo), num rio: virando em zigue-zague a traseira solta (o
// ângulo do drift aparece, na faixa boa), o turbo liga e a velocidade sobe — no
// chão E na parede curva do half-pipe (o drift não some quando sobe a curva)
for (const veic of ["patins", "bmx", "skate", "moto"] as const) {
  const V = FISICA[veic], av = AVENIDAS[0], k = Math.floor(av.pts.length / 2), p = av.pts[k], q = av.pts[k + 1]
  const s = estadoInicial("largada"); s.x = p.x; s.z = p.z; s.onde = ondeEsta(s.x, s.z)
  s.yaw = Math.atan2(q.x - p.x, q.z - p.z)
  const E: Entrada = { frente: true, re: false, esq: false, dir: false, pulo: false, jato: false }
  for (let i = 0; i < 120 * 4; i++) passo(s, E, dt, V, false, i * dt)
  const v0 = Math.hypot(s.vx, s.vz, s.vy)
  let angMax = 0, bomT = 0, bomParede = 0, v1 = 0
  for (let i = 0; i < 120 * 6; i++) {
    passo(s, Math.floor(i / 110) % 2 ? { ...E, dir: true } : { ...E, esq: true }, dt, V, false, i * dt)
    if (!s.ar) angMax = Math.max(angMax, Math.abs(s.deriva))
    if (s.drift.bom) { bomT += dt; if (s.muro) bomParede += dt }
    if (!s.ar && s.y < 1.5) v1 = Math.max(v1, Math.hypot(s.vx, s.vz, s.vy)) // no fundo do tubo (a parede troca embalo por altura)
  }
  ok(angMax >= DRIFT.angMin && angMax <= DRIFT.angMax + 10 * GRAU, `${veic}: virando, a traseira solta (ângulo máx ${(angMax / GRAU).toFixed(0)}°)`)
  ok(bomT > 2 && bomParede > 0.1, `${veic}: o turbo do drift ligou ${bomT.toFixed(1)} s (${bomParede.toFixed(1)} s na parede curva)`)
  ok(s.drift.t > 2.5 && v1 > v0 + 1, `${veic}: drift seguido ${s.drift.t.toFixed(1)} s (não quebrou) e a velocidade no chão subiu (${v0.toFixed(1)} → ${v1.toFixed(1)} m/s)`)
}
process.exit(falhas ? 1 : 0)
