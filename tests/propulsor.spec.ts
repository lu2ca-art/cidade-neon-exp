import { expect, test, type Page } from "@playwright/test"

// (27/12) O PROPULSOR NO TECLADO. A seta pra cima é o acelerador e, no ar, o mergulho (24/12).
// Quem decolava acelerando mergulhava junto e não saía da pista. A seta que já vinha apertada
// segue sendo o acelerador; soltou e apertou de novo no ar, mergulha.
if (!process.env.CI) test.use({ launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } })

type J = { via: number; u: number; x: number; v: number; vx: number; y: number; vy?: number; voo?: boolean; ar?: boolean; encaixar?: boolean; energia: number; wx?: number; arPitch?: number }
const le = (page: Page) => page.evaluate(() => { const j = (window as unknown as { __jogo: J }).__jogo; return { y: j.y, voo: !!j.voo, bico: j.arPitch ?? 0 } })

test("acelerando, o propulsor tira a Kombi da pista; a seta apertada de novo mergulha", async ({ page }) => {
  test.setTimeout(180_000)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem("cidade-neon-analytics-consent", "essential")
    localStorage.setItem("cn-linha-222", JSON.stringify({ versao: 2, disco: { fase: "livre", holo: true } }))
  })
  await page.goto("/linha?mapa=disco&medir")
  await page.locator(".l-btn-entrar").click({ timeout: 60_000 })
  await page.waitForFunction(() => !!(window as unknown as { __jogo?: J }).__jogo, null, { timeout: 60_000 })
  await page.waitForTimeout(4000)
  // na pista, andando, com a energia cheia
  await page.evaluate(() => { const j = (window as unknown as { __jogo: J }).__jogo; Object.assign(j, { u: 300, x: 0, v: 30, vx: 0, voo: false, ar: false, encaixar: true, energia: 1, wx: undefined }) })
  await page.waitForTimeout(700)
  await page.evaluate(() => { (window as unknown as { __jogo: J }).__jogo.encaixar = false })
  await page.keyboard.down("ArrowUp")
  await page.waitForTimeout(800)
  const y0 = (await le(page)).y
  await page.keyboard.down("Space")
  await expect.poll(async () => { const e = await le(page); return e.voo && e.y - y0 > 10 }, { timeout: 20_000, message: "decolou acelerando" }).toBe(true)
  expect((await le(page)).bico).toBeGreaterThan(-0.05)
  await page.keyboard.up("ArrowUp")
  await page.waitForTimeout(200)
  await page.keyboard.down("ArrowUp")
  await expect.poll(async () => (await le(page)).bico, { timeout: 10_000, message: "mergulha" }).toBeLessThan(-0.15)
  await page.keyboard.up("ArrowUp"); await page.keyboard.up("Space")
  expect(erros).toEqual([])
})
