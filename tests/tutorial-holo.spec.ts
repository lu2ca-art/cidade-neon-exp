import { expect, test, type Page } from "@playwright/test"
import { mkdirSync } from "node:fs"

// (T07) O tutorial do drift e do holo, do holo entregue até o fim do tutorial.
// 1) ?parte=casa.holo: a cena da casa a partir da entrega; ele pega o holo da mão
//    dela; lá fora, a tela do holo; o "?" destaca só o ícone do mapa; e os passos
//    das dunas, um por vez (o mapa, o caminho, o GPS, o drift, o anel), cada um só
//    avançando quando ele faz.
// 2) ?parte=subir.voo: depois da oficina, o voo e o turbo.
// Precisa de ?medir (expõe __jogo no build de produção).
const PASTA = "test-results/tutorial-holo"

type J = Record<string, number | boolean | undefined>
const jogo = (page: Page) => page.evaluate(() => (window as unknown as { __jogo: J }).__jogo)
const historia = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem(sessionStorage.getItem("cn-modo-teste") === "1" ? "cn-linha-222-teste" : "cn-linha-222") ?? "null")?.disco ?? null) as { fase: string; tutorial?: string[]; drone?: boolean } | null)
// (452ca8f 05/11 + 3d de nov: a "trilha de pedras") o tutorial é uma pedra por vez: um balãozinho
// preso na coisa real da tela (role=status, data-pedra="<id>"). Saiu o letreiro no notch com data-passo,
// a tela do holo ("o holo") e o drone obrigatório. Os ids das pedras: disco/trilhaPedras.ts.
const pedra = (page: Page) => page.locator(".l-trilha-balao[data-pedra]")
// a pedra de agora, sem esperar (o balão some um instante entre uma e outra): null se não há
const idPedra = (page: Page) => page.evaluate(() => document.querySelector(".l-trilha-balao[data-pedra]")?.getAttribute("data-pedra") ?? null)

async function entrar(page: Page, parte: string) {
  await page.addInitScript(() => { localStorage.setItem("cidade-neon-analytics-consent", "essential") })
  const r = await page.goto(`/linha?mapa=disco&caderno&parte=${parte}&medir`)
  expect(r?.status()).toBe(200)
  const bt = page.locator(".l-btn-entrar")
  await expect(bt).toBeVisible({ timeout: 60_000 })
  await bt.click()
  await expect(bt).toBeHidden({ timeout: 30_000 })
  await page.waitForFunction(() => !!(window as unknown as { __jogo?: unknown }).__jogo, null, { timeout: 60_000 })
}

// o passo de agora vira o próximo (o "✓" aparece no meio)
async function esperarPasso(page: Page, id: string, timeout = 15_000) {
  await expect(pedra(page)).toHaveAttribute("data-pedra", id, { timeout })
}

