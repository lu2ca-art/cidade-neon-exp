// (23/12, mapa da cratera) monta o mundo do disco e conta o que vai pro chão:
// os pilares das pistas, as ruínas, as casas do anel, e (com MAPA_SO_CRATERA) o que fica.
//   bun scripts/contar-cratera.ts
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { pilaresDoMundo } from "../app/linha/estrada/pistaQuadras"
import { ruinasNoMundo } from "../app/linha/estrada/ruinas"
import { casasDoAnel } from "../app/linha/estrada/casasAnel"

const M = montarMundoDisco()
const pil = pilaresDoMundo(M)
const ru = ruinasNoMundo(M)
const ca = casasDoAnel(M, ru.colisores)
console.log(`vias: ${M.vias.length}`)
console.log(`pilares das pistas: ${pil.length}`)
console.log(`ruínas (peças postas): ${ru.postas.length}, colisores: ${ru.colisores.length / 9}`)
console.log(`casas do anel: ${ca.casas.length}`)

import { MAPA_SO_CRATERA } from "../app/linha/estrada/mapaCratera"
import { prediosNoDeserto } from "../app/linha/estrada/prediosNoDeserto"
import { lixoNoChao } from "../app/linha/estrada/chao"
const pd = prediosNoDeserto(M), lx = lixoNoChao(M)
console.log(`o deserto espalhado (21/12): prédios ${pd.postos.length}, lixo ${lx.carros.length} carros + ${lx.pneus.length} pneus`)
import { CHAO_LUGARES } from "../app/linha/disco/historia"
console.log(`MAPA_SO_CRATERA = ${MAPA_SO_CRATERA}: montados no jogo → ruínas ${MAPA_SO_CRATERA ? 0 : ru.postas.length}, casas do anel ${MAPA_SO_CRATERA ? 0 : ca.casas.length}, prédios procedurais ${MAPA_SO_CRATERA ? "0" : "todos"}, bairro antigo (Suburbio) ${MAPA_SO_CRATERA ? "fora" : "dentro"}, prédios do deserto ${MAPA_SO_CRATERA ? 0 : pd.postos.length}, lixo ${MAPA_SO_CRATERA ? 0 : lx.carros.length + lx.pneus.length}`)
console.log(`lugares do chão (ficam): ${Object.keys(CHAO_LUGARES).length}, torres: ${M.torres.length}, pistas: ${M.pistas.length}`)

import { geoPieres, pieresDoMundo } from "../app/linha/estrada/pier"
const pi = pieresDoMundo(M)
const gp = geoPieres(M, pi)
console.log(`píeres: ${pi.length} (${pi.map((p) => p.id).join(", ")}); madeira: ${gp.madeira.getAttribute("position").count} vértices, ${(gp.madeira.index ? gp.madeira.index.count : gp.madeira.getAttribute("position").count) / 3} triângulos, 1 malha + 1 de lanternas`)
