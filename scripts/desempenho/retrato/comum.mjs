// o retrato do desempenho (27/12): o que os scripts do retrato têm em comum.
// Abre o Chrome com Metal (headless), o save "livre" (save.mjs), entra dirigindo.
import { chromium } from "playwright"
import { semear, entrarDirigindo } from "../save.mjs"

export const BASE = process.env.BASE ?? "http://localhost:3110"
export const urlDe = (mapa = "disco", extra = "") => `${BASE}/linha?mapa=${mapa}&medir${extra}${process.env.Q ?? ""}`

export async function abrir({ w = +(process.env.W ?? 1280), h = +(process.env.H ?? 800), dpr = +(process.env.DPR ?? 2), antes } = {}) {
  const browser = await chromium.launch({
    headless: true, channel: "chrome",
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info"],
  })
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })
  page.on("pageerror", (e) => console.log("ERRO", e.message))
  await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
  await semear(page)
  if (antes) await antes(page)
  return { browser, page }
}

export async function entrar(page, url) {
  if (url) await page.goto(url)
  await page.locator(".l-btn-entrar").click({ timeout: 20_000, force: true }).catch(() => console.log("(sem botão: entrou sozinho)"))
  await entrarDirigindo(page, 12_000)
}

// conta desenhos e triângulos por quadro e o tempo de cada quadro (o mesmo de medir.mjs)
export const contador = () => {
  const s = { draws: 0, tris: 0, quadros: [], dc: [], tr: [], primeiroDesenho: 0 }
  window.__perf = s
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const p = C.prototype
    for (const nome of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const orig = p[nome]
      p[nome] = function (...a) {
        if (!s.primeiroDesenho) s.primeiroDesenho = performance.now()
        s.draws++
        const inst = nome.endsWith("Instanced") ? a[a.length - 1] : 1
        const count = nome.startsWith("drawElements") ? a[1] : a[2]
        if (a[0] === 4) s.tris += (count / 3) * inst
        return orig.apply(this, a)
      }
    }
  }
  let ult = performance.now()
  const loop = (t) => {
    s.quadros.push(t - ult); ult = t
    s.dc.push(s.draws); s.tr.push(s.tris); s.draws = 0; s.tris = 0
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}

export const zerar = (page) => page.evaluate(() => { const s = window.__perf; s.quadros = []; s.dc = []; s.tr = [] })

export const resumoQuadros = (page) => page.evaluate(() => {
  const s = window.__perf
  const q = s.quadros.slice(1).sort((a, b) => a - b)
  const med = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)
  return {
    quadros: q.length, msMedio: +med(q).toFixed(1), p50: +(q[Math.floor(q.length * 0.5)] ?? 0).toFixed(1), p95: +(q[Math.floor(q.length * 0.95)] ?? 0).toFixed(1),
    acima50: q.filter((x) => x > 50).length,
    drawsMed: Math.round(med(s.dc.slice(1))), trisMed: Math.round(med(s.tr.slice(1))),
    densidade: window.__gl?.getPixelRatio?.() ?? null,
  }
})

// a memória agora: o heap do JS (performance.memory, precisa do --enable-precise-memory-info) e o renderer
export const memoria = (page) => page.evaluate(() => {
  const m = performance.memory, gl = window.__gl
  return {
    heapMB: m ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null, heapTotalMB: m ? +(m.totalJSHeapSize / 1048576).toFixed(1) : null,
    geometrias: gl?.info.memory.geometries ?? null, texturas: gl?.info.memory.textures ?? null, programas: gl?.info.programs?.length ?? null,
  }
})

