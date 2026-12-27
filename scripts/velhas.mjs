// acha objetos com matrixWorld velha (≠ pai.matrixWorld × matrix) depois do render
import { chromium } from "playwright"
import { pula } from "./desempenho/save.mjs"
const base = process.argv[2], tag = process.argv[3], partes = process.argv.slice(4)
for (const parte of partes) {
  const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] })
  const p = await b.newPage({ viewport: { width: 1024, height: 640 } })
  await p.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await p.addInitScript(() => localStorage.setItem("cn-linha-222", JSON.stringify({ versao: 2, nome: "Medir", hora: 21, disco: { fase: "livre", holo: true } })))
  await p.goto(`${base}/linha?mapa=disco&medir${parte === "livre" ? "" : "&parte=" + parte}`)
  await p.locator(".l-btn-entrar").click({ timeout: 30_000, force: true }).catch(() => {})
  await p.waitForTimeout(8000); await pula(p, 60)
  if (parte === "livre") { await p.getByText(/dar\s*partida/i).first().click({ force: true, timeout: 5000 }).catch(() => {}); await p.keyboard.down("ArrowUp"); await p.waitForTimeout(8000) }
  await p.waitForTimeout(5000)
  const r = await p.evaluate(async () => {
    const cena = window.__cena
    const M = new window.__cam.matrixWorld.constructor()
    const achar = () => {
      const l = new Map()
      cena.traverse((o) => {
        if (!o.parent || !(o.isMesh || o.isGroup || o.isObject3D)) return
        const loc = o.matrixAutoUpdate ? M.compose(o.position, o.quaternion, o.scale) : M.copy(o.matrix)
        const esp = M.clone().premultiply(o.parent.matrixWorld).elements, tem = o.matrixWorld.elements
        const d = Math.hypot(esp[12] - tem[12], esp[13] - tem[13], esp[14] - tem[14])
        let d2 = 0
        if (!o.matrixAutoUpdate) { const c = M.clone().compose(o.position, o.quaternion, o.scale).elements, m = o.matrix.elements; d2 = Math.hypot(c[12] - m[12], c[13] - m[13], c[14] - m[14]) }
        if (d > 0.5 || d2 > 0.5) {
          let vis = true, cad = []; for (let q = o; q; q = q.parent) { if (!q.visible) vis = false; if (cad.length < 4) cad.push((q.name || q.type) + (q.matrixAutoUpdate ? "" : "*")) }
          if (vis) l.set(o, { d: +d.toFixed(1), d2: +d2.toFixed(1), cad: cad.join(" < "), tris: o.geometry ? Math.round((o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3) : 0 })
        }
      })
      return l
    }
    const a = achar()
    await new Promise((r) => setTimeout(r, 1500))
    const b = achar()
    // só os que continuam errados (não é transitório)
    const fica = [...a.keys()].filter((o) => b.has(o)).map((o) => b.get(o))
    // não conta os filhos de quem já está errado (o mesmo erro)
    return { n: fica.length, lista: fica.sort((x, y) => y.tris - x.tris).slice(0, 15) }
  })
  console.log(tag, parte, JSON.stringify(r))
  await b.close()
}
