import { abrir, entrar, urlDe } from "./desempenho/retrato/comum.mjs"
const tag = process.argv[2]
const F = { ox: 1140, oz: 806, ca: -0.7371541402007415, sa: -0.6757246285173462, y0: -11.32566142612033 }
const { browser, page } = await abrir({ dpr: 1 })
await entrar(page, urlDe()); await page.keyboard.up("ArrowUp"); await page.waitForTimeout(1500)
await page.evaluate((F) => {
  const j = window.__jogo, em = (x, z) => [F.ox + x * F.ca + z * F.sa, F.oz - x * F.sa + z * F.ca], h = (u) => 14 + 66 * Math.pow(u, 1.25)
  const [wx, wz] = em(70, 8); j.voo = true; j.ar = true; j.propulsou = true; j.tAr = 0; j.vy = 0; j.vx = 0; j.wx = wx; j.wz = wz; j.y = F.y0 + h((70 + 95) / 190) + 1; j.rumo = Math.atan2(-F.ca, F.sa); j.v = 5
}, F)
for (const t of [1000, 2000, 3000, 4000]) {
  await page.waitForTimeout(1000)
  console.log(tag, t, JSON.stringify(await page.evaluate(() => {
    const cam = window.__cam, j = window.__jogo, cena = window.__cena
    const V = cam.position.clone().set(j.wx, j.y + 1, j.wz).project(cam)
    const dir = cam.getWorldDirection(cam.position.clone())
    // a malha visível da Kombi mais perto do ponto do jogo
    let k = null, best = 1e9; const P = cam.position.clone()
    cena.traverse((o) => { if (o.isMesh && o.geometry?.attributes?.position?.count > 3000) { let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return; o.getWorldPosition(P); const d = Math.hypot(P.x - j.wx, P.y - j.y, P.z - j.wz); if (d < best) { best = d; k = { nome: o.name || o.parent?.name, d: +d.toFixed(2), y: +P.y.toFixed(2) } } } })
    return { ndc: [+V.x.toFixed(2), +V.y.toFixed(2), +V.z.toFixed(3)], camY: +cam.position.y.toFixed(2), kY: +j.y.toFixed(2), olharY: +dir.y.toFixed(2), fov: cam.fov, malhaKombi: k, ar: j.ar }
  })))
}
const url = await page.evaluate(() => { const gl = window.__gl; gl.setRenderTarget(null); gl.render(window.__cena, window.__cam); return gl.domElement.toDataURL("image/png") })
const fs = await import("node:fs"); fs.writeFileSync(`/tmp/provav/camcru-${tag}.png`, Buffer.from(url.split(",")[1], "base64"))
await page.screenshot({ path: `/tmp/provav/camtela-${tag}.png` })
await browser.close()
