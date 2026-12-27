// prova da otimização (27/12), item 5: capturas antes/depois na mesma câmera e na mesma hora.
// Abre os dois builds AO MESMO TEMPO (dois Chromes), faz a mesma sequência nos dois e tira
// a captura no mesmo instante. A hora do jogo vem do save (21h) e anda igual nos dois.
// uso: node olhar.mjs pasta cena [cena...]
//   ANTES=http://localhost:3110 DEPOIS=http://localhost:3111
import fs from "node:fs"
import { chromium } from "playwright"
import { pula } from "../save.mjs"

const pasta = process.argv[2] ?? "olhar"
const cenas = process.argv.slice(3)
const LADOS = { antes: process.env.ANTES ?? "http://localhost:3110", depois: process.env.DEPOIS ?? "http://localhost:3111" }
fs.mkdirSync(pasta, { recursive: true })

async function abrirLado(base, { w = 1280, h = 800, novo = false } = {}) {
  const browser = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  const erros = []
  page.on("pageerror", (e) => erros.push("pageerror: " + e.message))
  page.on("console", (m) => { if (m.type() === "error") erros.push("console: " + m.text().slice(0, 200)) })
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  if (!novo) await page.addInitScript(() => localStorage.setItem("cn-linha-222", JSON.stringify({ versao: 2, nome: "Medir", hora: 21, disco: { fase: "livre", holo: true } })))
  return { browser, page, erros, base }
}

const url = (L, extra = "") => `${L.base}/linha?mapa=disco&medir${extra}`
async function entrar(L, extra, { dirigir = true } = {}) {
  await L.page.goto(url(L, extra))
  await L.page.locator(".l-btn-entrar").click({ timeout: 30_000, force: true }).catch(() => {})
  await L.page.waitForTimeout(8_000)
  await pula(L.page, 60)
  if (dirigir) {
    await L.page.getByText(/dar\s*partida/i).first().click({ force: true, timeout: 5_000 }).catch(() => {})
    await L.page.waitForTimeout(2_000)
    await pula(L.page, 100)
  }
}
const ir = (L, via, u, v = 0) => L.page.evaluate(([via, u, v]) => { const j = window.__jogo; j.voo = false; j.ar = false; j.via = via; j.u = u; j.x = 0; j.v = v; j.vx = 0; j.encaixar = true }, [via, u, v])
const foto = async (L, nome) => { await L.page.screenshot({ path: `${pasta}/${nome}.png` }).catch((e) => L.erros.push("foto: " + e.message)) }

