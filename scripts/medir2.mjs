import { chromium } from "@playwright/test"
import { execSync } from "node:child_process"
import { writeFileSync } from "node:fs"
const pasta = ".jogar/medir", LADOS = { aberto: "http://localhost:3211", base: "http://localhost:3212" }
const therm = () => execSync("pmset -g therm | grep Speed_Limit || true").toString().trim().replace(/\s+/g, " ")
const out = []
async function rodada(lado, tela, n) {
  const mob = tela === "celular"
  const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] })
  const ctx = await b.newContext(mob ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } })
  const page = await ctx.newPage(); const erros = []; page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  const t0 = therm()
  await page.goto(`${LADOS[lado]}/linha?mapa=disco&parte=carreira.feira&medir`)
  await page.locator(".l-btn-entrar").click({ timeout: 90_000 }); await page.waitForTimeout(12_000)
  // contagem de um quadro inteiro (todas as passadas): autoReset desligado, zera, espera 1 quadro
  const conta = () => page.evaluate(() => new Promise((r) => { const g = window.__gl; if (!g) return r(null); g.info.autoReset = false; g.info.reset(); requestAnimationFrame(() => requestAnimationFrame(() => { const i = g.info; const v = { desenhos: i.render.calls, tri: i.render.triangles, programas: i.programs?.length, geo: i.memory.geometries, tex: i.memory.textures }; g.info.autoReset = true; r(v) })) }))
  const script = () => page.evaluate(() => new Promise((r) => { let s = 0, n = 0; const a = performance.now(); const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) { s += e.duration; n++ } }); try { po.observe({ type: "long-animation-frame", buffered: false }) } catch {} setTimeout(() => { po.disconnect(); r({ loafs: n, loafMs: Math.round(s) }) }, 5000) }))
  const rua = await conta(); const ruaS = await script()
  await page.screenshot({ path: `${pasta}/${tela}-${lado}-${n}-rua.png` })
  await page.locator(".l-mapa-mini").click({ force: true }).catch(() => {}); await page.waitForTimeout(1500)
  await page.screenshot({ path: `${pasta}/${tela}-${lado}-${n}-lista.png` })
  await page.locator(".l-mapa-mini").click({ force: true }).catch(() => {}); await page.waitForTimeout(4000)
  const mapa = await conta(); const mapaS = await script()
  await page.screenshot({ path: `${pasta}/${tela}-${lado}-${n}-mapa.png` })
  const r = { lado, tela, n, therm: [t0, therm()], rua, ruaS, mapa, mapaS, erros }; out.push(r); console.log(JSON.stringify(r)); await b.close()
}
for (const tela of ["computador", "celular"]) for (let n = 1; n <= 2; n++) for (const lado of n % 2 ? ["aberto", "base"] : ["base", "aberto"]) await rodada(lado, tela, n)
writeFileSync(`${pasta}/contagem.json`, JSON.stringify(out, null, 1))
