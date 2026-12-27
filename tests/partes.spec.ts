import { expect, test } from "@playwright/test"
import { saveDoJogo, saveReal } from "./saveDoJogo"
import { cidadeLiberada } from "../app/linha/disco/cidadeLiberada"
import type { HistoriaDisco } from "../app/linha/disco/historia"

// ?parte= abre o jogo num ponto da jornada (parteTeste.ts): cada parte carrega sem erro
// e com o save daquela parte. (notas 04/11, chaveSave.ts) o save pronto vai pro save
// de TESTE: o save de verdade do jogador fica intocado
const PARTES: [string, string | null][] = [
  ["minhoca", null], ["casa", "casa"], ["dunas", "dunas"], ["bar", "bar"], ["oficina", "oficina"],
  ["nectar", "nectar"], ["carreira.feira", "carreira"], ["missao.sexta", "carreira"], ["missao.chuva", "carreira"], ["livre", "livre"],
  // (T02) as 13 missões: o meio da carreira e uma de cada jeito (peça na rua, prova, Guitar ao vivo, só "em breve", subúrbio)
  ["carreira.meio", "carreira"], ["missao.nizzy", "carreira"], ["missao.xeriff", "carreira"], ["missao.lu2ca", "carreira"], ["missao.lu2ca.letra", "carreira"], ["missao.lu2ca.show", "carreira"], ["missao.ella", "carreira"], ["missao.ella.casa", "carreira"], ["missao.quadra", "carreira"], ["missao.quadra.batida", "carreira"], ["missao.quadra.basquete", "carreira"], ["missao.tuneis.trincheiras", "carreira"],
  // (T03) a loja aberta, com grana
  ["loja", "carreira"],
  // (T09) a missão da oficina, passo a passo, e a lojinha das melhorias depois dela
  ["oficina.bancada", "oficina"], ["oficina.painel", "oficina"], ["oficina.agua", "oficina"], ["oficina.pagar", "oficina"], ["oficina.loja", "subir"],
  // (T20) os palcos: o menu aberto (o começo e o topo)
  ["palcos", "carreira"], ["palcos.topo", "carreira"],
  // (T37) a chegada de um login (save existente): o túnel e a casinha
  ["chegada", "carreira"],
  // (T07) a entrega do holo (a cena da casa a partir dela) e o tutorial do voo
  ["casa.holo", "casa"], ["subir.voo", "subir"],
  // (T06) o tambor de verdade: a cena da casa a partir do tambor
  ["casa.tambor", "casa"],
  // (T27) a Kombi que quebra: antes e já na oficina
  ["quebra", "carreira"], ["quebra.oficina", "carreira"],
  // (T28) a perseguição da Kombi: a polícia já atrás e, depois, a hora de escolher o veículo
  ["perseguicao", "carreira"], ["perseguicao.escolher", "carreira"],
  // (T44) os rachas: a cidade livre com um carro do mecânico logo à frente
  ["rachas", "livre"],
  // (T61) a rotatória de cima: chegando na central e numa torre da ponta
  ["torre", "carreira"], ["torre.ponta", "carreira"],
  // (T59) a Kombi por dentro: a cidade livre na 1ª pessoa
  ["kombi.dentro", "livre"],
  // (26/12) as 18 obras do Raztro no deserto em volta da cratera
  ["mundo.raztro", "carreira"],
]

for (const [parte, fase] of PARTES) {
  test(`?parte=${parte}`, async ({ page }) => {
    const erros: string[] = []
    page.on("pageerror", (e) => erros.push(e.message))
    // um save de verdade qualquer, que o link de teste não pode tocar
    const REAL = JSON.stringify({ versao: 2, casa: true, neon: 7, disco: { fase: "carreira", holo: true } })
    await page.addInitScript((real) => {
      localStorage.setItem("cidade-neon-analytics-consent", "essential")
      if (!localStorage.getItem("cn-linha-222")) localStorage.setItem("cn-linha-222", real)
    }, REAL)
    await page.goto(`/linha?mapa=disco&parte=${parte}`)
    await page.waitForTimeout(3000)
    const save = await saveDoJogo(page)
    if (fase) expect(save?.disco?.fase).toBe(fase)
    expect(await saveReal(page)).toBe(REAL)
    expect(page.url()).not.toContain("parte=")
    // (05/11) nenhuma parte abre o metrô por cima da tela de entrada (nem a
    // perseguição no "escolher": a fuga só começa depois do "continuar")
    await expect(page.locator(".mt-raiz")).toHaveCount(0)
    const entrar = page.locator(".l-btn-entrar")
    if (await entrar.isVisible().catch(() => false)) { await entrar.click({ timeout: 20_000 }); await page.waitForTimeout(4000) }
    expect(await saveReal(page)).toBe(REAL)
    expect(erros).toEqual([])
  })
}

