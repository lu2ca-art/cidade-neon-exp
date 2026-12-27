// OBJETO CONGELADO NO LUGAR ERRADO (27/12): com a cena parada (matrixAutoUpdate desligado), o que é
// posicionado depois de congelar fica onde estava (o vagão do metrô ficava na origem). Aqui, em cada
// parte, a posição de todo objeto que desenha é recalculada do zero, dos pais até ele, e comparada
// com a que o jogo está usando. Diferença = defeito.
//   BASE=http://localhost:3110 node scripts/desempenho/congelados.mjs livre metro mundo.raztro …
import { chromium } from "playwright"
const partes = process.argv.slice(2), N = +(process.env.JUNTO ?? 3)
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
// acha toda cena do three que desenha (a cidade, os túneis, o metrô, as salas): quem chama render passa por aqui
const espia = () => { const S = (window.__cenas = new Set()), o = Object.prototype; Object.defineProperty(o, "isScene", { configurable: true, get() { return false }, set(v) { Object.defineProperty(this, "isScene", { value: v, writable: true, configurable: true }); if (v) S.add(this) } }) }
const mede = () => {
  const mul = (a, b) => { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3]; return r }
  const ruins = []; let n = 0
  const anda = (o, pai, cadeia) => {
    if (!o.visible) return
    // o que se mexe sozinho é recomposto da posição; o congelado, da matriz dele (se a posição mudou depois, também é defeito)
    const M = o.matrix.clone(); M.compose(o.position, o.quaternion, o.scale)
    const local = o.isCamera || o.isLight ? o.matrix.elements : M.elements, w = mul(pai, local), nome = `${cadeia} > ${o.name || o.type}`
    if ((o.isMesh || o.isPoints || o.isLine) && !o.isSkinnedMesh) { n++; let d = 0; for (let k = 0; k < 16; k++) d = Math.max(d, Math.abs(w[k] - o.matrixWorld.elements[k])); if (d > 0.05) ruins.push(`${d.toFixed(2)}  ${nome.split(" > ").slice(-5).join(" > ")}  devia (${w.slice(12, 15).map((x) => x.toFixed(1))}) está (${o.matrixWorld.elements.slice(12, 15).map((x) => x.toFixed(1))})${o.matrixAutoUpdate ? "" : " congelado"}`) }
    for (const c of o.children) anda(c, w, nome)
  }
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; let cenas = 0
  for (const s of window.__cenas) if (s.children.length) { cenas++; for (const c of s.children) anda(c, I, "cena") }
  return { cenas, n, ruins }
}
const fila = [...partes]; let total = 0
await Promise.all(Array.from({ length: N }, async () => {
  for (let x = fila.shift(); x; x = fila.shift()) {
    const p = await b.newPage({ viewport: { width: 700, height: 440 } }); let erro = ""
    p.on("pageerror", (e) => { erro = e.message.slice(0, 120) })
    await p.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential")); await p.addInitScript(espia)
    await p.goto(`${process.env.BASE}/linha?mapa=disco&parte=${x}&medir&dpr=0.75`); await p.locator(".l-btn-entrar").click({ timeout: 15000, force: true }).catch(() => {})
    await p.waitForTimeout(11000); if (process.env.ANDA) { await p.keyboard.down("ArrowUp"); await p.waitForTimeout(4000); await p.keyboard.up("ArrowUp") }
    // duas leituras com um quadro no meio: o que está em movimento só conta se errar nas duas, igual
    const r1 = await p.evaluate(mede), r2 = await p.evaluate(mede), firmes = r2.ruins.filter((t) => r1.ruins.includes(t)); total += firmes.length
    console.log(`${firmes.length ? "ERRADO" : "ok    "} ${x}: ${r2.cenas} cena(s), ${r2.n} peças, ${firmes.length} no lugar errado${erro ? ` · ERRO ${erro}` : ""}${firmes.slice(0, 6).map((t) => "\n         " + t).join("")}`)
    await p.close()
  }
}))
await b.close(); process.exit(total ? 1 : 0)
