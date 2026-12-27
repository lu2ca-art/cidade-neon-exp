import { chromium } from "playwright"
import fs from "node:fs"
import { pula } from "./desempenho/save.mjs"
const base = process.argv[2], tag = process.argv[3]
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] })
const p = await b.newPage({ viewport: { width: 1024, height: 640 } })
await p.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await p.addInitScript(() => localStorage.setItem("cn-linha-222", JSON.stringify({ versao: 2, nome: "Medir", hora: 12, disco: { fase: "livre", holo: true } })))
await p.goto(`${base}/linha?mapa=disco&medir`)
await p.locator(".l-btn-entrar").click({ timeout: 30_000, force: true }).catch(() => {})
await p.waitForTimeout(8000); await pula(p, 60)
await p.getByText(/dar\s*partida/i).first().click({ force: true, timeout: 5000 }).catch(() => {})
await p.waitForTimeout(6000)
for (const lado of [1, -1]) {
  const url = await p.evaluate((lado) => {
    const gl = window.__gl, cena = window.__cena, cam0 = window.__cam
    // a Kombi: o grupo que tem as rodas (malhas com 4 cópias da mesma geometria de roda ou cilindros pretos)
    let alvo = null
    cena.traverse((o) => { if (!alvo && o.isMesh && o.material && (o.material.customProgramCacheKey?.() === "moto-pecas" || o.material.color?.getHexString?.() === "0a0a10")) { let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (vis) alvo = o } })
    if (!alvo) return null
    const P = new cam0.position.constructor(); alvo.parent.parent.getWorldPosition(P)
    const R = new cam0.position.constructor(1, 0, 0).transformDirection(alvo.parent.parent.parent.matrixWorld)
    const cam = cam0.clone(); cam.fov = 35; cam.aspect = 1024 / 640; cam.updateProjectionMatrix()
    cam.position.set(P.x + R.x * 3.2 * lado, P.y + 0.5, P.z + R.z * 3.2 * lado); cam.lookAt(P.x, P.y, P.z); cam.updateMatrixWorld()
    gl.setRenderTarget(null); gl.render(cena, cam)
    return gl.domElement.toDataURL("image/png")
  }, lado)
  if (!url) { console.log(tag, "sem roda achada"); continue }
  fs.writeFileSync(`.prova/olhar-fix/rodas-${lado > 0 ? "dir" : "esq"}-${tag}.png`, Buffer.from(url.split(",")[1], "base64"))
}
console.log(tag, "ok")
await b.close()
