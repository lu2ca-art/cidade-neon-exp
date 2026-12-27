// J6: lê o .cpuprofile da entrada (entrada.mjs com PERFIL=) e diz o que segura a thread principal,
// pelos source maps do build legível (o servidor do mesmo build precisa estar no ar).
//   1) por tipo: ocioso, React, three.js, carregar glb (GLTFLoader), compilar shader, WebGL, canvas 2D, coletor, jogo
//   2) por dono: cada amostra vai para o arquivo do jogo (app/...) mais perto da folha na pilha
//   3) a linha do tempo, em fatias de FATIA ms (padrão 250): ms ocupados e o dono que mais pesou
// uso: node scripts/desempenho/retrato/entrada-perfil.mjs perfil.cpuprofile [FATIA=250]
import fs from "node:fs"
import { AnyMap, originalPositionFor } from "@jridgewell/trace-mapping"

const profile = JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
const FATIA = +(process.env.FATIA ?? 250)
const mapas = new Map()
async function mapaDe(url) {
  if (!url.startsWith("http")) return null
  if (mapas.has(url)) return mapas.get(url)
  let m = null
  try {
    const js = await (await fetch(url)).text()
    const nomeMapa = (js.match(/\/\/# sourceMappingURL=(\S+)\s*$/) ?? [])[1]
    if (nomeMapa) { const r = await fetch(new URL(nomeMapa, url)); if (r.ok) m = new AnyMap(await r.json()) }
  } catch {}
  mapas.set(url, m)
  return m
}
const limpa = (s) => (s ?? "").replace(/^turbopack:\/\/\/\[project\]\//, "").replace(/^.*?\/(app|components|lib|hooks|node_modules)\//, "$1/")

const nos = new Map(profile.nodes.map((n) => [n.id, n]))
const pai = new Map()
for (const n of profile.nodes) for (const c of n.children ?? []) pai.set(c, n.id)
const fonte = new Map() // id → { arq, linha, nome }
for (const n of profile.nodes) {
  const cf = n.callFrame
  let arq = cf.url ? cf.url.split("/").pop() : "", linha = cf.lineNumber + 1, nome = cf.functionName
  const m = cf.url ? await mapaDe(cf.url) : null
  if (m && cf.lineNumber >= 0) {
    const o = originalPositionFor(m, { line: cf.lineNumber + 1, column: cf.columnNumber })
    if (o.source) { arq = limpa(o.source); linha = o.line; nome = o.name || nome }
  }
  fonte.set(n.id, { arq, linha, nome, nativa: !cf.url })
}
const SHADER = /^(compileShader|linkProgram|getProgramInfoLog|getShaderInfoLog|getProgramParameter|getShaderParameter|shaderSource|attachShader|createProgram)$/
const TEX = /^(texImage2D|texSubImage2D|texStorage2D|generateMipmap|compressedTexImage2D)$/
const CANVAS = /^(fillText|measureText|strokeText|getImageData|putImageData|drawImage|fill|stroke|lineTo|arc|fillRect)$/
function tipo(id) {
  const f = fonte.get(id), n = nos.get(id).callFrame.functionName
  if (n === "(idle)") return "ocioso"
  if (n === "(garbage collector)") return "coletor de lixo"
  if (n === "(program)") return "(program): nativo sem pilha"
  if (f.nativa && SHADER.test(n)) return "compilar shader (WebGL)"
  if (f.nativa && TEX.test(n)) return "subir textura (WebGL)"
  if (f.nativa && CANVAS.test(n)) return "canvas 2D"
  if (f.nativa && /^(bufferData|bufferSubData)$/.test(n)) return "subir buffer (WebGL)"
  if (f.nativa && /^(decode|createImageBitmap)$/.test(n)) return "decodificar imagem"
  if (f.nativa && /^(JSON\.parse|parse)$/.test(n)) return "JSON.parse"
  // na pilha: GLTFLoader / three / react / jogo
  for (let p = id, k = 0; p != null && k < 60; p = pai.get(p), k++) {
    const a = fonte.get(p).arq
    if (/GLTFLoader|DRACOLoader|KTX2Loader|meshopt/i.test(a)) return "carregar glb (GLTFLoader)"
  }
  const a = f.arq
  if (f.nativa) return `nativa: ${n}`
  if (/react-dom|scheduler|react-reconciler|node_modules\/react\//.test(a)) return "React"
  if (/@react-three\/fiber/.test(a)) return "R3F"
  if (/@react-three\/drei|three-stdlib/.test(a)) return "drei"
  if (/postprocessing/.test(a)) return "pós-processamento"
  if (/node_modules\/three\//.test(a)) return "three.js"
  if (/^(app|components|lib)\//.test(a)) return "código do jogo"
  if (/node_modules\//.test(a)) return a.split("/").slice(0, a.includes("/@") ? 3 : 2).join("/")
  return a ? `outro: ${a}` : `(${n || "anon"})`
}
const donoCache = new Map()
function dono(id) {
  if (donoCache.has(id)) return donoCache.get(id)
  let d = null
  for (let p = id, k = 0; p != null && k < 80; p = pai.get(p), k++) {
    const f = fonte.get(p)
    if (/^(app|components|lib)\//.test(f.arq)) { d = `${f.arq}:${f.linha} ${f.nome || ""}`.trim(); break }
  }
  if (!d) {
    const n = nos.get(id).callFrame.functionName
    d = /^\((idle|program|garbage collector)\)$/.test(n) ? n : "(sem código do jogo na pilha: " + tipo(id) + ")"
  }
  donoCache.set(id, d)
  return d
}
const donoArq = (id) => dono(id).replace(/:\d+.*$/, "")

let t = 0
const porTipo = new Map(), porDono = new Map(), porArq = new Map(), fatias = new Map()
profile.samples.forEach((id, i) => {
  const dt = profile.timeDeltas[i] ?? 0
  t += dt
  const tp = tipo(id)
  porTipo.set(tp, (porTipo.get(tp) ?? 0) + dt)
  if (tp === "ocioso") return
  const d = dono(id), da = donoArq(id)
  porDono.set(d, (porDono.get(d) ?? 0) + dt)
  porArq.set(da, (porArq.get(da) ?? 0) + dt)
  const k = Math.floor(t / 1000 / FATIA)
  const f = fatias.get(k) ?? { ms: 0, donos: new Map() }
  f.ms += dt / 1000
  f.donos.set(da, (f.donos.get(da) ?? 0) + dt / 1000)
  fatias.set(k, f)
})
const ms = (us) => Math.round(us / 1000)
const total = [...porTipo.values()].reduce((a, b) => a + b, 0)
const ocupado = total - (porTipo.get("ocioso") ?? 0)
console.log(`perfil de ${ms(total)} ms (do clique até o "dar partida" + 1 s); ocupado ${ms(ocupado)} ms`)
console.log("\n== por tipo (tempo próprio) ==")
for (const [k, v] of [...porTipo].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${String(ms(v)).padStart(6)} ms  ${k}`)
console.log("\n== por arquivo do jogo dono (inclui o three/React que ele chamou) ==")
for (const [k, v] of [...porArq].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`${String(ms(v)).padStart(6)} ms  ${k}`)
console.log("\n== por função dona ==")
for (const [k, v] of [...porDono].sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`${String(ms(v)).padStart(6)} ms  ${k}`)
console.log(`\n== linha do tempo (fatias de ${FATIA} ms, desde o começo do perfil ≈ o clique) ==`)
for (const [k, f] of [...fatias].sort((a, b) => a[0] - b[0])) {
  if (f.ms < FATIA * 0.2) continue
  const top = [...f.donos].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([d, v]) => `${d} ${Math.round(v)}`).join(" · ")
  console.log(`${String(k * FATIA).padStart(6)} ms  ocupado ${String(Math.round(f.ms)).padStart(4)}  ${top}`)
}
