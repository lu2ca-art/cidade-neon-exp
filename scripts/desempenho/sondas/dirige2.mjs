// onde pesa ANDANDO: dirige ESPERA ms segurando ↑ e, sem soltar, mede base, sem interface e sem cada grupo de material
import { chromium } from "playwright"
const parte = process.argv[2] ?? "mundo.depois.tuneis"
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--disable-gpu-vsync", "--disable-frame-rate-limit"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 200)))
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await page.goto(`${process.env.BASE}/linha?mapa=disco&parte=${parte}&medir${process.env.Q ?? ""}`)
await page.locator(".l-btn-entrar").click({ timeout: 25_000, force: true }).catch(() => console.log("(sem botão)"))
await page.waitForTimeout(14_000)
await page.mouse.click(640, 400).catch(() => {})
await page.keyboard.down("ArrowUp")
await page.waitForTimeout(+(process.env.ESPERA ?? 18_000))
const mede = (nome, ms = 2000) => page.evaluate(([nome, ms]) => new Promise((ok) => {
  const q = []; let u = performance.now(); const t0 = u
  const f = () => { const t = performance.now(); q.push(t - u); u = t; if (t - t0 < ms) requestAnimationFrame(f); else { q.sort((a, b) => a - b); const e = window.__estado?.() ?? {}; ok(`${nome.padEnd(46)} média ${(q.reduce((a, b) => a + b, 0) / q.length).toFixed(1).padStart(6)}  p50 ${q[q.length >> 1].toFixed(1).padStart(6)}  p95 ${q[Math.floor(q.length * 0.95)].toFixed(1).padStart(6)}  dpr ${window.__gl?.getPixelRatio()} ${e.onde} ${e.kmh}km/h${e.hyper ? " HYPER" : ""}`) } }
  requestAnimationFrame(f)
}), [nome, ms])
console.log(await mede("base"))
const info = await page.evaluate(() => { const gl = window.__gl; const r = gl.info.render; return { prog: gl.info.programs?.length, geo: gl.info.memory.geometries, tex: gl.info.memory.textures, tri: r.triangles, calls: r.calls } })
console.log("info", JSON.stringify(info))
await page.addStyleTag({ content: ".so3d *:not(canvas):not(:has(canvas)) { display: none !important }" })
await page.evaluate(() => document.body.classList.add("so3d")); console.log(await mede("sem a interface por cima"))
await page.evaluate(() => document.body.classList.remove("so3d"))
const grupos = await page.evaluate(() => {
  const g = new Map(); window.__grupos = g
  window.__cena.traverse((o) => { if (!o.material) return; const m = [o.material].flat()[0], k = `${m.type} ${m.transparent ? "transp " : ""}${m.side === 2 ? "2lados " : ""}${m.blending === 2 ? "adit " : ""}${m.color ? "#" + m.color.getHexString() : ""}`; if (!g.has(k)) g.set(k, []); g.get(k).push(o) })
  return [...g].map(([k, l]) => [k, l.length, Math.round(l.reduce((s, o) => s + ((o.geometry?.index?.count ?? o.geometry?.attributes.position?.count ?? 0) / 3) * (o.count ?? 1), 0))]).sort((a, b) => b[2] - a[2])
})
for (const [k, n, t] of grupos.slice(0, +(process.env.GRUPOS ?? 14))) {
  await page.evaluate((k) => window.__grupos.get(k).forEach((o) => { o.userData.cam = o.layers.mask; o.layers.disableAll() }), k)
  console.log(await mede(`sem ${k.slice(0, 30)} ×${n} ${t}t`, 1500))
  await page.evaluate((k) => window.__grupos.get(k).forEach((o) => { o.layers.mask = o.userData.cam }), k)
}
console.log(await mede("base de novo"))
await page.screenshot({ path: `./dirige2-${parte}${(process.env.Q ?? "").replace(/[&=]/g, "_")}.png` }).catch(() => {})
await b.close()
