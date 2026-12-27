// O PESO DOS IMPORTS: segue os imports estáticos (os que o jogador baixa e executa
// antes de poder dirigir) a partir de um ou mais arquivos e soma o tamanho.
// É ESTIMATIVA: o código do jogo é minificado de leve pelo typescript (sem comentários
// nem tipos) e passa por gzip; os pacotes de node_modules contam pelo arquivo que o
// import aponta. Não desconta o que o Turbopack joga fora por não usar (tree-shaking).
//
//   bun scripts/peso-imports.ts                         → a rota /linha inteira
//   bun scripts/peso-imports.ts app/linha/page.tsx      → só essa entrada
//   bun scripts/peso-imports.ts --exclusivo a.tsx b.tsx → a entrada é a; mostra, pra cada
//        import direto de a, o que sairia do pacote se ELE virasse dinâmico
//   bun scripts/peso-imports.ts --quem app/x.tsx        → por que caminho x.tsx entra
import ts from "typescript"
import { existsSync, readFileSync, statSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { dirname, join, relative, resolve } from "node:path"

declare const Bun: { resolveSync(spec: string, de: string): string }

const RAIZ = resolve(import.meta.dirname, "..")
const OPCOES: ts.CompilerOptions = {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2020,
  jsx: ts.JsxEmit.ReactJSX,
  allowJs: true,
  resolveJsonModule: true,
  removeComments: true,
  isolatedModules: true,
  baseUrl: RAIZ,
  paths: { "@/*": ["./*"] },
}

type No = { arq: string; cru: number; gz: number; filhos: string[]; dinamicos: string[] }
const nos = new Map<string, No>()
const EH_PACOTE = /node_modules/
const cacheRes = ts.createModuleResolutionCache(RAIZ, (s) => s, OPCOES)

function resolver(spec: string, de: string): string | null {
  if (/\.(css|svg|png|jpg|woff2?)$/.test(spec)) {
    const p = spec.startsWith("@/") ? join(RAIZ, spec.slice(2)) : resolve(dirname(de), spec)
    return existsSync(p) ? p : null
  }
  if (!spec.startsWith(".") && !spec.startsWith("@/")) {
    try {
      const u = Bun.resolveSync(spec, dirname(de))
      return u.startsWith("/") ? u : null
    } catch { return null }
  }
  const r = ts.resolveModuleName(spec, de, OPCOES, ts.sys, cacheRes).resolvedModule
  return r ? r.resolvedFileName : null
}

function ler(arq: string): No {
  const ja = nos.get(arq)
  if (ja) return ja
  const no: No = { arq, cru: 0, gz: 0, filhos: [], dinamicos: [] }
  nos.set(arq, no)
  const texto = readFileSync(arq, "utf8")
  let saida = texto
  if (/\.[cm]?[jt]sx?$/.test(arq)) {
    if (!EH_PACOTE.test(arq)) saida = ts.transpileModule(texto, { compilerOptions: OPCOES, fileName: arq }).outputText
    // o js emitido já não tem os imports que são só tipo
    const fonte = ts.createSourceFile(arq + ".js", saida, ts.ScriptTarget.ES2020, false, ts.ScriptKind.JS)
    const visitar = (n: ts.Node) => {
      if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
        const f = resolver(n.moduleSpecifier.text, arq)
        if (f && !no.filhos.includes(f)) no.filhos.push(f)
      } else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) {
        const f = resolver(n.arguments[0].text, arq)
        if (f) no.dinamicos.push(f)
      }
      ts.forEachChild(n, visitar)
    }
    visitar(fonte)
    if (!EH_PACOTE.test(arq)) saida = saida.replace(/^[ \t]+/gm, "")
  }
  no.cru = Buffer.byteLength(saida)
  no.gz = gzipSync(saida).length
  return no
}

/** tudo que chega pelos imports estáticos, sem passar pelas arestas cortadas */
function alcance(entradas: string[], corte?: (de: string, para: string) => boolean): Set<string> {
  const v = new Set<string>()
  const pilha = [...entradas]
  while (pilha.length) {
    const a = pilha.pop()!
    if (v.has(a)) continue
    v.add(a)
    for (const f of ler(a).filhos) if (!corte?.(a, f)) pilha.push(f)
  }
  return v
}

const soma = (s: Iterable<string>) => {
  let cru = 0, gz = 0, n = 0
  for (const a of s) { const no = ler(a); cru += no.cru; gz += no.gz; n++ }
  return { cru, gz, n }
}
const kb = (b: number) => (b / 1024).toFixed(0).padStart(6) + " KB"
const nome = (a: string) => relative(RAIZ, a)
const linha = (rot: string, s: { cru: number; gz: number; n: number }) => console.log(`${kb(s.cru)} cru ${kb(s.gz)} gzip ${String(s.n).padStart(4)} arq  ${rot}`)

const args = process.argv.slice(2)
const modo = args[0]?.startsWith("--") ? args.shift()! : ""
const caminho = (a: string) => { const p = resolve(RAIZ, a); if (!existsSync(p) || !statSync(p).isFile()) throw new Error("não achei " + a); return p }

if (modo === "--exclusivo") {
  const [entrada, ...resto] = args.map(caminho)
  const base = [entrada, ...resto]
  const tudo = alcance(base)
  linha("TOTAL", soma(tudo))
  const linhas = ler(entrada).filhos.map((f) => {
    const sem = alcance(base, (a, b) => a === entrada && b === f)
    return { f, s: soma([...tudo].filter((x) => !sem.has(x))) }
  })
  for (const { f, s } of linhas.sort((a, b) => b.s.gz - a.s.gz)) if (s.cru > 1024) linha(nome(f), s)
} else if (modo === "--quem") {
  const alvo = caminho(args[0])
  const entradas = (args.length > 1 ? args.slice(1) : ["app/layout.tsx", "app/linha/page.tsx"]).map(caminho)
  const pai = new Map<string, string>()
  const fila = [...entradas]
  const visto = new Set(fila)
  while (fila.length) {
    const a = fila.shift()!
    for (const f of ler(a).filhos) if (!visto.has(f)) { visto.add(f); pai.set(f, a); fila.push(f) }
  }
  if (!visto.has(alvo)) console.log("não entra pelos imports estáticos")
  else {
    const c = [alvo]
    while (pai.has(c[0])) c.unshift(pai.get(c[0])!)
    console.log(c.map(nome).join("\n  → "))
    console.log("quem importa direto:", [...visto].filter((x) => ler(x).filhos.includes(alvo)).map(nome).join(", "))
  }
} else {
  const grupos: [string, string[]][] = args.length
    ? [[args.join(" + "), args]]
    : [
        ["layout (toda página)", ["app/layout.tsx"]],
        ["a página /linha (layout + page)", ["app/layout.tsx", "app/linha/layout.tsx", "app/linha/page.tsx"]],
        ["até dirigir (layout + page + Corrida)", ["app/layout.tsx", "app/linha/layout.tsx", "app/linha/page.tsx", "app/linha/estrada/Corrida.tsx"]],
      ]
  let ultimo = new Set<string>()
  for (const [rot, e] of grupos) {
    ultimo = alcance(e.map(caminho))
    linha(rot, soma(ultimo))
    linha("  só o código do jogo", soma([...ultimo].filter((a) => !EH_PACOTE.test(a))))
  }
  console.log("\nos 45 maiores do último grupo:")
  for (const a of [...ultimo].sort((x, y) => ler(y).gz - ler(x).gz).slice(0, 45)) linha(nome(a), { cru: ler(a).cru, gz: ler(a).gz, n: 1 })
}