// (ep. 8, os 200 carros) ?parte=carros.poucos: sobram 12 carros na cidade. O contador
// aparece embaixo da água; derrubar um (o atalho __bater) tira da conta e vai pro save
test("os 200 carros: o contador e um carro derrubado que sai de vez", async ({ page }) => {
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto("/linha?mapa=disco&parte=carros.poucos")
  const entrar = page.locator(".l-btn-entrar")
  await expect(entrar).toBeVisible({ timeout: 60_000 })
  await entrar.click()
  const conta = page.locator(".l-carros-conta")
  await expect(conta).toHaveText("carros: 12", { timeout: 60_000 })
  expect((await saveDoJogo(page)).disco.carros).toBe(12)
  // a Kombi logo atrás de um carro, mais rápida: bate (repete até a batida pegar)
  // (24/12) só bate de novo se a conta ainda está em 12: com a máquina lenta, a 2ª batida
  // pegava antes da tela atualizar e a conta caía pra 10 (o teste esperava 11 exato)
  // (24/12) espera o atalho existir: antes da Corrida montar a 1ª chamada dava em nada
  await expect.poll(() => page.evaluate(() => typeof (window as unknown as { __bater?: unknown }).__bater), { timeout: 60_000 }).toBe("function")
  const n = async () => Number((await conta.textContent())?.replace(/\D/g, "") || "12")
  await expect(async () => {
    if ((await n()) === 12) await page.evaluate(() => (window as unknown as { __bater?: () => boolean }).__bater?.())
    expect(await n()).toBeLessThan(12)
  }).toPass({ timeout: 90_000, intervals: [2_000] })
  const sobrou = await n()
  expect(sobrou).toBeGreaterThanOrEqual(10)
  await expect.poll(async () => (await saveDoJogo(page)).disco.carros, { timeout: 10_000 }).toBe(sobrou)
  await page.screenshot({ path: "test-results/carros-poucos.png" })
  expect(erros).toEqual([])
})

// (ep. 8, a cidade liberada) ?parte=cidade.liberada: o ep. 8 feito, a cidade virou parque.
// A função pura diz que sim, o contador dos carros some e não sobra carro do trânsito pra bater
test("a cidade liberada: o ep. 8 feito tira o trânsito e o contador", async ({ page }) => {
  const meio = { fase: "carreira", feitas13: ["dbee", "oficina", "quadra", "mubarak", "tony", "drew", "tuneis", "ella"] } as unknown as HistoriaDisco
  expect(cidadeLiberada(null)).toBe(false)
  expect(cidadeLiberada(meio)).toBe(false)
  expect(cidadeLiberada({ ...meio, feitas13: [...meio.feitas13!, "nizzy"] } as HistoriaDisco)).toBe(true)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto("/linha?mapa=disco&parte=cidade.liberada")
  const entrar = page.locator(".l-btn-entrar")
  await expect(entrar).toBeVisible({ timeout: 60_000 })
  await entrar.click()
  // o jogo no ar (o número da água) e nenhum contador de carros
  await expect(page.locator(".l-aneis.is-agua")).toBeVisible({ timeout: 60_000 })
  expect((await saveDoJogo(page)).disco.feitas13).toContain("nizzy")
  await page.waitForTimeout(4000)
  await expect(page.locator(".l-carros-conta")).toHaveCount(0)
  // nenhum carro do trânsito rodando: o atalho de bater não acha em quem bater
  expect(await page.evaluate(() => (window as unknown as { __bater?: () => boolean }).__bater?.())).toBe(false)
  await page.screenshot({ path: "test-results/cidade-liberada.png" })
  expect(erros).toEqual([])
})

