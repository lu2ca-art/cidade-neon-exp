// (24/12) o peso e o tamanho de cada obra do mundo do Raztro: bun scripts/mundo-raztro-conferir.ts
import { OBRAS_RAZTRO } from "../app/linha/disco/mundoRaztro"
import { desenharObra } from "../app/linha/estrada/mundoRaztroGeo"
let total = 0, ruim = 0
for (const o of OBRAS_RAZTRO) {
  const { p } = desenharObra(o.id); let r = 0, y = 0, nan = 0
  for (let i = 0; i < p.length; i += 3) { if (!Number.isFinite(p[i] + p[i + 1] + p[i + 2])) nan++; r = Math.max(r, Math.hypot(p[i], p[i + 2])); y = Math.max(y, p[i + 1]) }
  const mal = nan > 0 || r > o.raio + 12; if (mal) ruim++
  total += p.length / 9
  console.log(`${mal ? "RUIM" : "ok  "} ${o.nome.padEnd(26)} ${String(p.length / 9).padStart(6)} tri · raio ${r.toFixed(0)}/${o.raio} · alto ${y.toFixed(0)}/${o.alto}${nan ? ` · ${nan} NaN` : ""}`)
}
console.log(`total ${total} triângulos`)
process.exit(ruim ? 1 : 0)
