// ONDE PESA um lugar: abre ?parte=<id>, mede o quadro, tira o perfil e depois desliga uma coisa
// de cada vez (a lente, a densidade, cada malha grande) e mede de novo. Leva ~1 min.
//   BASE=https://… node scripts/desempenho/onde.mjs mundo.depois.tuneis pasta
import { chromium } from "playwright"
import fs from "node:fs"
const parte = process.argv[2], out = process.argv[3] ?? "."
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--disable-gpu-vsync", "--disable-frame-rate-limit"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 200)))
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await page.goto(`${process.env.BASE ?? "http://localhost:3110"}/linha?mapa=disco&parte=${parte}&medir${process.env.Q ?? ""}`)
await page.locator(".l-btn-entrar").click({ timeout: 25_000, force: true }).catch(() => console.log("(sem botão)"))
await page.waitForTimeout(+(process.env.ESPERA ?? 14_000))
const mede = (nome, ms = 2500) => page.evaluate(([nome, ms]) => new Promise((ok) => {
  const q = []; let u = performance.now(); const t0 = u
  const f = () => { const t = performance.now(); q.push(t - u); u = t; if (t - t0 < ms) requestAnimationFrame(f); else { q.sort((a, b) => a - b); ok(`${nome.padEnd(44)} média ${(q.reduce((a, b) => a + b, 0) / q.length).toFixed(1).padStart(6)}  p50 ${q[q.length >> 1].toFixed(1).padStart(6)}  p95 ${q[Math.floor(q.length * 0.95)].toFixed(1).padStart(6)}  (${q.length} quadros)`) } }
  requestAnimationFrame(f)
}), [nome, ms])
if (!(await page.evaluate(() => !!window.__cena))) { console.log('o jogo não abriu: sem __cena em', page.url().split('?')[0]); await b.close(); process.exit(1) }
console.log(await page.evaluate(() => JSON.stringify({ telas: [...document.querySelectorAll("canvas")].map((c) => [c.className, c.width, c.height, getComputedStyle(c).display, c.style.filter]), dpr: window.__gl?.getPixelRatio(), cena: window.__cena?.children.length })))
const cdp = await page.context().newCDPSession(page)
await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 400 }); await cdp.send("Profiler.start")
console.log(await mede("como está", 4000))
fs.writeFileSync(`${out}/${parte}.cpuprofile`, JSON.stringify((await cdp.send("Profiler.stop")).profile))
await page.screenshot({ path: `${out}/${parte}.png` }).catch(() => {})
// o que é da página: esconder tudo menos o canvas do lugar
await page.addStyleTag({ content: ".so3d *:not(canvas):not(:has(canvas)) { display: none !important }" })
await page.evaluate(() => document.body.classList.add("so3d")); console.log(await mede("sem a interface por cima"))
await page.evaluate(() => document.body.classList.remove("so3d"))
await page.evaluate(() => { for (const c of document.querySelectorAll("canvas")) if (c !== window.__gl?.domElement) { c.dataset.d = c.style.display; c.style.display = "none" } }); console.log(await mede("sem os outros canvas"))
// as malhas, em grupos por material
const grupos = await page.evaluate(() => {
  const g = new Map(); window.__grupos = g
  window.__cena.traverseVisible((o) => { if (!o.material) return; const m = [o.material].flat()[0], k = `${m.type} ${m.transparent ? "transp " : ""}${m.side === 2 ? "2lados " : ""}${m.name || ""}${m.color ? "#" + m.color.getHexString() : ""}`; if (!g.has(k)) g.set(k, []); g.get(k).push(o) })
  return [...g].map(([k, l]) => [k, l.length, Math.round(l.reduce((s, o) => s + ((o.geometry?.index?.count ?? o.geometry?.attributes.position?.count ?? 0) / 3) * (o.count ?? 1), 0))]).sort((a, b) => b[2] - a[2])
})
for (const [k, n, t] of grupos.slice(0, +(process.env.GRUPOS ?? 9))) {
  await page.evaluate((k) => window.__grupos.get(k).forEach((o) => { o.layers.disableAll() }), k)
  console.log(await mede(`sem ${k.slice(0, 26)} ×${n} ${t}t`, 1500))
  await page.evaluate((k) => window.__grupos.get(k).forEach((o) => { o.layers.set(0) }), k)
}
await b.close()
