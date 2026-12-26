// (24/12) O MUNDO DO RAZTRO: acha (--propor) e confere onde cada obra cabe no deserto, atrás das
// missões: fora de pista, torre, central, lugar, píer e do caminho da casa da D-Bee.
//   bun scripts/mundo-raztro-lugar.ts             confere (código de saída 1 se algo falhar)
//   bun scripts/mundo-raztro-lugar.ts --propor    acha os pontos de novo (pra colar em disco/mundoRaztro.ts)
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { CASA, CHAO_LUGARES, CRATERA, ILHA, LAGO, beiraLago } from "../app/linha/disco/historia"
import { ateRua } from "../app/linha/estrada/desertoSolitario"
import { chaoEm } from "../app/linha/estrada/chao"
import { CIDADES_RAZTRO, OBRAS_RAZTRO } from "../app/linha/disco/mundoRaztro"

const M = montarMundoDisco(), GR = Math.PI / 180
const AFASTA = 70 // m entre uma obra e a vizinha
// a distância ao caminho reto casa da D-Bee → cratera
const doCaminho = (x: number, z: number) => {
  const vx = CRATERA.x - CASA.x, vz = CRATERA.z - CASA.z, t = Math.max(0, Math.min(1, ((x - CASA.x) * vx + (z - CASA.z) * vz) / (vx * vx + vz * vz)))
  return Math.hypot(x - CASA.x - vx * t, z - CASA.z - vz * t)
}
/** o que atrapalha uma obra de raio r em (x, z): null = nada */
export function problema(x: number, z: number, r: number): string | null {
  const dx = x - CRATERA.x, dz = z - CRATERA.z, d = Math.hypot(dx, dz)
  if (d + r > ILHA.r - 260) return "beira da ilha"
  if (d - r < beiraLago(Math.atan2(dz, dx)) + 150) return "margem das missões"
  if (doCaminho(x, z) < r + 120) return "caminho da casa"
  for (const [id, l] of Object.entries(CHAO_LUGARES)) if (Math.hypot(l.x - x, l.z - z) < r + 110) return `lugar ${id}`
  for (const g of LAGO.centrais.rumos) { const ca = Math.cos(g * GR), sa = Math.sin(g * GR), s = dx * ca + dz * sa, v = Math.abs(-dx * sa + dz * ca); if (v < r + 60 && s > 0 && s < beiraLago(g * GR) + 300 + r) return "central" }
  // pista: o miolo e a borda da obra (M.livre olha até folga + 40 m)
  for (let k = 0; k <= 24; k++) { const a = (k / 12) * Math.PI * 2, q = k === 24 ? 0 : k < 12 ? r : r * 0.5; if (!M.livre(x + Math.cos(a) * q, z + Math.sin(a) * q, Math.min(30, r * 0.4))) return "pista ou torre" }
  if (ateRua(x, z) < r + 60) return "corrida de rua"
  return null
}
const relevo = (x: number, z: number, r: number) => { let a = Infinity, b = -Infinity; for (let k = 0; k <= 32; k++) { const t = (k / 16) * Math.PI * 2, q = k === 32 ? 0 : k < 16 ? r : r / 2, y = chaoEm(x + Math.cos(t) * q, z + Math.sin(t) * q); a = Math.min(a, y); b = Math.max(b, y) } return [a, b] }

if (process.argv.includes("--propor")) {
  const pontos: { x: number; z: number; a: number; d: number }[] = []
  for (let x = ILHA.x - 3000; x < ILHA.x + 3000; x += 75) for (let z = ILHA.z - 3000; z < ILHA.z + 3000; z += 75) { if (!problema(x, z, 50)) pontos.push({ x, z, a: Math.atan2(z - CRATERA.z, x - CRATERA.x) / GR, d: Math.hypot(x - CRATERA.x, z - CRATERA.z) }) }
  console.log(`${pontos.length} pontos livres (r 50)`)
  const cabe = new Map<number, typeof pontos>()
  const rel = new Map<string, number>()
  const relDe = (p: { x: number; z: number }, r: number) => { const k = `${p.x},${p.z},${r}`; let v = rel.get(k); if (v === undefined) { const [a, b] = relevo(p.x, p.z, r); rel.set(k, (v = b - a)) } return v }
  const doRaio = (r: number) => { let l = cabe.get(r); if (!l) cabe.set(r, (l = pontos.filter((p) => !problema(p.x, p.z, r)))); return l }
  let melhor: { nota: number; giro: number; sai: string[] } | null = null
  for (let giro = 0; giro < 60; giro += 10) {
    const postas: { x: number; z: number; r: number }[] = [], sai: string[] = []; let nota = 0, falhou = false
    CIDADES_RAZTRO.forEach((c, i) => {
      const rumo = giro + i * 60
      for (const o of OBRAS_RAZTRO.filter((q) => q.cidade === c.id).sort((a, b) => b.raio - a.raio)) {
        const irmas = postas.slice(postas.length - (sai.length % 3)); let b: { x: number; z: number; n: number } | null = null
        for (const p of doRaio(o.raio)) {
          const da = Math.abs((((p.a - rumo) % 360) + 540) % 360 - 180); if (da > 27) continue
          if (postas.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + o.raio + AFASTA)) continue
          const n = Math.abs(p.d - 1250) + relDe(p, o.raio) * 40 + irmas.reduce((s, q) => s + Math.hypot(q.x - p.x, q.z - p.z) * 0.5, 0)
          if (!b || n < b.n) b = { x: p.x, z: p.z, n }
        }
        if (!b) { falhou = true; continue }
        postas.push({ x: b.x, z: b.z, r: o.raio }); nota += b.n
        const [y0, y1] = relevo(b.x, b.z, o.raio)
        sai.push(`${o.id}: [${b.x}, ${b.z}], // ${c.nome}, ${Math.round(Math.hypot(b.x - CRATERA.x, b.z - CRATERA.z))} m do centro, relevo ${(y1 - y0).toFixed(1)} m`)
      }
    })
    if (!falhou && (!melhor || nota < melhor.nota)) melhor = { nota, giro, sai }
  }
  console.log(melhor ? `giro ${melhor.giro}°\n${melhor.sai.join("\n")}` : "não coube")
  process.exit(melhor ? 0 : 1)
}

let ruim = 0
for (const o of OBRAS_RAZTRO) {
  const p = problema(o.x, o.z, o.raio), [y0, y1] = relevo(o.x, o.z, o.raio)
  const v = OBRAS_RAZTRO.find((q) => q !== o && Math.hypot(q.x - o.x, q.z - o.z) < q.raio + o.raio + 20)
  if (p || v) ruim++
  console.log(`${p || v ? "RUIM" : "ok  "} ${o.nome.padEnd(28)} ${Math.round(Math.hypot(o.x - CRATERA.x, o.z - CRATERA.z))} m · relevo ${(y1 - y0).toFixed(1)} m ${p ?? ""}${v ? ` encosta em ${v.nome}` : ""}`)
}
process.exit(ruim ? 1 : 0)