// cada cena recebe um lado (L) e o nome do lado; os dois correm em paralelo
const CENAS = {
  // a cor da cidade e os lugares: teleporta, para e fotografa (mesmo via/u nos dois)
  async lugares(L, lado, extra = "") {
    await entrar(L, extra)
    const alvos = await L.page.evaluate(() => {
      const M = window.__M
      const l = ["lugar:bar", "lugar:casa-dbee", "lugar:topo", "lugar:casa-shows", "lugar:palco-swav", "parque", "lugar:oficina", "bomba:bomba-arena"].map((k) => ({ k, o: M.onde?.(k) })).filter((x) => x.o).map((x) => ({ k: x.k, via: x.o.via, u: Math.max(0, x.o.u - 45) }))
      const d = M.vias.map((v, i) => ({ i, d: Math.hypot(v.px[0], v.pz[0]) })).sort((a, b) => b.d - a.d)[0]
      l.push({ k: "deserto", via: d.i, u: 40 })
      return l
    })
    const filtro = []
    for (const a of alvos) {
      await ir(L, a.via, a.u, 0)
      await L.page.keyboard.up("ArrowUp")
      await L.page.waitForTimeout(4_000)
      filtro.push(`${a.k}: filter="${await L.page.evaluate(() => document.querySelector("canvas")?.style.filter ?? "?")}"`)
      await foto(L, `${a.k.replace(/[:]/g, "-")}${extra ? "-" + extra.replace(/[&=]/g, "") : ""}-${lado}`)
    }
    return filtro
  },
  async baixo(L, lado) { return CENAS.lugares(L, lado, "&qualidade=baixo") },
  // drift, faísca, pulo com turbo: dirige rápido e vira forte
  async drift(L, lado) {
    await entrar(L, "")
    const p = L.page
    await p.keyboard.down("ArrowUp"); await p.waitForTimeout(4000)
    await p.keyboard.down("ArrowLeft"); await p.waitForTimeout(900); await foto(L, `drift-1-${lado}`)
    await p.waitForTimeout(600); await foto(L, `drift-2-${lado}`); await p.keyboard.up("ArrowLeft")
    await p.keyboard.down("ArrowRight"); await p.waitForTimeout(1200); await foto(L, `drift-3-${lado}`); await p.keyboard.up("ArrowRight")
    return []
  },
  // troca de veículo: Kombi → patins (sair da kombi) → moto → Kombi, foto no 1º instante e 1 s depois
  async veiculos(L, lado) {
    await entrar(L, "")
    const p = L.page, log = []
    const clicar = async (re, nome) => {
      const b = p.locator("button").filter({ hasText: re }).first()
      if (!(await b.count())) { log.push(`sem botão ${re}`); return }
      await b.click({ force: true, timeout: 3000 }).catch((e) => log.push(`${nome}: ${e.message.slice(0, 80)}`))
      await p.waitForTimeout(120); await foto(L, `veic-${nome}-0-${lado}`)
      await p.waitForTimeout(1500); await foto(L, `veic-${nome}-1-${lado}`)
      log.push(`${nome}: botões agora: ${(await p.locator("button").allInnerTexts()).filter((t) => /kombi|moto|patins|sair|entrar/i.test(t)).join(" | ")}`)
    }
    await p.keyboard.up("ArrowUp"); await p.waitForTimeout(1500)
    await clicar(/sair da kombi/i, "patins")
    await clicar(/pegar a moto/i, "moto")
    await clicar(/voltar pra kombi|^\\s*kombi\\s*$/i, "kombi")
    await clicar(/^\s*moto\s*$/i, "moto2")
    await clicar(/kombi/i, "kombi2")
    return log
  },
}
// partes: entra pela ?parte= e fotografa em 3 tempos (mesmo instante nos dois)
const PARTE = (parte, { dirigir = false, tempos = [3000, 6000, 10000], novo = false } = {}) => async (L, lado) => {
  await entrar(L, `&parte=${parte}`, { dirigir: false })
  if (dirigir) await L.page.keyboard.down("ArrowUp")
  let t = 0
  for (const [i, ms] of tempos.entries()) { await L.page.waitForTimeout(ms - t); t = ms; await foto(L, `${parte}-${i}-${lado}`) }
  return []
}
for (const [p, o] of Object.entries({
  perseguicao: { dirigir: true }, hyperlapse: { dirigir: true }, chuva: {}, final: {}, rachas: { dirigir: true, tempos: [4000, 9000, 15000] },
  "subir.voo": {}, "mundo.depois.tuneis": { dirigir: true }, "show.bar": { tempos: [3000, 8000, 14000] }, "show.tuneis": { tempos: [3000, 8000, 14000] },
  loja: {}, casa: {}, "final.show": { tempos: [3000, 8000, 14000] }, "kombi.dentro": {}, torre: {}, "lago.seco": {}, "mundo.raztro": {}, metro: {}, "missao.tony": {},
})) CENAS[p] = PARTE(p, o)

const resumo = {}
for (const c of cenas) {
  const novo = c === "novo"
  const lados = await Promise.all(Object.entries(LADOS).map(async ([lado, base]) => ({ lado, L: await abrirLado(base, { novo }) })))
  const fn = !novo && !CENAS[c] ? PARTE(c) : novo ? async (L, lado) => { await entrar(L, "", { dirigir: false }); for (const i of [0, 1, 2]) { await L.page.waitForTimeout(4000); await foto(L, `novo-${i}-${lado}`) } return [] } : CENAS[c]
  const r = await Promise.all(lados.map(async ({ lado, L }) => {
    let log = []
    try { log = await fn(L, lado) } catch (e) { log = ["ERRO " + String(e).slice(0, 200)] }
    const out = { log, erros: L.erros.slice(0, 15) }
    await L.browser.close()
    return [lado, out]
  }))
  resumo[c] = Object.fromEntries(r)
  console.log(c, JSON.stringify(resumo[c]))
}
fs.writeFileSync(`${pasta}/olhar-${Date.now()}.json`, JSON.stringify(resumo, null, 1))
