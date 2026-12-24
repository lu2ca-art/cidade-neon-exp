import { expect, test, type Page } from "@playwright/test"
import { BOCA, BOCA_SUBURBIO, QUADRA, chaoEm, fundoBoca, naBoca } from "../app/linha/estrada/chao"
import { CHAO_LUGARES, LAGO, bocaDoLago } from "../app/linha/disco/historia"
import { MISSOES13 } from "../app/linha/disco/portas"
import { PARADA_PADRAO_S, saidaDoTunel, voltaDasTrincheiras } from "../app/linha/disco/tuneis"

// (T57) a boca do túnel de verdade no subúrbio: o chão desce numa rampa até a
// porta escura; lá embaixo, ela leva às trincheiras.
// (30/10, o dono) a Kombi não entra: fica parada na porta, e a volta é lá.
// E a quadra é um piso de verdade (o chão assenta nele).
// (T63) as trincheiras abrem DENTRO do jogo: a página não muda.
// Dirige a cena 3D (a estrada e as trincheiras): no Mac, metal.
test.use({ launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ["--use-angle=metal", "--autoplay-policy=no-user-gesture-required"] } })

test("T57: a rampa é o chão mesmo (a física desce junto) e a quadra é plana", () => {
  const no = (s: number) => [BOCA.x + BOCA.ax * s, BOCA.z + BOCA.az * s] as const
  // (c80a890, 21/12) a boca do subúrbio saiu (BOCA_SUBURBIO = false): os túneis entram pelo cano da boca
  // principal do lago seco. A rampa do subúrbio só é conferida se ela voltar
  if (BOCA_SUBURBIO) {
    // lá em cima, a rampa ainda não desceu; lá embaixo, desceu o fundo inteiro
    expect(fundoBoca(...no(-BOCA.comp - 1))).toBe(0)
    expect(fundoBoca(...no(-2))).toBeCloseTo(BOCA.fundo, 1)
    // descendo sempre (sem degrau)
    let antes = chaoEm(...no(-BOCA.comp)), pior = 0
    for (let s = -BOCA.comp + 1; s <= -BOCA.plano; s++) { const h = chaoEm(...no(s)); pior = Math.max(pior, antes - h); expect(h).toBeLessThanOrEqual(antes + 0.3); antes = h }
    expect(pior).toBeLessThan(0.5) // no máximo 0,5 m por metro: a Kombi desce rodando
    // a porta só vale lá embaixo, dentro da vala
    expect(naBoca(...no(-3))).toBe(true)
    expect(naBoca(...no(-BOCA.comp + 2))).toBe(false)
    expect(naBoca(BOCA.x + BOCA.az * 20, BOCA.z - BOCA.ax * 20)).toBe(false)
    // o ponto da missão dos túneis é a porta
    expect(CHAO_LUGARES.tuneis.x).toBe(BOCA.x)
  } else {
    const b = bocaDoLago(LAGO.bocas.principal)
    const na = (s: number) => [b.x + b.ax * s, b.z + b.az * s] as const // s < 0: no patamar, na frente do cano
    // o patamar inteiro na frente do cano e o cano por dentro valem; longe dele, não
    expect(naBoca(...na(-8))).toBe(true)
    expect(naBoca(...na(-(LAGO.bocas.patamar - 2)))).toBe(true)
    expect(naBoca(...na(-(LAGO.bocas.patamar + 20)))).toBe(false)
    expect(naBoca(b.x + b.az * 60, b.z - b.ax * 60)).toBe(false)
    // o ponto da missão dos túneis é a frente da boca principal
    expect(Math.hypot(CHAO_LUGARES.tuneis.x - b.x, CHAO_LUGARES.tuneis.z - b.z)).toBeLessThan(LAGO.bocas.patamar)
    expect(naBoca(CHAO_LUGARES.tuneis.x, CHAO_LUGARES.tuneis.z)).toBe(true)
  }
  // a quadra: o chão é o piso (plano) e a volta dele assenta sem degrau
  const h0 = chaoEm(QUADRA.x, QUADRA.z)
  for (const [a, b] of [[8, 14], [-8, -14], [8, -14], [0, 0]]) expect(chaoEm(QUADRA.x + a * Math.cos(QUADRA.rot) + b * Math.sin(QUADRA.rot), QUADRA.z - a * Math.sin(QUADRA.rot) + b * Math.cos(QUADRA.rot))).toBeCloseTo(h0, 3)
  // a missão dos túneis: o jogo é descer pras trincheiras
  expect(MISSOES13.tuneis.jogo.como).toEqual({ t: "trincheiras" })
  expect(voltaDasTrincheiras("?mapa=disco&de=tuneis&corrida=1")).toEqual({ corrida: true })
  expect(voltaDasTrincheiras("?mapa=disco")).toBeNull()
  // (30/10) a Kombi fica parada na porta, de frente pra ela (no subúrbio: lá embaixo, na vala; no lago: no patamar do cano)
  const sd = saidaDoTunel()
  expect(naBoca(sd.x, sd.z)).toBe(true)
  if (BOCA_SUBURBIO) {
    expect(PARADA_PADRAO_S).toBeLessThan(0)
    expect(fundoBoca(sd.x, sd.z)).toBeGreaterThan(BOCA.fundo * 0.8)
    expect(Math.sin(sd.rumo) * BOCA.ax + Math.cos(sd.rumo) * BOCA.az).toBeCloseTo(1, 5)
  } else {
    const b = bocaDoLago(LAGO.bocas.principal)
    expect(Math.sin(sd.rumo) * b.ax + Math.cos(sd.rumo) * b.az).toBeCloseTo(1, 5)
  }
})

