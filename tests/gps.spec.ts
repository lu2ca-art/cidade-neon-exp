import { expect, test, type Page } from "@playwright/test"
import { mkdirSync } from "node:fs"
import { CHAO_LUGARES } from "../app/linha/disco/historia"

// (T42) O GPS e o mapa. Precisa de ?medir (expõe __jogo e __M no build de produção).
// 1) o GPS (a barra em cima) aponta pro alvo da missão;
// 2) o checklist pelo mapa (o anel e o drone) mostra só o próximo passo;
// 3) a viagem rápida leva ao minijogo; os lugares de uma pista ficam espaçados por igual;
// 4) o automático infinito anda sozinho sem parar.
const PASTA = "test-results/gps"
// dirige a cena 3D: no Mac, metal (fora do CI, que não tem placa)
test.use({ launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ["--use-angle=metal", "--autoplay-policy=no-user-gesture-required"] } })

type Rede = { de: number; para: number; par: number }
type Nav = { ativo: boolean; rota: { trechos: { via: number; u0: number; u1: number }[]; metros: number } | null; destino: { via?: number; u?: number; nome: string } | null; manobras: { dist: number; tipo: string; lado: number; via: number; texto: string }[]; proxima: { dist: number; tipo: string; via: number; texto: string } | null; recalculos: number; metros: number; alvoTeste: { via: number; u: number } | null }
type W = { __jogo: Record<string, number | boolean | undefined>; __nav: Nav; __rotaPista: { st: { n: number }; faixa: { pos: Float32Array } }; __M: { onde: (k: string) => { via: number; u: number } | null; vias: { L: number; n: number; px: Float32Array; pz: Float32Array; rede?: Rede }[]; pistas: { nome: string; ida: number; volta: number }[]; chaoEm: (x: number, z: number) => number; ligacoes: { saidas: number[][] } } }

async function entrar(page: Page, parte: string) {
  await page.addInitScript(() => { localStorage.setItem("cidade-neon-analytics-consent", "essential") })
  const r = await page.goto(`/linha?mapa=disco&caderno&parte=${parte}&medir`)
  expect(r?.status()).toBe(200)
  const bt = page.locator(".l-btn-entrar")
  await expect(bt).toBeVisible({ timeout: 60_000 })
  await bt.click()
  await expect(bt).toBeHidden({ timeout: 30_000 })
  await page.waitForFunction(() => !!(window as unknown as { __jogo?: unknown }).__jogo, null, { timeout: 60_000 })
  // pula as cenas que aparecerem (fala, escolhas)
  for (let i = 0; i < 30; i++) {
    if (!(await page.locator(".l-cena").count())) break
    const fim = page.locator(".l-cena-fim button, .l-cena-escolhas button")
    if (await fim.count()) await fim.first().click({ force: true }).catch(() => {})
    else await page.mouse.click(200, 400)
    await page.waitForTimeout(400)
  }
  // responde as conversas do N3XO que abrirem por cima (cobrem o mapa)
  for (let i = 0; i < 16; i++) {
    const op = page.locator(".l-painel-ops button, .l-opcoes button")
    if (!(await op.count())) { if (i > 3) break; await page.waitForTimeout(700); continue }
    await op.first().click({ force: true }).catch(() => {})
    await page.waitForTimeout(900)
  }
  await page.getByText(/dar\s*partida/i).first().click({ force: true, timeout: 3_000 }).catch(() => {})
  await page.waitForTimeout(800)
}

// o ângulo esperado (graus; negativo = à esquerda): a mesma conta de um GPS de bússola
const esperado = (px: number, pz: number, rumo: number, ax: number, az: number) => {
  const dif = Math.atan2(ax - px, az - pz) - rumo
  return (-Math.atan2(Math.sin(dif), Math.cos(dif)) * 180) / Math.PI
}

