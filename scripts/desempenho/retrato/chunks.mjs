// J6: de que módulos é feito cada chunk de JS que a abertura baixa e pouco usa.
// Lê o abrir.json (abrir.mjs, contra um build com source maps: RETRATO_LEGIVEL) e, para os chunks
// com mais KB sem uso, abre o .map e soma os bytes de cada arquivo-fonte (pelo mapeamento das
// colunas geradas) e quanto de cada um rodou (o Coverage por faixa).
// uso: BASE=http://localhost:3123 node scripts/desempenho/retrato/chunks.mjs abrir.json [N=12]
import fs from "node:fs"
import { AnyMap, eachMapping } from "@jridgewell/trace-mapping"

const BASE = process.env.BASE ?? "http://localhost:3110"
const abrir = JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
const N = +(process.argv[3] ?? 12)
const limpa = (s) => (s ?? "").replace(/^turbopack:\/\/\/\[project\]\//, "").replace(/^.*?\/(app|components|lib|hooks|node_modules)\//, "$1/").replace(/^(node_modules\/(@[^/]+\/)?[^/]+)\/.*$/, "$1")
const arquivos = abrir.coverage.arquivos.slice(0, N)
for (const a of arquivos) {
  const url = BASE + a.url
  const js = await (await fetch(url)).text()
  const nomeMapa = (js.match(/\/\/# sourceMappingURL=(\S+)\s*$/) ?? [])[1]
  if (!nomeMapa) { console.log(`\n${a.url}: sem source map`); continue }
  const m = new AnyMap(await (await fetch(new URL(nomeMapa, url))).json())
  // o início de cada linha gerada, pra passar (linha, coluna) → posição no arquivo
  const inicio = [0]
  for (let i = 0; i < js.length; i++) if (js.charCodeAt(i) === 10) inicio.push(i + 1)
  const marcas = []
  eachMapping(m, (p) => { if (p.source) marcas.push([inicio[p.generatedLine - 1] + p.generatedColumn, limpa(p.source)]) })
  marcas.sort((x, y) => x[0] - y[0])
  const porFonte = new Map()
  for (let i = 0; i < marcas.length; i++) {
    const [pos, fonte] = marcas[i], fim = i + 1 < marcas.length ? marcas[i + 1][0] : js.length
    porFonte.set(fonte, (porFonte.get(fonte) ?? 0) + (fim - pos))
  }
  const top = [...porFonte].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([f, b]) => `${f} ${Math.round(b / 1024)}`).join(" · ")
  console.log(`\n${a.url.split("/").pop()} — ${a.kb} KB, rodou ${a.pct}% (${a.naoUsadoKB} KB sem uso)\n  ${top}`)
}