// (24/12, protótipo) ?parte=terraco.360: o primeiro teste da câmera 360. A câmera fica fixa no
// meio do terraço; arrastar gira em volta (com inércia), não passa do céu nem do chão, e tocar
// numa coisa que brilha abre o balão com o nome (a máquina do fliperama abre o fliperama)
test("a câmera 360 do terraço: gira em volta, para no céu e no chão, e o que brilha abre balão", async ({ page }) => {
  test.setTimeout(240_000)
  type E360 = { ativo: boolean; yaw: number; pitch: number; vYaw: number; pos: number[]; coisas: { id: string; x: number; y: number; frente: boolean }[] }
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto("/linha?mapa=disco&parte=terraco.360")
  const entrar = page.locator(".l-btn-entrar")
  await expect(entrar).toBeVisible({ timeout: 60_000 })
  await entrar.click()
  await expect(page.locator(".t360-raiz")).toBeVisible({ timeout: 60_000 })
  const est = () => page.evaluate(() => (window as unknown as { __t360: () => E360 }).__t360())
  await expect.poll(async () => (await est()).ativo, { timeout: 60_000 }).toBe(true)
  const { width: W, height: H } = page.viewportSize()!
  // (poucos movimentos por arrasto: no navegador de teste, sem placa de vídeo, cada um custa caro)
  const arrasta = async (dx: number, dy: number, segura = 0) => {
    const x0 = W / 2 - dx / 2, y0 = H / 2 - dy / 2
    await page.mouse.move(x0, y0); await page.mouse.down()
    for (let i = 1; i <= 4; i++) { await page.mouse.move(x0 + (dx * i) / 4, y0 + (dy * i) / 4); await page.waitForTimeout(30) }
    if (segura) await page.waitForTimeout(segura)
    await page.mouse.up()
  }
  // a câmera não sai do ponto; arrastar pro lado gira, e depois de soltar ainda anda um pouco (a inércia)
  const a = await est()
  await arrasta(-200, 0)
  const b = await est()
  expect(Math.abs(b.yaw - a.yaw)).toBeGreaterThan(0.2)
  // (a inércia anda no passo fixo: com a máquina lenta ela leva mais tempo de relógio pra parar)
  await expect.poll(async () => (await est()).vYaw, { timeout: 30_000 }).toBe(0)
  const c = await est()
  expect(Math.abs(c.yaw - a.yaw)).toBeGreaterThan(Math.abs(b.yaw - a.yaw))
  expect(c.pos).toEqual(a.pos)
  // não passa do céu nem do chão
  await arrasta(0, 700, 300)
  await expect.poll(async () => (await est()).pitch, { timeout: 20_000 }).toBeCloseTo((55 * Math.PI) / 180, 3)
  await arrasta(0, -780, 300)
  await expect.poll(async () => (await est()).pitch, { timeout: 20_000 }).toBeCloseTo((-50 * Math.PI) / 180, 3)
  // olha pra cada coisa e toca nela: o balão com o nome
  const nomes: Record<string, string> = { beirada: "a beirada", notti: "onde o Notti senta", fliperama: "a máquina do fliperama" }
  for (const id of ["beirada", "notti", "fliperama"]) {
    // (o atalho vira a câmera pra perto da coisa, um pouco fora do centro; o toque é o de verdade)
    await page.evaluate((i) => (window as unknown as { __t360Olhar: (i: number) => void }).__t360Olhar(i), ["fliperama", "beirada", "notti"].indexOf(id))
    await page.waitForTimeout(600)
    const o = (await est()).coisas.find((x) => x.id === id)!
    expect(o.frente && Math.abs(o.x) < 0.9 && Math.abs(o.y) < 0.9, `${id} na tela`).toBe(true)
    await page.mouse.click(((o.x + 1) / 2) * W, ((1 - o.y) / 2) * H)
    await expect(page.locator(`.t360-balao[data-coisa="${id}"]`)).toContainText(nomes[id])
    await page.screenshot({ path: `test-results/terraco-360-${id}.png` })
  }
  // o easter egg: a máquina abre o fliperama que já existe, e sair dele volta pro terraço
  await page.locator(".t360-balao button").click()
  await expect(page.getByText("FLIPERAMA").first()).toBeVisible({ timeout: 20_000 })
  await page.getByRole("button", { name: "voltar pro início" }).first().click()
  await expect(page.locator(".t360-raiz")).toBeVisible({ timeout: 20_000 })
  await expect.poll(async () => (await est()).ativo, { timeout: 20_000 }).toBe(true)
  expect(erros).toEqual([])
})
