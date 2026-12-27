// J1 etapa 5: a feira com 6 missões abertas (jogo-aberto) contra 1 aberta (base, ordem antiga), no mapa e no minimapa.
// Alternado A B A B; grava o limite da CPU no começo e no fim de cada rodada. Mede contagem (desenhos, triângulos,
// programas) e tempo de quadro parado 15 s; abre o mapa e mede quanto o quadro pesa com ele aberto; ícones que se encostam.
import { chromium } from "@playwright/test"
import { execSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
const pasta = ".jogar/medir"; mkdirSync(pasta, { recursive: true })
const LADOS = { aberto: "http://localhost:3211", base: "http://localhost:3212" }
const therm = () => execSync("pmset -g therm | grep Speed_Limit || true").toString().trim().replace(/\s+/g, " ")
const out = []
async function rodada(lado, tela, n) {
  const mob = tela === "celular"
  const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] })
  const ctx = await b.newContext(mob ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
  const page = await ctx.newPage(); const erros = []; page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  const t0 = therm()
  await page.goto(`${LADOS[lado]}/linha?mapa=disco&parte=carreira.feira&medir`)
  await page.locator(".l-btn-entrar").click({ timeout: 90_000 }); await page.waitForTimeout(12_000)
  const quadros = (ms) => page.evaluate((ms) => new Promise((r) => { const t = []; let a = performance.now(); const f = (n) => { t.push(n - a); a = n; if (t.length && t.reduce((x, y) => x + y, 0) < ms) requestAnimationFrame(f); else { t.sort((x, y) => x - y); const m = t.reduce((x, y) => x + y, 0) / t.length; r({ n: t.length, media: +m.toFixed(1), p95: +t[Math.floor(t.length * 0.95)].toFixed(1), pior: +t[t.length - 1].toFixed(1) }) } }; requestAnimationFrame(f) }), ms)
  const gl = () => page.evaluate(() => { const g = window.__gl; if (!g) return null; const i = g.info; return { desenhos: i.render.calls, tri: i.render.triangles, programas: i.programs?.length, geo: i.memory.geometries, tex: i.memory.textures } })
  const rua = await quadros(15_000), glRua = await gl()
  const longas = await page.evaluate(() => performance.getEntriesByType("longtask").length)
  await page.screenshot({ path: `${pasta}/${tela}-${lado}-${n}-rua.png` })
  // o mapa (o botão do minimapa), na camada da cidade
  const tAbre = Date.now(); await page.locator(".l-mapa-mini").click({ timeout: 10_000 }).catch(() => {})
  await page.locator(".l-mc").waitFor({ timeout: 15_000 }).catch(() => {}); const abreMs = Date.now() - tAbre
  await page.waitForTimeout(1500)
  const icones = await page.evaluate(() => {
    const ic = [...document.querySelectorAll(".l-mc-ic")].map((g) => ({ est: (g.getAttribute("class") || "").replace("l-mc-ic", "").trim(), nome: g.querySelector(".l-mc-ic-nome")?.textContent, r: g.querySelector(".l-mc-ic-fundo")?.getBoundingClientRect() }))
    const enc = []
    for (let i = 0; i < ic.length; i++) for (let j = i + 1; j < ic.length; j++) { const a = ic[i].r, b = ic[j].r; if (!a || !b) continue; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) enc.push(`${ic[i].nome}×${ic[j].nome}`) }
    const nomes = [...document.querySelectorAll(".l-mc-ic .l-mc-ic-nome")].map((t) => t.getBoundingClientRect()); let encNome = 0
    for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) { const a = nomes[i], b = nomes[j]; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) encNome++ }
    return { total: ic.length, abertos: ic.filter((x) => /aberto/.test(x.est)).length, encostam: enc, nomesQueSeEncostam: encNome, tam: ic[0]?.r ? Math.round(ic[0].r.width) : null }
  })
  const mapa = await quadros(8_000), glMapa = await gl()
  await page.screenshot({ path: `${pasta}/${tela}-${lado}-${n}-mapa.png` })
  const t1 = therm()
  const r = { lado, tela, n, therm: [t0, t1], rua, glRua, longas, abreMapaMs: abreMs, mapa, glMapa, icones, erros }
  out.push(r); console.log(JSON.stringify(r)); await b.close()
}
for (const tela of ["computador", "celular"]) for (let n = 1; n <= 2; n++) for (const lado of n % 2 ? ["aberto", "base"] : ["base", "aberto"]) await rodada(lado, tela, n)
writeFileSync(`${pasta}/medidas.json`, JSON.stringify(out, null, 1))
