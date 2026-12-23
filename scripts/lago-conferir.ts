// (21/12) confere o lago seco no bun, sem navegador: bun scripts/lago-conferir.ts
// chão no centro ≈ -fundo (relativo ao chão de fora), na beira ≈ 0, a malha contínua,
// as bocas no lugar e nenhum lugar de missão em cima de pista/torre
import { CRATERA, LAGO, beiraLago, bocaDoLago, CHAO_LUGARES } from "../app/linha/disco/historia"
import { alturaExata, chaoEm, geoChao, naBoca } from "../app/linha/estrada/chao"
import { yDaBoca } from "../app/linha/estrada/lago"
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"

let falhas = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "ok  " : "FALHA"} ${msg}`); if (!cond) falhas++ }
const ref = (x: number, z: number) => alturaExata(x, z)

// o centro e o fundo plano
const c = chaoEm(CRATERA.x, CRATERA.z) - ref(CRATERA.x, CRATERA.z)
ok(Math.abs(c + LAGO.fundo) < 3, `centro: ${c.toFixed(1)} m (esperado ≈ -${LAGO.fundo})`)
for (const g of [0, 90, 200, 300]) {
  const a = (g * Math.PI) / 180, x = CRATERA.x + Math.cos(a) * 100, z = CRATERA.z + Math.sin(a) * 100
  const h = chaoEm(x, z) - ref(x, z)
  ok(Math.abs(h + LAGO.fundo) < 3, `fundo plano a 100 m, ${g}°: ${h.toFixed(1)}`)
}
// a beira (um pouco pra dentro e pra fora) e a continuidade ao longo de raios
let pior = 0, ondePior = ""
for (let g = 0; g < 360; g += 7) {
  const a = (g * Math.PI) / 180, B = beiraLago(a)
  const xi = CRATERA.x + Math.cos(a) * (B - 0.5), zi = CRATERA.z + Math.sin(a) * (B - 0.5)
  const xo = CRATERA.x + Math.cos(a) * (B + 1), zo = CRATERA.z + Math.sin(a) * (B + 1)
  const hi = chaoEm(xi, zi) - ref(xi, zi), ho = chaoEm(xo, zo) - ref(xo, zo)
  if (Math.abs(hi) > 12 || Math.abs(ho) > 2) ok(false, `beira ${g}°: dentro ${hi.toFixed(1)}, fora ${ho.toFixed(1)}`)
  // anda do centro até fora da beira de 1 em 1 m: o maior degrau entre dois passos
  let ant = chaoEm(CRATERA.x, CRATERA.z)
  for (let d = 1; d < B + 60; d++) {
    const h = chaoEm(CRATERA.x + Math.cos(a) * d, CRATERA.z + Math.sin(a) * d)
    // o degrau esperado: a parede pode cair a pique (a beira); o que não pode é buraco na malha
    const esperado = Math.abs(LAGO.fundo * (Math.pow(Math.max(0, 1 - (d - 1 - LAGO.fundoPlano) / (B - LAGO.fundoPlano)), LAGO.forma) - Math.pow(Math.max(0, 1 - (d - LAGO.fundoPlano) / (B - LAGO.fundoPlano)), LAGO.forma)))
    const passo = Math.abs(h - ant) - esperado
    if (passo > pior) { pior = passo; ondePior = `${g}° a ${d} m` }
    ant = h
  }
}
// (22/12) a beira nova é redonda (beiraLago, sem bicos): nenhum raio atravessa a parede de lado,
// então o degrau é só o da malha (antes, no bico da beiraCratera, aceitava até 25 m)
ok(pior < 6, `maior degrau a mais que a parede pede: ${pior.toFixed(1)} m (${ondePior})`)
// a beira: redonda, perto do raio do LAGO, e sem bico (de 0,1° em 0,1° nunca pula mais que 1 m)
{
  let mn = Infinity, mx = 0, salto = 0
  for (let g = 0; g < 3600; g++) {
    const B = beiraLago((g * Math.PI) / 1800), B2 = beiraLago(((g + 1) * Math.PI) / 1800)
    mn = Math.min(mn, B); mx = Math.max(mx, B); salto = Math.max(salto, Math.abs(B2 - B))
  }
  ok(mn > LAGO.raio * 0.75 && mx < LAGO.raio * 1.25 && salto < 1, `beira de ${mn.toFixed(0)} a ${mx.toFixed(0)} m (raio ${LAGO.raio}), o maior pulo em 0,1°: ${salto.toFixed(2)} m`)
}
// as bocas: o patamar no lugar, plano, e a boca vale pros túneis
for (let n = 0; n < LAGO.bocas.rumos.length; n++) {
  const b = bocaDoLago(n), y = yDaBoca(n)
  const frente = chaoEm(b.x - b.ax * 8, b.z - b.az * 8)
  const prof = ref(b.x, b.z) - frente
  ok(Math.abs(prof - LAGO.fundo * LAGO.bocas.altura) < 4, `boca ${n} (${LAGO.bocas.rumos[n]}°): ${b.x.toFixed(0)}, ${b.z.toFixed(0)}; o patamar a ${prof.toFixed(1)} m de fundo (${y.toFixed(1)})`)
  ok(naBoca(b.x - b.ax * 8, b.z - b.az * 8), `boca ${n}: na frente do cano leva pros túneis`)
  const lado = Math.abs(chaoEm(b.x - b.ax * 20 + b.az * 10, b.z - b.az * 20 - b.ax * 10) - frente)
  ok(lado < 1, `boca ${n}: o patamar é plano (${lado.toFixed(2)} m de desnível)`)
}
ok(naBoca(CHAO_LUGARES.tuneis.x, CHAO_LUGARES.tuneis.z), `o lugar dos túneis (${CHAO_LUGARES.tuneis.x.toFixed(0)}, ${CHAO_LUGARES.tuneis.z.toFixed(0)}) é a frente da boca principal`)

// as missões da margem (e as peças que saíram do lago): fora do lago, longe de pista/torre
{
  const M = montarMundoDisco()
  for (const id of ["bar", "oficina", "ginasio", "discos", "feira", "painel", "lavadora", "ventilador", "quadra", "galeria", "batida", "flores", "brecho", "torre"] as const) {
    const l = CHAO_LUGARES[id], dx = l.x - CRATERA.x, dz = l.z - CRATERA.z
    const fora = Math.hypot(dx, dz) - beiraLago(Math.atan2(dz, dx))
    ok(fora > 20 && M.livre(l.x, l.z, 0), `${id}: ${fora.toFixed(0)} m fora da beira, ${M.livre(l.x, l.z, 0) ? "livre" : "EM CIMA DE PISTA/TORRE"}`)
  }
}
// as pistas que passam em cima do lago: todas no alto (nenhuma no chão, senão a Kombi cai 420 m)
{
  const M = montarMundoDisco()
  const nomes = new Map<number, string>()
  for (const p of M.pistas) { nomes.set(p.ida, `${p.nome} (ida)`); nomes.set(p.volta, `${p.nome} (volta)`) }
  M.vias.forEach((v, vi) => {
    let n = 0, baixa = Infinity
    for (let i = 0; i < v.n; i++) {
      const dx = v.px[i] - CRATERA.x, dz = v.pz[i] - CRATERA.z
      if (Math.hypot(dx, dz) > beiraLago(Math.atan2(dz, dx)) + 10) continue
      n++; baixa = Math.min(baixa, v.py[i] - ref(v.px[i], v.pz[i]))
    }
    if (n) ok(baixa > 5, `pista ${nomes.get(vi) ?? v.id} passa ${n * 2} m em cima do lago, no mínimo ${baixa.toFixed(1)} m acima da beira`)
  })
}
// (23/12, o chão transparente) todo triângulo do lago com a face da frente pra cima (o
// material é FrontSide: virado pra baixo, o chão some e aparece o que tem embaixo)
{
  const g = geoChao()
  const P = g.attributes.position.array as ArrayLike<number>, A = g.attributes.areia.array as ArrayLike<number>
  const ix = g.index ? (g.index.array as ArrayLike<number>) : null, n = ix ? ix.length : P.length / 3
  let cima = 0, baixo = 0
  for (let t = 0; t < n; t += 3) {
    const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2
    if (!(A[a] < 0)) continue
    const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vz = P[c * 3 + 2] - P[a * 3 + 2]
    if (uz * vx - ux * vz > 0) cima++; else baixo++
  }
  ok(baixo === 0 && cima > 0, `faces do lago pra cima: ${cima}, pra baixo: ${baixo}`)
  g.dispose()
}
export const resultado = { falhas }
if (import.meta.main) { console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo"); process.exit(falhas ? 1 : 0) }
