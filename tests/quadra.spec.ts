import { expect, test } from "@playwright/test"
import type { HistoriaDisco } from "../app/linha/disco/historia"
import { MISSOES13, abrirPorta, alvo13, checklist13, concluir, passoAgora, pecaAgora13, portaAberta, musicasDoGuitar, recompensaDe, PORTAS } from "../app/linha/disco/portas"

// (T10) a missão do Alohan na quadra: a arte (o instrumental no B4TIDA) → o jogo (o basquete) → a porta
// (a quadra e o B4TIDA) → a recompensa. Primeiro a lógica, sem navegador; depois a missão de verdade.
const CARREIRA: HistoriaDisco = { fase: "carreira", holo: true, feitas13: ["dbee", "oficina"] }

test("a quadra: arte → jogo → porta, sem peça em breve", () => {
  let h: HistoriaDisco = { ...CARREIRA, missao: "quadra" }
  expect(MISSOES13.quadra.arte.como).toEqual({ t: "batida", clima: "copo" }) // (09/11, episódios 1 e 3) a arte da quadra agora é o clima do Copo
  expect(MISSOES13.quadra.jogo.como?.t).toBe("esporte") // (47f8499, 09/11) o jogo é o esporte que a pessoa preferir (basquete, ping pong ou ginástica)
  expect(checklist13(h, "quadra").map((x) => x.estado)).toEqual(["agora", "depois", "depois"])
  expect(alvo13(h, "quadra")).toEqual({ chao: "ginasio" }) // (47f8499, 09/11) o beat vai a caminho do ginásio
  expect(pecaAgora13(h, "quadra")?.qual).toBe("arte")
  h = concluir(h, "quadra", "arte")
  expect(passoAgora(h, "quadra")).toBe("jogo")
  expect(pecaAgora13(h, "quadra")?.peca.como?.t).toBe("esporte")
  h = concluir(h, "quadra", "jogo")
  expect(passoAgora(h, "quadra")).toBe("porta")
  // a porta abre a quadra e o B4TIDA
  expect(portaAberta(h, "quadra")).toBe(false)
  h = abrirPorta(h, "quadra")
  expect(portaAberta(h, "quadra")).toBe(true)
  expect(portaAberta(h, "batida-estudio")).toBe(true)
  // (86b15d0, 08/11) a música não vem mais da recompensa: o episódio 3 feito (só a quadra) libera a COPO nos palcos
  expect(musicasDoGuitar(h)).toContain("copo")
  expect(PORTAS.quadra.existe && PORTAS["batida-estudio"].existe).toBe(true)
  expect(recompensaDe("quadra").abriu.every((a) => !a.emBreve)).toBe(true)
})

