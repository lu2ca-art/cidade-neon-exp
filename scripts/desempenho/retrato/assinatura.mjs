// J6: a cena montada é a mesma? Entra (ESPERA ms na tela inicial antes do clique), espera 6 s e soma,
// por malha grande do mundo (caixa > 500 m), vértices e a soma das posições; e tira uma captura.
// uso: BASE=... ESPERA=4000 node scripts/desempenho/retrato/assinatura.mjs saida (gera saida.json e saida.png)
import fs from "node:fs"
import { abrir } from "./comum.mjs"
const saida = process.argv[2] ?? "assinatura"
const { browser, page } = await abrir()
await page.goto(`${process.env.BASE}/linha?mapa=disco&medir`)
await page.locator(".l-btn-entrar").waitFor()
await page.waitForTimeout(+(process.env.ESPERA ?? 0))
await page.locator(".l-btn-entrar").click({ force: true })
await page.waitForFunction(() => window.__cena, null, { timeout: 60_000 })
await page.waitForTimeout(6000)
const r = await page.evaluate(() => {
  const l = []
  window.__cena.traverse((o) => {
    const g = o.geometry
    if (!o.isMesh || !g?.attributes?.position) return
    if (!g.boundingBox) g.computeBoundingBox()
    const b = g.boundingBox, tam = Math.max(b.max.x - b.min.x, b.max.z - b.min.z)
    if (tam < 500) return
    const p = g.attributes.position.array
    let s = 0
    for (let i = 0; i < p.length; i += 7) s += p[i]
    l.push(`${o.name || o.type}|${g.attributes.position.count}|${g.index?.count ?? 0}|${Object.keys(g.attributes).sort().join(",")}|${s.toFixed(0)}`)
  })
  return l.sort()
})
fs.writeFileSync(`${saida}.json`, JSON.stringify(r, null, 1))
await page.screenshot({ path: `${saida}.png` })
console.log(r.length, "malhas grandes")
await browser.close()
