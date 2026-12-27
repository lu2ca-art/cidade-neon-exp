// J6 (27/12): a entrada do jogo, cronometrada dentro da página (performance.now, a partir da navegação).
//   botão "entrar" visível → clique (na hora) → 1º quadro 3D → "dar partida" na tela → 1º segundo com 30+ quadros
// Também: as tarefas longas (> 50 ms) entre o clique e o "dar partida" (soma e as maiores) e os .glb baixados até ali.
// CACHE=vazio (padrão): navegador novo a cada rodada. CACHE=cheio: uma visita antes no mesmo contexto, depois mede.
// ESPERA=ms: a pessoa olha a tela inicial esse tempo antes de clicar.
// PERFIL=arquivo: grava um .cpuprofile do clique até o "dar partida" + 1 s (amostra de 500 µs).
// uso: BASE=http://localhost:3120 CACHE=vazio node scripts/desempenho/retrato/entrada.mjs saida.json
import fs from "node:fs"
import { chromium } from "playwright"
import { semear } from "../save.mjs"

const BASE = process.env.BASE ?? "http://localhost:3110"
const CACHE = process.env.CACHE ?? "vazio"
const url = `${BASE}/linha?mapa=disco&medir${process.env.Q ?? ""}`
const saida = process.argv[2] ?? "entrada.json"

const sonda = () => {
  const s = { quadros: [], longas: [], primeiroDesenho: 0, botao: 0, clique: 0, partida: 0 }
  window.__entrada = s
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
    for (const nome of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const orig = C.prototype[nome]
      C.prototype[nome] = function (...a) { if (!s.primeiroDesenho) s.primeiroDesenho = performance.now(); return orig.apply(this, a) }
    }
  }
  const loop = (t) => { s.quadros.push(t); requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) s.longas.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: "longtask", buffered: true }) } catch {}
  const olha = () => {
    if (!s.botao && document.querySelector(".l-btn-entrar")) s.botao = performance.now()
    if (!s.partida && document.body && /dar\s*partida/i.test(document.body.innerText)) s.partida = performance.now()
  }
  new MutationObserver(olha).observe(document, { childList: true, subtree: true, characterData: true })
  document.addEventListener("click", (e) => { if (!s.clique && e.target.closest?.(".l-btn-entrar")) s.clique = performance.now() }, true)
}

const browser = await chromium.launch({
  headless: true, channel: "chrome",
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info"],
})
const ctx = await browser.newContext({ viewport: { width: +(process.env.W ?? 1280), height: +(process.env.H ?? 800) }, deviceScaleFactor: +(process.env.DPR ?? 2) })
await ctx.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))

async function visita(medir) {
  const page = await ctx.newPage()
  const erros = []
  page.on("pageerror", (e) => erros.push(e.message))
  await semear(page)
  await page.addInitScript(sonda)
  await page.goto(url)
  await page.locator(".l-btn-entrar").waitFor({ timeout: 60_000 })
  // ESPERA=ms: quanto a pessoa fica na tela inicial antes de clicar (padrão 0: clica na hora)
  if (+(process.env.ESPERA ?? 0) > 0) await page.waitForTimeout(+process.env.ESPERA)
  let cdp = null
  if (medir && process.env.PERFIL) {
    cdp = await ctx.newCDPSession(page)
    await cdp.send("Profiler.enable")
    await cdp.send("Profiler.setSamplingInterval", { interval: 500 })
    await cdp.send("Profiler.start")
  }
  await page.locator(".l-btn-entrar").click({ force: true })
  await page.waitForFunction(() => window.__entrada.partida > 0, null, { timeout: 120_000, polling: 100 })
  await page.waitForTimeout(1000)
  if (cdp) { const { profile } = await cdp.send("Profiler.stop"); fs.writeFileSync(process.env.PERFIL, JSON.stringify(profile)) }
  // o 1º segundo com 30+ quadros depois do 1º quadro 3D (espera até 20 s depois do "dar partida")
  const t30 = await page.waitForFunction(() => {
    const s = window.__entrada, q = s.quadros
    if (!s.primeiroDesenho) return 0
    let i = q.findIndex((t) => t >= s.primeiroDesenho)
    if (i < 0) return 0
    for (let j = i, k = i; j < q.length; j++) { while (q[j] - q[k] > 1000) k++; if (j - k + 1 >= 31 && q[k] >= s.primeiroDesenho) return q[j] }
    return 0
  }, null, { timeout: 20_000, polling: 250 }).then((h) => h.jsonValue()).catch(() => null)
  const r = await page.evaluate(() => {
    const s = window.__entrada
    const longas = s.longas.filter(([t]) => t >= s.clique - 1 && t <= s.partida)
    const glb = performance.getEntriesByType("resource").filter((e) => /\.glb(\?|$)/.test(e.name) && e.responseEnd <= s.partida)
      .map((e) => `${e.name.split("/").pop().split("?")[0]}`)
    return {
      botao: Math.round(s.botao), clique: Math.round(s.clique), quadro3D: Math.round(s.primeiroDesenho), partida: Math.round(s.partida),
      longasN: longas.length, longasMs: longas.reduce((a, [, d]) => a + d, 0), maioresLongas: [...longas].sort((a, b) => b[1] - a[1]).slice(0, 8),
      glbAtePartida: glb,
    }
  })
  r.fluido30 = t30 ? Math.round(t30) : null
  r.erros = erros
  await page.close()
  return r
}

if (CACHE === "cheio") await visita(false)
const r = await visita(true)
r.cache = CACHE
r.espera = +(process.env.ESPERA ?? 0)
r.base = BASE
r.limiteCPU = null
fs.writeFileSync(saida, JSON.stringify(r, null, 1))
console.log(JSON.stringify({ ...r, maioresLongas: undefined }))
await browser.close()
