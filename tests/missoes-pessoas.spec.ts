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
// termina a peça aberta pelo gancho, repetindo até ela entrar no save (espera por estado, não por tempo: o save é gravado até 3 s depois
// e, com a máquina ocupada, o gancho às vezes cai antes de a peça estar aberta)
async function terminarPeca(page: Page, chave: string) {
  await expect(async () => {
    await page.evaluate(() => (window as unknown as { __cnMissao?: { fimPeca?: () => unknown } }).__cnMissao?.fimPeca?.())
    await expect.poll(async () => (await save(page)).disco.passos13 ?? [], { timeout: 4_000 }).toContain(chave)
  }).toPass({ timeout: 60_000 })
}
async function porta(page: Page, nome: string, porta: string) {
  // (19/11) a tela de recompensa saiu (limpeza da main, 61c6af9): a porta abre no save
  await expect.poll(async () => (await save(page)).disco.portas ?? [], { timeout: 30_000 }).toContain(porta)
  // (a foto é só pra olhar depois: com a máquina ocupada a página demora e a foto não pode derrubar o teste)
  await page.screenshot({ path: `${PASTA}/${nome}-porta.png`, timeout: 15_000 }).catch(() => {})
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
  // (espera por estado: o "chegou" do gancho cai no vazio se a página ainda tem cena; repete até a fala dele abrir)
  const intro = page.locator(".l-intro-missao")
  await expect(async () => { await gancho(page, "chegou"); await expect(intro).toContainText("polícia", { timeout: 4_000 }) }).toPass({ timeout: 60_000 })
  await intro.getByRole("button", { name: "começar ▸" }).dispatchEvent("click")
  await expect(page.locator(".l-prova-missao")).toBeVisible({ timeout: 15_000 })
  await expect(page.locator(".l-pingpong")).toHaveCount(0)
  await expect.poll(async () => (await save(page)).disco.passos13 ?? [], { timeout: 15_000 }).toContain("xeriff:arte")
  // a sintonia termina pela própria tela: o "pular, sem culpa" aparece depois de 20 s. (O gancho fimPeca não serve aqui: ele conta a peça
  // que a página tem marcada como aberta, e logo depois do "bora" ela ainda pode ser a anterior; pelo botão sempre vale a da tela.)
  await page.locator(".l-prova-missao .l-prova-pular").click({ timeout: 60_000 })
  // o save é gravado até 3 s depois, e com a máquina ocupada a página engasga alguns segundos
  await expect.poll(async () => (await save(page)).disco.passos13 ?? [], { timeout: 90_000 }).toContain("xeriff:jogo")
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
  await page.locator(".l-intro-missao").getByRole("button", { name: "começar ▸" }).dispatchEvent("click")
  const maq = page.locator(".l-peca.is-maquina")
  await expect(maq).toBeVisible({ timeout: 15_000 })
  await maq.locator(".is-seguir").click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${PASTA}/notti-2-maquina.png` })
  await terminarPeca(page, "notti:jogo")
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
  await expect.poll(async () => (await save(page)).disco.passos13 ?? [], { timeout: 40_000 }).toContain("nizzy:jogo")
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
  // (27/12, instável só com a suíte inteira) o Enter confere a escolha do último desenho da tela: com a máquina
  // ocupada ele chegava antes do 3º ingrediente aparecer e era ignorado (o fogo nunca abria). Espera os 3 e o fogo.
  await expect(cz.locator(".l-cozinhar-mundo button.is-esc")).toHaveCount(3)
  await page.keyboard.press("Enter")
  await expect(cz.locator(".l-cozinhar-barra")).toBeVisible()
  // (segura o espaço e solta; se o prato não vier, segura mais: com a máquina ocupada 2,2 s fixos nem sempre bastam)
  for (const ms of [2200, 4000, 6000]) {
    await page.keyboard.down("Space"); await page.waitForTimeout(ms); await page.keyboard.up("Space")
    if (await cz.locator(".l-cozinhar-prato").isVisible({ timeout: 4_000 }).catch(() => false)) break
  }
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
  // (27/12, instável com a suíte inteira) o caixote aparece um instante antes de a peça ouvir o teclado: aperta até o disco ir pro prato
  await expect(async () => {
    await page.keyboard.press("1")
    await expect(d.locator(".l-disco-vitrola.is-com-disco")).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 15_000 })
  await d.locator(".l-peca-fim .is-seguir").click()
  await expect(d.locator(".l-disco-vitrola.is-tocando")).toBeVisible()
  await page.screenshot({ path: `${PASTA}/mubarak-1-disco.png` })
  await d.locator(".l-peca-fim .is-seguir", { hasText: "seguir" }).click({ timeout: 25_000 })
  // (86b15d0 / T16, 08/11) a sinuca saiu da missão: o jogo dela é chegar na loja, que já está feito pelo link; seguir fecha e a loja abre
  await porta(page, "mubarak", "loja-discos")
  expect(erros).toEqual([])
})
