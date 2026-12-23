// (23/12) SUBSTITUÍDO por scripts/margem-cratera.ts --propor (todos os lugares a 30 m da beira, 200 m entre si); fica pra consulta
// (21/12) calcula os lugares das 9 missões na margem do lago seco (historia.ts, LAGO.missoes):
// igualmente espaçados pelo comprimento da beira, começando no rumo0, `fora` m pra fora,
// desviando de pista/torre (M.livre), da rua da corrida e dos outros lugares até `desvio` m.
// Imprime os pontos pra colar no CHAO_LUGARES. bun scripts/lago-missoes.ts
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { CRATERA, LAGO, beiraLago, CHAO_LUGARES } from "../app/linha/disco/historia"
import { VOLTA_RUA } from "../app/linha/disco/corridaRua"

const M = montarMundoDisco()
const GR = Math.PI / 180
// o comprimento da beira, de rumo em rumo (sentido do rumo crescente)
const N = 7200, a0 = LAGO.missoes.rumo0 * GR
const pts: { a: number; s: number }[] = []
let s = 0, ant: [number, number] | null = null
for (let i = 0; i <= N; i++) {
  const a = a0 + (i / N) * Math.PI * 2, B = beiraLago(a), p: [number, number] = [Math.cos(a) * B, Math.sin(a) * B]
  if (ant) s += Math.hypot(p[0] - ant[0], p[1] - ant[1])
  pts.push({ a, s }); ant = p
}
const L = s
const ordem = ["bar", "oficina", "ginasio", "discos", "feira", "(sexta: drew na cidade, túneis na boca)", "(ontem: ella na cidade)", "(rollercoaster: nizzy na cidade)", "(chuva: o palco do deserto fica)"]
const fixos = Object.entries(CHAO_LUGARES).filter(([k]) => !ordem.includes(k) && !["painel", "lavadora", "ventilador", "radio", "agua1", "agua2", "agua3", "casa", "palcoDeserto", "torresFinal"].includes(k)).map(([, v]) => v)
const longeRua = (x: number, z: number) => VOLTA_RUA.every((p) => Math.hypot(p.x - x, p.z - z) > 40)
const foraDoLago = (x: number, z: number) => { const dx = x - CRATERA.x, dz = z - CRATERA.z; return Math.hypot(dx, dz) > beiraLago(Math.atan2(dz, dx)) + 30 }
const postos: { x: number; z: number }[] = []
const bom = (x: number, z: number) => M.livre(x, z, 6) && longeRua(x, z) && foraDoLago(x, z) && [...fixos, ...postos].every((l) => Math.hypot(l.x - x, l.z - z) > 90)
for (let k = 0; k < 9; k++) {
  const alvo = (k / 9) * L, p = pts.find((q) => q.s >= alvo)!
  const B = beiraLago(p.a), d = B + LAGO.missoes.fora
  const x0 = CRATERA.x + Math.cos(p.a) * d, z0 = CRATERA.z + Math.sin(p.a) * d
  let melhor: { x: number; z: number; m: number } | null = null
  for (let r = 0; r <= LAGO.missoes.desvio && !melhor; r += 5) for (let t = 0; t < 24; t++) {
    const x = x0 + Math.cos((t / 24) * Math.PI * 2) * r, z = z0 + Math.sin((t / 24) * Math.PI * 2) * r
    if (bom(x, z)) { melhor = { x, z, m: r }; break }
    if (r === 0) break
  }
  const nome = ordem[k]
  if (melhor) postos.push(melhor)
  console.log(`${k + 1} ${nome}: rumo ${(p.a / GR).toFixed(1)}°, ponto ${x0.toFixed(0)}, ${z0.toFixed(0)} → ${melhor ? `${melhor.x.toFixed(0)}, ${melhor.z.toFixed(0)} (andou ${melhor.m} m)` : "SEM LUGAR LIVRE"}`)
}
// as peças do lixão que caíram dentro do lago: pra fora da beira, no mesmo rumo
for (const id of ["painel", "lavadora", "ventilador", "radio"] as const) {
  const l = CHAO_LUGARES[id], a = Math.atan2(l.z - CRATERA.z, l.x - CRATERA.x), d = Math.hypot(l.x - CRATERA.x, l.z - CRATERA.z), B = beiraLago(a)
  if (d > B + 25) { console.log(`${id}: fica (${(d - B).toFixed(0)} m fora da beira)`); continue }
  let ok = null
  for (let e = 40; e < 200 && !ok; e += 5) { const x = CRATERA.x + Math.cos(a) * (B + e), z = CRATERA.z + Math.sin(a) * (B + e); if (M.livre(x, z, 3)) ok = { x, z } }
  console.log(`${id}: ${ok ? `${ok.x.toFixed(0)}, ${ok.z.toFixed(0)}` : "SEM LUGAR"}`)
}
