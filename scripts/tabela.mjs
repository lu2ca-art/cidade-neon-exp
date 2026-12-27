import fs from "node:fs"
const S = process.argv[2] ?? ".prova/saida"
const linhas = []
for (const d of fs.readdirSync(S).sort()) {
  const f = `${S}/${d}/log.txt`; if (!fs.existsSync(f)) continue
  const t = fs.readFileSync(f, "utf8")
  const j = t.match(/\{\n "quadros"[\s\S]*?\n\}/); if (!j) continue
  const r = JSON.parse(j[0])
  const t0 = +(t.match(/t0 (\d+)/)?.[1] ?? 0)
  const longos = JSON.parse(t.match(/longos (\[.*\])/)?.[1] ?? "[]").filter(([a]) => a >= t0 && a <= t0 + 30500)
  const dens = (t.match(/densidades (.*)/)?.[1] ?? "").trim().split(" ").map(Number)
  const links = JSON.parse(fs.readFileSync(`${S}/${d}/disco-links.json`, "utf8")).filter((l) => l.t >= t0).length
  const [grupo, lado] = [d.replace(/-(antes|depois)$/, ""), d.endsWith("antes") ? "antes" : "depois"]
  linhas.push({ grupo, lado, ...r, estado: undefined, gt50: longos.length, compilouNoMeio: links, dens: `${Math.min(...dens)}–${Math.max(...dens)}`, densMed: +(dens.reduce((a, b) => a + b, 0) / dens.length).toFixed(2) })
}
const tipo = (g) => g.replace(/\d+$/, "")
const med = (l, k) => +(l.reduce((a, b) => a + b[k], 0) / l.length).toFixed(1)
for (const l of linhas) console.log([l.grupo, l.lado, l.msMedio, l.p50, l.p95, l.gt50, l.drawsMed, Math.round(l.trisMed / 1000), l.dens, l.compilouNoMeio].join("\t"))
console.log("\nmédias")
for (const t of [...new Set(linhas.map((l) => tipo(l.grupo)))]) for (const lado of ["antes", "depois"]) {
  const l = linhas.filter((x) => tipo(x.grupo) === t && x.lado === lado); if (!l.length) continue
  console.log([t, lado, l.length, med(l, "msMedio"), med(l, "p50"), med(l, "p95"), med(l, "gt50"), med(l, "drawsMed"), Math.round(med(l, "trisMed") / 1000), med(l, "densMed"), med(l, "compilouNoMeio")].join("\t"))
}
// desvio da média por rodada (ruído)
for (const t of [...new Set(linhas.map((l) => tipo(l.grupo)))]) for (const lado of ["antes", "depois"]) {
  const l = linhas.filter((x) => tipo(x.grupo) === t && x.lado === lado).map((x) => x.msMedio); if (l.length < 2) continue
  const m = l.reduce((a, b) => a + b, 0) / l.length, sd = Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / (l.length - 1))
  console.log(`dp ${t} ${lado}: média ${m.toFixed(2)} ± ${sd.toFixed(2)} (min ${Math.min(...l)} máx ${Math.max(...l)})`)
}