// (0adba61, 05/11) a introdução da missão no mundo: toca em "bora" assim que ela aparece (ela some sozinha se a Kombi andar)
// e segue até as trincheiras abrirem
async function bora(page: Page) {
  const intro = page.locator(".l-intro-missao")
  const dentro = page.locator(".tr-raiz.is-jogo")
  await expect.poll(async () => {
    if (await dentro.isVisible().catch(() => false)) return true
    await intro.getByRole("button", { name: "começar ▸" }).dispatchEvent("click", undefined, { timeout: 500 }).catch(() => {})
    return false
  }, { timeout: 60_000, intervals: [100] }).toBe(true)
}
const saveDe = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem(sessionStorage.getItem("cn-modo-teste") === "1" ? "cn-linha-222-teste" : "cn-linha-222") ?? "null"))
async function abrir(page: Page, url: string, rapido = false) {
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await page.goto(url)
  // espera o botão de entrar de verdade (2,5 s fixos às vezes não bastavam e o jogo ficava sem o clique)
  const entrar = page.locator(".l-btn-entrar")
  await expect(entrar).toBeVisible({ timeout: 60_000 })
  await entrar.click()
  if (rapido) return erros // a introdução da missão some sozinha: quem chamou toca em "bora" já
  await page.waitForTimeout(3000)
  await page.waitForFunction(() => !!(window as unknown as { __jogo?: unknown }).__jogo, null, { timeout: 60_000 })
  return erros
}

