import fs from "node:fs"
const ler = (S, filtro) => {
  const m = {}
  for (const d of fs.readdirSync(S)) {
    if (!filtro.test(d)) continue
    const t = fs.readFileSync(`${S}/${d}/log.txt`, "utf8"), j = t.match(/\{\n "quadros"[\s\S]*?\n\}/); if (!j) continue
    const r = JSON.parse(j[0]), t0 = +t.match(/t0 (\d+)/)[1]
    r.gt50 = JSON.parse(t.match(/longos (\[.*\])/)[1]).filter(([a]) => a >= t0 && a <= t0 + 30500).length
    const g = d.replace(/-(antes|depois)$/, ""); (m[g] ??= {})[d.endsWith("antes") ? "antes" : "depois"] = r
  }
  return Object.values(m).filter((p) => p.antes && p.depois)
}
const pares = [...ler(".prova/saida", /^pc\d+-/), ...ler(".prova/saida-lente", /^l2-/), ...ler(".prova/saida-final", /^f\d+-/)]
const md = (l) => { const s = [...l].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const avg = (l) => l.reduce((a, b) => a + b, 0) / l.length
for (const k of ["msMedio", "p50", "p95", "gt50", "drawsMed", "trisMed"]) {
  const a = pares.map((p) => p.antes[k]), d = pares.map((p) => p.depois[k]), dif = pares.map((p) => p.depois[k] - p.antes[k])
  const melhor = dif.filter((x) => x < 0).length, pior = dif.filter((x) => x > 0).length
  console.log(`${k.padEnd(9)} n=${pares.length} antes média ${avg(a).toFixed(1)} mediana ${md(a).toFixed(1)} | depois média ${avg(d).toFixed(1)} mediana ${md(d).toFixed(1)} | diferença mediana por par ${md(dif).toFixed(1)} | depois melhor em ${melhor}, pior em ${pior}`)
}
// sem os 2 piores do depois (pc1, pc4)
const sem = pares.filter((p) => p.depois.msMedio < 30)
console.log("sem os 2 piores do depois:", sem.length, "pares; média antes", avg(sem.map((p) => p.antes.msMedio)).toFixed(1), "depois", avg(sem.map((p) => p.depois.msMedio)).toFixed(1))
