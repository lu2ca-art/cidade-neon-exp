// prova da otimização (27/12), item 4: trancos e memória num passeio de MIN minutos.
// Dirige segurando ArrowUp e, a cada SALTO s, leva a Kombi pra outro lugar (lugares,
// palcos, bombas, pistas do deserto em volta da cratera), entrando e saindo de perto.
// Conta: programas compilados no meio (linkProgram), quadros > 50 ms, e __gl.info.memory
// e performance.memory no começo e no fim.
// uso: BASE=http://localhost:3110 node passeio.mjs saida.json
import fs from "node:fs"
import { abrir, entrar, urlDe, memoria } from "./comum.mjs"

const saida = process.argv[2] ?? "passeio.json"
const MIN = +(process.env.MIN ?? 5), SALTO = +(process.env.SALTO ?? 15)
const { browser, page } = await abrir({
  antes: (p) => p.addInitScript(() => {
    const s = { links: [], quadros: [] }
    window.__pas = s
    for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const o = C.prototype.linkProgram
      C.prototype.linkProgram = function (pr) { s.links.push(Math.round(performance.now())); return o.call(this, pr) }
    }
    let ult = performance.now()
    const loop = (t) => { s.quadros.push([Math.round(t), t - ult]); ult = t; requestAnimationFrame(loop) }
    requestAnimationFrame(loop)
  }),
})
await entrar(page, urlDe())
const lugares = await page.evaluate(() => {
  const M = window.__M
  const chaves = ["lugar:bar", "lugar:casa-dbee", "lugar:topo", "lugar:casa-shows", "lugar:palco-swav", "parque", "lugar:oficina", "bomba:bomba-arena", "lugar:escondido", "pagina:ginasio", "lugar:balada", "lugar:palco-copo", "bomba:bomba-mirante", "lugar:plataforma"]
  const l = chaves.map((k) => ({ k, o: M.onde?.(k) })).filter((x) => x.o)
  // pistas mais longe do centro (o deserto em volta da cratera)
  const longe = M.vias.map((v, i) => ({ i, d: Math.hypot(v.px[0], v.pz[0]), id: v.id })).sort((a, b) => b.d - a.d).slice(0, 6)
  return { l: l.map((x) => ({ k: x.k, via: x.o.via, u: x.o.u })), longe }
})
console.log("lugares", lugares.l.length, "longe", lugares.longe.map((x) => `${x.id}@${Math.round(x.d)}`).join(" "))
const alvos = []
for (let i = 0; i < lugares.l.length; i++) {
  alvos.push({ k: lugares.l[i].k, via: lugares.l[i].via, u: Math.max(0, lugares.l[i].u - 80) })
  if (i % 2 === 1) { const d = lugares.longe[(i >> 1) % lugares.longe.length]; alvos.push({ k: `deserto:${d.id}`, via: d.i, u: 50 }) }
}
await page.evaluate(() => { window.__pas.links = []; window.__pas.quadros = []; window.__pas.t0 = performance.now() })
const mem0 = await memoria(page)
const t0 = Date.now()
await page.keyboard.down("ArrowUp")
let n = 0
const feitos = []
while (Date.now() - t0 < MIN * 60_000) {
  const a = alvos[n++ % alvos.length]
  await page.evaluate((a) => {
    const j = window.__jogo
    j.voo = false; j.ar = false; j.via = a.via; j.u = a.u; j.x = 0; j.v = 20; j.encaixar = true
  }, a)
  feitos.push(a.k)
  // vira um pouco pra um lado e pro outro (entra e sai de perto)
  await page.keyboard.down(n % 2 ? "ArrowLeft" : "ArrowRight"); await page.waitForTimeout(1200); await page.keyboard.up(n % 2 ? "ArrowLeft" : "ArrowRight")
  await page.waitForTimeout(SALTO * 1000 - 1200)
}
await page.keyboard.up("ArrowUp")
const mem1 = await memoria(page)
const cdp = await page.context().newCDPSession(page)
await cdp.send("HeapProfiler.collectGarbage")
const mem2 = await memoria(page)
const r = await page.evaluate(() => {
  const s = window.__pas, q = s.quadros.slice(1).map((x) => x[1]).sort((a, b) => a - b)
  return {
    compilouNoMeio: s.links.length, compilouEm: s.links.map((t) => +((t - s.t0) / 1000).toFixed(1)),
    quadros: q.length, msMedio: +(q.reduce((a, b) => a + b, 0) / q.length).toFixed(1), p95: +q[Math.floor(q.length * 0.95)].toFixed(1),
    acima50: q.filter((x) => x > 50).length, acima100: q.filter((x) => x > 100).length, acima250: q.filter((x) => x > 250).length,
    piores: s.quadros.filter((x) => x[1] > 250).map((x) => [+((x[0] - s.t0) / 1000).toFixed(1), Math.round(x[1])]),
  }
})
const res = { alvos: feitos, mem0, mem1, memDepoisGC: mem2, ...r }
console.log(JSON.stringify(res, null, 1))
fs.writeFileSync(saida, JSON.stringify(res, null, 1))
await page.screenshot({ path: saida.replace(/\.json$/, ".png") }).catch(() => {})
await browser.close()
