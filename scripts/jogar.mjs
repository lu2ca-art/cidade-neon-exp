// J1: jogar em outra ordem a partir de ?parte=carreira.feira: Rollercoaster (nizzy) 1º, depois Ella e Tony.
// Pega pela feira de verdade (o botão "ir atrás"), entra pela fala ("começar ▸") e joga as peças que dá
// pela tela; as que são jogos longos ou cenas 3D terminam pelo gancho de teste (__cnMissao), como nos testes.
import { chromium } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
const BASE = process.env.BASE ?? "http://localhost:3211"
const pasta = process.argv[2] ?? ".jogar/jogo"
const ordem = (process.argv[3] ?? "nizzy,ella,tony").split(",").filter(Boolean)
mkdirSync(pasta, { recursive: true })
const log = []; const L = (...a) => { const s = `[${((Date.now() - t0) / 1000).toFixed(0)}s] ` + a.join(" "); log.push(s); console.log(s) }
const t0 = Date.now()
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 } })
const erros = []; page.on("pageerror", (e) => erros.push("pageerror: " + e.message))
page.on("console", (m) => { if (m.type() === "error" && !/_vercel|data:audio|404 \(Not Found\)/.test(m.text())) erros.push("console: " + m.text().slice(0, 300)) })
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
const save = () => page.evaluate(() => JSON.parse(localStorage.getItem(sessionStorage.getItem("cn-modo-teste") === "1" ? "cn-linha-222-teste" : "cn-linha-222") ?? "null"))
let n = 0; const foto = async (nome) => { n++; await page.screenshot({ path: `${pasta}/${String(n).padStart(2, "0")}-${nome}.png`, timeout: 20_000 }).catch((e) => L("foto falhou", e.message)) }
const vis = (sel) => page.locator(sel).first().isVisible().catch(() => false)
const gancho = (f, a) => page.evaluate(([f, a]) => { const m = window.__cnMissao; if (!m) return "sem gancho"; return String(m[f](a)) }, [f, a])
const cidade = () => page.evaluate(() => ({ contador: document.querySelector(".l-carros-conta")?.textContent ?? null, aneis: document.querySelector(".l-aneis")?.getAttribute("aria-label") ?? null, bater: typeof window.__bater === "function" ? "existe" : "sem __bater" }))

await page.goto(`${BASE}/linha?mapa=disco&parte=${process.env.PARTE ?? "carreira.feira"}`)
await page.locator(".l-btn-entrar").click({ timeout: 90_000 })
await page.waitForTimeout(8000)
await foto("entrou")
L("cidade no começo:", JSON.stringify(await cidade()))

async function abrirFeira() {
  await page.locator(".l-holo-feira").click({ timeout: 10_000 })
  await page.waitForTimeout(1200)
  const nomes = await page.locator(".l-mc-mini").allInnerTexts()
  return nomes.map((x) => x.replace(/\s+/g, " ").trim())
}

