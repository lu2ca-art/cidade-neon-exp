// (23/12, mapa da cratera) as localidades das missões na margem do lago seco.
// Desde 23/12 (a beira nova redonda, historia.ts beiraLago): todos os lugares (do chão e de
// pista) a PIER.margem (30 m) pra fora da beira, 200 m ou mais entre si; a casa da D-Bee fica
// no deserto (sem píer); os túneis entram pelo cano (o ponto é a frente da boca, na parede).
//   bun scripts/margem-cratera.ts            confere (código de saída 1 se algo falhar)
//   bun scripts/margem-cratera.ts --propor   acha os pontos de novo (pra colar em historia.ts
//                                            e NA_MARGEM, mundoDisco.ts); só imprime
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { CHAO_LUGARES, CRATERA, LAGO, beiraLago } from "../app/linha/disco/historia"
import { LUGARES } from "../app/linha/lugares"
import { poseLugar } from "../app/linha/estrada/Lugares"
import { ateRua } from "../app/linha/estrada/desertoSolitario"
import { ENTRADA_AUTO } from "../app/linha/disco/abertos"
import { pieresDoMundo, localidadesDasMissoes } from "../app/linha/estrada/pier"
import { PIER } from "../app/linha/estrada/mapaCratera"

const M = montarMundoDisco()
const GR = Math.PI / 180, MARGEM = PIER.margem, SEPARA = 200
const CHAO = ["oficina", "ginasio", "discos", "palcoDeserto", "feira", "bar", "palco", "galeria", "batida", "flores", "brecho", "quadra", "casa-drewboy"] as const
const PISTA = ["plataforma", "escondido", "topo", "palco-rollercoaster"] as const
const fora = (x: number, z: number) => { const dx = x - CRATERA.x, dz = z - CRATERA.z; return Math.hypot(dx, dz) - beiraLago(Math.atan2(dz, dx)) }
const rumo = (x: number, z: number) => Math.atan2(z - CRATERA.z, x - CRATERA.x) / GR
const naMargem = (g: number, e = MARGEM) => { const a = g * GR, d = beiraLago(a) + e; return { x: CRATERA.x + Math.cos(a) * d, z: CRATERA.z + Math.sin(a) * d } }
// longe das centrais de sucção (a casa na beira, 70 m de largura, e o cano que sai 260 m pra fora)
const longeCentral = (x: number, z: number) => LAGO.centrais.rumos.every((g) => {
  const a = g * GR, ca = Math.cos(a), sa = Math.sin(a), dx = x - CRATERA.x, dz = z - CRATERA.z, s = dx * ca + dz * sa, v = Math.abs(-dx * sa + dz * ca)
  return v > 70 || s < beiraLago(a) - 20 || s > beiraLago(a) + 300
})
// a boca dos túneis: o ponto (na parede) e o início do píer dela (na beira, PIER.porta pra fora)
const TU = CHAO_LUGARES.tuneis, TP = naMargem(rumo(TU.x, TU.z), PIER.porta)

if (process.argv.includes("--propor")) {
  type C = { g: number; x: number; z: number; tipo: "chao" | "pista"; pista?: string; lado?: "ida" | "volta"; f?: number; y?: number }
  const cands: C[] = []
  for (let g = -180; g < 180; g += 0.5) { const p = naMargem(g); if (M.livre(p.x, p.z, 25) && ateRua(p.x, p.z) > 40 && longeCentral(p.x, p.z)) cands.push({ g, ...p, tipo: "chao" }) }
  // as pistas que cruzam a linha dos 30 m (o centro do lugar, como poseLugar monta)
  for (const P of M.pistas) for (const lado of ["ida", "volta"] as const) {
    const vi = lado === "ida" ? P.ida : P.volta, L = M.vias[vi].L
    const em = (f: number) => { const Mx = { ...M, onde: (c: string) => (c === "lugar:topo" ? { via: vi, u: L * f, lado: 1 as const } : M.onde!(c)) }; return poseLugar(Mx as typeof M, LUGARES.topo).centro }
    let ant = fora(em(0).x, em(0).z) - MARGEM
    for (let f = 0.0005; f <= 1; f += 0.0005) {
      const c = em(f), d = fora(c.x, c.z) - MARGEM
      if (ant * d <= 0) {
        let lo = f - 0.0005, hi = f
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, cm = em(m); if (Math.sign(fora(cm.x, cm.z) - MARGEM) === Math.sign(ant)) lo = m; else hi = m }
        const cc = em(hi)
        if (longeCentral(cc.x, cc.z)) cands.push({ g: rumo(cc.x, cc.z), x: cc.x, z: cc.z, tipo: "pista", pista: P.nome, lado, f: +hi.toFixed(5), y: cc.y })
      }
      ant = d
    }
  }
  cands.sort((a, b) => a.g - b.g)
  // varre a volta a partir de cada candidato, pegando o que fica a S m de todos; o maior S que cabe
  const tenta = (S: number) => {
    for (let s = 0; s < cands.length; s++) {
      const ch: C[] = []
      for (let k = 0; k < cands.length; k++) {
        const c = cands[(s + k) % cands.length]
        if (c.tipo === "pista" && ch.filter((o) => o.tipo === "pista").length >= PISTA.length) continue
        if ([TU, TP, ...ch].every((o) => Math.hypot(o.x - c.x, o.z - c.z) >= S)) ch.push(c)
      }
      if (ch.filter((o) => o.tipo === "chao").length >= CHAO.length && ch.filter((o) => o.tipo === "pista").length >= PISTA.length) return ch
    }
    return null
  }
  let lo = 150, hi = 320, best = tenta(lo)
  for (let i = 0; i < 25; i++) { const m = (lo + hi) / 2, r = tenta(m); if (r) { lo = m; best = r } else hi = m }
  console.log(`cabem com ${lo.toFixed(0)} m entre vizinhos (${cands.length} candidatos):`)
  for (const c of best ?? []) console.log(`  ${c.tipo} ${c.g.toFixed(1)}° ${Math.round(c.x)}, ${Math.round(c.z)}${c.pista ? ` [${c.pista} ${c.lado} ${c.f}] y ${c.y!.toFixed(0)}` : ""}`)
  process.exit(best ? 0 : 1)
}