test("a missão de verdade: o B4TIDA (toca e mexe) → o basquete (6 pontos) → a porta", async ({ page }) => {
  test.setTimeout(240_000)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto("/linha?mapa=disco&parte=missao.quadra.batida")
  const entrar = page.locator(".l-btn-entrar")
  await expect(entrar).toBeVisible({ timeout: 60_000 })
  await entrar.click()
  // a arte: o estúdio abre dentro da janela do Alohan, já com a música; entregar trancado
  const janela = page.locator(".l-batida-missao")
  await expect(janela).toBeVisible({ timeout: 30_000 })
  const entregar = janela.locator("[data-entregar]")
  await expect(entregar).toBeDisabled()
  const estudio = page.frameLocator("iframe[title=B4TIDA]")
  await expect(estudio.locator(".es-faixa").first()).toBeVisible({ timeout: 30_000 })
  expect(await estudio.locator(".es-faixa").count()).toBeGreaterThanOrEqual(3)
  // tocar sozinho não basta; mexer na música também
  await estudio.locator(".es-play").click()
  await expect(janela.locator("i.is-ok")).toHaveCount(1)
  await expect(entregar).toBeDisabled()
  await estudio.locator(".es-ms").first().click()
  await expect(entregar).toBeEnabled()
  await entregar.click()
  // (47f8499) entregar pede a música ao estúdio (até 3 s) e mixa o beat antes de fechar a janela: dá folga
  await expect(janela).toHaveCount(0, { timeout: 45_000 })
  // (47f8499) o beat é feito no caminho: a Kombi chega no ginásio (o gancho de teste faz a chegada) e a pessoa escolhe o esporte
  // (a peça "arte" fecha e a "jogo" abre no estado do jogo; toca a chegada até a escolha aparecer)
  const esporte = page.getByRole("dialog", { name: "o ginásio: o esporte" })
  await expect(async () => {
    await page.evaluate(() => (window as unknown as { __cnMissao: { chegou: () => void } }).__cnMissao.chegou())
    // (0adba61) antes da peça vem a fala de entrada do Alohan: "bora"
    const bora = page.locator(".l-intro-missao").getByRole("button", { name: "começar ▸" })
    if (await bora.isVisible({ timeout: 1_500 }).catch(() => false)) await bora.dispatchEvent("click")
    await expect(esporte).toBeVisible({ timeout: 2_500 })
  }).toPass({ timeout: 45_000 })
  await esporte.getByRole("button", { name: /basquete/ }).click()
  await expect(page.locator(".gi-jogo")).toBeVisible({ timeout: 20_000 })
  // (23/12) o save vai pro localStorage até 3 s depois da mudança: espera ele em vez de ler na hora
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem(sessionStorage.getItem("cn-modo-teste") === "1" ? "cn-linha-222-teste" : "cn-linha-222") ?? "{}").disco?.passos13 ?? []), { timeout: 30_000 }).toContain("quadra:arte")
  // o jogo: três cestas limpas (arrastar até a faixa da força perfeita e soltar) = 6 pontos
  const alvo = page.locator(".gi-jogo")
  const caixa = (await alvo.boundingBox())!
  const x = caixa.x + caixa.width / 2, y0 = caixa.y + caixa.height * 0.85
  // (a cesta limpa depende do quadro em que a barra de força é desenhada: na máquina ocupada alguma cai fora;
  // tenta de novo até o placar subir, sem aceitar menos de 2 pontos por cesta)
  for (let i = 0; i < 3; i++) {
    for (let t = 0; t < 5; t++) {
      await page.mouse.move(x, y0)
      await page.mouse.down()
      await page.mouse.move(x, y0 - caixa.height * 0.45 * 0.64, { steps: 6 })
      await page.waitForTimeout(500) // deixa o React desenhar a barra de força antes de soltar (Mac lento)
      await page.mouse.up()
      const subiu = await expect(page.locator(".gi-placar b")).toHaveText(String((i + 1) * 2), { timeout: 6_000 }).then(() => true, () => false)
      if (subiu) break
      await page.waitForTimeout(1500)
    }
    await expect(page.locator(".gi-placar b")).toHaveText(String((i + 1) * 2), { timeout: 2_000 })
    await page.waitForTimeout(1200)
  }
  // o tempo acaba (45 s): "continuar" entrega a peça e a porta abre
  await expect(page.locator(".gi-fim")).toBeVisible({ timeout: 60_000 })
  await page.locator(".gi-btn").click()
  // (ea391c3) sem tela de recompensa: a porta paga no save (gravado até 3 s depois)
  const disco = () => page.evaluate(() => JSON.parse(localStorage.getItem(sessionStorage.getItem("cn-modo-teste") === "1" ? "cn-linha-222-teste" : "cn-linha-222") ?? "{}").disco)
  await expect.poll(async () => (await disco()).feitas13 ?? [], { timeout: 30_000 }).toContain("quadra")
  const fim = await disco()
  expect(fim.portas).toEqual(expect.arrayContaining(["quadra", "batida-estudio"]))
  // (86b15d0) a música vem do episódio, não da porta: a "ontem" é da Ella; a quadra (ep. 3) libera a COPO
  expect(fim.guitar ?? []).not.toContain("ontem")
  expect(erros).toEqual([])
})
