// itens 5 e 6 do retrato: quem desenha (as malhas desenhadas, as maiores) e a memória
// ao entrar, aos 2 min e aos 6 min dirigindo.
// uso: node scripts/desempenho/retrato/cena-memoria.mjs [saida.json]   (MIN=6 muda o fim)
import fs from "node:fs"
import { abrir, entrar, urlDe, memoria, quemDesenha } from "./comum.mjs"

const saida = process.argv[2] ?? "cena-memoria.json"
const fim = +(process.env.MIN ?? 6)
const { browser, page } = await abrir()
await entrar(page, urlDe())
const t0 = Date.now()
const mem = [{ quando: "entrou", ...(await memoria(page)) }]
console.log(JSON.stringify(mem[0]))
const cena = await quemDesenha(page, 40)
console.log("cena:", JSON.stringify({ ...cena, maiores: undefined }))
if (process.env.SO_CENA) { fs.writeFileSync(saida, JSON.stringify({ mem, cena }, null, 1)); await browser.close(); process.exit(0) }
await page.keyboard.down("ArrowUp")
for (const min of [2, fim]) {
  await page.waitForTimeout(Math.max(0, min * 60_000 - (Date.now() - t0)))
  const m = { quando: `${min} min`, ...(await memoria(page)) }
  mem.push(m); console.log(JSON.stringify(m))
}
// depois de um GC forçado: o que fica é o que cresceu de verdade
const cdp = await page.context().newCDPSession(page)
await cdp.send("HeapProfiler.collectGarbage")
mem.push({ quando: `${fim} min, depois do GC`, ...(await memoria(page)) })
console.log(JSON.stringify(mem.at(-1)))
await page.screenshot({ path: saida.replace(/\.json$/, ".png") }).catch(() => {})
fs.writeFileSync(saida, JSON.stringify({ mem, cena }, null, 1))
await browser.close()
