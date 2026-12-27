// conferência sem tela (J1): cadeados e músicas no save da feira, depois de cada missão, e no de antes da CHUVA
import { PORTAS, CONFIG13, trancado, MISSOES13, type PortaId } from "../app/linha/disco/portas"
import { pedidoDaPorta } from "../app/linha/disco/vitrine"
import { menuDo, PALCOS_CARREIRA } from "../app/linha/disco/palcos"
import { cartoesDe } from "../app/linha/disco/cartoes"
import { cidadeLiberada } from "../app/linha/disco/cidadeLiberada"
import { episodiosAbertos } from "../app/linha/disco/episodios"
import type { HistoriaDisco } from "../app/linha/disco/historia"
const saves: [string, HistoriaDisco][] = [
  ["feira (nada feito)", { fase: "carreira", holo: true } as HistoriaDisco],
  ["depois da Rollercoaster", { fase: "carreira", holo: true, feitas13: ["nizzy"], portas: ["parque"] } as HistoriaDisco],
  ["Rollercoaster+Ella+Tony", { fase: "carreira", holo: true, feitas13: ["nizzy", "ella", "tony"], portas: ["parque", "galeria", "canteiros"] } as HistoriaDisco],
]
console.log("CONFIG13.trancar =", JSON.stringify(CONFIG13.trancar))
for (const [nome, h] of saves) {
  const trancas = (Object.keys(PORTAS) as PortaId[]).map((p) => [p, trancado(h, p), pedidoDaPorta(h, p, "entrar")]).filter(([, a, b]) => a || b)
  const palcos = (PALCOS_CARREIRA as { id: string }[]).map((p) => { const m = menuDo(h, p as never); return `${p.id}: ${m.filter((x) => x.livre).length}/${m.length} livres (fechadas: ${m.filter((x) => !x.livre).map((x) => x.faixa).join(",") || "-"})` })
  console.log(`\n== ${nome}\n cadeados: ${trancas.length ? JSON.stringify(trancas) : "nenhum"}\n episódios abertos: ${episodiosAbertos(h).map((e) => e.id).join(",")}\n cartões: ${cartoesDe(h).map((c) => `${c.ep.id}=${c.estado}`).join(" ")}\n cidade liberada: ${cidadeLiberada(h)}\n palcos:\n  ${palcos.join("\n  ")}`)
}
