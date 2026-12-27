// QUEM TRAVA, PELA CIDADE TODA: põe a Kombi em várias pistas, espera assentar, dirige e grava o perfil de
// funções pelo trace do Chrome (o quadro e a amostra saem no MESMO relógio, ao contrário do dentro.mjs).
// Cada quadro > LIMITE ms sai com o lugar e as funções que mais rodaram nele (tempo próprio + filhos).
//   BASE=http://localhost:3121 PISTAS=0,3,6 SEG=20 LIMITE=60 node scripts/desempenho/sondas/rota.mjs
import { chromium } from "playwright"
import { semear, entrarDirigindo } from "../save.mjs"
const BASE = process.env.BASE, SEG = +(process.env.SEG ?? 20), LIMITE = +(process.env.LIMITE ?? 60), pistas = (process.env.PISTAS ?? "0,3,6").split(",").map(Number)
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 200)))
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential")); await semear(page)
await page.addInitScript((L) => { let u = performance.now(); const f = () => { const t = performance.now(), dt = t - u; u = t; if (dt > L) { const j = window.__jogo ?? {}; console.timeStamp(`LONGO ${dt.toFixed(1)} via${j.via}:${Math.round(j.u ?? 0)}`) } window.__n = (window.__n ?? 0) + 1; requestAnimationFrame(f) }; requestAnimationFrame(f) }, LIMITE)
await page.goto(`${BASE}/linha?mapa=disco&medir&dpr=1`)
await page.locator(".l-btn-entrar").click({ timeout: 25_000, force: true }).catch(() => {})
await entrarDirigindo(page, 8000)
const c = await page.context().newCDPSession(page), fontes = new Map()
const codigo = async (cf) => { if (!cf.url?.startsWith("http")) return cf.functionName; if (!fontes.has(cf.url)) fontes.set(cf.url, (await (await fetch(cf.url)).text()).split("\n")); return `${cf.functionName || "(anon)"} «${(fontes.get(cf.url)[cf.lineNumber] ?? "").slice(cf.columnNumber, cf.columnNumber + 130)}»` }
const onde = () => page.evaluate(() => { const j = window.__jogo; return `via ${j.via} u ${Math.round(j.u)} v ${Math.round(j.v)}` })
for (const i of pistas) {
  const nome = await page.evaluate((i) => { const M = window.__M, j = window.__jogo, p = M.pistas[i % M.pistas.length]; j.via = p.ida; j.u = M.vias[p.ida].L * 0.2; return `${p.nome} (${Math.round(M.vias[p.ida].L)} m)` }, i)
  await page.waitForTimeout(6000); const de = await onde(); const n0 = await page.evaluate(() => window.__n)
  await c.send("Tracing.start", { transferMode: "ReturnAsStream", traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-v8.cpu_profiler", "v8", "disabled-by-default-v8.gc"], excludedCategories: ["*"] } })
  await page.waitForTimeout(1500); await page.evaluate(() => console.timeStamp("VALE")) // ligar o gravador trava um quadro: esse não conta
  await page.waitForTimeout(SEG * 1000)
  const fim = new Promise((ok) => c.once("Tracing.tracingComplete", ok)); await c.send("Tracing.end"); const { stream } = await fim
  const quadros = (await page.evaluate(() => window.__n)) - n0
  let txt = ""; for (;;) { const r = await c.send("IO.read", { handle: stream, size: 1 << 20 }); txt += r.base64Encoded ? Buffer.from(r.data, "base64").toString() : r.data; if (r.eof) break }
  await c.send("IO.close", { handle: stream }); const j = JSON.parse(txt), ev = j.traceEvents ?? j
  const vale = ev.find((e) => e.name === "TimeStamp" && e.args?.data?.message === "VALE")?.ts ?? 0
  const marcos = ev.filter((e) => e.ts > vale && e.name === "TimeStamp" && /^LONGO/.test(e.args?.data?.message ?? "")).map((e) => { const [, ms, p] = e.args.data.message.split(" "); return { ts: e.ts, ms: +ms, p, pid: e.pid, tid: e.tid } })
  const perfis = new Map(); for (const e of ev) if (e.name === "Profile") perfis.set(`${e.pid}:${e.id}`, { pid: e.pid, tid: e.tid, t: e.args.data.startTime, nos: new Map(), am: [] })
  for (const e of ev.filter((e) => e.name === "ProfileChunk").sort((a, z) => a.ts - z.ts)) { const p = perfis.get(`${e.pid}:${e.id}`), d = e.args.data; if (!p) continue; for (const n of d.cpuProfile?.nodes ?? []) p.nos.set(n.id, n); (d.cpuProfile?.samples ?? []).forEach((id, k) => { p.t += d.timeDeltas[k]; p.am.push([p.t, id]) }) }
  console.log(`\n═══ pista ${i} ${nome}: de ${de} até ${await onde()}, ${quadros} quadros, ${marcos.length} acima de ${LIMITE} ms; ${(txt.length / 1e6) | 0} MB`)
  for (const m of marcos) {
    const p = [...perfis.values()].find((p) => p.pid === m.pid && p.tid === m.tid); if (!p) { console.log(`■ ${m.ms} ms em ${m.p}: sem perfil`); continue }
    const am = p.am.filter(([t]) => t >= m.ts - m.ms * 1000 && t <= m.ts), tot = new Map(); let idle = 0
    for (const [, id] of am) { const v = new Set(); if (/idle/.test(p.nos.get(id)?.callFrame.functionName)) idle++; for (let k = id; k; k = p.nos.get(k)?.parent) { const cf = p.nos.get(k)?.callFrame; if (!cf) break; const h = `${cf.url}:${cf.lineNumber}:${cf.columnNumber}:${cf.functionName}`; if (v.has(h)) continue; v.add(h); const o = tot.get(h) ?? { cf, n: 0 }; o.n++; tot.set(h, o) } }
    const ms = (n) => Math.round((n / Math.max(1, am.length)) * m.ms), gc = ev.filter((e) => e.pid === m.pid && e.tid === m.tid && /^(MinorGC|MajorGC)$/.test(e.name) && e.ts < m.ts && e.ts + (e.dur ?? 0) > m.ts - m.ms * 1000).reduce((s, e) => s + e.dur / 1000, 0)
    console.log(`■ ${m.ms} ms em ${m.p}  (${am.length} amostras, ocioso ${ms(idle)}, lixo ${Math.round(gc)})`)
    let k = 0; for (const o of [...tot.values()].filter((o) => !/^\((root|idle)/.test(o.cf.functionName)).sort((a, z) => z.n - a.n)) if (ms(o.n) >= Math.max(12, m.ms * 0.18) && k++ < +(process.env.TOPO ?? 22)) console.log(`   ${String(ms(o.n)).padStart(4)} ms  ${await codigo(o.cf)}`)
  }
}
await b.close()
