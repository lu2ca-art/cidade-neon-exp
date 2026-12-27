// abre uma parte e mostra o que tem na tela (exploração)
import { chromium } from "@playwright/test"
const BASE = process.env.BASE ?? "http://localhost:3211"
const parte = process.argv[2] ?? "carreira.feira"
const pasta = process.argv[3] ?? ".jogar/olhar"
import { mkdirSync } from "node:fs"; mkdirSync(pasta, { recursive: true })
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 } })
const erros = []; page.on("pageerror", (e) => erros.push(e.message)); page.on("console", (m) => m.type() === "error" && erros.push("console: " + m.text()))
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await page.goto(`${BASE}/linha?mapa=disco&parte=${parte}`)
await page.locator(".l-btn-entrar").click({ timeout: 90_000 })
await page.waitForTimeout(8000)
await page.screenshot({ path: `${pasta}/1.png` })
console.log(await page.evaluate(() => document.body.innerText.slice(0, 3000)))
console.log("save:", JSON.stringify(await page.evaluate(() => JSON.parse(localStorage.getItem("cn-linha-222-teste") ?? "null")?.disco)))
console.log("erros:", erros)
await b.close()
