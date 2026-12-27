// J1 etapa 3: sem missão nenhuma (?parte=carreira.feira), chegar em cada lugar e entrar; e um palco com música que a ordem antiga não dava
import { chromium } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
const BASE = process.env.BASE ?? "http://localhost:3211", pasta = ".jogar/lugares"; mkdirSync(pasta, { recursive: true })
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const log = []; const L = (...a) => { const s = a.join(" "); log.push(s); console.log(s) }
async function abrir(extra = "") {
  const page = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const erros = []; page.on("pageerror", (e) => erros.push("pageerror: " + e.message)); page.on("console", (m) => { if (m.type() === "error" && !/_vercel|data:audio|404 \(Not Found\)/.test(m.text())) erros.push("console: " + m.text().slice(0, 200)) })
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto(`${BASE}/linha?mapa=disco&parte=carreira.feira${extra}`)
  await page.locator(".l-btn-entrar").click({ timeout: 90_000 }); await page.waitForTimeout(8000)
  return { page, erros }
}
const TRANCA = /trancad|abre no|abre na|faça a missão|faca a missao|cadeado|ainda não/i
for (const id of ["ginasio", "quadra", "discos", "galeria", "batida", "brecho", "flores", "palco"]) {
  const { page, erros } = await abrir()
  await page.evaluate((id) => window.__cnChao?.(id), id); await page.waitForTimeout(2500)
  const bt = page.locator("[data-info=entrar-lugar]")
  const btTxt = (await bt.count()) ? (await bt.first().innerText()).replace(/\s+/g, " ") : "(sem botão: entrou sozinho?)"
  const cad = (await bt.count()) ? await bt.first().locator("svg, .l-cadeado, [class*=cadeado]").count() : 0
  if (await bt.count()) await bt.first().click().catch(() => {})
  await page.waitForTimeout(5000)
  await page.screenshot({ path: `${pasta}/${id}.png` })
  const txt = await page.evaluate(() => document.body.innerText)
  const janela = await page.evaluate(() => [...document.querySelectorAll(".l-janela-mundo iframe, iframe")].map((f) => f.getAttribute("src")).join(" "))
  const aviso = (txt.match(TRANCA) || [])[0]
  L(`${id}: botão "${btTxt}" cadeado=${cad} | iframe=${janela || "-"} | palavra de tranca na tela: ${aviso ?? "nenhuma"} | erros=${JSON.stringify(erros)}`)
  await page.close()
}
// o palco: o menu dos palcos (o app), no alto das torres, a Rollercoaster (ep. 8: na ordem antiga, a última antes da CHUVA)
{
  const { page, erros } = await abrir("&app=palcos")
  const palcos = page.locator(".l-palcos")
  if (!(await palcos.isVisible({ timeout: 20_000 }).catch(() => false))) {
    L("palcos: o app não abriu com &app=palcos; tentando pelo celular")
  }
  await page.screenshot({ path: `${pasta}/palcos-menu.png` })
  L("palcos fechados:", await page.locator(".l-palcos li.is-fechado").count())
  await page.locator(".l-palcos [data-palco=torres]").click({ timeout: 10_000 }).catch((e) => L("torres:", e.message.slice(0, 80)))
  await page.waitForTimeout(800)
  const faixas = await page.locator(".l-palcos-menu button[data-faixa]").evaluateAll((bs) => bs.map((b) => `${b.dataset.faixa}${b.disabled || b.closest(".is-fechado") ? "(fechada)" : ""}`))
  L("menu das torres:", faixas.join(", ")); await page.screenshot({ path: `${pasta}/palcos-torres.png` })
  await page.locator(".l-palcos-menu button[data-faixa=rollercoaster]").click({ timeout: 10_000 }).catch((e) => L("rollercoaster:", e.message.slice(0, 80)))
  const pre = await page.locator(".l-show.is-preludio").isVisible({ timeout: 30_000 }).catch(() => false)
  L("show começou (prelúdio):", pre)
  if (pre) {
    await page.mouse.click(200, 420)
    await page.locator(".l-show-banda button", { hasText: "só ver" }).click({ timeout: 15_000 }).catch(() => {})
    await page.locator(".l-show-carrega").waitFor({ state: "hidden", timeout: 60_000 }).catch(() => {})
    for (let i = 0; i < 12; i++) { await page.keyboard.down(i % 2 ? "ArrowDown" : "ArrowUp"); await page.waitForTimeout(400); await page.keyboard.up(i % 2 ? "ArrowDown" : "ArrowUp"); await page.waitForTimeout(600) }
    await page.screenshot({ path: `${pasta}/palco-cantando.png` })
    const fim = await page.locator(".l-show-fim").isVisible({ timeout: 40_000 }).catch(() => false)
    await page.screenshot({ path: `${pasta}/palco-fim.png` })
    if (fim) await page.locator(".l-show-fim button:not(.l-show-denovo)").click().catch(() => {})
    await page.waitForTimeout(4000)
    const d = await page.evaluate(() => JSON.parse(localStorage.getItem("cn-linha-222-teste") ?? "null")?.disco)
    L("fim do show:", fim, "| estrelas torres:rollercoaster =", d?.palcos?.["torres:rollercoaster"] ?? 0)
  }
  L("erros palco:", JSON.stringify(erros)); await page.close()
}
writeFileSync(`${pasta}/log.txt`, log.join("\n")); await b.close()
