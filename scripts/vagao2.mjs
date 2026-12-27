import { chromium } from "playwright"
import { pula } from "./desempenho/save.mjs"
const base = process.argv[2], tag = process.argv[3]
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] })
const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
await p.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await p.addInitScript(() => localStorage.setItem("cn-linha-222", JSON.stringify({ versao: 2, nome: "Medir", hora: 21, disco: { fase: "livre", holo: true } })))
await p.goto(`${base}/linha?mapa=disco&medir&parte=metro`)
await p.locator(".l-btn-entrar").click({ timeout: 30_000, force: true }).catch(() => {})
await p.waitForTimeout(8000); await pula(p, 60); await p.waitForTimeout(6000)
const r = await p.evaluate(async () => {
  const cena = window.__cena, out = []
  const vistos = new Set()
  cena.traverse((o) => { if (o.isInstancedMesh && o.count <= 5 && o.frustumCulled === false) { const ob = o.onBeforeRender; o.onBeforeRender = function (...a) { vistos.add(o); return ob.apply(this, a) } } })
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  cena.traverse((o) => {
    if (o.isInstancedMesh && o.count <= 5 && o.frustumCulled === false) {
      let vis = true, cadeia = []; for (let q = o; q; q = q.parent) { if (!q.visible) vis = false; cadeia.push(`${q.type}${q.name ? ":" + q.name : ""}${q.matrixAutoUpdate ? "" : "(fixo)"}`) }
      const e = o.matrixWorld.elements
      out.push({ count: o.count, vert: o.geometry.attributes.position.count, mat: o.material.type, visivelCadeia: vis, desenhado: vistos.has(o), mundo: [e[12], e[13], e[14]].map(Math.round), pai: cadeia.slice(1, 4).join(" < "), paiMundo: (() => { const m = o.parent.matrixWorld.elements; return [m[12], m[13], m[14]].map(Math.round) })(), paiMatrix: (() => { const m = o.parent.matrix.elements; return [m[12], m[13], m[14]].map(Math.round) })() })
    }
  })
  const cam = window.__cam.position
  return { cam: [cam.x, cam.y, cam.z].map(Math.round), malhas: out }
})
console.log(tag, JSON.stringify(r, null, 0))
await b.close()
