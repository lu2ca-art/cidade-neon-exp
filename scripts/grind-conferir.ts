// (24/12) confere o grind no bun, sem navegador: bun scripts/grind-conferir.ts
// encaixa na viga da Linha 9 e numa haste curva, ganha velocidade descendo, perde subindo
// (e volta escorregando), sai pela ponta e pelo pulo; o ímã do hyperlapse alcança mais longe
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { GRIND, HASTE_GEO, NOME_GRIND, direitaGrind, novoGrind, passoGrind, pontoTrilho, tentarEncaixe, trilhosDe, type EstadoGrind, type Trilhos } from "../app/linha/estrada/grind"
import { pilaresDoMundo } from "../app/linha/estrada/pistaQuadras"

let falhas = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "ok  " : "FALHA"} ${msg}`); if (!cond) falhas++ }
const DT = 1 / 60
const M = montarMundoDisco()
const T: Trilhos = trilhosDe(M)
const P = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 1 }

// corre até sair (ou até `max` s); devolve a saída, o tempo e a maior/menor |v|
function correr(g: EstadoGrind, max = 30) {
  let t = 0, vmax = Math.abs(g.v), vmin = Math.abs(g.v), inverteu = false
  const s0 = Math.sign(g.v)
  while (t < max) {
    const saiu = passoGrind(T, g, DT)
    t += DT
    vmax = Math.max(vmax, Math.abs(g.v)); vmin = Math.min(vmin, Math.abs(g.v))
    if (Math.sign(g.v) !== s0 && g.v !== 0) inverteu = true
    if (saiu) return { saiu, t, vmax, vmin, inverteu, v: g.v, s: g.s }
  }
  return { saiu: null, t, vmax, vmin, inverteu, v: g.v, s: g.s }
}

// ── as contas ──
const nH = T.hastes.length, nPil = pilaresDoMundo(M).length
ok(T.lista[0].tipo === "metro" && T.lista[0].laco, `o trilho 0 é a viga da Linha 9 (${T.lista[0].L.toFixed(0)} m, laço)`)
ok(nH > 0 && nH === nPil, `uma haste por pilar antigo: ${nH} hastes, ${nPil} pilares`)
const triA = 12 * nPil, triH = 2 * HASTE_GEO.anel * HASTE_GEO.ao
console.log(`     triângulos: antes ${triA} (caixa 12 × ${nPil}), agora ${triH * nH} (${triH} × ${nH}), 1 draw call`)

// ── 1. o metrô: cai em cima da viga num trecho plano, andando junto ──
const metro = T.lista[0]
let sPlano = -1, sDesce = -1
for (let s = 0; s < metro.L; s += 8) {
  pontoTrilho(metro, s, P)
  if (sPlano < 0 && Math.abs(P.ty) < 0.005) sPlano = s
  if (sDesce < 0 && P.ty < -0.1) {
    // um trecho que desce por uns 40 m
    let firme = true
    for (let k = 0; k < 40; k += 4) { pontoTrilho(metro, s + k, P); if (P.ty > -0.06) firme = false }
    if (firme) sDesce = s
  }
}
ok(sPlano >= 0, `achou um trecho plano na viga (s = ${sPlano.toFixed(0)})`)
{
  pontoTrilho(metro, sPlano, P)
  const g = novoGrind()
  const enc = tentarEncaixe(T, g, P.x + 1, P.y + 0.6, P.z, P.tx * 30, -6, P.tz * 30)
  ok(enc && g.trilho === 0, `metrô: caindo em cima da viga (1 m de lado, 0,6 m acima, -6 m/s) encaixa (trilho ${g.trilho})`)
  ok(Math.abs(Math.abs(g.v) - 30) < 4, `metrô: a velocidade se conserva no encaixe (${g.v.toFixed(1)} m/s)`)
  const g2 = novoGrind()
  ok(!tentarEncaixe(T, g2, P.x + 1, P.y + 0.6, P.z, -P.tz * 30, -6, P.tx * 30), "metrô: atravessado (90°) não encaixa")
  ok(!tentarEncaixe(T, g2, P.x - P.tz * 4, P.y + 0.6, P.z + P.tx * 4, P.tx * 30, -6, P.tz * 30), "metrô: a 4 m de lado não encaixa")
  ok(!tentarEncaixe(T, g2, P.x, P.y + 4, P.z, P.tx * 30, -6, P.tz * 30), "metrô: 4 m acima ainda não encaixa")
  // o pulo tira do trilho
  const r = passoGrind(T, g, DT, { pulo: true })
  ok(r === "pulo" && !g.ativo, "metrô: o pulo sai do trilho")
  ok(!tentarEncaixe(T, g, P.x, P.y, P.z, P.tx * 30, 0, P.tz * 30), "metrô: logo depois de sair, o mesmo trilho não puxa de volta")
}
ok(sDesce >= 0, `achou uma descida na viga (s = ${sDesce.toFixed(0)})`)
{
  pontoTrilho(metro, sDesce, P)
  const g = novoGrind()
  tentarEncaixe(T, g, P.x, P.y + 0.3, P.z, P.tx * 20, 0, P.tz * 20)
  const v0 = Math.abs(g.v)
  for (let k = 0; k < 60; k++) passoGrind(T, g, DT)
  ok(g.ativo && Math.abs(g.v) > v0 + 1, `metrô: 1 s descendo, ${v0.toFixed(1)} → ${Math.abs(g.v).toFixed(1)} m/s (ganhou)`)
  // o mesmo trecho no sentido contrário: subindo, freia
  pontoTrilho(metro, sDesce + 40, P)
  const h = novoGrind()
  tentarEncaixe(T, h, P.x, P.y + 0.3, P.z, -P.tx * 20, 0, -P.tz * 20)
  const w0 = Math.abs(h.v)
  for (let k = 0; k < 60; k++) passoGrind(T, h, DT)
  ok(h.ativo && Math.abs(h.v) < w0 - 1, `metrô: 1 s subindo, ${w0.toFixed(1)} → ${Math.abs(h.v).toFixed(1)} m/s (perdeu)`)
}

// ── 2. uma haste: a mais alta das medianas ──
const hs = [...T.hastes].sort((a, b) => a.h - b.h)
const H = hs[Math.floor(hs.length * 0.6)]
const tr = T.lista[H.trilho]
console.log(`     haste de teste: ${H.h.toFixed(1)} m de altura, ${tr.L.toFixed(0)} m de trilho`)
{
  // de cima: andando na beira da pista no rumo dela, na ponta da haste, encaixa e desce
  const fx = Math.sin(H.rumo), fz = Math.cos(H.rumo)
  const g = novoGrind()
  const enc = tentarEncaixe(T, g, H.x - fx * 0.5 + 1, H.y + 0.2, H.z - fz * 0.5, fx * 25, -1, fz * 25)
  ok(enc && g.trilho === H.trilho, `haste: pulando da pista na ponta dela, encaixa (trilho ${g.trilho})`)
  ok(g.v < 0, "haste: o sentido é pra baixo (do topo pro pé)")
  const r = correr(g)
  ok(r.saiu === "ponta" && r.s <= 0.01, `haste: sai pela ponta de baixo (o pé) em ${r.t.toFixed(1)} s`)
  ok(Math.abs(r.v) > 25 + 5, `haste: desceu ganhando, 25 → ${Math.abs(r.v).toFixed(1)} m/s (queda livre daria ${Math.sqrt(25 * 25 + 2 * GRIND.gravidade * H.h).toFixed(1)})`)
}
{
  // de baixo, devagar: sobe perdendo, para e volta escorregando, sai pelo pé
  pontoTrilho(tr, 0.5, P)
  const g = novoGrind()
  const enc = tentarEncaixe(T, g, P.x, P.y + 0.2, P.z, P.tx * 15, 0, P.tz * 15)
  ok(enc && g.trilho === H.trilho && g.v > 0, `haste: chegando pelo chão no pé dela, encaixa subindo (${g.v.toFixed(1)} m/s)`)
  const r = correr(g)
  ok(r.inverteu && r.saiu === "ponta" && r.s <= 0.01, `haste: subindo a 15 m/s não chega lá em cima: para, volta e sai pelo pé (${r.t.toFixed(1)} s)`)
}
{
  // de baixo, rápido: sobe perdendo e sai pela ponta de cima, na pista
  pontoTrilho(tr, 0.5, P)
  const g = novoGrind()
  const v0 = Math.sqrt(2 * GRIND.gravidade * H.h) + 20
  tentarEncaixe(T, g, P.x, P.y + 0.2, P.z, P.tx * v0, 0, P.tz * v0)
  const r = correr(g)
  ok(r.saiu === "ponta" && r.s >= tr.L - 0.01 && !r.inverteu, `haste: a ${v0.toFixed(0)} m/s sobe tudo e sai pela ponta de cima`)
  ok(Math.abs(r.v) < v0 - 10, `haste: subiu perdendo, ${v0.toFixed(1)} → ${Math.abs(r.v).toFixed(1)} m/s`)
  const pp = M.pousar(g.x, g.z, g.y + 0.5, g.tx, g.tz, GRIND.pistaMargem)
  ok(!!pp && Math.abs(pp.y - g.y) < 1.5, `haste: a ponta de cima dá na pista (${pp ? (pp.y - g.y).toFixed(2) : "nenhuma"} m)`)
}

// ── 4. skate 3 (24/12): só de cima, o tipo pelo ângulo, a velocidade que entra, o equilíbrio ──
{
  pontoTrilho(metro, sPlano, P)
  const g = novoGrind()
  ok(!tentarEncaixe(T, g, P.x, P.y - 1, P.z, P.tx * 30, 0, P.tz * 30), `skate: 1 m ABAIXO do topo da viga não encaixa (só de cima; tolAbaixo ${GRIND.tolAbaixo} m)`)
  ok(tentarEncaixe(T, g, P.x, P.y - 0.3, P.z, P.tx * 30, 0, P.tz * 30) && g.tipo === 0, `skate: reto (0°) é ${NOME_GRIND[g.tipo]} e guarda a velocidade (${Math.abs(g.v).toFixed(1)} de 30 m/s)`)
  // a 40°: crooked, entra com menos e raspa mais
  const a = (40 * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a)
  const vx = (P.tx * c - P.tz * sn) * 30, vz = (P.tz * c + P.tx * sn) * 30
  const h = novoGrind()
  ok(tentarEncaixe(T, h, P.x, P.y + 0.3, P.z, vx, 0, vz) && h.tipo === 1, `skate: a 40° é ${NOME_GRIND[h.tipo]}`)
  const esp = 30 * (GRIND.guardaBase + (1 - GRIND.guardaBase) * c)
  ok(Math.abs(Math.abs(h.v) - esp) < 0.5, `skate: o crooked entra com ${Math.abs(h.v).toFixed(1)} m/s (≈ ${esp.toFixed(1)}; o 50-50, 30)`)
  const g2 = novoGrind(), h2 = novoGrind()
  tentarEncaixe(T, g2, P.x, P.y + 0.3, P.z, P.tx * 20, 0, P.tz * 20)
  tentarEncaixe(T, h2, P.x, P.y + 0.3, P.z, P.tx * 20, 0, P.tz * 20); h2.tipo = 1
  const v0 = Math.abs(g2.v)
  for (let k = 0; k < 60; k++) { passoGrind(T, g2, DT); passoGrind(T, h2, DT) }
  ok(v0 - Math.abs(h2.v) > v0 - Math.abs(g2.v) + 1, `skate: em 1 s o crooked perde ${(v0 - Math.abs(h2.v)).toFixed(1)} m/s, o 50-50 ${(v0 - Math.abs(g2.v)).toFixed(1)}`)
  // o equilíbrio: sem tocar, cai em uns segundos, pro lado que pendia
  const e = novoGrind()
  tentarEncaixe(T, e, P.x, P.y + 0.3, P.z, P.tx * 25, 0, P.tz * 25)
  let t = 0, saiu: ReturnType<typeof passoGrind> = null
  while (t < 20 && !saiu) { saiu = passoGrind(T, e, DT, { equilibrio: true }); t += DT }
  ok(saiu === "queda" && t > 2 && t < 5, `skate: sem tocar nas setas cai do trilho em ${t.toFixed(1)} s (${saiu})`)
  // segurando a seta contra o lado que pende, fica 15 s
  const f = novoGrind()
  tentarEncaixe(T, f, P.x, P.y + 0.3, P.z, P.tx * 25, 0, P.tz * 25)
  let t2 = 0, s2: ReturnType<typeof passoGrind> = null, bmax = 0
  while (t2 < 15 && !s2) { s2 = passoGrind(T, f, DT, { equilibrio: true, lado: -Math.sign(f.bal + f.balW * 0.5) }); t2 += DT; bmax = Math.max(bmax, Math.abs(f.bal)) }
  ok(!s2 && f.ativo, `skate: empurrando contra o lado que pende, fica 15 s no trilho (|bal| máx ${bmax.toFixed(2)})`)
  // a direita do trilho é perpendicular ao sentido (pro ollie de lado e pra queda)
  const r = direitaGrind(f, { x: 0, z: 0 }), sg = f.v < 0 ? -1 : 1
  ok(Math.abs(r.x * f.tx * sg + r.z * f.tz * sg) < 1e-3 && Math.abs(Math.hypot(r.x, r.z) - 1) < 1e-6 && f.tz * sg * r.x - f.tx * sg * r.z < 0, "skate: a direita do trilho é perpendicular e fica à direita (frente × cima)")
  // o hyperlapse não tem equilíbrio
  const hy = novoGrind()
  tentarEncaixe(T, hy, P.x, P.y + 0.3, P.z, P.tx * 25, 0, P.tz * 25)
  let s3: ReturnType<typeof passoGrind> = null
  for (let k = 0; k < 600 && !s3; k++) s3 = passoGrind(T, hy, DT, { equilibrio: true, hyper: true })
  ok(!s3, "skate: no hyperlapse não cai (sem equilíbrio)")
}

// ── 3. o hyperlapse: o ímã alcança mais longe ──
{
  pontoTrilho(metro, sPlano, P)
  const lx = -P.tz, lz = P.tx, d = (GRIND.raio + GRIND.raioHyper) / 2
  const a = novoGrind(), b = novoGrind()
  ok(!tentarEncaixe(T, a, P.x + lx * d, P.y, P.z + lz * d, P.tx * 300, 0, P.tz * 300, false), `hyperlapse: a ${d.toFixed(1)} m de lado, normal não encaixa`)
  ok(tentarEncaixe(T, b, P.x + lx * d, P.y, P.z + lz * d, P.tx * 300, 0, P.tz * 300, true), `hyperlapse: a ${d.toFixed(1)} m de lado, no hyperlapse encaixa`)
  const v0 = Math.abs(b.v)
  for (let k = 0; k < 60; k++) passoGrind(T, b, DT, { hyper: true })
  ok(b.ativo && Math.abs(b.v) > v0 * 0.9, `hyperlapse: no trilho segue rápido (${v0.toFixed(0)} → ${Math.abs(b.v).toFixed(0)} m/s, sem atrito)`)
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
