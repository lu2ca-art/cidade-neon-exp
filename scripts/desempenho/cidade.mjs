// A CIDADE, ANTES E DEPOIS: dirige 15 s sem vsync e mostra o quadro (média, p50, p95, p99, o pior), os
// desenhos e os shaders. Para comparar, um servidor por versão e as rodadas alternadas, uma de cada vez.
//   NOME=antes BASE=http://localhost:3122 node scripts/desempenho/cidade.mjs
import { chromium } from "playwright"
import { semear, entrarDirigindo } from "./save.mjs"
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--disable-gpu-vsync", "--disable-frame-rate-limit"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential")); await semear(page)
await page.addInitScript(() => { let d = 0; window.__d = []; const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) { const o = P[n]; P[n] = function (...a) { d++; return o.apply(this, a) } } window.__lk = 0; const l = P.linkProgram; P.linkProgram = function (p) { window.__lk++; return l.call(this, p) }
  let u = performance.now(); window.__q = []; const f = () => { const t = performance.now(); window.__q.push(t - u); u = t; window.__d.push(d); d = 0; requestAnimationFrame(f) }; requestAnimationFrame(f) })
await page.goto(`${process.env.BASE}/linha?mapa=disco&medir&dpr=1${process.env.Q ?? ""}`)
await page.locator(".l-btn-entrar").click({ timeout: 25_000, force: true }).catch(() => {})
await entrarDirigindo(page, 8000)
const c = await page.context().newCDPSession(page); await c.send("Performance.enable")
const mt = async () => Object.fromEntries((await c.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]))
await page.evaluate(() => { window.__q.length = 0; window.__d.length = 0; window.__l0 = window.__lk }); const a = await mt()
await page.waitForTimeout(+(process.env.DUR ?? 15000)); const z = await mt()
console.log(process.env.NOME, await page.evaluate(([s, tk]) => { const q = [...window.__q].sort((a, b) => a - b), n = q.length, m = (l) => l.reduce((a, b) => a + b, 0) / l.length; return `média ${m(q).toFixed(2)}  p50 ${q[n >> 1].toFixed(1)}  p95 ${q[Math.floor(n * .95)].toFixed(1)}  p99 ${q[Math.floor(n * .99)].toFixed(1)}  >50ms ${q.filter((x) => x > 50).length}  pior ${Math.round(q[n - 1])}  desenhos ${m(window.__d).toFixed(0)}  script/quadro ${(s / n * 1000).toFixed(2)}ms  shaders ${window.__lk - window.__l0}  geo ${window.__gl.info.memory.geometries} tex ${window.__gl.info.memory.textures}` }, [z.ScriptDuration - a.ScriptDuration, 0]))
await b.close()
