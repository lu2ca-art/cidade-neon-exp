import { expect, test } from "@playwright/test"
import { CHECKPOINTS } from "../app/linha/trincheiras/corrida"
import { DRIFT } from "../app/linha/trincheiras/drift"

// T13: a corrida nas trincheiras. Escolhe cada veículo, larga, passa o 1º
// portão (o do RIO SECO A), sem erro. Os rivais andam. E uma volta inteira de
// patins: chega e guarda o recorde no aparelho.
// No Mac roda com a placa de vídeo (Metal); no GitHub, sem ela (swiftshader).
if (!process.env.CI) test.use({ launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } })

const consentimento = () => localStorage.setItem("cidade-neon-analytics-consent", "essential")
type Est = { fase: string; cp: number; tempo: number; kmh: number; lugar: number; rivais: { nome: string; d: number; fim: number | null }[]; resultado: { tempo: number; novo: boolean } | null }
const estado = (page: import("@playwright/test").Page) => page.evaluate(() => (window as unknown as { __estado: () => Est }).__estado())

for (const v of ["bmx", "patins", "skate"] as const) {
  test(`corrida de ${v}: escolhe, larga e passa o 1º portão`, async ({ page }) => {
    const erros: string[] = []
    page.on("pageerror", (e) => erros.push(e.message))
    await page.addInitScript(consentimento)
    const r = await page.goto("/teste/trincheiras?auto&corrida")
    expect(r?.status()).toBe(200)
    await expect(page.getByText("A CORRIDA DAS TRINCHEIRAS")).toBeVisible()
    await page.waitForFunction(() => "__estado" in window, null, { timeout: 60_000 })
    expect((await estado(page)).fase).toBe("escolha")
    await page.locator(`.tr-card[data-veiculo="${v}"]`).click()
    await expect(page.locator(".tr-escolha")).toHaveCount(0)
    expect(["contagem", "correndo"]).toContain((await estado(page)).fase)
    await page.waitForFunction(() => (window as unknown as { __estado: () => Est }).__estado().fase === "correndo", null, { timeout: 60_000 })
    await page.waitForFunction(() => (window as unknown as { __estado: () => Est }).__estado().cp >= 1, null, { timeout: 90_000 })
    const e = await estado(page)
    expect(e.cp).toBeGreaterThanOrEqual(1)
    expect(e.tempo).toBeGreaterThan(3)
    expect(e.kmh).toBeGreaterThan(30)
    // os 3 rivais saíram da largada
    expect(e.rivais).toHaveLength(3)
    for (const rv of e.rivais) expect(rv.d).toBeGreaterThan(50)
    await expect(page.locator(".tr-tempo")).not.toHaveText("0:00.00")
    // (1c4d401, 21/12, túneis em pétala) a volta passa por 8 portões (eram 5); (2c56728, 21/12) 100 voltas: "VOLTA 1/100 · portão 1/8"
    await expect(page.locator(".tr-cp")).toContainText(`portão 1/${CHECKPOINTS.length}`)
    expect(erros).toEqual([])
  })
}

test("uma volta de patins: chega, mostra o resultado e guarda o recorde", async ({ page }) => {
  test.skip(!!process.env.CI, "volta inteira (1 min) só no Mac, com placa de vídeo")
  test.setTimeout(180_000)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(consentimento)
  // (2c56728, 21/12) a corrida de verdade tem 100 voltas; ?voltas=1 (atalho de teste de 23/12, fora da produção) deixa uma
  await page.goto("/teste/trincheiras?auto&veiculo=patins&voltas=1")
  await page.waitForFunction(() => "__estado" in window, null, { timeout: 60_000 })
  await page.waitForFunction(() => (window as unknown as { __estado: () => Est }).__estado().fase === "chegou", null, { timeout: 150_000, polling: 500 })
  const e = await estado(page)
  expect(e.cp).toBe(CHECKPOINTS.length) // (1c4d401, 21/12) 8 portões
  expect(e.resultado?.novo).toBe(true)
  await expect(page.locator(".tr-fim")).toBeVisible()
  await expect(page.getByText("NOVO RECORDE")).toBeVisible()
  const rec = await page.evaluate(() => JSON.parse(localStorage.getItem("trincheiras-corrida-v1") ?? "{}"))
  // (28/10) o piso era 30 s. Desde o drift e o hyperlapse (2c56728 21/12, 961c8f0 23/12)
  // a volta de patins no automático leva ~28 s (3,5 km). O piso de hoje sai da regra: sem o hyperlapse (que
  // pede DRIFT.tHyper = 20 s de drift seguido) o teto é 1,5× a máxima, e a volta não cabe nisso; o recorde
  // guardado é o tempo da corrida. (o rastro, 4 números por ponto a 10 por s, segue passando dos 400)
  expect(rec.patins.ms).toBeGreaterThan(DRIFT.tHyper * 1000)
  expect(Math.abs(rec.patins.ms - e.resultado!.tempo * 1000), "o recorde é o tempo da corrida").toBeLessThan(100)
  expect(rec.patins.rastro.length).toBeGreaterThan(400)
  // correr de novo: o fantasma (o recorde) corre junto
  await page.getByRole("button", { name: "correr de novo" }).click()
  // (no celular o recorde fica escondido pra caber; o texto está lá)
  await expect(page.locator(".tr-rec")).toContainText("o fantasma corre junto")
  await page.waitForFunction(() => (window as unknown as { __estado: () => Est }).__estado().fase === "correndo", null, { timeout: 30_000 })
  expect(erros).toEqual([])
})
