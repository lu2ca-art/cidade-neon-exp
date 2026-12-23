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
for (const id of ["casa", "oficina", "ginasio", "tuneis", "discos", "palcoDeserto", "feira", "bar", "palco", "galeria", "batida", "flores", "brecho", "quadra"] as const) { const l = CHAO_LUGARES[id]; linha(id, l.x, l.z) }
for (const id of ["casa-drewboy", "plataforma", "escondido", "topo", "palco-rollercoaster"] as const) { const p = poseLugar(M, LUGARES[id]); linha(id, p.centro.x, p.centro.z, (p as any).centro.y) }
