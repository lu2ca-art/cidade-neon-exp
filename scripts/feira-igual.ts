// A PROVA DA FEIRA AOS POUCOS (27/12): a geometria do gerador (app/linha/disco/feiraGeo.ts) tem que
// sair idêntica, número por número, à da montagem de uma vez que existia no FeiraRua.tsx.
// A montagem antiga é tirada do git (REF, padrão a mapa-disco de antes: 9e46e3c) e rodada aqui.
//   bun scripts/feira-igual.ts [REF]
import { execSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { montarFeira } from "../app/linha/disco/feiraGeo"

const REF = process.argv[2] ?? "9e46e3c"
const antigo = execSync(`git show ${REF}:app/linha/disco/FeiraRua.tsx`, { encoding: "utf8" })
const L = antigo.split("\n")
const i0 = L.findIndex((l) => l.startsWith("type Peca3")), i1 = L.findIndex((l) => l.startsWith("export function FeiraRua"))
const b0 = L.findIndex((l) => l.includes("const d = useMemo(() => {")), b1 = L.findIndex((l) => l.includes("return { opaco, fruta, luz, textos }"))
if ([i0, i1, b0, b1].some((i) => i < 0)) throw new Error("não achei a montagem antiga no FeiraRua.tsx de " + REF)
const raiz = process.cwd()
const mod = [
  `import * as THREE from "three"`,
  `import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"`,
  `import { CHAO_LUGARES } from "${raiz}/app/linha/disco/historia"`,
  `import { FEIRA_EM_VOLTA, FEIRA_RUMO } from "${raiz}/app/linha/disco/feira"`,
  ...L.slice(i0, i1),
  `export function antiga(chao: (x: number, z: number) => number) {`,
  `  const F = CHAO_LUGARES.feira; const yC = chao(F.x, F.z)`,
  ...L.slice(b0 + 1, b1 + 1),
  `}`,
].join("\n")
const pasta = mkdtempSync(join(tmpdir(), "feira-igual-"))
const arq = join(pasta, "antiga.ts")
writeFileSync(arq, mod)
void import(arq).then(({ antiga }: { antiga: (chao: (x: number, z: number) => number) => Record<"opaco" | "fruta" | "luz" | "textos", import("three").BufferGeometry> }) => {

  // um terreno qualquer, com relevo, igual pros dois
  const chao = (x: number, z: number) => Math.sin(x * 0.013) * 4 + Math.cos(z * 0.017) * 3 + Math.sin((x + z) * 0.003) * 9
  const velha = antiga(chao)
  const gen = montarFeira(chao)
  let passos = 0, r = gen.next()
  while (!r.done) { passos++; r = gen.next() }
  const nova = r.value
  let ruim = 0
  for (const parte of ["opaco", "fruta", "luz", "textos"] as const) {
    const a = velha[parte], b = nova[parte]
    const nomes = Object.keys(a.attributes).sort()
    if (nomes.join() !== Object.keys(b.attributes).sort().join()) { console.log(`${parte}: atributos diferentes`, nomes, Object.keys(b.attributes)); ruim++; continue }
    for (const n of nomes) {
      const x = a.attributes[n].array, y = b.attributes[n].array
      let dif = x.length !== y.length ? -1 : 0
      if (dif === 0) for (let i = 0; i < x.length; i++) if (x[i] !== y[i] && !(Number.isNaN(x[i]) && Number.isNaN(y[i]))) dif++
      console.log(`${parte}.${n}: ${x.length} números, ${dif === 0 ? "idênticos" : dif < 0 ? `tamanho diferente (${y.length})` : `${dif} diferentes`}`)
      if (dif) ruim++
    }
    if ((a.index === null) !== (b.index === null)) { console.log(`${parte}: índice diferente`); ruim++ }
    const ea = a.boundingSphere, eb = b.boundingSphere
    if (!ea || !eb || ea.radius !== eb.radius || !ea.center.equals(eb.center)) { console.log(`${parte}: esfera diferente`); ruim++ }
  }
  console.log(`\n${passos} pausas no gerador. ${ruim ? `DIFERENTE em ${ruim} pontos` : "IGUAL: a geometria nova é a mesma de antes, número por número"}`)
  process.exit(ruim ? 1 : 0)
})
