// Roda TODAS as conferências sem tela (física, mapa, colisão, corridas) de uma vez, várias ao
// mesmo tempo, e diz quais passaram. Sai com código 1 se alguma falhar. Leva segundos.
//   bun run conferir            todas
//   bun run conferir voo grind  só as que têm esses nomes
import { execFile } from "node:child_process"
import { readdirSync, readFileSync } from "node:fs"
import { availableParallelism } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const AQUI = dirname(fileURLToPath(import.meta.url))
// além dos *-conferir.ts e sim-*.ts (que entram sozinhos)
const MAIS = ["margem-cratera.ts", "mundo-raztro-lugar.ts", "lago-missoes.ts"]
const so = process.argv.slice(2)
const fila = readdirSync(AQUI)
  .filter((f) => f.endsWith("-conferir.ts") || /^sim-.*\.ts$/.test(f) || MAIS.includes(f))
  .filter((f) => !so.length || so.some((s) => f.includes(s)))
  .sort()
if (!fila.length) { console.error("nenhuma conferência com esse nome"); process.exit(1) }

const LIMITE = 60_000 // ms: travou = falhou
const falhas: string[] = []
const t0 = performance.now(), total = fila.length

async function trabalhador() {
  for (let f = fila.shift(); f; f = fila.shift()) {
    const t = performance.now()
    const { codigo, travou, texto } = await new Promise<{ codigo: number; travou: boolean; texto: string }>((fim) => {
      execFile("bun", [join(AQUI, f)], { cwd: join(AQUI, ".."), timeout: LIMITE, maxBuffer: 64 * 1024 * 1024 }, (e, saida, erro) =>
        fim({ codigo: e ? (typeof e.code === "number" ? e.code : 1) : 0, travou: !!e?.killed, texto: saida + erro }))
    })
    const s = ((performance.now() - t) / 1000).toFixed(1)
    // quem não tem process.exit só simula e mostra números: aqui vale só que rodou sem quebrar
    const cobra = readFileSync(join(AQUI, f), "utf8").includes("process.exit")
    if (codigo === 0 && !travou) console.log(`${cobra ? "ok    " : "rodou "}  ${f} (${s} s)`)
    else {
      falhas.push(f)
      console.log(`FALHOU  ${f} (${s} s${travou ? ", passou do limite" : `, código ${codigo}`})\n${texto.trimEnd().split("\n").slice(-25).map((l) => "        " + l).join("\n")}`)
    }
  }
}
// metade dos núcleos (no máximo 4): não toma a máquina de quem está trabalhando
void Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism() >> 1)) }, trabalhador)).then(() => {
  console.log(`\n${total - falhas.length} de ${total} em ${((performance.now() - t0) / 1000).toFixed(1)} s${falhas.length ? ` · falharam: ${falhas.join(", ")}` : ""}`)
  process.exit(falhas.length ? 1 : 0)
})