// (conferido em 21/12, não era bug do jogo) o teste antigo afastava a Kombi só 46 m da porta; a chegada só vale de novo depois de
// ela passar de 2,5 vezes o raio da missão (80 m, Corrida.tsx, "longe"), então nada disparava. E a missão tem 2 peças: o link é .jogo
// (a arte, o grafite, já feita). A Kombi não passa do gabarito da rampa (bíblia §13): ela para a 30 m e a descida começa pela chegada.
test("entrar na boca do túnel leva às trincheiras dentro do jogo; a Kombi fica parada na porta e a volta conta a corrida", async ({ page }) => {
  test.setTimeout(240_000)
  // a missão dos túneis pegada; a volta (de=tuneis) já põe a Kombi parada na porta (e ela não desce de novo sozinha)
  const erros = await abrir(page, "/linha?mapa=disco&parte=missao.tuneis.jogo&de=tuneis&medir")
  const pos = () => page.evaluate(() => { const j = (window as unknown as { __jogo: { wx: number; wz: number; y: number } }).__jogo; return { x: j.wx, z: j.wz, y: j.y } })
  const sd = saidaDoTunel()
  const p0 = await pos()
  expect(Math.hypot(p0.x - sd.x, p0.z - sd.z)).toBeLessThan(30)
  await page.waitForTimeout(800)
  await expect(page.locator(".tr-raiz")).toHaveCount(0)
  // sai da frente da porta (longe, a mais de 80 m) e volta: aí sim a chegada dispara e desce
  // (c80a890, 21/12) sem a boca do subúrbio, a boca é o cano principal do lago seco (s < 0: no patamar, na frente dele)
  const bl = bocaDoLago(LAGO.bocas.principal)
  const ponto = (s: number) => (BOCA_SUBURBIO ? [BOCA.x + BOCA.ax * s, BOCA.z + BOCA.az * s] : [bl.x + bl.ax * s, bl.z + bl.az * s]) as [number, number]
  const [lx, lz] = ponto(BOCA_SUBURBIO ? -BOCA.comp - 110 : -(LAGO.bocas.patamar + 110))
  await page.evaluate(([x, z]) => { const j = (window as unknown as { __jogo: { wx: number; wz: number; v: number; ar: boolean } }).__jogo; j.wx = x; j.wz = z; j.v = 0; j.ar = false }, [lx, lz])
  await page.waitForTimeout(600)
  // na porta (no subúrbio, lá embaixo na vala; no lago, no patamar do cano): a porta leva às trincheiras
  const [fx, fz] = ponto(BOCA_SUBURBIO ? -BOCA.plano + 1 : -8)
  await page.evaluate(([x, z]) => { const j = (window as unknown as { __jogo: { wx: number; wz: number; v: number; ar: boolean } }).__jogo; j.wx = x; j.wz = z; j.v = 0; j.ar = false }, [fx, fz])
  // (0adba61, 05/11) nenhum jogo surge do nada: a pessoa que pede fala o porquê, e o "bora" começa
  await bora(page)
  // (T63) lá embaixo: as trincheiras no mesmo jogo (a página não troca), a estrada fora da cena
  await expect(page.locator(".tr-raiz.is-jogo")).toBeVisible({ timeout: 60_000 })
  expect(new URL(page.url()).pathname).toBe("/linha")
  // com a missão dos túneis: a escolha do veículo (a moto segue trancada)
  await expect(page.locator(".tr-escolha")).toBeVisible()
  await expect(page.locator('.tr-card[data-veiculo="moto"]')).toBeDisabled()
  // a estrada saiu da cena: um canvas só (o das trincheiras)
  await expect.poll(() => page.evaluate(() => document.querySelectorAll("canvas").length), { timeout: 20_000 }).toBe(1)
  // larga de patins e anda um pouco (o relógio fixo das trincheiras roda)
  await page.locator('.tr-card[data-veiculo="patins"]').click()
  await expect(page.locator(".tr-tempo")).toBeVisible()
  // sobe sem terminar: volta pro subúrbio, a Kombi está na porta, onde ficou, e o jogo não conta
  await page.evaluate(() => { (window as unknown as { __jogo?: unknown }).__jogo = undefined })
  await page.locator("button[data-subir]").first().click()
  await expect(page.locator(".tr-raiz")).toHaveCount(0, { timeout: 10_000 })
  await page.waitForFunction(() => !!(window as unknown as { __jogo?: unknown }).__jogo, null, { timeout: 60_000 })
  await page.waitForTimeout(1500)
  const p1 = await pos()
  expect(Math.hypot(p1.x - fx, p1.z - fz)).toBeLessThan(6)
  // e ela não desce de novo sozinha (está parada na porta)
  await page.waitForTimeout(800)
  await expect(page.locator(".tr-raiz")).toHaveCount(0)
  expect((await saveDe(page)).disco.passos13 ?? []).not.toContain("tuneis:jogo")
  // a volta depois de uma corrida inteira (a corrida em si é testada no corrida-tuneis.spec):
  // sai da boca do túnel e o jogo da missão fica feito; a porta abre
  await page.goto("/linha?mapa=disco&de=tuneis&corrida=1&medir")
  const entrar = page.locator(".l-btn-entrar")
  if (await entrar.isVisible({ timeout: 10_000 }).catch(() => false)) await entrar.click()
  // (ea391c3, 19/11) a tela de recompensa saiu: a porta paga e fica no save (gravado com atraso de 3 s)
  await expect.poll(async () => (await saveDe(page)).disco.feitas13 ?? [], { timeout: 60_000 }).toContain("tuneis")
  const sv = await saveDe(page)
  expect(sv.disco.passos13).toContain("tuneis:jogo")
  // a barra fica limpa (recarregar não repete a volta)
  expect(page.url()).not.toContain("de=tuneis")
  expect(erros).toEqual([])
})

test("T63: ?parte=missao.tuneis.trincheiras começa lá embaixo; uma volta inteira e subir = o jogo dos túneis feito", async ({ page }) => {
  test.setTimeout(420_000)
  // (T64, 31/10) a missão dos túneis tem 2 peças: o grafite (arte) e depois a corrida (jogo); a volta só conta como "jogo" quando a
  // arte já está feita. Por isso o link é .jogo (a arte já feita) + &descer=tuneis (desce direto), não .trincheiras.
  // ?auto&veiculo=patins: as trincheiras largam direto e o piloto automático corre a volta
  // (23/12) &voltas=1: a corrida de verdade tem 100 voltas (21/12, o dono); o teste corre uma (atalho só fora da produção)
  const erros = await abrir(page, "/linha?mapa=disco&parte=missao.tuneis.jogo&descer=tuneis&auto&veiculo=patins&voltas=1&medir", true)
  await bora(page) // (0adba61, 05/11) a introdução da missão antes do jogo
  await expect(page.locator(".tr-raiz.is-jogo")).toBeVisible({ timeout: 60_000 })
  expect(new URL(page.url()).pathname).toBe("/linha")
  expect(page.url()).not.toContain("descer=")
  // chegou: o fim da corrida tem "subir pro subúrbio"
  const subir = page.locator(".tr-fim button[data-subir]")
  await expect(subir).toBeVisible({ timeout: 300_000 })
  await subir.click()
  // de volta ao subúrbio: o jogo da missão fica feito e a porta abre
  await expect.poll(async () => (await saveDe(page)).disco.passos13 ?? [], { timeout: 60_000 }).toContain("tuneis:jogo")
  expect(erros).toEqual([])
})
