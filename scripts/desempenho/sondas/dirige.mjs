// sonda: túneis andando. Janela de 2,5 s: tempo de quadro + estado + desenhos
import { chromium } from "playwright"
const parte = process.argv[2] ?? "mundo.depois.tuneis"
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", ...(process.env.VSYNC ? [] : ["--disable-gpu-vsync", "--disable-frame-rate-limit"])] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 200)))
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await page.goto(`${process.env.BASE}/linha?mapa=disco&parte=${parte}&medir${process.env.Q ?? ""}`)
await page.locator(".l-btn-entrar").click({ timeout: 25_000, force: true }).catch(() => console.log("(sem botão)"))
await page.waitForTimeout(14_000)
console.log("renderer", await page.evaluate(() => { const g = window.__gl?.getContext(); const e = g?.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?" }))
await page.mouse.click(640, 400).catch(() => {})
await page.keyboard.down("ArrowUp")
for (let i = 0; i < +(process.env.N ?? 10); i++) {
  const r = await page.evaluate(() => new Promise((ok) => {
    const q = []; let u = performance.now(); const t0 = u; const gl = window.__gl; let dc = 0, n = 0
    const f = () => { const t = performance.now(); q.push(t - u); u = t; if (gl) { dc += gl.info.render.calls; n++ } if (t - t0 < 2500) requestAnimationFrame(f); else { q.sort((a, b) => a - b); const e = window.__estado?.() ?? {}; ok({ med: +(q.reduce((a, b) => a + b, 0) / q.length).toFixed(1), p50: +q[q.length >> 1].toFixed(1), p95: +q[Math.floor(q.length * .95)].toFixed(1), n: q.length, desenhos: Math.round(dc / Math.max(1, n)), dpr: gl?.getPixelRatio(), e: JSON.stringify(e).slice(0, 220) }) } }
    requestAnimationFrame(f)
  }))
  console.log(`${(i * 2.5).toFixed(1).padStart(5)}s`, JSON.stringify(r))
}
await page.screenshot({ path: `./dirige-${parte}.png` }).catch(() => {})
await b.close()
