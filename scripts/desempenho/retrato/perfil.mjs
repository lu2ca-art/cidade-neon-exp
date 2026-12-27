// item 3 do retrato: perfil de CPU dirigindo DUR ms (30 s): as N funções mais pesadas por tempo
// próprio, com arquivo e linha do código-fonte (pelos source maps do build) e o total do coletor de lixo.
// O build precisa ter source maps do navegador (productionBrowserSourceMaps: true); sem .map, fica o nome minificado.
// uso: node scripts/desempenho/retrato/perfil.mjs [saida-sem-extensao]   (N=40, DUR=30000)
import fs from "node:fs"
import { AnyMap, originalPositionFor } from "@jridgewell/trace-mapping"
import { abrir, entrar, urlDe } from "./comum.mjs"

const saida = process.argv[2] ?? "perfil"
const N = +(process.env.N ?? 40)
// PERFIL=arquivo.cpuprofile: só refaz a tabela de um perfil já gravado (o servidor do mesmo build no ar)
let profile
if (process.env.PERFIL) profile = JSON.parse(fs.readFileSync(process.env.PERFIL, "utf8"))
else {
  const { browser, page } = await abrir()
  await entrar(page, urlDe())
  await page.keyboard.down("ArrowUp")
  await page.waitForTimeout(3000)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send("Profiler.enable")
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 })
  await cdp.send("Profiler.start")
  await page.waitForTimeout(+(process.env.DUR ?? 30_000))
  ;({ profile } = await cdp.send("Profiler.stop"))
  await browser.close()
  fs.writeFileSync(`${saida}.cpuprofile`, JSON.stringify(profile))
}

// os source maps (um por arquivo de JS)
const mapas = new Map()
async function mapaDe(url) {
  if (!url.startsWith("http")) return null
  if (mapas.has(url)) return mapas.get(url)
  let m = null
  // o nome do .map vem no fim do arquivo (o Turbopack não usa <arquivo>.js.map)
  try {
    const js = await (await fetch(url)).text()
    const nomeMapa = (js.match(/\/\/# sourceMappingURL=(\S+)\s*$/) ?? [])[1]
    if (nomeMapa) { const r = await fetch(new URL(nomeMapa, url)); if (r.ok) m = new AnyMap(await r.json()) }
  } catch {}
  mapas.set(url, m)
  return m
}
const limpa = (s) => (s ?? "").replace(/^.*?\/(app|components|lib|hooks|node_modules)\//, "$1/").replace(/^turbopack:\/\/\/\[project\]\//, "")

const self = new Map()
profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)))
const nos = new Map(profile.nodes.map((n) => [n.id, n]))
const porFunc = new Map()
let total = 0
const pai = new Map()
for (const n of profile.nodes) for (const c of n.children ?? []) pai.set(c, n.id)
async function nomeDe(id) {
  const cf = nos.get(id).callFrame
  let k = `${cf.functionName || "(anon)"}  ${cf.url.split("/").pop()}:${cf.lineNumber + 1}:${cf.columnNumber}`
  const m = cf.url ? await mapaDe(cf.url) : null
  if (m && cf.lineNumber >= 0) {
    const o = originalPositionFor(m, { line: cf.lineNumber + 1, column: cf.columnNumber })
    if (o.source) k = `${o.name || cf.functionName || "(anon)"}  ${limpa(o.source)}:${o.line}`
  }
  // as nativas (canvas 2D, WebGL) não têm arquivo: vai junto quem chamou
  if (!cf.url && !/^\(/.test(cf.functionName) && pai.has(id)) k = `${cf.functionName} (nativa) ← ${await nomeDe(pai.get(id))}`
  return k
}
for (const [id, t] of self) {
  total += t
  const k = await nomeDe(id)
  porFunc.set(k, (porFunc.get(k) ?? 0) + t)
}
const ms = (us) => (us / 1000).toFixed(0)
const tab = [...porFunc].sort((a, b) => b[1] - a[1])
const especiais = ["(garbage collector)", "(program)", "(idle)"].map((n) => [n, tab.filter(([k]) => k.startsWith(n)).reduce((a, [, t]) => a + t, 0)])
console.log(`total amostrado ${ms(total)} ms; ` + especiais.map(([n, t]) => `${n} ${ms(t)} ms (${((t / total) * 100).toFixed(1)}%)`).join("; "))
const ativo = total - especiais.find(([n]) => n === "(idle)")[1]
const top = tab.filter(([k]) => !/^\((idle|program|garbage collector|root)\)/.test(k)).slice(0, N)
const linhas = top.map(([k, t], i) => `${String(i + 1).padStart(2)} ${ms(t).padStart(6)} ms ${((t / ativo) * 100).toFixed(1).padStart(5)}%  ${k}`)
console.log(`(% sobre o tempo não ocioso, ${ms(ativo)} ms)`)
console.log(linhas.join("\n"))
fs.writeFileSync(`${saida}-top.txt`, linhas.join("\n") + "\n")
