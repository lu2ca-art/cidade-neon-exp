// prova da otimização (27/12), item 6: a CopenHill dirigindo de verdade.
// Põe a Kombi no ar em cima do alto da pista, deixa pousar e desce (devagar e rápido),
// gravando y, vy, ar e a inclinação do corpo da Kombi; depois bate na lateral.
// uso: BASE=... node copenhill.mjs pasta lado
import fs from "node:fs"
import { abrir, entrar, urlDe } from "./comum.mjs"

const pasta = process.argv[2] ?? ".", lado = process.argv[3] ?? "x"
const F = { ox: 1140, oz: 806, ca: -0.7371541402007415, sa: -0.6757246285173462, y0: -11.32566142612033 }
const res = {}
for (const modo of (process.env.MODOS ?? "devagar,rapido,lateral").split(",")) {
  const { browser, page } = await abrir({ dpr: 1 })
  await entrar(page, urlDe())
  await page.keyboard.up("ArrowUp")
  await page.waitForTimeout(1500)
  const r = await page.evaluate(async ([F, modo]) => {
    const j = window.__jogo
    const em = (x, z) => [F.ox + x * F.ca + z * F.sa, F.oz - x * F.sa + z * F.ca]
    const h = (u) => 14 + 66 * Math.pow(u, 1.25)
    const desenho = (x) => { const q = ((x + 95) / 190) * 20, i = Math.min(19, Math.max(0, Math.floor(q))); return F.y0 + h(i / 20) + (h((i + 1) / 20) - h(i / 20)) * (q - i) }
    const local = (wx, wz) => { const dx = wx - F.ox, dz = wz - F.oz; return [dx * F.ca - dz * F.sa, dx * F.sa + dz * F.ca] }
    let x0 = 85, z0 = 8, rumo = Math.atan2(-F.ca, F.sa), alt = 3
    if (modo === "lateral") { x0 = 0; z0 = 75; rumo = Math.atan2(-F.sa, -F.ca); alt = 1 }
    const [wx, wz] = em(x0, z0)
    j.voo = true; j.ar = true; j.propulsou = true; j.tAr = 0; j.vy = 0; j.vx = 0
    j.wx = wx; j.wz = wz; j.y = (modo === "lateral" ? F.y0 : desenho(x0)) + alt; j.rumo = rumo; j.v = modo === "rapido" ? 25 : modo === "lateral" ? 18 : 6
    const amostras = []
    const t0 = performance.now()
    await new Promise((ok) => {
      const f = () => {
        const [lx, lz] = local(j.wx, j.wz)
        // a inclinação do corpo da Kombi: o "up" do grupo que segue o jogo (procura o maior grupo com a Kombi)
        amostras.push({ t: Math.round(performance.now() - t0), lx: +lx.toFixed(2), lz: +lz.toFixed(2), y: +j.y.toFixed(3), alvo: +desenho(lx).toFixed(3), vy: +(j.vy ?? 0).toFixed(2), ar: !!j.ar, v: +j.v.toFixed(1) })
        if (performance.now() - t0 < 9000) requestAnimationFrame(f); else ok()
      }
      requestAnimationFrame(f)
    })
    return amostras
  }, [F, modo])
  // segura o acelerador no devagar/rápido durante a descida? (o j.v inicial já empurra; ArrowUp só no rápido)
  await page.screenshot({ path: `${pasta}/copenhill-${modo}-${lado}.png` }).catch(() => {})
  console.log(modo, "cam/kombi", JSON.stringify(await page.evaluate(() => { const c = window.__cam.position, j = window.__jogo; return { cam: [c.x, c.y, c.z].map((v) => +v.toFixed(1)), kombi: [j.wx, j.y, j.wz].map((v) => +v.toFixed(1)), rumo: +j.rumo.toFixed(2), travas: window.__travas?.() } })))
  // resumo: depois do 1º pouso, quantas vezes sai do chão (quique), o maior |y - pista| em cima dela
  const pouso = r.findIndex((a) => !a.ar)
  const depois = pouso < 0 ? [] : r.slice(pouso)
  let trocas = 0; for (let i = 1; i < depois.length; i++) if (depois[i].ar !== depois[i - 1].ar) trocas++
  const naPista = depois.filter((a) => Math.abs(a.lx) < 94 && Math.abs(a.lz) < 25)
  const desvio = naPista.length ? Math.max(...naPista.map((a) => Math.abs(a.y - a.alvo))) : null
  const subidas = naPista.filter((a, i) => i && a.y > naPista[i - 1].y + 0.05 && a.lx < naPista[i - 1].lx).length
  res[modo] = { pouso: pouso < 0 ? null : r[pouso].t, amostras: r.length, trocasArChao: trocas, naPista: naPista.length, maiorDesvioDaPista: desvio && +desvio.toFixed(3), subidasDescendo: subidas, inicio: r[0], fim: r.at(-1), minLz: Math.min(...r.map((a) => Math.abs(a.lz))) }
  fs.writeFileSync(`${pasta}/copenhill-${modo}-${lado}.json`, JSON.stringify(r))
  console.log(modo, JSON.stringify(res[modo]))
  await browser.close()
}
fs.writeFileSync(`${pasta}/copenhill-${lado}.json`, JSON.stringify(res, null, 1))
