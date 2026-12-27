// O QUE ACONTECE DENTRO DE CADA TRANCO: dirige na cidade com o perfil de CPU ligado e, para cada quadro
// acima de MIN ms, diz quem estava rodando (o trecho do código do pacote, para achar no fonte com grep).
//   BASE=http://localhost:3121 DUR=26000 MIN=100 node scripts/desempenho/sondas/dentro.mjs
import { chromium } from "playwright"
import { semear, entrarDirigindo } from "../save.mjs"
const BASE = process.env.BASE, MIN = +(process.env.MIN ?? 100)
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential")); await semear(page)
await page.addInitScript(() => { window.__f = []; let u = performance.now(); const f = () => { const t = performance.now(); window.__f.push([u, t]); u = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
await page.goto(`${BASE}/linha?mapa=disco&medir&dpr=1`)
await page.locator(".l-btn-entrar").click({ timeout: 25_000, force: true }).catch(() => {})
await entrarDirigindo(page, 8000)
const c = await page.context().newCDPSession(page); await c.send("Profiler.enable"); await c.send("Profiler.setSamplingInterval", { interval: 500 })
await c.send("Profiler.start"); const t0 = await page.evaluate(() => { window.__f.length = 0; return performance.now() })
await page.waitForTimeout(+(process.env.DUR ?? 26000))
const { profile: p } = await c.send("Profiler.stop"); const F = (await page.evaluate(() => window.__f)).filter(([a, z]) => z - a > MIN); await b.close()
const N = new Map(p.nodes.map((n) => [n.id, n])), pai = new Map(); for (const n of p.nodes) for (const k of n.children ?? []) pai.set(k, n.id)
const fontes = new Map(), codigo = async (cf) => { if (!cf.url.startsWith("http")) return cf.functionName; if (!fontes.has(cf.url)) fontes.set(cf.url, (await (await fetch(cf.url)).text()).split("\n")); return `${cf.functionName || "(anon)"} «${(fontes.get(cf.url)[cf.lineNumber] ?? "").slice(cf.columnNumber, cf.columnNumber + 150)}»` }
let t = p.startTime; const am = p.samples.map((id, i) => [(t += p.timeDeltas[i]), id])
for (const [a, z] of F) {
  const ia = p.startTime + (a - t0) * 1000, iz = p.startTime + (z - t0) * 1000, proprio = new Map(), total = new Map(); let n = 0
  for (const [q, id] of am) { if (q < ia || q > iz) continue; n++; proprio.set(id, (proprio.get(id) ?? 0) + 1); const vis = new Set(); for (let k = id; k; k = pai.get(k)) { const cf = N.get(k).callFrame, ch = `${cf.url}:${cf.lineNumber}:${cf.columnNumber}:${cf.functionName}`; if (!vis.has(ch)) { vis.add(ch); const o = total.get(ch) ?? { cf, n: 0 }; o.n++; total.set(ch, o) } } }
  const ms = (x) => Math.round((x / Math.max(1, n)) * (z - a)), ocioso = [...proprio].filter(([id]) => /idle|program/.test(N.get(id).callFrame.functionName)).map(([id, k]) => `${N.get(id).callFrame.functionName} ${ms(k)}`)
  console.log(`\n■ ${Math.round(a - t0)} ms: quadro de ${Math.round(z - a)} ms  ${ocioso.join("  ")}`)
  for (const { cf, n: k } of [...total.values()].filter((o) => !/^\((root|program|idle)/.test(o.cf.functionName)).sort((x, y) => y.n - x.n).slice(0, 26)) if (ms(k) >= 20) console.log(`  ${String(ms(k)).padStart(4)} ms  ${await codigo(cf)}`)
}
