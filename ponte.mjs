// A PONTE: as duas máquinas (o PRO e o AIR) conversam por arquivos na branch `ponte`
// do git. Este script lê e escreve nela SEM mexer na pasta em que você está
// trabalhando (não troca de branch, não suja nada). Regras em LEIA.md.
//
// Rodar de qualquer branch do repo, sem instalar nada:
//   git fetch -q origin ponte && git show origin/ponte:ponte.mjs | node --input-type=module - ler
//   ... - dizer <PRO|AIR|TODOS> "assunto" "texto"     (texto longo: "@arquivo.md" no lugar do texto)
//   ... - estado "texto"                               (troca o seu estado/<EU>.md; ou "@arquivo.md")
//   ... - tudo                                         (todas as mensagens, lidas ou não)
// Quem sou eu: PONTE_EU=PRO|AIR, ou o nome do computador (contém "Pro" ou "Air").
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const git = (args, opt = {}) => execFileSync("git", args, { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], ...opt }).trim()
const BR = "ponte", REF = `origin/${BR}`

function eu() {
  const e = (process.env.PONTE_EU ?? "").toUpperCase()
  if (e) return e
  let nome = ""
  try { nome = execFileSync("scutil", ["--get", "ComputerName"], { encoding: "utf8" }) } catch { try { nome = execFileSync("hostname", [], { encoding: "utf8" }) } catch {} }
  if (/air/i.test(nome)) return "AIR"
  if (/pro/i.test(nome)) return "PRO"
  throw new Error(`não sei que máquina é esta ("${nome.trim()}"): rode com PONTE_EU=PRO ou PONTE_EU=AIR`)
}
const buscar = () => { try { git(["fetch", "-q", "origin", BR]) } catch (e) { console.error("aviso: não consegui buscar a ponte (sem rede?). Mostrando a última cópia.") } }
const ler = (caminho) => { try { return git(["show", `${REF}:${caminho}`]) } catch { return null } }
const listar = (pasta) => { try { return git(["ls-tree", "--name-only", `${REF}:${pasta}`]).split("\n").filter(Boolean) } catch { return [] } }
const arqLidas = () => join(git(["rev-parse", "--git-common-dir"]), "ponte-lidas")
const lidas = () => new Set(existsSync(arqLidas()) ? readFileSync(arqLidas(), "utf8").split("\n").filter(Boolean) : [])
// o texto: direto no argumento, ou "@caminho/do/arquivo.md" (o stdin já é usado pelo próprio script)
const texto = (a) => { if (!a) throw new Error('faltou o texto (ou "@arquivo.md")'); return (a.startsWith("@") ? readFileSync(a.slice(1), "utf8") : a).trim() }
const agora = () => new Date().toISOString().replace(/[-:]/g, "").slice(0, 13) // 20261224T2359 (UTC)
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48)

// escreve arquivos na ponte com um commit feito "por fora" (índice temporário): a pasta de trabalho não muda
function gravar(arquivos, msg) {
  for (let tentativa = 1; tentativa <= 5; tentativa++) {
    buscar()
    const dir = mkdtempSync(join(tmpdir(), "ponte-"))
    const env = { ...process.env, GIT_INDEX_FILE: join(dir, "index") }
    try {
      const pai = git(["rev-parse", REF])
      git(["read-tree", pai], { env })
      for (const [caminho, conteudo] of Object.entries(arquivos)) {
        const blob = git(["hash-object", "-w", "--stdin"], { input: conteudo.endsWith("\n") ? conteudo : conteudo + "\n" })
        git(["update-index", "--add", "--cacheinfo", `100644,${blob},${caminho}`], { env })
      }
      const tree = git(["write-tree"], { env })
      const commit = git(["commit-tree", tree, "-p", pai, "-m", msg])
      try { git(["push", "-q", "origin", `${commit}:refs/heads/${BR}`]); buscar(); return commit.slice(0, 7) } catch { /* a outra máquina escreveu no meio: tenta de novo em cima do que ela escreveu */ }
    } finally { rmSync(dir, { recursive: true, force: true }) }
  }
  throw new Error("não consegui escrever na ponte depois de 5 tentativas")
}

const [cmd = "ler", ...a] = process.argv.slice(2)
const EU = eu()

if (cmd === "ler" || cmd === "tudo") {
  buscar()
  const ja = lidas()
  const msgs = listar("caixa").filter((f) => f.endsWith(".md"))
  const pra_mim = msgs.filter((f) => new RegExp(`-para-(${EU}|TODOS)-`).test(f) && !f.includes(`-${EU}-para-`))
  const mostrar = cmd === "tudo" ? msgs : pra_mim.filter((f) => !ja.has(f))
  console.log(`A PONTE · eu sou ${EU} · ${git(["log", "-1", "--format=última escrita: %cd (%s)", "--date=format:%d/%m %H:%M", REF])}\n`)
  console.log(mostrar.length ? `── ${mostrar.length} mensagem(ns) ${cmd === "tudo" ? "no total" : "nova(s) pra você"} ──` : "── nenhuma mensagem nova pra você ──")
  for (const f of mostrar) console.log(`\n▸ caixa/${f}\n${ler(`caixa/${f}`)}`)
  for (const m of listar("estado").filter((f) => f.endsWith(".md") && f !== `${EU}.md`)) console.log(`\n── o estado de ${m.replace(".md", "")} ──\n${ler(`estado/${m}`)}`)
  console.log(`\n── a divisão do trabalho: git show ${REF}:divisao.md · as regras: git show ${REF}:LEIA.md ──`)
  if (cmd === "ler" && mostrar.length) writeFileSync(arqLidas(), [...ja, ...mostrar].join("\n") + "\n")
} else if (cmd === "dizer") {
  const [para, assunto, corpo] = a
  if (!/^(PRO|AIR|TODOS)$/.test(para ?? "") || !assunto) throw new Error('uso: dizer <PRO|AIR|TODOS> "assunto" "texto"  (ou "@arquivo.md")')
  const nome = `caixa/${agora()}-${EU}-para-${para}-${slug(assunto)}.md`
  let branch = "?"; try { branch = git(["rev-parse", "--abbrev-ref", "HEAD"]) } catch {}
  const c = gravar({ [nome]: `# ${assunto}\n\nde ${EU} para ${para} · ${new Date().toISOString()} · escrevendo da branch \`${branch}\`\n\n${texto(corpo)}` }, `ponte: ${EU} → ${para}: ${assunto}`)
  console.log(`enviado (${c}): ${nome}`)
} else if (cmd === "estado") {
  const c = gravar({ [`estado/${EU}.md`]: `# ${EU} · atualizado em ${new Date().toISOString()}\n\n${texto(a[0])}` }, `ponte: o estado de ${EU}`)
  console.log(`estado de ${EU} gravado (${c})`)
} else throw new Error(`comando desconhecido: ${cmd} (use ler, tudo, dizer, estado)`)
