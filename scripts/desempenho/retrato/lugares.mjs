// item 8 do retrato: a medição do medir.mjs (DUR ms, 15 s) e o resumo de quem desenha em cada lugar
// do jogo, pelo ?parte= (app/linha/parteTeste.ts; só vale fora da produção da Vercel, o localhost serve).
// uso: node scripts/desempenho/retrato/lugares.mjs [pasta] [parte ...]
import fs from "node:fs"
import { pula } from "../save.mjs"
import { abrir, entrar, urlDe, contador, zerar, resumoQuadros, quemDesenha, memoria } from "./comum.mjs"

const pasta = process.argv[2] ?? "."
const partes = process.argv.slice(3).length ? process.argv.slice(3) : ["mundo.raztro", "mundo.depois.tuneis", "missao.tony", "rachas", "final.show"]
const DUR = +(process.env.DUR ?? 15_000)
const tudo = {}
for (const parte of partes) {
  const { browser, page } = await abrir({ antes: (p) => p.addInitScript(contador) })
  try {
    // PARADO=1: mede no lugar onde nasce (sem acelerar); senão dirige como o medir.mjs
    if (process.env.PARADO) {
      await page.goto(urlDe("disco", `&parte=${parte}`))
      await page.locator(".l-btn-entrar").click({ timeout: 20_000, force: true }).catch(() => {})
      await page.waitForTimeout(8_000); await pula(page, 60); await page.waitForTimeout(5_000)
    } else {
      await entrar(page, urlDe("disco", `&parte=${parte}`))
      await page.keyboard.down("ArrowUp")
    }
    await page.waitForTimeout(2000)
    await zerar(page)
    await page.waitForTimeout(DUR)
    const q = await resumoQuadros(page)
    const c = await quemDesenha(page, 10)
    const m = await memoria(page)
    const cenaAberta = await page.locator(".l-cena").count()
    await page.keyboard.up("ArrowUp")
    await page.screenshot({ path: `${pasta}/${parte}.png` }).catch(() => {})
    tudo[parte] = { ...q, cenaAberta, url: page.url().replace(/^https?:\/\/[^/]+/, ""), desenhadas: c.desenhadas, trisDesenhadas: c.trisDesenhadas, objetos: c.objetos, luzes: c.luzes, programas: m.programas, geometrias: m.geometrias, texturas: m.texturas, heapMB: m.heapMB, maiores: c.maiores?.slice(0, 5).map((x) => `${x.nome} (${x.pais}) ${x.tris}`) }
  } catch (e) { tudo[parte] = { erro: String(e).slice(0, 300) } }
  console.log(parte, JSON.stringify(tudo[parte]))
  await browser.close()
}
fs.writeFileSync(`${pasta}/lugares.json`, JSON.stringify(tudo, null, 1))
