import { expect, test, type Page } from "@playwright/test"
import { saveDoJogo } from "./saveDoJogo"
import { mkdirSync } from "node:fs"

// (T15, T18, T23, T24, T25, T16 — 28/10) as missões das pessoas, cada uma até a
// porta abrir: a arte → o jogo → a porta → a recompensa, sem erro. As peças que
// são jogos longos (o ping pong, a sintonia, a máquina, a sinuca) terminam pelo
// gancho de teste (__cnMissao, só fora da produção); as artes são jogadas de verdade.
const PASTA = "test-results/missoes-pessoas"

async function abrir(page: Page, parte: string) {
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto(`/linha?mapa=disco&parte=${parte}`)
  const entrar = page.locator(".l-btn-entrar")
  await expect(entrar).toBeVisible({ timeout: 60_000 })
  await entrar.click()
  return erros
}
// (04/11) o ?parte= grava no save de teste: lê o save que a aba está usando
const save = saveDoJogo
const gancho = (page: Page, f: "chegou" | "fimPeca", arg?: string) =>
  page.waitForFunction(([f, arg]) => {
    const m = (window as unknown as { __cnMissao?: Record<string, (a?: string) => unknown> }).__cnMissao
    if (!m) return false
    return m[f!](arg ?? undefined) !== false
  }, [f, arg] as const, { timeout: 20_000 })
async function porta(page: Page, nome: string, porta: string) {
  // (19/11) a tela de recompensa saiu (limpeza da main, 61c6af9): a porta abre no save
  await expect.poll(async () => (await save(page)).disco.portas ?? [], { timeout: 30_000 }).toContain(porta)
  await page.screenshot({ path: `${PASTA}/${nome}-porta.png` })
}

test.beforeAll(() => mkdirSync(PASTA, { recursive: true }))

test("T15 · Drew: o caminho até ele (já feito) → montar o look → a missão fecha", async ({ page }) => {
  // (c5fa8af, 30/10) a arte do Drew é a moda reciclada; o jogo é chegar de patins e jetpack; o ping pong foi pro Xeriff e a dança saiu
  const erros = await abrir(page, "missao.drew.arte")
  const moda = page.locator(".l-peca.is-moda")
  await expect(moda).toBeVisible({ timeout: 30_000 })
  // uma peça pra cada parte do look (1 escolhe a 1ª opção e passa pra parte seguinte)
  for (let i = 0; i < 6; i++) { await page.keyboard.press("1"); await page.waitForTimeout(200) }
  await page.screenshot({ path: `${PASTA}/drew-1-moda.png` })
  await moda.locator(".is-seguir").click()
  await moda.locator(".l-peca-fim .is-seguir").click()
  await expect.poll(async () => (await save(page)).disco.passos13 ?? [], { timeout: 15_000 }).toContain("drew:arte")
  await expect.poll(async () => (await save(page)).disco.feitas13 ?? [], { timeout: 30_000 }).toContain("drew")
  expect(erros).toEqual([])
})

test("T18 · Xeriff: sem ping pong (14/11) → sintonizar → a rádio e as frequências", async ({ page }) => {
  const erros = await abrir(page, "missao.xeriff.arte")
  // chegar nele já conta (a arte); logo depois, a fala de entrada dele (quem ele é) e a sintonia. Nunca o ping pong
  await gancho(page, "chegou")
  const intro = page.locator(".l-intro-missao")
  await expect(intro).toContainText("polícia", { timeout: 15_000 })
  await intro.getByRole("button", { name: "bora ▸" }).dispatchEvent("click")
  await expect(page.locator(".l-prova-missao")).toBeVisible({ timeout: 15_000 })
  await expect(page.locator(".l-pingpong")).toHaveCount(0)
  await expect.poll(async () => (await save(page)).disco.passos13 ?? [], { timeout: 15_000 }).toContain("xeriff:arte")
  await gancho(page, "fimPeca")
  await porta(page, "xeriff", "radio-frequencias")
  expect(erros).toEqual([])
})

