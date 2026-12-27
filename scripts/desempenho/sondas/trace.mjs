// o trace do Chrome nos trancos (27/12): dirige como o trancos.mjs e grava o trace entre DE e ATE ms
// (placa, compositor, linha do tempo). Cada quadro > LIMITE ms vira um marco no trace; para cada um,
// lista o que cada thread fazia na janela do quadro (a soma por nome de tarefa, as maiores primeiro).
//   BASE=http://localhost:PORTA node scripts/desempenho/sondas/trace.mjs [pasta]
// Saída: o resumo no console e o trace inteiro em <pasta>/trace.json (abre no chrome://tracing ou no Perfetto).
import { chromium } from "playwright"
import fs from "node:fs"
import { semear, entrarDirigindo } from "../save.mjs"
const out = process.argv[2] ?? "."
const DE = +(process.env.DE ?? 15_000), ATE = +(process.env.ATE ?? 30_000), LIMITE = +(process.env.LIMITE ?? 100)
const b = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] })
const page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
await page.addInitScript(() => localStorage.setItem("cidade-neon-analytics-consent", "essential"))
await semear(page)
await page.addInitScript((LIMITE) => {
  let ult = performance.now()
  const loop = (t) => { const dt = t - ult; ult = t; if (dt > LIMITE) console.timeStamp(`LONGO ${Math.round(dt)}`); requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
}, LIMITE)
page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 200)))
await page.goto(`${process.env.BASE}/linha?mapa=disco&medir${process.env.Q ?? ""}`)
await page.locator(".l-btn-entrar").click({ timeout: 20_000, force: true }).catch(() => console.log("(sem botão)"))
await entrarDirigindo(page, 12_000)
await page.keyboard.down("ArrowUp")
await page.waitForTimeout(3000 + DE)
const cdp = await page.context().newCDPSession(page)
const cats = ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame", "gpu", "gpu.service", "disabled-by-default-gpu.service", "viz", "cc", "toplevel", "blink", "v8", "disabled-by-default-v8.gc"]
await cdp.send("Tracing.start", { transferMode: "ReturnAsStream", traceConfig: { includedCategories: cats, recordMode: "recordContinuously" } })
await page.waitForTimeout(ATE - DE)
const fim = new Promise((ok) => cdp.once("Tracing.tracingComplete", ok))
await cdp.send("Tracing.end")
const { stream } = await fim
let txt = ""
for (;;) { const r = await cdp.send("IO.read", { handle: stream, size: 1 << 20 }); txt += r.base64Encoded ? Buffer.from(r.data, "base64").toString() : r.data; if (r.eof) break }
await cdp.send("IO.close", { handle: stream })
await b.close()
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/trace.json`, txt)
const ev = (JSON.parse(txt).traceEvents ?? JSON.parse(txt))
const nomeThread = new Map(), nomeProc = new Map()
for (const e of ev) if (e.ph === "M") { if (e.name === "thread_name") nomeThread.set(`${e.pid}:${e.tid}`, e.args.name); if (e.name === "process_name") nomeProc.set(e.pid, e.args.name) }
const fio = (e) => `${nomeProc.get(e.pid) ?? e.pid} · ${nomeThread.get(`${e.pid}:${e.tid}`) ?? e.tid}`
const marcos = ev.filter((e) => e.name === "TimeStamp" && /LONGO/.test(e.args?.data?.message ?? "")).map((e) => ({ ts: e.ts, ms: +e.args.data.message.split(" ")[1] }))
const completos = ev.filter((e) => e.ph === "X" && e.dur > 0)
console.log(`${marcos.length} quadros > ${LIMITE} ms no trace (${(ATE - DE) / 1000} s)`)
for (const m of marcos) {
  const ini = m.ts - m.ms * 1000, fimM = m.ts
  const por = new Map()
  for (const e of completos) {
    const a = Math.max(ini, e.ts), z = Math.min(fimM, e.ts + e.dur); if (z <= a) continue
    const k = fio(e); if (!por.has(k)) por.set(k, new Map())
    const t = por.get(k); t.set(e.name, (t.get(e.name) ?? 0) + (z - a) / 1000)
  }
  console.log(`\n── quadro de ${m.ms} ms ──`)
  for (const [k, t] of [...por].sort((x, y) => Math.max(...y[1].values()) - Math.max(...x[1].values())).slice(0, 6)) {
    console.log(`  ${k}`)
    for (const [n, ms] of [...t].sort((x, y) => y[1] - x[1]).slice(0, 6)) console.log(`     ${ms.toFixed(1).padStart(7)} ms  ${n}`)
  }
}
