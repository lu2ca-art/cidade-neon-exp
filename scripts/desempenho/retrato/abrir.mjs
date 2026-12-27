// item 7 do retrato: abrir o jogo. Tudo que /linha?mapa=disco baixa até poder dirigir (o "dar partida"
// clicado e a Kombi andando), por tipo, em KB transferidos; os 30 maiores; o tempo até o primeiro quadro 3D;
// e o Coverage do JS (quanto de cada arquivo rodou até ali). Cache vazio (contexto novo).
// uso: node scripts/desempenho/retrato/abrir.mjs [saida.json]
import fs from "node:fs"
import { abrir, entrar, urlDe, contador } from "./comum.mjs"

const saida = process.argv[2] ?? "abrir.json"
const { browser, page } = await abrir({ antes: (p) => p.addInitScript(contador) })
const cdp = await page.context().newCDPSession(page)
await cdp.send("Network.enable")
await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
const req = new Map()
let fase = "abrir"
cdp.on("Network.requestWillBeSent", (e) => req.set(e.requestId, { url: e.request.url, fase, tipo: e.type }))
cdp.on("Network.responseReceived", (e) => { const r = req.get(e.requestId); if (r) { r.mime = e.response.mimeType; r.status = e.response.status } })
cdp.on("Network.loadingFinished", (e) => { const r = req.get(e.requestId); if (r) r.kb = e.encodedDataLength / 1024 })
await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: false })
const t0 = Date.now()
await page.goto(urlDe())
await page.locator(".l-btn-entrar").waitFor({ timeout: 30_000 }).catch(() => {})
const msBotao = Date.now() - t0
fase = "entrar"
// o "poder dirigir": o botão "dar partida" na tela (antes das cenas que o entrarDirigindo pula)
const vigiaPartida = page.waitForFunction(() => /dar\s*partida/i.test(document.body.innerText), null, { timeout: 120_000, polling: 100 }).then(() => Date.now() - t0).catch(() => null)
await page.locator(".l-btn-entrar").click({ timeout: 20_000, force: true }).catch(() => {})
const msPartida = await vigiaPartida
const ttPartida = await page.evaluate(() => Math.round(performance.now()))
await entrar(page, null) // (o goto já foi: só clica e dirige)
const msDirigindo = Date.now() - t0
const tempos = await page.evaluate(() => ({ primeiroDesenho: Math.round(window.__perf.primeiroDesenho), nav: performance.getEntriesByType("navigation")[0]?.toJSON() }))
const cov = await page.coverage.stopJSCoverage()
fase = "depois"
await page.waitForTimeout(10_000)
await browser.close()

const tipoDe = (r) => {
  const u = r.url.split("?")[0].toLowerCase(), m = r.mime ?? ""
  if (/\.(js|mjs)$/.test(u) || m.includes("javascript")) return "JS"
  if (/\.css$/.test(u) || m.includes("css")) return "CSS"
  if (/\.(mp3|ogg|wav|m4a|aac|opus|webm)$/.test(u) || m.startsWith("audio")) return "som"
  if (/\.(png|jpe?g|webp|avif|gif|svg|ktx2|basis|hdr|exr)$/.test(u) || m.startsWith("image")) return "imagem"
  if (/\.(glb|gltf|bin|drc)$/.test(u)) return "glb"
  if (/\.(woff2?|ttf|otf)$/.test(u) || m.includes("font")) return "fonte"
  if (m.includes("html")) return "html"
  if (/\.wasm$/.test(u)) return "wasm"
  if (m.includes("json")) return "json"
  return "outro"
}
const todos = [...req.values()].filter((r) => r.kb != null && !r.url.startsWith("data:"))
const ate = todos.filter((r) => r.fase !== "depois")
const porTipo = {}
for (const r of ate) { const t = tipoDe(r); porTipo[t] ??= { n: 0, kb: 0 }; porTipo[t].n++; porTipo[t].kb += r.kb }
for (const t in porTipo) porTipo[t].kb = Math.round(porTipo[t].kb)
const curto = (u) => u.replace(/^https?:\/\/[^/]+/, "").split("?")[0]
const maiores = [...ate].sort((a, b) => b.kb - a.kb).slice(0, 30).map((r) => ({ kb: Math.round(r.kb), tipo: tipoDe(r), fase: r.fase, url: curto(r.url) }))
const depois = todos.filter((r) => r.fase === "depois")

// Coverage: bytes de cada arquivo que rodaram (blocos com count > 0; o bloco mais de dentro vence)
const cobertura = cov.filter((c) => c.url.startsWith("http") && c.source).map((c) => {
  const usado = new Uint8Array(c.source.length)
  const ranges = c.functions.flatMap((f) => f.ranges).sort((a, b) => a.startOffset - b.startOffset || (b.endOffset - b.startOffset) - (a.endOffset - a.startOffset))
  for (const r of ranges) usado.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset)
  let u = 0; for (const b of usado) u += b
  return { url: curto(c.url), kb: Math.round(c.source.length / 1024), usadoKB: Math.round(u / 1024), naoUsadoKB: Math.round((c.source.length - u) / 1024), pct: +((u / c.source.length) * 100).toFixed(0) }
}).sort((a, b) => b.naoUsadoKB - a.naoUsadoKB)
const somaJS = cobertura.reduce((a, c) => a + c.kb, 0), somaUsado = cobertura.reduce((a, c) => a + c.usadoKB, 0)

const r = {
  msBotaoEntrar: msBotao, msDarPartida: msPartida, navDarPartida: ttPartida, msAteDirigir: msDirigindo, msPrimeiroQuadro3D: tempos.primeiroDesenho,
  domContentLoaded: Math.round(tempos.nav?.domContentLoadedEventEnd ?? 0), load: Math.round(tempos.nav?.loadEventEnd ?? 0),
  totalKB: Math.round(ate.reduce((a, r) => a + r.kb, 0)), pedidos: ate.length, porTipo, maiores,
  depoisDeDirigir10s: { pedidos: depois.length, kb: Math.round(depois.reduce((a, r) => a + r.kb, 0)) },
  coverage: { jsKB: somaJS, usadoKB: somaUsado, pct: +((somaUsado / Math.max(1, somaJS)) * 100).toFixed(0), arquivos: cobertura },
  pedidosTodos: ate.map((r) => ({ kb: +r.kb.toFixed(1), tipo: tipoDe(r), fase: r.fase, url: curto(r.url) })),
}
fs.writeFileSync(saida, JSON.stringify(r, null, 1))
const { pedidosTodos, coverage, ...resumo } = r
console.log(JSON.stringify({ ...resumo, coverage: { ...coverage, arquivos: coverage.arquivos.slice(0, 25) } }, null, 1))
