import { expect, test, type Page } from "@playwright/test"
import { mkdirSync } from "node:fs"

// A fumaça do mapa-disco jogado (portão antes de juntar no branch).
// Rota: /linha?mapa=disco, com o mesmo consentimento da fumaca.spec.ts.
// O save é semeado na fase "carreira" (já com o holo): a feira de missões só
// existe depois do prólogo (minhoca, casa, dunas, bar, oficina), que é longo e
// roteirizado demais pra uma fumaça sem hack frágil.
const PASTA = "test-results/fumaca-disco"
const SAVE = { versao: 2, disco: { fase: "carreira", holo: true } }

test.describe.configure({ mode: "serial" })

test("mapa-disco jogado: entrar, dirigir, feira, holo, sem pageerror", async ({ page }) => {
  mkdirSync(PASTA, { recursive: true })
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript((save) => {
    localStorage.setItem("cidade-neon-analytics-consent", "essential")
    if (!localStorage.getItem(sessionStorage.getItem("cn-modo-teste") === "1" ? "cn-linha-222-teste" : "cn-linha-222")) localStorage.setItem("cn-linha-222", JSON.stringify(save))
  }, SAVE)

  const tempos: string[] = []
  const passo = async (nome: string, f: () => Promise<void>) => {
    const t0 = Date.now()
    await test.step(nome, f)
    await page.screenshot({ path: `${PASTA}/${nome.split(" ")[0]}.png` })
    tempos.push(`${nome}: ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  }

  await passo("1-entrar", async () => {
    const r = await page.goto("/linha?mapa=disco")
    expect(r?.status()).toBe(200)
    const entrar = page.locator(".l-btn-entrar")
    await expect(entrar).toBeVisible({ timeout: 60_000 })
    await entrar.click()
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 60_000 })
    await expect(entrar).toBeHidden({ timeout: 30_000 })
    await page.waitForTimeout(3000)
  })

  await passo("2-dirigir", async () => {
    await page.keyboard.down("ArrowUp")
    await page.waitForTimeout(2500)
    await page.keyboard.down("ArrowRight")
    await page.waitForTimeout(1000)
    await page.keyboard.up("ArrowRight")
    await page.waitForTimeout(1500)
    await page.keyboard.up("ArrowUp")
    await page.waitForTimeout(500)
  })

  await passo("3-feira", async () => {
    // (7d6a648, 16/11) a feira mora no ícone do holo e abre os cartões das missões, em lista
    // (o "pegar a missão" da feira de cima saiu: o cartão "liberar" marca o lugar no GPS)
    await page.locator(".l-holo-feira").click()
    const feira = page.getByRole("dialog", { name: "o mapa e as missões" })
    await expect(feira).toBeVisible({ timeout: 30_000 })
    await page.screenshot({ path: `${PASTA}/3a-feira-aberta.png` })
    const lista = feira.locator(".l-mc-feira li")
    expect(await lista.count(), "um cartão por episódio").toBeGreaterThan(5)
    // o cartão da missão de agora: o crime, a recompensa e o "liberar"
    await feira.locator(".l-mc-mini.is-aberto").first().click()
    const cartao = page.locator("article.l-cartao.is-aberto")
    await expect(cartao).toBeVisible()
    await expect(cartao.locator(".l-cartao-crime")).toBeVisible()
    const quem = (await cartao.locator("h3").innerText()).trim()
    await page.screenshot({ path: `${PASTA}/3b-cartao.png` })
    // (04a496d, 19/11) "liberar" fecha a feira, marca o lugar no GPS e mostra o mapa novo
    await cartao.getByRole("button", { name: "liberar" }).click()
    await expect(feira).toBeHidden()
    await expect(page.getByRole("dialog", { name: "o mapa da Cidade Neon" })).toBeVisible({ timeout: 10_000 })
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog", { name: "o mapa da Cidade Neon" })).toBeHidden()
    await expect(page.locator(".l-gps-barra")).toHaveAttribute("aria-label", new RegExp(quem, "i"), { timeout: 10_000 })
  })

  await passo("4-holo", async () => {
    // o holo já nasce ligado na carreira: desliga (tecla H) e liga de novo pelo botão do óculos
    // (name exato: "ligar o holo" também casa por substring com "desligar o holo")
    await expect(page.getByRole("button", { name: "desligar o holo", exact: true })).toBeVisible({ timeout: 10_000 })
    await page.keyboard.press("h")
    const ligar = page.getByRole("button", { name: "ligar o holo", exact: true })
    await expect(ligar).toBeVisible()
    await ligar.click()
    await expect(page.getByRole("button", { name: "desligar o holo", exact: true })).toBeVisible()
  })

  await passo("6-sem-erros", async () => {
    expect(erros).toEqual([])
  })
  console.log("TEMPOS\n" + tempos.join("\n"))
})

// Fica de fora: o save zerado jogando o prólogo inteiro (minhoca, casa da D-Bee,
// dunas, bar, oficina) até a feira aparecer. É roteirizado, tem cenas e minijogos
// (ping pong, robôs) e precisa de input preciso; sem hack frágil não dá.
test.fixme("do zero: o prólogo até a feira abrir", async () => {})
// Pegar a feira e CUMPRIR a missão (a peça jogável + a porta + a recompensa): mesmo
// motivo (dirigir até a vaga). (T02) A lógica das missões tem o teste próprio, sem
// navegador: tests/portas.spec.ts.
test.fixme("cumprir uma missão da feira até a recompensa", async () => {})
