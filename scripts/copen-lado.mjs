import fs from "node:fs"
import { abrir, entrar, urlDe } from "./desempenho/retrato/comum.mjs"
const tag = process.argv[2], out = ".prova/copen3"; fs.mkdirSync(out, { recursive: true })
const F = { ox: 1140, oz: 806, ca: -0.7371541402007415, sa: -0.6757246285173462, y0: -11.32566142612033 }
const { browser, page } = await abrir({ dpr: 1 })
await entrar(page, urlDe()); await page.keyboard.up("ArrowUp"); await page.waitForTimeout(1500)
await page.evaluate((F) => {
  const j = window.__jogo, em = (x, z) => [F.ox + x * F.ca + z * F.sa, F.oz - x * F.sa + z * F.ca], h = (u) => 14 + 66 * Math.pow(u, 1.25)
  const [wx, wz] = em(70, 8); j.voo = true; j.ar = true; j.propulsou = true; j.tAr = 0; j.vy = 0; j.vx = 0; j.wx = wx; j.wz = wz; j.y = F.y0 + h((70 + 95) / 190) + 1; j.rumo = Math.atan2(-F.ca, F.sa); j.v = 5
}, F)
for (const t of [1500, 3000]) {
  await page.waitForTimeout(t === 1500 ? 1500 : 1500)
  await page.screenshot({ path: `${out}/tela-${t}-${tag}.png` })
  const url = await page.evaluate((F) => {
    const gl = window.__gl, cena = window.__cena, cam0 = window.__cam, j = window.__jogo
    const cam = cam0.clone(); cam.fov = 40; cam.aspect = 1280 / 800; cam.updateProjectionMatrix()
    // de lado: perpendicular ao rumo, 18 m
    const sx = Math.sin(j.rumo), sz = Math.cos(j.rumo)
    cam.position.set(j.wx + sz * 18, j.y + 3, j.wz - sx * 18); cam.lookAt(j.wx, j.y + 1, j.wz); cam.updateMatrixWorld()
    gl.setRenderTarget(null); gl.render(cena, cam)
    return gl.domElement.toDataURL("image/png")
  }, F)
  fs.writeFileSync(`${out}/lado-${t}-${tag}.png`, Buffer.from(url.split(",")[1], "base64"))
}
console.log(tag, JSON.stringify(await page.evaluate(() => { const j = window.__jogo; return { y: j.y, ar: j.ar, v: j.v } })))
await browser.close()
