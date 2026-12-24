import { expect, test } from "@playwright/test"
import { saveDoJogo } from "./saveDoJogo"

// (24/12, o dono) o metrô e o violão são easter egg: a estação abre desde o começo; sentado no
// trem, tocar o violão chama o guarda; a canção do violão toca na fuga e no fim ele SEMPRE fica no trem
test("?parte=metro.segredo: estação aberta no começo, tocar violão começa a fuga, a canção toca e o violão fica no trem", async ({ page }) => {
  test.setTimeout(180_000)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  page.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()) })
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto("/linha?mapa=disco&parte=metro.segredo")
  const entrar = page.locator(".l-btn-entrar")
  await expect(entrar).toBeVisible({ timeout: 60_000 })
  await entrar.click()
  const s0 = await saveDoJogo(page)
  expect(s0.violao).toBe(true)
  expect(s0.disco.feitas13).toEqual(["dbee"])
  // a estação: sem cadeado, já no começo
  // dirige (segura ↑) até chegar no anel da torre, onde fica a estação
  const estacao = page.getByRole("button", { name: /entrar no metrô/ }).first()
  await page.waitForTimeout(3000)
  await page.keyboard.down("ArrowUp")
  for (let i = 0; i < 400 && !(await estacao.isVisible().catch(() => false)); i++) {
    await page.waitForTimeout(100)
    if (i % 50 === 0) await page.screenshot({ path: `test-results/metro-segredo/0-dirigindo-${i}.png` })
  }
  await page.keyboard.up("ArrowUp")
  await estacao.click({ timeout: 5_000 })
  await expect(page.getByText(/o metrô · abre/)).toHaveCount(0)
  await page.screenshot({ path: "test-results/metro-segredo/1-estacao.png" })
  await expect(page.locator(".mt-raiz.is-sentado")).toBeVisible({ timeout: 30_000 })
  // toca o violão sentado
  await page.getByTestId("violao-botao").click()
  await page.getByTestId("violao-painel").locator("[aria-label^='nota']").first().dispatchEvent("pointerdown")
  // o guarda levanta: a fuga, com a canção do violão (o da D-Bee)
  await expect(page.locator(".mt-raiz.mt-fuga")).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId("metro-cancao")).toContainText("O Luar do Sertão", { timeout: 5_000 })
  await expect(page.getByTestId("violao-painel")).toBeHidden()
  await page.screenshot({ path: "test-results/metro-segredo/2-fuga.png" })
  // parado, o guarda arranca o violão (a canção para) e depois pega: o fim diz quanto tocou
  await expect(page.getByTestId("metro-tocou")).toBeVisible({ timeout: 90_000 })
  await expect(page.getByTestId("metro-tocou")).toContainText("O Luar do Sertão")
  await page.screenshot({ path: "test-results/metro-segredo/3-fim.png" })
  // o violão ficou no trem: sai do save; a loja passa a vender os violões
  await expect.poll(async () => (await saveDoJogo(page)).violao, { timeout: 10_000 }).toBe(false)
  const s1 = await saveDoJogo(page)
  expect(s1.disco.perdeuViolao).toBe(true)
  // não virou missão: nada novo feito
  expect(s1.disco.feitas13).toEqual(["dbee"])
  expect(erros).toEqual([])
  await page.getByTestId("metro-seguir").click()
  await page.waitForTimeout(3000)
  await page.screenshot({ path: "test-results/metro-segredo/4-seguir.png" })
  expect(erros).toEqual([])
  await expect(page.locator(".mt-raiz")).toHaveCount(0, { timeout: 15_000 })
})
