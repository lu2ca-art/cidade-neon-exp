// confere que normaisDiretas (estrada/normais.ts) dá exatamente as normais do three, nas malhas
// de verdade do jogo (as fitas das pistas) e numa malha torta. bun scripts/normais-conferir.ts
import * as THREE from "three"
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { normaisDiretas } from "../app/linha/estrada/normais"
import { circuitosDe, montarGeoPista } from "../app/linha/estrada/pistaQuadras"

let falhas = 0
function confere(nome: string, g: THREE.BufferGeometry) {
  const a = normaisDiretas(g.clone()).getAttribute("normal").array
  const c = g.clone(); c.computeVertexNormals()
  const b = c.getAttribute("normal").array
  let dif = a.length === b.length ? 0 : Infinity
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) dif++
  console.log(`${dif ? "FALHOU" : "ok    "} ${nome}: ${a.length / 3} vértices, ${dif} diferentes`)
  if (dif) falhas++
}
const M = montarMundoDisco()
for (const [nome, x] of Object.entries(montarGeoPista(M, circuitosDe(M)))) [x].flat().forEach((g, i) => { if (g.index) confere(`${nome} ${i}`, g) })
const torta = new THREE.SphereGeometry(5, 24, 16), p = torta.getAttribute("position")
for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + Math.sin(i * 7.1), p.getY(i) * 1.3, p.getZ(i) + Math.cos(i * 3.3))
confere("esfera torta (com triângulos sem área nos polos)", torta)
console.log(falhas ? `\n${falhas} FALHA(S)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