test("o GPS aponta pro alvo da missão", async ({ page }) => {
  test.setTimeout(240_000)
  mkdirSync(PASTA, { recursive: true })
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  // a oficina do subúrbio: o alvo é o lugar do chão (CHAO_LUGARES.oficina)
  await entrar(page, "oficina")
  const alvo = page.locator(".l-gps-alvo")
  await expect(alvo.locator("svg")).toBeVisible({ timeout: 20_000 })
  // (2fbac92, 19/11) o mundo virou o mapa novo: a oficina saiu de (-560, -626) pra (215, 1393).
  // (21/12 e 22/12, o dono: "as 9 missões na margem do lago") ela foi pra margem: (80, -1267) e
  // depois (152, -747). O teste mirava o ponto de 19/11, a 2 km do outro lado, e o GPS (certo) dava
  // 276° de diferença. Agora lê o ponto do jogo: muda junto quando o lugar mudar
  const OF = { x: CHAO_LUGARES.oficina.x, z: CHAO_LUGARES.oficina.z }
  // a Kombi parada no chão, 200 m de um lado do alvo, girando em volta de si
  for (const [dx, dz, rumo] of [[0, 200, Math.PI], [0, 200, Math.PI + 0.9], [0, 200, Math.PI - 0.6], [150, 0, Math.PI / 2], [150, 0, -Math.PI / 2]] as const) {
    const px = OF.x + dx, pz = OF.z + dz
    // uma tecla qualquer: "tem gente dirigindo" (o piloto de 6 s não gira a Kombi no meio da conta)
    await page.keyboard.press("Shift")
    await page.evaluate(({ px, pz, rumo }) => {
      const w = window as unknown as W
      Object.assign(w.__jogo, { voo: true, ar: false, propulsou: true, wx: px, wz: pz, y: w.__M.chaoEm(px, pz), vy: 0, rumo, v: 0, steer: 0, encaixar: false })
    }, { px, pz, rumo })
    await page.waitForTimeout(400)
    // o ângulo do GPS e a pose da Kombi no mesmo instante
    const agora = await page.evaluate(() => { const j = (window as unknown as W).__jogo; return { ang: Number(document.querySelector<HTMLElement>(".l-gps-alvo")!.dataset.ang), x: j.wx as number, z: j.wz as number, rumo: j.rumo as number } })
    const ang = agora.ang
    const exp = esperado(agora.x, agora.z, agora.rumo, OF.x, OF.z)
    console.log(`rumo ${rumo.toFixed(2)}: GPS ${ang}°, esperado ${exp.toFixed(1)}°`)
    expect(Math.abs(ang - exp), `o ícone no ângulo do alvo (rumo ${rumo.toFixed(2)})`).toBeLessThan(4)
    // o ícone na barra: no meio quando mira, pro lado certo quando não
    // (o ícone desliza com uma transição: espera ele chegar, em vez de ler no meio do caminho)
    const lerX = () => alvo.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41)
    if (Math.abs(exp) < 6) { await expect.poll(async () => Math.abs(await lerX()), { timeout: 5_000 }).toBeLessThan(12); await expect(alvo).toHaveClass(/is-mira/) }
    else await expect.poll(async () => Math.sign(await lerX()), { timeout: 5_000, message: "o ícone do lado do alvo" }).toBe(Math.sign(exp))
    if (Math.abs(exp) > 100) await expect(alvo).toHaveClass(/is-borda/)
  }
  // (05/11) o cartão tipo Waze saiu (o dono): a navegação fica só no notch
  await expect(page.locator(".l-gps-nav")).toHaveCount(0)
  await page.screenshot({ path: `${PASTA}/1-gps.png` })
  expect(erros).toEqual([])
})

