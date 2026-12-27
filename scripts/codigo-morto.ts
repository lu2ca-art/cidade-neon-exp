// Procura código morto. Uso: bun scripts/codigo-morto.ts   (só lista, não apaga nada)
//  1. arquivos .ts/.tsx/.js/.css que nenhuma entrada do Next alcança (à parte: os que só tests/ e scripts/ usam)
//  2. declarações do topo dos arquivos que ninguém usa, nem por tabela (usada só por outra morta = morta)
//  3. "export" sobrando: usado só dentro do próprio arquivo
//  4. classes de css sem menção em nenhum .ts/.tsx (com o prefixo montado por template, se houver)
// Quem resolve os nomes é o próprio TypeScript, então nome repetido em outro arquivo não engana.
import ts from "typescript"
import { existsSync, readFileSync } from "node:fs"
import { execSync } from "node:child_process"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const git = execSync("git ls-files -co --exclude-standard app components lib hooks scripts tests tools proxy.ts next.config.mjs postcss.config.mjs playwright.config.ts eslint.config.mjs", { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
const todos = git.split("\n").filter((f) => /\.(tsx?|m?js|css)$/.test(f) && existsSync(join(RAIZ, f)))
const codigo = todos.filter((f) => !f.endsWith(".css"))
const texto = new Map(todos.map((f) => [f, readFileSync(join(RAIZ, f), "utf8")]))
const linhas = (f: string) => texto.get(f)!.split("\n").length
const ENTRADA = /^(app\/(.*\/)?(page|layout|template|route|loading|error|global-error|not-found|default|icon|apple-icon|opengraph-image|twitter-image|sitemap|robots|manifest)\.(tsx?|jsx?)|(proxy|middleware|instrumentation|instrumentation-client)\.ts|next\.config\.mjs|postcss\.config\.mjs|eslint\.config\.mjs)$/
const entradas = codigo.filter((f) => ENTRADA.test(f) && !/\/_/.test(f))
const provas = codigo.filter((f) => /^(tests|scripts|tools)\/|^playwright/.test(f))

// ── o programa do TypeScript ──
const conf = ts.parseJsonConfigFileContent(ts.readConfigFile(join(RAIZ, "tsconfig.json"), ts.sys.readFile).config, ts.sys, RAIZ)
const prog = ts.createProgram([...codigo.map((f) => join(RAIZ, f)), join(RAIZ, "next-env.d.ts")], { ...conf.options, noEmit: true, incremental: false })
const tc = prog.getTypeChecker()
const nome = (sf: ts.SourceFile) => sf.fileName.slice(RAIZ.length + 1)

// ── 1. arquivos alcançados ──
const alvo = (de: string, a: string) => {
  if (!/^(\.|@\/)/.test(a)) return null
  const base = a.startsWith("@/") ? a.slice(2) : join(dirname(de), a)
  return [base, ...[".ts", ".tsx", ".js", ".mjs"].flatMap((e) => [base + e, join(base, "index" + e)])].find((c) => texto.has(c)) ?? null
}
const liga = new Map<string, Set<string>>()
for (const f of todos) {
  const s = new Set<string>(), t = texto.get(f)!
  const poe = (a: string) => { const r = alvo(f, a); if (r) s.add(r) }
  if (f.endsWith(".css")) for (const m of t.matchAll(/@import\s+(?:url\()?["']([^"']+)/g)) poe(m[1])
  else {
    const anda = (n: ts.Node) => {
      const a = ts.isImportDeclaration(n) || ts.isExportDeclaration(n) ? n.moduleSpecifier
        : ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) ? n.argument.literal
        // import(), require(), new Worker("..."), new URL("...", import.meta.url)
        : ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || n.expression.getText() === "require") ? n.arguments[0]
        : ts.isNewExpression(n) && /^(Worker|SharedWorker|URL)$/.test(n.expression.getText()) ? n.arguments?.[0] : undefined
      if (a && ts.isStringLiteralLike(a)) poe(a.text)
      ts.forEachChild(n, anda)
    }
    anda(prog.getSourceFile(join(RAIZ, f))!)
  }
  liga.set(f, s)
}
const alcance = (de: string[]) => {
  const v = new Set(de), fila = [...de]
  while (fila.length) for (const r of liga.get(fila.pop()!)!) if (!v.has(r)) { v.add(r); fila.push(r) }
  return v
}
const noJogo = alcance(entradas), nasProvas = alcance(provas)
const fora = todos.filter((f) => !noJogo.has(f) && !/^(tests|scripts|tools)\/|^playwright/.test(f))

// ── 2 e 3. declarações: um grafo de quem usa quem ──
type No = { f: string; nome: string; linha: number; linhas: number; exp: boolean; efeito: boolean; usa: Set<ts.Symbol>; usadoFora: boolean; usadoDentro: boolean }
const nos = new Map<ts.Symbol, No>()
const real = (s: ts.Symbol) => (s.flags & ts.SymbolFlags.Alias ? tc.getAliasedSymbol(s) : s)
const donoDe = new Map<ts.Node, ts.Symbol[]>() // a declaração do topo → os símbolos dela
const exporta = (n: ts.Node) => !!(ts.canHaveModifiers(n) && ts.getModifiers(n)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword))
const fontes = codigo.map((f) => prog.getSourceFile(join(RAIZ, f))!)
const puro = (e?: ts.Expression): boolean => !e || !/[\w)\]]\s*\(|\bnew\b|\+\+|--/.test(e.getText()) || ts.isArrowFunction(e) || ts.isFunctionExpression(e)
for (const sf of fontes) for (const st of sf.statements) {
  const poe = (id: ts.Node, corpo: ts.Node, efeito: boolean) => {
    const s0 = tc.getSymbolAtLocation(id)
    if (!s0) return
    const s = tc.getExportSymbolOfSymbol(s0)
    const l = (p: number) => sf.getLineAndCharacterOfPosition(p).line + 1
    if (!nos.has(s)) nos.set(s, { f: nome(sf), nome: id.getText(), linha: l(st.getStart()), linhas: 0, exp: exporta(st), efeito, usa: new Set(), usadoFora: false, usadoDentro: false })
    nos.get(s)!.linhas += l(corpo.getEnd()) - l(corpo.getStart()) + 1
    donoDe.set(corpo, [...(donoDe.get(corpo) ?? []), s])
  }
  if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) {
    if (ts.isIdentifier(d.name)) poe(d.name, d, !puro(d.initializer))
    else for (const b of d.name.elements) if (ts.isBindingElement(b) && ts.isIdentifier(b.name)) poe(b.name, d, true)
  }
  else if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) && st.name) poe(st.name, st, false)
}
const raiz = new Map<string, Set<ts.Symbol>>() // o que cada arquivo usa solto, fora de qualquer declaração
for (const sf of fontes) {
  const f = nome(sf), solto = new Set<ts.Symbol>()
  raiz.set(f, solto)
  const anda = (n: ts.Node, donos: ts.Symbol[] | null) => {
    donos = donoDe.get(n) ?? donos
    const usa = (s?: ts.Symbol) => {
      if (!s) return
      const r = tc.getExportSymbolOfSymbol(real(s)), no = nos.get(r)
      if (!no || donos?.includes(r)) return
      if (donos) donos.forEach((d) => nos.get(d)!.usa.add(r))
      else solto.add(r)
      if (no.f === f) no.usadoDentro = true
      else no.usadoFora = true
    }
    const usaTudo = (m?: ts.Symbol) => { if (m) tc.getExportsOfModule(real(m)).forEach(usa) }
    if (ts.isImportDeclaration(n)) return // importar não é usar
    if (ts.isExportDeclaration(n)) { if (!n.exportClause) usaTudo(tc.getSymbolAtLocation(n.moduleSpecifier!)); else if (ts.isNamedExports(n.exportClause)) n.exportClause.elements.forEach((e) => usa(tc.getExportSpecifierLocalTargetSymbol(e))); return }
    if (ts.isIdentifier(n)) {
      if (ts.isShorthandPropertyAssignment(n.parent)) usa(tc.getShorthandAssignmentValueSymbol(n.parent))
      const s = tc.getSymbolAtLocation(n)
      usa(s)
      // `import * as X` usado inteiro (Object.values(X), {...X})
      if (s && real(s).flags & ts.SymbolFlags.Module && !ts.isPropertyAccessExpression(n.parent) && !ts.isQualifiedName(n.parent)) usaTudo(s)
    }
    // import("x"): com .then((m) => m.Nome) o próprio TypeScript acha o nome; senão, conta tudo
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const p = n.parent
      if (!ts.isVoidExpression(p) && !(ts.isPropertyAccessExpression(p) && p.name.text === "then")) usaTudo(tc.getSymbolAtLocation(n.arguments[0]))
    }
    ts.forEachChild(n, (c) => anda(c, donos))
  }
  anda(sf, null)
}
const vivos = (arqs: Iterable<string>, tudoDe: string[]) => {
  const v = new Set<ts.Symbol>(), fila: ts.Symbol[] = []
  const poe = (s: ts.Symbol) => { if (!v.has(s)) { v.add(s); fila.push(s) } }
  for (const f of arqs) raiz.get(f)?.forEach(poe)
  const inteiros = new Set(tudoDe)
  for (const [s, n] of nos) if (inteiros.has(n.f) && n.exp) poe(s)
  while (fila.length) nos.get(fila.pop()!)!.usa.forEach(poe)
  return v
}
const vJogo = vivos(noJogo, entradas), vProvas = vivos(nasProvas, provas)
const doJogo = [...nos].filter(([, n]) => !/^(tests|scripts|tools)\/|^playwright/.test(n.f) && !fora.includes(n.f))
const diz = (n: No) => `${n.f}:${n.linha} ${n.nome} (${n.linhas} l)${n.exp ? " export" : ""}${n.efeito ? " CONFERIR: o valor chama função" : ""}`