test("do holo entregue até o fim do tutorial das dunas", async ({ page }) => {
  test.setTimeout(300_000)
  mkdirSync(PASTA, { recursive: true })
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await entrar(page, "casa.holo")

  // a Kombi chega na porta (a chegada sozinha); se demorar, põe ela lá
  const cena = page.locator(".l-cena")
  if (!(await cena.isVisible({ timeout: 25_000 }).catch(() => false))) {
    await page.evaluate(() => { const j = (window as unknown as { __jogo: J }).__jogo; Object.assign(j, { wx: -1990, wz: -1755, v: 0, chegadaCasa: false }) })
  }
  await expect(cena).toBeVisible({ timeout: 30_000 })

  // as falas até a entrega: toca pra seguir; a mão dela com o holo
  const entrega = page.locator(".l-entrega")
  for (let i = 0; i < 20 && !(await entrega.isVisible().catch(() => false)); i++) {
    await cena.click({ position: { x: 200, y: 300 }, force: true }).catch(() => {})
    await page.waitForTimeout(500)
  }
  await expect(entrega).toBeVisible()
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${PASTA}/1-entrega.png` })
  // ele toca no holo: vem pra mão dele, e a cena segue
  await page.locator(".l-entrega-holo").click()
  await expect(entrega).toBeHidden({ timeout: 5_000 })
  for (let i = 0; i < 20 && (await cena.isVisible().catch(() => false)); i++) {
    const fim = page.locator(".l-cena-fim button, .l-cena-escolhas button")
    if (await fim.count()) await fim.first().click({ force: true }).catch(() => {})
    else await cena.click({ position: { x: 200, y: 300 }, force: true }).catch(() => {})
    await page.waitForTimeout(500)
  }
  await expect(cena).toBeHidden({ timeout: 10_000 })

  // lá fora: sem tela de recompensa (CONFIG_TUTORIAL.recompensa: false, 03/11: "não quero telas com fundo
  // preto explicando nada"); a trilha começa direto, uma pedra por vez
  await expect(page.locator(".l-rec-holo")).toHaveCount(0)
  await page.screenshot({ path: `${PASTA}/2-fora.png` })

  // o caminho até o drift: "gps" (ícone no meio e acelera) vem antes; a chegada na casa pode já cumpri-la
  await expect(pedra(page)).toHaveAttribute("data-pedra", /^(gps|drift)$/, { timeout: 20_000 })
  if ((await idPedra(page)) === "gps") {
    const gpsAlvo = page.locator(".l-gps-alvo")
    await expect(gpsAlvo.locator("svg")).toBeVisible({ timeout: 10_000 })
    // de costas pro alvo: a pedra não avança sozinha
    await page.keyboard.press("Shift")
    await page.evaluate(() => { const j = (window as unknown as { __jogo: J }).__jogo; j.v = 0; j.steer = 0; j.rumo = (j.rumo as number) + 2.2 })
    await page.waitForTimeout(1500)
    await esperarPasso(page, "gps", 100)
    for (let i = 0; i < 6; i++) {
      const ang = Number(await gpsAlvo.getAttribute("data-ang"))
      if (Math.abs(ang) < 3) break
      await page.keyboard.press("Shift")
      await page.evaluate((ang) => { const j = (window as unknown as { __jogo: J }).__jogo; j.v = 0; j.steer = 0; j.rumo = (j.rumo as number) - (ang * Math.PI) / 180 }, ang)
      await page.waitForTimeout(400)
    }
    // mirado, parado: ainda não; acelerando com o ícone aceso, sim
    await page.waitForTimeout(1500)
    await esperarPasso(page, "gps", 100)
    await page.keyboard.down("ArrowUp")
    await esperarPasso(page, "drift", 15_000)
    await page.keyboard.up("ArrowUp")
  }

  // o drift: acelera e puxa o freio de mão virando (Q + ←)
  await page.keyboard.down("ArrowUp")
  await page.waitForTimeout(3500)
  // (até 8 tentativas, até o save registrar o drift: na máquina ocupada nem toda curva solta o carro)
  for (let k = 0; k < 8 && !((await historia(page))?.tutorial ?? []).includes("drift"); k++) {
    await page.keyboard.down("q"); await page.keyboard.down(k % 2 ? "ArrowRight" : "ArrowLeft")
    await page.waitForTimeout(1500)
    await page.keyboard.up("q"); await page.keyboard.up("ArrowLeft"); await page.keyboard.up("ArrowRight")
    await page.waitForTimeout(1500)
  }
  await page.keyboard.up("ArrowUp")
  const drifts = await jogo(page)
  console.log("depois do drift:", JSON.stringify({ v: drifts.v, drift: drifts.drift, pedra: await idPedra(page) }))
  // (depois do drift a próxima pedra da trilha pode já estar na tela, ou não: o que vale é o save)
  // (o save é gravado até 3 s depois da última mudança: o teste espera por ele, não por tempo fixo)
  await expect.poll(async () => (await historia(page))?.tutorial ?? [], { timeout: 20_000 }).toEqual(expect.arrayContaining(["drift"]))
  expect((await historia(page))?.fase).toBe("dunas")
  await page.screenshot({ path: `${PASTA}/5-fim.png` })
  expect(erros).toEqual([])
})

test("o tutorial do voo e do turbo (depois da oficina)", async ({ page }) => {
  test.setTimeout(180_000)
  mkdirSync(PASTA, { recursive: true })
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await entrar(page, "subir.voo")
  // o atalho subir.voo não traz as pedras de antes no save: a "ajuda" (esqueceu? toca no ?) vem na frente.
  // Quem jogou de verdade já passou por ela nas dunas; aqui o teste toca no "?" e sai dele
  await expect(pedra(page)).toHaveAttribute("data-pedra", /^(ajuda|voo)$/, { timeout: 30_000 })
  if ((await idPedra(page)) === "ajuda") {
    const q = page.locator('[data-info="ajuda"]')
    await q.click({ force: true })
    await page.waitForTimeout(600)
    if ((await q.getAttribute("aria-pressed")) === "true") await q.click({ force: true })
  }
  await esperarPasso(page, "voo", 15_000)
  await expect(pedra(page)).toContainText(/voa/)
  // o "?" ficou com o foco: o espaço apertaria ele em vez de ligar o propulsor
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  // a Kombi nasce desligada: "dar partida" (o motor liga) antes de voar
  await page.getByText(/dar\s*partida/i).first().click({ force: true, timeout: 3_000 }).catch(() => {})
  await page.waitForTimeout(800)
  // segura o espaço: o propulsor liga e ela sobe (até 3 tentativas: na máquina ocupada o 1º toque pode cair na partida)
  for (let t = 0; t < 3; t++) {
    await page.keyboard.down(" ")
    await expect.poll(() => page.evaluate(() => (window as unknown as { __jogo: J }).__jogo.ar), { timeout: 15_000 }).toBe(true)
    await page.waitForTimeout(3000)
    await page.keyboard.up(" ")
    // o save já registra o voo (gravado até 3 s depois)
    const ok = await expect.poll(async () => (await historia(page))?.tutorial ?? [], { timeout: 8_000 }).toContain("voo").then(() => true, () => false)
    if (ok) break
    await page.evaluate(() => { const j = (window as unknown as { __jogo: J }).__jogo; j.ar = false })
    await page.waitForTimeout(1500)
  }
  await expect.poll(async () => (await historia(page))?.tutorial ?? [], { timeout: 5_000 }).toContain("voo")
  // o turbo: vazio, a pedra espera (o drift e o voo enchem); cheio, um toque
  await page.evaluate(() => { const j = (window as unknown as { __jogo: J }).__jogo; j.carga = 0; j.ar = false })
  await expect(pedra(page)).toHaveAttribute("data-pedra", /^(pousa|turbo)$/, { timeout: 8_000 })
  await page.screenshot({ path: `${PASTA}/6-voo-fim.png` })
  expect(erros).toEqual([])
})