test("o checklist no anel mostra só o próximo passo; o 2º toque abre o mapa novo, o 3º fecha", async ({ page }) => {
  test.setTimeout(240_000)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await entrar(page, "missao.drew")
  // o 1º toque no mapa abre a checklist no anel: um passo só
  await page.locator("button.l-mapa-mini").click({ force: true })
  const sals = page.locator(".l-holo-salsicha li")
  await expect(sals.first()).toBeAttached({ timeout: 10_000 })
  expect(await sals.count()).toBe(1)
  // (04a496d, 19/11) o 2º toque abre o MAPA NOVO (o disco ilustrado, num iframe), não mais o drone
  await page.locator("button.l-mapa-mini").click({ force: true })
  const mapa = page.getByRole("dialog", { name: "o mapa da Cidade Neon" })
  await expect(mapa).toBeVisible({ timeout: 10_000 })
  await expect(mapa.locator("iframe")).toHaveAttribute("src", /\/mapa-ilustrado\/index\.html#.*voce=/)
  await expect(page.locator(".l-drone")).toHaveCount(0)
  await page.screenshot({ path: `${PASTA}/2-mapa-novo.png` })
  // o 3º toque (a bolinha) fecha; o Esc também
  await expect(async () => {
    if (await mapa.isVisible()) await page.locator("button.l-mapa-mini").click({ force: true })
    await expect(mapa).toBeHidden({ timeout: 2_500 })
  }).toPass({ timeout: 20_000 })
  // (a bolinha alterna anel e mapa: toca até o mapa abrir de novo)
  await expect(async () => {
    if (!(await mapa.isVisible())) await page.locator("button.l-mapa-mini").click({ force: true })
    await expect(mapa).toBeVisible({ timeout: 1_500 })
  }).toPass({ timeout: 15_000 })
  await page.keyboard.press("Escape")
  await expect(mapa).toBeHidden({ timeout: 10_000 })
  expect(erros).toEqual([])
})

// O cartão "próximo passo" (ProximoPasso) e a viagem rápida (ViagensRapidas) só existem dentro do
// drone (`.l-drone`). Desde 04a496d (19/11) o mapa, com o jogo do disco, abre o mapa novo e o drone
// só aparece uma vez, na cena que o apresenta: os dois ficaram sem tela. Se o dono quiser de volta no
// mapa novo, vira conserto no jogo; o teste antigo (escrito pro drone) fica aqui, desligado.
test.fixme("o checklist pelo drone mostra só o próximo passo (sem tela desde 04a496d)", async () => {})
test.fixme("a viagem rápida do drone leva ao minijogo (sem tela desde 04a496d)", async () => {})

// (b8e0a35, 23/12, o dono: "só a casa da D-Bee fica no deserto; o resto na margem do lago") os lugares saíram da
// pista: os do chão ficam a 30 m da beira e a 200 m ou mais entre si; plataforma, escondido, topo e o palco da
// Rollercoaster foram pros cruzamentos. O ponto de cada um na pista (M.onde) virou o mais perto, sem espaço
// igual (medido 27/12: até 476 m de diferença). A regra de hoje é conferida por scripts/margem-cratera.ts.
// Este fica desligado (não apagado) até o dono dizer se a pista ainda deve ter lugares espaçados.
test.fixme("os lugares de cada pista ficam espalhados por igual (saíram da pista em 23/12)", async ({ page }) => {
  test.setTimeout(240_000)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await entrar(page, "carreira.meio")
  // os lugares de cada pista: a distância entre um e o próximo é sempre a mesma
  const passos = await page.evaluate(() => {
    const M = (window as unknown as W).__M
    const chaves = ["lugar:bar", "lugar:casa-drewboy", "lugar:balada", "lugar:beco", "lugar:escondido", "lugar:topo", "lugar:casa-shows", "lugar:posto", "lugar:palco-swav", "lugar:palco-nectar", "lugar:palco-rollercoaster", "lugar:palco-copo", "lugar:plataforma", "pagina:fliperama", "pagina:galeria", "pagina:ginasio", "pagina:shows", "parque", "bomba:bomba-mirante", "bomba:bomba-arena", "bomba:bomba-avenida", ...M.pistas.map((p) => `missao:${p.nome}`)]
    const por = new Map<number, Set<number>>()
    for (const k of chaves) { const o = M.onde(k); if (!o) continue; if (!por.has(o.via)) por.set(o.via, new Set()); por.get(o.via)!.add(Math.round(o.u)) }
    return [...por.entries()].map(([via, us]) => { const s = [...us].sort((a, b) => a - b); return { L: M.vias[via].L, d: s.slice(1).map((u, i) => u - s[i]) } })
  })
  for (const p of passos) for (const d of p.d) expect(Math.abs(d - p.d[0]), "o mesmo espaço entre os lugares da pista").toBeLessThan(3)
  expect(passos.some((p) => p.d.length >= 3), "uma pista com vários lugares").toBe(true)

  expect(erros).toEqual([])
})

test("o automático infinito anda sozinho sem parar", async ({ page }) => {
  test.setTimeout(240_000)
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await entrar(page, "livre")
  // (T37) todo login cai na casinha, no deserto: o automático infinito segue pista,
  // então o teste espera a chegada acabar e põe a Kombi numa pista
  await expect(page.locator(".l-corte")).toBeHidden({ timeout: 60_000 })
  await page.waitForFunction(() => !(window as unknown as W).__jogo.chegadaCasa, null, { timeout: 60_000 })
  // o mapa abre depois da casinha (CHEGADA.depoisDoLogin): volta pra rua
  await page.waitForTimeout(1500)
  const voltar = page.locator(".l-drone-botoes button[aria-label='voltar pra rua']")
  if (await voltar.count()) await voltar.first().click({ force: true }).catch(() => {})
  await page.keyboard.press("Escape").catch(() => {})
  await page.evaluate(() => {
    const w = window as unknown as W, j = w.__jogo
    j.voo = false; j.ar = false; j.via = w.__M.pistas[0].ida; j.u = 20; j.x = 0; j.v = 20; j.encaixar = true
  })
  await page.waitForTimeout(800)
  const auto = page.locator(".l-gps-auto")
  await expect(auto).toBeVisible({ timeout: 20_000 })
  await auto.click()
  await expect(auto).toHaveAttribute("aria-pressed", "true")
  // 12 s de jogo: anda o tempo todo (sem tocar em nada)
  const r = await page.evaluate(() => new Promise<{ seg: number; anda: number; vMin: number }>((pronto) => {
    const j = (window as unknown as W).__jogo
    const t0 = j.tempo as number, p0 = performance.now()
    let anda = 0, u = j.u as number, via = j.via as number, vMin = Infinity
    const passo = () => {
      if ((j.via as number) === via) anda += Math.abs((j.u as number) - u)
      u = j.u as number; via = j.via as number
      const seg = (j.tempo as number) - t0
      if (seg > 4) vMin = Math.min(vMin, j.v as number)
      if (seg < 12 && performance.now() - p0 < 120_000) requestAnimationFrame(passo); else pronto({ seg, anda, vMin })
    }
    passo()
  }))
  console.log(`infinito: ${r.anda.toFixed(0)} m em ${r.seg.toFixed(1)} s de jogo, v mínima ${r.vMin.toFixed(1)} m/s`)
  expect(r.anda / r.seg, "anda sozinha").toBeGreaterThan(8)
  expect(r.vMin, "não para").toBeGreaterThan(5)
  await auto.click()
  await expect(auto).toHaveAttribute("aria-pressed", "false")
  expect(erros).toEqual([])
})

// (T58) o GPS tipo Waze: a rota pelas vias, a seta antes da curva, o recalcular
// a Kombi parada num ponto (via, u) da pista, com "alguém dirigindo" (o piloto de 6 s não mexe nela)
async function porNaPista(page: Page, via: number, u: number) {
  await page.keyboard.press("Shift")
  await page.evaluate(({ via, u }) => {
    const j = (window as unknown as W).__jogo
    Object.assign(j, { voo: false, ar: false, via, u, x: 0, v: 0, vy: 0, steer: 0, encaixar: true })
  }, { via, u })
  // o NAV se refaz 4×/s (o teleporte pode contar como "saiu da rota": espera o aviso passar)
  await page.waitForTimeout(700)
  await page.waitForTimeout(1_200)
}
const lerNav = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify((window as unknown as W).__nav)) as Nav)

