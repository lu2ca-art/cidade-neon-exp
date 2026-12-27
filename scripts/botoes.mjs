import { chromium } from "@playwright/test"
const BASE = process.env.BASE ?? "http://localhost:3211"
const parte = process.argv[2] ?? "carreira.feira"
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 } })
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await page.goto(`${BASE}/linha?mapa=disco&parte=${parte}`)
await page.locator(".l-btn-entrar").click({ timeout: 90_000 })
await page.waitForTimeout(8000)
console.log(await page.evaluate(() => [...document.querySelectorAll("button")].filter(b => b.offsetParent).map(b => `${b.className} | ${(b.getAttribute("aria-label")||"").slice(0,60)} | ${b.innerText.replace(/\s+/g," ").slice(0,40)}`).join("\n")))
await b.close()
