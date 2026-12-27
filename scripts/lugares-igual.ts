// A PROVA DOS LUGARES AOS POUCOS (27/12): a geometria do gerador (app/linha/estrada/lugaresGeo.ts) tem
// que sair idêntica, número por número, à do useMemo do LugaresGlb que existia no Lugares.tsx.
// A montagem antiga é tirada do git (REF, padrão f60750a) e rodada aqui sobre uma árvore de malhas
// sintética que passa por todos os casos (com e sem índice, normal e cor; sólido, pé, neon, pen,
// vidro, planta e o resto; nós aninhados; lugar secreto e lugar sem modelo).
//   bun scripts/lugares-igual.ts [REF]
import { execSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import * as THREE from "three"
import { montarLugares, TIPO, type PoseGeo } from "../app/linha/estrada/lugaresGeo"

const REF = process.argv[2] ?? "f60750a"
const antigo = execSync(`git show ${REF}:app/linha/estrada/Lugares.tsx`, { encoding: "utf8" })
const L = antigo.split("\n")
const achar = (f: (l: string) => boolean, de = 0) => { const i = L.findIndex((l, k) => k >= de && f(l)); if (i < 0) throw new Error("não achei a montagem antiga em " + REF); return i }
const t0 = achar((l) => l.startsWith("type Tipo =")), t1 = achar((l) => l === "}", achar((l) => l.startsWith("const TIPO")))
const e0 = achar((l) => l.startsWith("function emFloat(")), e1 = achar((l) => l.startsWith("type Pose ="))
const b0 = achar((l) => l.includes("const d = useMemo(() => {")), b1 = achar((l) => l.includes("return { solido: juntar(solido)"), b0)
const mod = [
  "// @ts-nocheck",
  `import * as THREE from "three"`,
  `import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"`,
  ...L.slice(t0, t1 + 1).filter((l) => !l.startsWith("type Let")),
  ...L.slice(e0, e1),
  "export function antiga(nodes, poses) {",
  ...L.slice(b0 + 1, b1 + 1),
  "}",
].join("\n")
const pasta = mkdtempSync(join(tmpdir(), "lugares-igual-"))
const arq = join(pasta, "antiga.ts")
writeFileSync(arq, mod)

// a árvore sintética: um nó por tipo, cada um com malhas de todas as categorias, algumas aninhadas
let semente = 11
const r = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646 }
function geo(k: number) {
  const g = [new THREE.BoxGeometry(1 + r(), 2, 1.5, 2, 1, 1), new THREE.CylinderGeometry(0.5, 0.7, 2, 7), new THREE.IcosahedronGeometry(0.8, 1), new THREE.PlaneGeometry(2, 1, 3, 2)][k % 4]
  if (k % 3 === 0) { const c = new Float32Array(g.attributes.position.count * 3).map(() => r()); g.setAttribute("color", new THREE.BufferAttribute(c, 3)) }
  if (k % 5 === 1) g.deleteAttribute("normal")
  return k % 2 ? g.toNonIndexed() : g
}
const SUF = ["solido", "pe", "neon", "pen", "vidro", "planta", "luz"]
const nodes: Record<string, THREE.Object3D> = {}
let k = 0
for (const tipo of new Set(Object.values(TIPO))) {
  const raiz = new THREE.Group(); raiz.position.set(r() * 10, r(), r() * 10); raiz.rotation.y = r() * 3
  const dentro = new THREE.Group(); dentro.position.set(1, 2, 3); dentro.scale.setScalar(1.3); raiz.add(dentro)
  for (const suf of SUF) {
    const m = new THREE.Mesh(geo(k++)); m.name = `${tipo}_${k}_${suf}`; m.position.set(r() * 4, r() * 3, r() * 4); m.rotation.set(r(), r(), r())
    ;(k % 2 ? raiz : dentro).add(m)
  }
  nodes[tipo] = raiz
}
const poses: PoseGeo[] = Object.keys(TIPO).map((id, i) => ({ l: { id, segredo: false, lado: i % 2 ? 1 : -1, cor: ["#ff00aa", "#22ccff", "#ffd400"][i % 3] }, p: { rumo: r() * 6, centro: { x: r() * 2000 - 1000, z: r() * 2000 - 1000 }, chao: r() * 40 - 5 } } as unknown as PoseGeo))
poses.push({ l: { id: "beco", segredo: true, lado: 1, cor: "#ffffff" }, p: { rumo: 0, centro: { x: 0, z: 0 }, chao: 0 } } as unknown as PoseGeo, { l: { id: "posto", segredo: false, lado: 1, cor: "#ffffff" }, p: { rumo: 0, centro: { x: 5, z: 5 }, chao: 1 } } as unknown as PoseGeo)

void import(arq).then(({ antiga }: { antiga: (n: typeof nodes, p: PoseGeo[]) => Record<string, THREE.BufferGeometry | null> }) => {
  const velha = antiga(nodes, poses)
  const gen = montarLugares(nodes, poses)
  let passos = 0, q = gen.next()
  while (!q.done) { passos++; q = gen.next() }
  const nova = q.value as Record<string, THREE.BufferGeometry | null>
  let ruim = 0
  for (const parte of ["solido", "brilho", "vidro", "planta"]) {
    const a = velha[parte], b = nova[parte]
    if (!a || !b) { if (a !== b) { console.log(`${parte}: um existe e o outro não`); ruim++ } else console.log(`${parte}: vazio nos dois`); continue }
    const arrays: [string, ArrayLike<number>, ArrayLike<number>][] = Object.keys(a.attributes).map((n) => [n, a.attributes[n].array, b.attributes[n]?.array ?? []])
    arrays.push(["índice", a.index?.array ?? [], b.index?.array ?? []])
    for (const [n, x, y] of arrays) {
      let dif = x.length !== y.length ? -1 : 0
      if (dif === 0) for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) dif++
      console.log(`${parte}.${n}: ${x.length} números, ${dif === 0 ? "idênticos" : dif < 0 ? `tamanho diferente (${y.length})` : `${dif} diferentes`}`)
      if (dif) ruim++
    }
  }
  console.log(`\n${passos} pausas no gerador. ${ruim ? `DIFERENTE em ${ruim} pontos` : "IGUAL: a geometria nova é a mesma de antes, número por número"}`)
  process.exit(ruim ? 1 : 0)
})