// quem desenha: marca, por 3 quadros, as malhas que o three.js mandou desenhar (onBeforeRender só roda
// depois do corte por frustum), e conta o resto da cena
export const quemDesenha = (page, n = 40) => page.evaluate(async (n) => {
  const cena = window.__cena, gl = window.__gl
  if (!cena) return { erro: "sem __cena (faltou ?medir?)" }
  const vistos = new Map()
  const orig = new Map()
  let objetos = 0, autoUpdate = 0, luzes = 0, malhas = 0, sombraLuzes = 0
  const geos = new Set(), mats = new Set()
  cena.traverse((o) => {
    objetos++
    if (o.matrixAutoUpdate) autoUpdate++
    if (o.isLight) { luzes++; if (o.castShadow) sombraLuzes++ }
    if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
      malhas++
      if (o.geometry) geos.add(o.geometry)
      for (const m of [].concat(o.material ?? [])) mats.add(m)
      orig.set(o, o.onBeforeRender)
      const ob = o.onBeforeRender
      o.onBeforeRender = function (...a) { vistos.set(o, (vistos.get(o) ?? 0) + 1); return ob.apply(this, a) }
    }
  })
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))
  for (const [o, f] of orig) o.onBeforeRender = f
  const tris = (o) => {
    const g = o.geometry
    if (!g) return 0
    const total = g.index ? g.index.count : g.attributes.position?.count ?? 0
    const conta = Math.min(total, g.drawRange?.count ?? Infinity)
    const inst = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount ?? 1 : 1
    if (o.isPoints || o.isLine) return 0
    return Math.round((conta / 3) * inst)
  }
  const nomeDe = (o) => o ? (o.name || o.type) : "-"
  const caminho = (o) => { const l = []; for (let p = o.parent; p && l.length < 3; p = p.parent) l.push(nomeDe(p)); return l.join(" < ") }
  const lista = [...vistos.keys()].map((o) => ({
    nome: nomeDe(o), pais: caminho(o), tipo: o.type, tris: tris(o), inst: o.isInstancedMesh ? o.count : 1,
    material: [].concat(o.material ?? []).map((m) => `${m.type}${m.name ? ":" + m.name : ""}${m.transparent ? "(transp)" : ""}`).join("+"),
    semCorte: o.frustumCulled === false, sombra: o.castShadow ? "projeta" : "",
    geo: `${o.geometry?.type ?? "-"}${o.geometry?.name ? ":" + o.geometry.name : ""}`, ud: Object.keys(o.userData ?? {}).slice(0, 3).join(","),
    caixa: (() => { const g = o.geometry; if (!g) return ""; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return b ? `${Math.round(b.min.x)},${Math.round(b.min.y)},${Math.round(b.min.z)} a ${Math.round(b.max.x)},${Math.round(b.max.y)},${Math.round(b.max.z)}` : "" })(),
    attrs: Object.keys(o.geometry?.attributes ?? {}).filter((k) => !["position", "normal", "uv"].includes(k)).join(","),
    cor: [].concat(o.material ?? []).map((m) => `${m.color ? "#" + m.color.getHexString() : ""}${m.emissive && m.emissive.getHex() ? " em#" + m.emissive.getHexString() : ""}${m.map ? " map:" + ((m.map.name || m.map.image?.src?.split("/").pop() || (m.map.image ? m.map.image.width + "x" + m.map.image.height : "?"))) : ""}${m.vertexColors ? " vcor" : ""}`).join("+"),
    pos: (() => { const e = o.matrixWorld.elements; return [e[12], e[13], e[14]].map(Math.round).join(",") })(),
  }))
  lista.sort((a, b) => b.tris - a.tris)
  const somaTris = lista.reduce((a, b) => a + b.tris, 0)
  return {
    objetos, autoUpdate, luzes, sombraLuzes, malhas, desenhadas: lista.length, semCorteDesenhadas: lista.filter((x) => x.semCorte).length,
    trisDesenhadas: somaTris, geometriasNaCena: geos.size, materiaisNaCena: mats.size,
    info: { geometrias: gl.info.memory.geometries, texturas: gl.info.memory.textures, programas: gl.info.programs?.length, calls: gl.info.render.calls, triangulos: gl.info.render.triangles },
    maiores: lista.slice(0, n),
  }
}, n)
