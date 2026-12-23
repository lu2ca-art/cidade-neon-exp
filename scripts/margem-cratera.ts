// (23/12, mapa da cratera) onde cada localidade de missão está em relação à beira da
// cratera (historia.ts, beiraCratera) e onde ficaria encostada nela (MARGEM m pra fora,
// girando até achar chão livre de pista). Só lê: não move nada.
//   bun scripts/margem-cratera.ts
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { CHAO_LUGARES, CRATERA, beiraCratera } from "../app/linha/disco/historia"
import { LUGARES } from "../app/linha/lugares"
import { poseLugar } from "../app/linha/estrada/Lugares"
const M = montarMundoDisco()
const MARGEM = 30
const linha = (nome: string, x: number, z: number, y?: number) => {
  const a = Math.atan2(z - CRATERA.z, x - CRATERA.x), d = Math.hypot(x - CRATERA.x, z - CRATERA.z), b = beiraCratera(a)
  const px = CRATERA.x + Math.cos(a) * (b + MARGEM), pz = CRATERA.z + Math.sin(a) * (b + MARGEM)
  // procura um ponto livre perto (gira até ±20°)
  let best = { x: px, z: pz, da: 0 }
  if (!M.livre(px, pz, 25)) for (let k = 1; k <= 40; k++) { const da = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 180); const aa = a + da, bb = beiraCratera(aa); const qx = CRATERA.x + Math.cos(aa) * (bb + MARGEM), qz = CRATERA.z + Math.sin(aa) * (bb + MARGEM); if (M.livre(qx, qz, 25)) { best = { x: qx, z: qz, da }; break } }
  console.log([nome, Math.round(x), Math.round(z), y === undefined ? "chão" : `pista y=${Math.round(y)}`, Math.round((a * 180) / Math.PI), Math.round(d), Math.round(b), Math.round(d - b), Math.round(best.x), Math.round(best.z), Math.round(Math.hypot(best.x - x, best.z - z)), M.livre(best.x, best.z, 25) ? "livre" : "PISTA", Math.round((best.da * 180) / Math.PI)].join(" | "))
}
console.log("nome | x | z | onde | rumo° | dist centro | beira | fora da beira | prop x | prop z | desloc | livre | giro°")
for (const id of ["casa", "oficina", "ginasio", "tuneis", "discos", "palcoDeserto", "feira", "bar", "palco", "galeria", "batida", "flores", "brecho", "quadra", "casa-drewboy"] as const) { const l = CHAO_LUGARES[id]; linha(id, l.x, l.z) }
for (const id of ["plataforma", "escondido", "topo", "palco-rollercoaster"] as const) { const p = poseLugar(M, LUGARES[id]); linha(id, p.centro.x, p.centro.z, (p as any).centro.y) }
// (23/12) depois da mudança: a menor distância entre os lugares (menos a casa, que fica no
// deserto) contra os raios de saída da ENTRADA_AUTO (dois maiores somados), e os píeres
import { ENTRADA_AUTO } from "../app/linha/disco/abertos"
import { pieresDoMundo } from "../app/linha/estrada/pier"
const pts: { id: string; x: number; z: number }[] = []
for (const id of ["oficina", "ginasio", "tuneis", "discos", "palcoDeserto", "feira", "bar", "palco", "galeria", "batida", "flores", "brecho", "quadra", "casa-drewboy"] as const) pts.push({ id, x: CHAO_LUGARES[id].x, z: CHAO_LUGARES[id].z })
for (const id of ["plataforma", "escondido", "topo", "palco-rollercoaster"] as const) { const c = poseLugar(M, LUGARES[id]).centro; pts.push({ id, x: c.x, z: c.z }) }
let min = Infinity, par = ""
for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z); if (d < min) { min = d; par = `${pts[i].id} × ${pts[j].id}` } }
const rMax = Math.max(ENTRADA_AUTO.raio, ...Object.values(ENTRADA_AUTO.porLugar).map(Number)) * ENTRADA_AUTO.sai
console.log(`\nmenor distância entre lugares: ${Math.round(min)} m (${par}); dois raios de saída somados: ${Math.round(rMax * 2)} m → ${min > rMax * 2 ? "ok" : "ENCOSTAM"}`)
const P = pieresDoMundo(M)
let minP = Infinity
for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) minP = Math.min(minP, Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z))
console.log(`píeres: ${P.length}, menor distância entre dois: ${Math.round(minP)} m`)
console.log("lugar | lugar x,z | início do píer x,z | até o lugar (m) | comp (m) | deck y | pista por cima (folga m) | giro° | ok")
for (const p of P) {
  const l = pts.find((q) => q.id === p.id) ?? { x: NaN, z: NaN }
  console.log(`  ${p.id} | ${Math.round(l.x)}, ${Math.round(l.z)} | ${Math.round(p.x)}, ${Math.round(p.z)} | ${Math.round(Math.hypot(p.x - l.x, p.z - l.z))} | ${Math.round(p.comp)} | ${p.y.toFixed(1)} | ${p.folga === null ? "não" : p.folga.toFixed(1)} | ${p.girou} | ${p.livre ? "ok" : "BLOQUEADO"}`)
}
