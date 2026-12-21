// simula a corrida das trincheiras sem tela: o piloto automático dá as voltas
// com cada veículo; confere portões, voltas, chegada, rivais. bun scripts/sim-corrida.ts
// (21/12) a corrida tem 100 voltas e a única onda é o drift: o piloto faz drift
// e mede quanto tempo leva pro hyperlapse e pras 100 voltas. Sem drift, só a 1ª volta.
import { CORRIDA, FISICA, L_VOLTA, VEICULOS } from "../app/linha/trincheiras/corrida"
import { PASSO, corridaInicial, estadoInicial, passo, passoCorrida, piloto } from "../app/linha/trincheiras/fisica"

console.log("volta:", Math.round(L_VOLTA), "m ·", CORRIDA.voltas, "voltas")
const so = process.argv.includes("--so") ? process.argv[process.argv.indexOf("--so") + 1] : null
for (const v of VEICULOS) {
  if (so && so !== v) continue
  for (const drift of [true, false]) {
    const s = estadoInicial(), c = corridaInicial("contagem", v)
    let t = 0, hyperEm: number | null = null, bom = 0, nDrift = 0, batidas = 0, vmax = 0, tHyper = 0
    const limite = drift ? 3600 : 400
    while (c.fase !== "chegou" && t < limite && (drift || c.volta < 2)) {
      passo(s, piloto(s, drift), PASSO, FISICA[v], c.fase === "contagem", c.tempo)
      passoCorrida(c, s, PASSO, v, () => {})
      t += PASSO
      if (c.fase === "correndo") { if (s.hyper) tHyper += PASSO; else { nDrift++; if (s.drift.bom) bom++ } }
      if (s.aviso?.txt.startsWith("BATEU") && s.aviso.ate > c.tempo + 3 - PASSO * 1.5 && s.aviso.ate <= c.tempo + 3 + 1 - PASSO * 0.5) batidas++
      if (s.hyper && hyperEm == null) hyperEm = c.tempo
      vmax = Math.max(vmax, Math.hypot(s.vx, s.vz))
    }
    console.log(v, drift ? "DRIFT" : "sem drift", {
      fase: c.fase, tempo: c.tempo.toFixed(1), volta: `${c.volta}/${c.voltas}`, cp: c.cp,
      hyperlapseEm: hyperEm?.toFixed(1) ?? "—", noHyper: tHyper.toFixed(0), driftBomForaDoHyper: `${Math.round((100 * bom) / Math.max(1, nDrift))}%`,
      vmaxKmh: Math.round(vmax * 3.6), lugar: c.lugar,
    })
  }
}