test("T23 · Notti: a trilha 8 bits → a máquina → as 7 máquinas", async ({ page }) => {
  const erros = await abrir(page, "missao.notti.arte")
  const t = page.locator(".l-peca.is-trilha8")
  await expect(t).toBeVisible({ timeout: 30_000 })
  const celulas = t.locator(".l-trilha8-linha button")
  for (const i of [0, 2, 4, 6, 9, 13]) await celulas.nth(i).click()
  await page.screenshot({ path: `${PASTA}/notti-1-trilha.png` })
  await t.locator(".is-seguir").click()
  // (0adba61, 05/11) entre uma peça e outra a introdução curtinha ("agora joga. uma ficha só"): "bora" abre a máquina
  await page.locator(".l-intro-missao").getByRole("button", { name: "bora ▸" }).dispatchEvent("click")
  const maq = page.locator(".l-peca.is-maquina")
  await expect(maq).toBeVisible({ timeout: 15_000 })
  await maq.locator(".is-seguir").click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${PASTA}/notti-2-maquina.png` })
  await gancho(page, "fimPeca")
  await porta(page, "notti", "fliperama")
  expect(erros).toEqual([])
})

test("T24 · Nizzy: o clipe → a montanha-russa → o parque", async ({ page }) => {
  const erros = await abrir(page, "missao.nizzy.arte")
  const c = page.locator(".l-peca.is-clipe")
  await expect(c).toBeVisible({ timeout: 30_000 })
  for (const k of ["2", "3", "1", "2", "3", "1", "2", "3"]) { await page.keyboard.press(k); await page.waitForTimeout(300) }
  await expect(c.locator(".l-clipe-fita li")).toHaveCount(8)
  await page.screenshot({ path: `${PASTA}/nizzy-1-clipe.png` })
  await c.locator(".is-seguir").click()
  // o jogo é na rua: andar na montanha-russa (o evento), depois a porta no palco dela
  await page.waitForFunction(() => !!(window as unknown as { __cnMissao?: unknown }).__cnMissao)
  await page.evaluate(() => (window as unknown as { __cnMissao: { evento: (e: string) => void } }).__cnMissao.evento("montanha"))
  await expect.poll(async () => (await save(page)).disco.passos13).toContain("nizzy:jogo")
  await gancho(page, "chegou")
  await porta(page, "nizzy", "parque")
  expect(erros).toEqual([])
})

// (09/11, ep. 5) a barganha é no 3D da feira (corte com o dedo): aqui, do prato em diante
test("T25 · Tony Gordo: cozinhar o que veio da feira → os canteiros", async ({ page }) => {
  const erros = await abrir(page, "missao.tony.arte")
  const cz = page.locator(".l-peca.is-cozinhar")
  await expect(cz).toBeVisible({ timeout: 15_000 })
  for (const k of ["1", "2", "3"]) await page.keyboard.press(k)
  await page.keyboard.press("Enter")
  await page.keyboard.down("Space"); await page.waitForTimeout(2200); await page.keyboard.up("Space")
  await expect(cz.locator(".l-cozinhar-prato")).toBeVisible()
  await page.screenshot({ path: `${PASTA}/tony-2-prato.png` })
  await cz.locator(".is-seguir").click()
  await porta(page, "tony", "canteiros")
  expect(erros).toEqual([])
})

test("T16 · Mubarak: o disco antigo → a loja de discos (abre a loja; a sinuca saiu da missão)", async ({ page }) => {
  const erros = await abrir(page, "missao.mubarak.arte")
  const d = page.locator(".l-peca.is-disco-antigo")
  await expect(d).toBeVisible({ timeout: 30_000 })
  await page.keyboard.press("1")
  await d.locator(".l-peca-fim .is-seguir").click()
  await expect(d.locator(".l-disco-vitrola.is-tocando")).toBeVisible()
  await page.screenshot({ path: `${PASTA}/mubarak-1-disco.png` })
  await d.locator(".l-peca-fim .is-seguir", { hasText: "seguir" }).click({ timeout: 25_000 })
  // (86b15d0 / T16, 08/11) a sinuca saiu da missão: o jogo dela é chegar na loja, que já está feito pelo link; seguir fecha e a loja abre
  await porta(page, "mubarak", "loja-discos")
  expect(erros).toEqual([])
})
