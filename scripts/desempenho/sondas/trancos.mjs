// os trancos dirigindo: cada programa novo (linkProgram) → quem usa (objeto, pais, material) e o quadro longo junto
import { chromium } from "playwright"
import { semear, entrarDirigindo } from "../save.mjs"
const URL = `${process.env.BASE}/linha?mapa=disco&medir${process.env.Q ?? ""}`
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await semear(page)
await page.addInitScript(() => {
  const T = { links: [], longos: [], achados: [], t0: 0 }; window.__tr = T
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const o = C.prototype.linkProgram; C.prototype.linkProgram = function (p) { T.links.push(Math.round(performance.now())); return o.call(this, p) } }
  const vistos = new Set(); let nLinks = 0, ult = performance.now()
  const caminho = (o) => { const l = []; for (let x = o; x && l.length < 6; x = x.parent) l.push(x.name || x.type); return l.join(" < ") }
  const loop = (t) => {
    const dt = t - ult; ult = t
    if (dt > 50) T.longos.push([Math.round(t - T.t0), Math.round(dt), T.links.length - nLinks])
    const gl = window.__gl, cena = window.__cena
    if (gl && cena) {
      const progs = gl.info.programs ?? []
      if (!vistos.size) for (const p of progs) vistos.add(p)
      else if (T.links.length !== nLinks) {
        const novos = progs.filter((p) => !vistos.has(p)); novos.forEach((p) => vistos.add(p))
        for (const p of novos) {
          const quem = []
          cena.traverse((o) => { for (const m of [o.material].flat()) if (m && gl.properties.get(m)?.currentProgram === p) quem.push(`${caminho(o)} ${o.name ? "nome=" + o.name + " " : ""}${o.isInstancedMesh ? "inst×" + o.count + " " : ""}vért=${o.geometry?.attributes?.position?.count ?? "?"} caixa=${(() => { const g = o.geometry; if (!g) return "?"; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld); const c = b.getCenter(new o.position.constructor()), z = b.getSize(new o.position.constructor()); return `centro(${c.x.toFixed(0)},${c.y.toFixed(0)},${c.z.toFixed(0)}) tam(${z.x.toFixed(1)}×${z.y.toFixed(1)}×${z.z.toFixed(1)})` })()} cor=${m.color ? "#" + m.color.getHexString() : "-"}${m.emissive ? " emiss=#" + m.emissive.getHexString() : ""}${m.roughness != null ? " rough=" + m.roughness : ""} [${m.type}${m.name ? " " + m.name : ""}${m.map ? " map" : ""}${m.vertexColors ? " vcor" : ""}${m.transparent ? " transp" : ""} ${o.visible ? "" : "INVISÍVEL"}${o.layers.mask === 0 ? " ESCONDIDO(camadas 0)" : ""}]`) })
          T.achados.push({ t: Math.round(t - T.t0), dt: Math.round(dt), nome: p.name, chave: p.cacheKey, cam: window.__cam ? [window.__cam.position.x, window.__cam.position.y, window.__cam.position.z].map((v) => Math.round(v)).join(",") : "?", quem: [...new Set(quem)].slice(0, 6) })
        }
      }
    }
    nLinks = T.links.length
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
})
page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 200)))
await page.goto(URL)
await page.locator(".l-btn-entrar").click({ timeout: 20_000, force: true }).catch(() => console.log("(sem botão)"))
await entrarDirigindo(page, 12_000)
await page.keyboard.down("ArrowUp")
await page.waitForTimeout(3000)
await page.evaluate(() => { const T = window.__tr; T.t0 = performance.now(); T.longos = []; T.achados = [] })
await page.waitForTimeout(+(process.env.DUR ?? 30_000))
const r = await page.evaluate(() => window.__tr)
console.log("quadros > 50 ms (t, ms, programas linkados no quadro):", JSON.stringify(r.longos.filter((x) => x[1] > 100)))
for (const a of r.achados) console.log(`\n${a.t} ms (quadro de ${a.dt} ms) programa ${a.nome} (câmera em ${a.cam})\n  chave: ${a.chave}\n  ` + (a.quem.join("\n  ") || "(nenhum objeto na cena usa: material de fora da cena, ex. lente/pós)"))
await b.close()
