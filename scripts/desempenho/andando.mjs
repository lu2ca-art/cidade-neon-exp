// UM LUGAR ANDANDO: segura ↑ e mostra o tempo de quadro a cada 5 s (piora com o tempo? com o lugar?),
// junto com a densidade, os desenhos, a memória da placa e onde está. Sem vsync, dá o custo de verdade.
//   BASE=http://localhost:3121 DUR=45 Q='&dpr=1.25' node scripts/desempenho/andando.mjs mundo.depois.tuneis
import { chromium } from "playwright"
const parte = process.argv[2], DUR = +(process.env.DUR ?? 45)
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--disable-gpu-vsync", "--disable-frame-rate-limit"] })
const page = await b.newPage({ viewport: { width: +(process.env.W ?? 1280), height: +(process.env.H ?? 800) }, deviceScaleFactor: 2 })
page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 200)))
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await page.goto(`${process.env.BASE ?? "http://localhost:3110"}/linha?mapa=disco&parte=${parte}&medir${process.env.Q ?? ""}`)
await page.locator(".l-btn-entrar").click({ timeout: 25_000, force: true }).catch(() => console.log("(sem botão)"))
await page.waitForFunction(() => !!window.__cena, null, { timeout: 40_000 })
await page.waitForTimeout(+(process.env.ESPERA ?? 9_000))
await page.evaluate(() => { const q = (window.__q = []); let u = performance.now(); const f = () => { const t = performance.now(); q.push(t - u); u = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
const linha = (n) => page.evaluate((n) => { const q = window.__q.splice(0).sort((a, b) => a - b), g = window.__gl; const m = q.reduce((a, b) => a + b, 0) / Math.max(1, q.length); return `${n}  média ${m.toFixed(1).padStart(5)}  p50 ${(q[q.length >> 1] ?? 0).toFixed(1).padStart(5)}  p95 ${(q[Math.floor(q.length * 0.95)] ?? 0).toFixed(1).padStart(6)}  >50ms ${String(q.filter((x) => x > 50).length).padStart(3)}  dens ${g.getPixelRatio()}  desenhos ${g.info.render.calls}  geo ${g.info.memory.geometries} tex ${g.info.memory.textures} prog ${g.info.programs.length}  heap ${Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)}MB  ${(document.querySelector(".tr-onde")?.textContent ?? "").slice(0, 24)} ${(document.querySelector(".tr-vel")?.textContent ?? "").slice(0, 14)}` }, n)
await page.waitForTimeout(4000); console.log(await linha("parado"))
await page.keyboard.down("ArrowUp")
for (let t = 5; t <= DUR; t += 5) { await page.waitForTimeout(5000); console.log(await linha(`${String(t).padStart(3)} s `)) }
if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO })
await b.close()