for (const id of ordem) {
  const s0 = await save()
  const nomes = await abrirFeira()
  L(`feira (${nomes.length}):`, nomes.join(", "), "| badge", await page.locator(".l-holo-feira").innerText().catch(() => "?"))
  await foto(`feira-antes-${id}`)
  const quem = { nizzy: "ep. 8", ella: "ep. 7", tony: "ep. 5", quadra: "ep. 3", mubarak: "ep. 4", drew: "ep. 6", tuneis: "ep. 6", lu2ca: "ep. 9" }[id]
  const card = page.locator(".l-mc-mini", { hasText: quem }).first()
  if (!(await card.count())) { L("NÃO ACHEI", quem, "na feira"); await page.keyboard.press("Escape"); continue }
  await card.click(); await page.waitForTimeout(1000); await foto(`cartao-${id}`)
  L("cartão:", (await page.locator(".l-cartao, [class*=l-cartao]").first().innerText().catch(() => "?")).replace(/\s+/g, " ").slice(0, 300))
  await page.locator(".l-cartao-ir").click({ timeout: 5000 }).catch((e) => L("sem botão liberar", e.message.slice(0, 80)))
  await page.waitForTimeout(1000)
  if (await vis(".l-mc")) await page.locator(".l-mc-x").click().catch(() => {})
  await page.waitForTimeout(2000)
  L("pegou", id, "missao no save:", (await save()).disco.missao)
  await foto(`pegou-${id}`)
  // o loop: chegar, começar, jogar a peça, até a missão entrar nas feitas
  let feito = false; const casaFotos = new Set()
  for (let i = 0; i < 40 && !feito; i++) {
    const s = await save(); const d = s.disco
    if ((d.feitas13 ?? []).includes(id)) { feito = true; break }
    const passos = (d.passos13 ?? []).filter((p) => p.startsWith(id + ":"))
    if (await vis(".l-intro-missao")) {
      const txt = (await page.locator(".l-intro-missao").innerText()).replace(/\s+/g, " ").slice(0, 400)
      L("fala:", txt); await foto(`fala-${id}-${i}`)
      const bt = page.locator(".l-intro-missao button").last()
      await bt.dispatchEvent("click").catch(() => {}); await page.waitForTimeout(2000); continue
    }
    // dentro da casa da Ella: o filme (toca pra passar), as escolhas, os gestos 3D (__gesto, como no teste da galeria), a legenda
    if (await vis(".l-interior")) {
      if (!casaFotos.has("entrada")) { casaFotos.add("entrada"); await foto(`casa-${id}-entrada`) }
      for (let j = 0; j < 200; j++) {
        if (((await save()).disco.feitas13 ?? []).includes(id) || !(await vis(".l-interior"))) break
        if (await vis(".l-filme")) { if (!casaFotos.has("filme")) { casaFotos.add("filme"); await foto(`casa-${id}-filme`) } await page.locator(".l-filme").click().catch(() => {}); await page.waitForTimeout(150); continue }
        if (await vis(".l-cena-escolhas button")) { await foto(`casa-${id}-escolha`); await page.locator(".l-cena-escolhas button").nth(2).click().catch(() => {}); continue }
        if (await vis(".l-dica3d small")) { const t = (await page.locator(".l-dica3d small").textContent()) ?? ""; const q = /pinta/.test(t) ? "pintar" : "quadros"; if (!casaFotos.has(q)) { casaFotos.add(q); await foto(`casa-${id}-${q}`) } await page.evaluate(() => window.__gesto?.()); await page.waitForTimeout(q === "pintar" ? 2400 : 400); continue }
        if (await vis(".l-cena-legenda, .l-cena-nucleo")) { await page.locator(".l-cena").click({ position: { x: 40, y: 200 } }).catch(() => {}); await page.waitForTimeout(120); continue }
        await page.waitForTimeout(300)
      }
      L("casa: saiu do laço; gestos", [...casaFotos].join(","), "passos", ((await save()).disco.passos13 ?? []).join(",")); await foto(`casa-${id}-fim`); continue
    }
    // a barganha no 3D da feira (Tony): termina pelo gancho
    if (await vis(".fa-raiz")) { await foto(`barganha-${id}`); L("barganha na tela → fimPeca:", await gancho("fimPeca")); await page.waitForTimeout(3000); continue }
    // o B4TIDA na janela do Alohan: toca, mexe numa faixa, entrega (como no teste da quadra)
    if (await vis(".l-batida-missao")) {
      const est = page.frameLocator("iframe[title=B4TIDA]")
      await est.locator(".es-faixa").first().waitFor({ timeout: 30_000 }).catch(() => {})
      await est.locator(".es-play").click().catch(() => {}); await page.waitForTimeout(800)
      await est.locator(".es-ms").first().click().catch(() => {}); await page.waitForTimeout(800)
      await foto(`batida-${id}`)
      await page.locator(".l-batida-missao [data-entregar]").click({ timeout: 10_000 }).catch((e) => L("entregar falhou", e.message.slice(0, 80)))
      await page.locator(".l-batida-missao").waitFor({ state: "detached", timeout: 45_000 }).catch(() => {})
      L("batida entregue"); continue
    }
    const esp = page.getByRole("dialog", { name: "o ginásio: o esporte" })
    if (await esp.isVisible().catch(() => false)) { await foto(`esporte-${id}`); await esp.getByRole("button", { name: /basquete/ }).click().catch(() => {}); await page.waitForTimeout(3000); L("escolheu basquete"); continue }
    if (await vis(".gi-fim")) { await foto(`basquete-fim-${id}`); await page.locator(".gi-btn").click().catch(() => {}); L("basquete: continuar"); await page.waitForTimeout(3000); continue }
    if (await vis(".gi-jogo")) {
      await foto(`basquete-${id}`)
      const cx = await page.locator(".gi-jogo").boundingBox(); const x = cx.x + cx.width / 2, y0 = cx.y + cx.height * 0.85
      for (let t = 0; t < 12 && (await vis(".gi-jogo")) && !(await vis(".gi-fim")); t++) {
        await page.mouse.move(x, y0); await page.mouse.down(); await page.mouse.move(x, y0 - cx.height * 0.45 * 0.64, { steps: 6 }); await page.waitForTimeout(500); await page.mouse.up(); await page.waitForTimeout(2500)
      }
      L("basquete placar:", await page.locator(".gi-placar b").innerText().catch(() => "?"))
      await page.locator(".gi-fim").waitFor({ timeout: 60_000 }).catch(() => {}); continue
    }
    // peças jogadas pela tela
    if (await vis(".l-peca.is-clipe")) {
      for (const k of ["2", "3", "1", "2", "3", "1", "2", "3"]) { await page.keyboard.press(k); await page.waitForTimeout(300) }
      await foto(`clipe-${id}`); await page.locator(".l-peca.is-clipe .is-seguir").first().click().catch(() => {}); await page.waitForTimeout(2500); L("clipe filmado"); continue
    }
    if (await vis(".l-peca.is-cozinhar")) {
      const cz = page.locator(".l-peca.is-cozinhar"); for (const k of ["1", "2", "3"]) await page.keyboard.press(k); await page.keyboard.press("Enter")
      for (const ms of [2200, 4000, 6000]) { await page.keyboard.down("Space"); await page.waitForTimeout(ms); await page.keyboard.up("Space"); if (await cz.locator(".l-cozinhar-prato").isVisible({ timeout: 4000 }).catch(() => false)) break }
      await foto(`cozinhar-${id}`); await cz.locator(".is-seguir").first().click().catch(() => {}); await page.waitForTimeout(2500); L("cozinhou"); continue
    }
    if (await vis(".l-peca, .l-prova-missao, .l-pingpong, .l-batida-missao, [class*=l-esporte], [class*=l-basquete], [class*=l-batida]")) {
      const cls = await page.locator(".l-peca, .l-prova-missao, .l-pingpong, .l-batida-missao, [class*=l-esporte], [class*=l-basquete], [class*=l-batida]").first().getAttribute("class")
      await foto(`peca-${id}-${i}`); L("peça na tela:", cls, "→ gancho fimPeca:", await gancho("fimPeca")); await page.waitForTimeout(3000); continue
    }
    // a peça de rua da Rollercoaster: andar de metrô (o evento "montanha")
    if (id === "nizzy" && passos.includes("nizzy:arte") && !passos.includes("nizzy:jogo")) { L("evento montanha:", await gancho("evento", "montanha")); await page.waitForTimeout(3000); continue }
    const onde = await page.evaluate(() => JSON.stringify(window.__cnOnde ?? null))
    // dentro de casa (Ella) ou numa cena: termina a peça aberta
    if (/"cena":true/.test(onde) || /"tela":"(?!corrida)/.test(onde)) { await foto(`cena-${id}-${i}`); L("cena/tela", onde, "→ fimPeca:", await gancho("fimPeca")); await page.waitForTimeout(3000); continue }
    L(`passo ${i}: passos=${passos.join(",") || "-"} onde=${onde} → chegou:`, await gancho("chegou")); await page.waitForTimeout(3500)
    if (i % 5 === 4) await foto(`espera-${id}-${i}`)
  }
  const s1 = await save()
  L(`${id}: ${feito ? "FEITA" : "NÃO TERMINOU"} | feitas13=${(s1.disco.feitas13 ?? []).join(",")} | portas=${(s1.disco.portas ?? []).join(",")}`)
  // fecha o que sobrou na tela
  for (let k = 0; k < 4; k++) { if (await vis(".l-intro-missao")) await page.locator(".l-intro-missao button").last().dispatchEvent("click").catch(() => {}); await page.keyboard.press("Escape"); await page.waitForTimeout(800) }
  await page.waitForTimeout(5000)
  L(`cidade depois de ${id}:`, JSON.stringify(await cidade()))
  await foto(`depois-${id}`)
}
if (process.env.PERSEGUIR) {
  L("dirigindo até a perseguição (segura ↑ em blocos de 5 s, até 150 s)")
  await page.locator(".l-sair-kombi").first().waitFor({ timeout: 5000 }).catch(() => {})
  for (let i = 0; i < 30; i++) {
    const f = (await save()).disco.perseguicao?.fase
    if (f) { L("perseguição:", f, "aos", i * 5, "s"); break }
    await page.keyboard.down("ArrowUp"); await page.waitForTimeout(5000); await page.keyboard.up("ArrowUp")
    if (i % 6 === 5) await foto(`dirigindo-${i}`)
  }
  await page.waitForTimeout(3000); await foto("perseguicao")
  L("perseguição no save:", JSON.stringify((await save()).disco.perseguicao ?? null))
}
const nomes = await abrirFeira().catch(() => [])
L(`feira no fim (${nomes.length}):`, nomes.join(", ")); await foto("feira-fim")
L("disco no fim:", JSON.stringify((await save()).disco))
L("erros:", JSON.stringify(erros))
writeFileSync(`${pasta}/log.txt`, log.join("\n"))
await b.close()