test("a rota leva do ponto A ao alvo; a seta aparece antes da curva; recalcula ao sair", async ({ page }) => {
  test.setTimeout(300_000)
  mkdirSync(PASTA, { recursive: true })
  const erros: string[] = []
  page.on("pageerror", (e) => erros.push(e.message))
  await entrar(page, "carreira.meio")
  await expect(page.locator(".l-gps-barra")).toBeVisible({ timeout: 20_000 })
  // o alvo: o lugar de uma pista (o mesmo destino que o mapa marca, posto pelo teste)
  // (2fbac92, 19/11) no mapa novo as 9 pistas são 3 grupos de 3 em volta de uma torre: só há rota
  // entre pistas do mesmo grupo (e a pista tem de estar acesa). O ponto A vem do mesmo grupo do alvo.
  const grupos = await page.evaluate(() => {
    const M = (window as unknown as W).__M, S = M.ligacoes.saidas
    const alcanca = (a: number) => { const vistos = new Set<number>([a]); const fila = [a]; while (fila.length) { const v = fila.shift()!; for (const w of S[M.vias[v].rede!.para] ?? []) if (!vistos.has(w)) { vistos.add(w); fila.push(w) } } return vistos }
    return M.pistas.map((p) => ({ ida: p.ida, As: [...alcanca(p.ida)].filter((v) => v !== p.ida && M.pistas.some((q) => q.ida === v || q.volta === v)) }))
  })
  let alvo = { via: -1, u: 0 }
  let A = -1, nav: Nav | null = null
  for (const g of grupos.reverse()) {
    if (A >= 0) break
    alvo = await page.evaluate((ida) => {
      const w = window as unknown as W
      w.__nav.alvoTeste = { via: ida, u: Math.round(w.__M.vias[ida].L * 0.6) }
      return w.__nav.alvoTeste
    }, g.ida)
    // o ponto A: o começo de outra pista do grupo, que tenha manobra no caminho (e a pista acesa)
    for (const a of g.As) {
      await porNaPista(page, a, 15)
      const n = await lerNav(page)
      if (n.rota && n.manobras.some((m) => m.tipo !== "chega" && m.dist > 220)) { A = a; nav = n; break }
    }
  }
  expect(alvo.via, "uma pista acesa pra ser o alvo").toBeGreaterThanOrEqual(0)
  expect(A, "um ponto A com curva no caminho").toBeGreaterThanOrEqual(0)
  // 1) a rota: começa na Kombi, termina no alvo, e cada trecho emenda no próximo (pelo cruzamento)
  const tr = nav!.rota!.trechos
  expect(tr[0].via).toBe(A)
  expect(Math.abs(tr[0].u0 - 15)).toBeLessThan(2)
  expect(tr[tr.length - 1].via).toBe(alvo.via)
  expect(Math.abs(tr[tr.length - 1].u1 - alvo.u)).toBeLessThan(2)
  const emenda = await page.evaluate((tr) => { const M = (window as unknown as W).__M; return tr.slice(1).every((t, i) => M.vias[tr[i].via].rede!.para === M.vias[t.via].rede!.de) }, tr)
  expect(emenda, "os trechos emendam nos cruzamentos").toBe(true)
  console.log(`rota: ${tr.length} trechos, ${Math.round(nav!.rota!.metros)} m; manobras: ${nav!.manobras.map((m) => `${Math.round(m.dist)} m ${m.texto}`).join(" | ")}`)
  // a faixa no chão: desenhada, começando na Kombi
  const faixa = await page.evaluate((A) => { const w = window as unknown as W, v = w.__M.vias[A], i = Math.round(15 / ((v.L) / (v.n - 1))), f = w.__rotaPista.faixa.pos; return { n: w.__rotaPista.st.n, d: Math.hypot((f[0] + f[3]) / 2 - v.px[i], (f[2] + f[5]) / 2 - v.pz[i]) } }, A)
  expect(faixa.n, "a faixa da rota no chão").toBeGreaterThan(20)
  expect(faixa.d, "a faixa começa na Kombi").toBeLessThan(8)
  // o minimapa mostra a distância da mesma rota
  await page.screenshot({ path: `${PASTA}/4-rota.png` })

  // 2) a seta antes da curva: 150 m antes do cruzamento da 1ª manobra
  const m = nav!.manobras.find((x) => x.tipo !== "chega")!
  const k = (() => { let d = 0; for (let i = 0; i < tr.length; i++) { d += tr[i].u1 - tr[i].u0; if (Math.abs(d - m.dist) < 1) return i } return -1 })()
  expect(k, "a manobra fica no fim de um trecho").toBeGreaterThanOrEqual(0)
  const viaK = tr[k].via, LK = await page.evaluate((v) => (window as unknown as W).__M.vias[v].L, viaK)
  const antes = Math.min(150, Math.floor(LK - 5))
  await porNaPista(page, viaK, LK - antes)
  const n2 = await lerNav(page)
  expect(n2.proxima?.via, "a próxima manobra é a do cruzamento").toBe(m.via)
  expect(Math.abs(n2.proxima!.dist - antes)).toBeLessThan(6)
  expect(n2.proxima?.tipo).toBe(m.tipo)
  await page.screenshot({ path: `${PASTA}/5-seta.png` })
  // em cima da curva: "agora"
  await porNaPista(page, viaK, LK - 12)
  await expect.poll(async () => (await lerNav(page)).proxima?.dist ?? 99).toBeLessThan(25)

  // 3) saiu da rota: pega outra saída do cruzamento. Recalcula (o cartão avisa) e a rota nova sai de onde ela está
  const errada = await page.evaluate(({ a, certa }) => { const M = (window as unknown as W).__M, V = M.vias[a]; return M.ligacoes.saidas[V.rede!.para].find((w) => w !== certa && w !== V.rede!.par) ?? -1 }, { a: viaK, certa: m.via })
  expect(errada, "o cruzamento tem outra saída").toBeGreaterThanOrEqual(0)
  const antesR = (await lerNav(page)).recalculos
  await page.keyboard.press("Shift")
  await page.evaluate((v) => { Object.assign((window as unknown as W).__jogo, { via: v, u: 4, x: 0, v: 0 }) }, errada)
  await expect.poll(async () => (await lerNav(page)).recalculos, { timeout: 2_000 }).toBe(antesR + 1)
  await page.screenshot({ path: `${PASTA}/6-recalcula.png` })
  await page.waitForTimeout(700)
  const n3 = await lerNav(page)
  expect(n3.recalculos).toBe(antesR + 1)
  expect(n3.rota!.trechos[0].via, "a rota nova sai de onde a Kombi está").toBe(errada)
  expect(n3.rota!.trechos[n3.rota!.trechos.length - 1].via, "e ainda leva ao alvo").toBe(alvo.via)
  // seguir a rota não conta como sair dela: a Kombi na via seguinte da rota nova
  const segue = n3.rota!.trechos[1]?.via
  if (segue !== undefined) { await porNaPista(page, segue, 3); expect((await lerNav(page)).recalculos).toBe(antesR + 1) }
  expect(erros).toEqual([])
})