// ── a conferência ──
const pts: { id: string; x: number; z: number; y?: number }[] = []
for (const id of CHAO) pts.push({ id, x: CHAO_LUGARES[id].x, z: CHAO_LUGARES[id].z })
for (const id of PISTA) { const c = poseLugar(M, LUGARES[id]).centro; pts.push({ id, x: c.x, z: c.z, y: c.y }) }
const todos = [...pts, { id: "tuneis", x: TU.x, z: TU.z }, { id: "tuneis (píer)", x: TP.x, z: TP.z }]
let falhas = 0
const falha = (m: string) => { falhas++; console.log(`  FALHA: ${m}`) }
console.log("lugar | x | z | onde | rumo° | fora da beira (m) | vizinho mais perto (m)")
let min = Infinity, par = ""
for (const p of pts) {
  let v = Infinity, vid = ""
  for (const q of todos) if (q !== p) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < v) { v = d; vid = q.id } }
  if (v < min) { min = v; par = `${p.id} × ${vid}` }
  const f = fora(p.x, p.z)
  console.log(`${p.id} | ${Math.round(p.x)} | ${Math.round(p.z)} | ${p.y === undefined ? "chão" : `pista y=${Math.round(p.y)}`} | ${Math.round(rumo(p.x, p.z))} | ${f.toFixed(0)} | ${Math.round(v)} (${vid})`)
  if (Math.abs(f - MARGEM) > 10) falha(`${p.id} a ${f.toFixed(0)} m da beira (quer ${MARGEM} ± 10)`)
  if (v < SEPARA) falha(`${p.id} a ${Math.round(v)} m de ${vid} (quer ${SEPARA} ou mais)`)
  if (p.y === undefined && !M.livre(p.x, p.z, 6)) falha(`${p.id} em cima de pista/torre`)
}
const casa = CHAO_LUGARES.casa, fc = fora(casa.x, casa.z)
console.log(`casa da D-Bee | ${casa.x} | ${casa.z} | deserto | ${Math.round(rumo(casa.x, casa.z))} | ${fc.toFixed(0)} | -`)
if (fc < 1000) falha("a casa da D-Bee saiu do deserto")
const rMax = Math.max(ENTRADA_AUTO.raio, ...Object.values(ENTRADA_AUTO.porLugar).map(Number)) * ENTRADA_AUTO.sai
console.log(`\nmenor distância entre lugares: ${Math.round(min)} m (${par}); dois raios de saída da ENTRADA_AUTO somados: ${Math.round(rMax * 2)} m → ${min > rMax * 2 ? "ok" : "ENCOSTAM"}`)
if (min <= rMax * 2) falha("os raios de entrada se encostam")

// os píeres: um por localidade de missão (menos a casa), saindo da porta pra dentro do lago
const P = pieresDoMundo(M), L = localidadesDasMissoes(M)
console.log(`\npíeres: ${P.length} (localidades das missões sem a casa: ${L.length})`)
if (P.length !== L.length) falha("falta píer")
if (P.some((p) => p.id === "casa")) falha("a casa da D-Bee ganhou píer")
console.log("lugar | início do píer x,z | até o lugar (m) | comp (m) | deck y | pista por cima (folga m) | giro° | ponta dentro do lago (m)")
for (const p of P) {
  const l = todos.find((q) => q.id === p.id) ?? { x: NaN, z: NaN }
  const px = p.x + p.dx * p.comp, pz = p.z + p.dz * p.comp, dentro = -fora(px, pz)
  console.log(`  ${p.id} | ${Math.round(p.x)}, ${Math.round(p.z)} | ${Math.round(Math.hypot(p.x - l.x, p.z - l.z))} | ${Math.round(p.comp)} | ${p.y.toFixed(1)} | ${p.folga === null ? "não" : p.folga.toFixed(1)} | ${p.girou} | ${dentro.toFixed(0)}`)
  if (!p.livre) falha(`o píer de ${p.id} está bloqueado`)
  if (dentro < PIER.comprimento * 0.8) falha(`o píer de ${p.id} não entra no lago (${dentro.toFixed(0)} m)`)
}
console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