// ── 4. classes de css ──
const ts0 = codigo.filter((f) => /^(app|components|lib)\//.test(f)).map((f) => texto.get(f)!).join("\n")
const palavras = new Set(ts0.match(/[A-Za-z_][\w-]*/g))
const prefixos = new Set([...ts0.matchAll(/([A-Za-z_][\w-]*-)(?:\$\{|["'`]\s*\+)/g)].map((m) => m[1]))
const sufixos = new Set([...ts0.matchAll(/\}(-[\w-]+)/g)].map((m) => m[1]))
const css: string[] = []
for (const f of todos.filter((x) => x.endsWith(".css"))) {
  const limpo = texto.get(f)!.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")).replace(/url\([^)]*\)/g, "")
  const vistas = new Map<string, number>()
  limpo.split("\n").forEach((l, i) => { for (const m of l.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) if (!vistas.has(m[1])) vistas.set(m[1], i + 1) })
  for (const [c, l] of vistas) if (!palavras.has(c)) {
    const p = [...prefixos].filter((x) => c.startsWith(x)), s = [...sufixos].filter((x) => c.endsWith(x))
    css.push(`${f}:${l} .${c}${p.length ? ` DUVIDOSA: prefixo ${p.join(" ")}` : ""}${s.length ? ` DUVIDOSA: sufixo ${s.join(" ")}` : ""}`)
  }
}

const bloco = (t: string, l: string[]) => console.log(`\n## ${t}: ${l.length}\n${l.join("\n")}`)
const nLin = (f: string) => `${f} (${linhas(f)} l)`
bloco("arquivos mortos (ninguém alcança)", fora.filter((f) => !nasProvas.has(f)).map(nLin))
bloco("arquivos vivos só por tests/ ou scripts/", fora.filter((f) => nasProvas.has(f)).map(nLin))
bloco("declarações mortas", doJogo.filter(([s]) => !vJogo.has(s) && !vProvas.has(s)).map(([, n]) => diz(n)))
bloco("declarações vivas só por tests/ ou scripts/", doJogo.filter(([s]) => !vJogo.has(s) && vProvas.has(s)).map(([, n]) => diz(n)))
bloco("export sobrando (só o próprio arquivo usa)", doJogo.filter(([s, n]) => (vJogo.has(s) || vProvas.has(s)) && n.exp && !n.usadoFora && n.usadoDentro && !entradas.includes(n.f)).map(([, n]) => diz(n)))
bloco("classes de css sem uso", css)
