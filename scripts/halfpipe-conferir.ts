// confere o half-pipe dos túneis (23/12, halfpipe.ts + fisica.ts), sem desenhar:
// bun scripts/halfpipe-conferir.ts (sai com código 1 se algo falhar)
import { A1, BANDA, HALFPIPE, PH, PLOOP, perimetroDe, secao } from "../app/linha/trincheiras/halfpipe"
import { estadoInicial, passo, type Entrada, type Estado } from "../app/linha/trincheiras/fisica"
import { FISICA } from "../app/linha/trincheiras/corrida"
import { AVENIDAS, LEITO, MEIA, RAIO_MIN, SALOES, TETO, VOLTA, ondeEsta, raioMinimo } from "../app/linha/trincheiras/mapa"
const CUM_VOLTA = (() => { const c = [0]; for (let k = 1; k <= VOLTA.length; k++) { const a = VOLTA[k - 1], b = VOLTA[k % VOLTA.length]; c.push(c[k - 1] + Math.hypot(b.x - a.x, b.z - a.z)) } return c })()
import { DRIFT } from "../app/linha/trincheiras/drift"

const dt = 1 / 120
let falhas = 0
const ok = (cond: boolean, txt: string) => { console.log(cond ? "ok  " : "FALHOU", txt); if (!cond) falhas++ }
const V = FISICA.patins

// 0. (23/12, o dono: "tem pontos super quebrados, suaviza tudo") a linha do meio dos rios:
// pontos a passo constante, sem quina (o ângulo entre um quadro e o próximo), a curva
// nunca fecha mais que o túnel aguenta (a parede de dentro não se dobra), a largura igual
// em todo lugar e nas emendas com os salões um rio não entra no outro
{
  let passoMax = 0, angMax = 0, rMin = Infinity, cruzou = 0
  for (const a of AVENIDAS) {
    const p = a.pts
    for (let k = 1; k < p.length; k++) passoMax = Math.max(passoMax, Math.abs(Math.hypot(p[k].x - p[k - 1].x, p[k].z - p[k - 1].z) - 2))
    for (let k = 1; k < p.length - 1; k++) {
      const ax = p[k].x - p[k - 1].x, az = p[k].z - p[k - 1].z, bx = p[k + 1].x - p[k].x, bz = p[k + 1].z - p[k].z
      angMax = Math.max(angMax, Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)))
    }
    rMin = Math.min(rMin, raioMinimo(p))
  }
  // as emendas: fora dos salões, o tubo de um rio não encosta no de outro
  const fora = (q: { x: number; z: number }) => SALOES.every((t) => Math.hypot(q.x - t.c.x, q.z - t.c.z) > t.r + 1)
  for (let i = 0; i < AVENIDAS.length; i++) for (let j = i + 1; j < AVENIDAS.length; j++) {
    for (const q of AVENIDAS[i].pts) { if (!fora(q)) continue; for (const w of AVENIDAS[j].pts) if (fora(w) && Math.hypot(q.x - w.x, q.z - w.z) < 2 * MEIA) { cruzou++; break } }
  }
  ok(passoMax < 0.05, `a linha do meio a passo constante (2 m ± ${passoMax.toFixed(3)})`)
  ok(angMax < 7 * Math.PI / 180, `sem quina: o maior ângulo de um quadro pro próximo é ${(angMax * 180 / Math.PI).toFixed(2)}° (< 7°, a junta no salão)`)
  ok(cruzou === 0, `nas emendas com os salões um rio não entra no outro (${cruzou} pontos)`)
  ok(rMin > MEIA * 1.1, `a curva mais fechada tem raio ${rMin.toFixed(1)} m (> o raio do tubo ${MEIA} m: a parede de dentro não se dobra; nos rios ≥ ${RAIO_MIN} m, nas juntas dos salões menos)`)
}
// (23/12, o dono: "os canos parem de quebrar, fluxo livre por toda a superfície") a volta
// inteira é UM tubo: andando de 1 em 1 m pela volta (os salões incluídos), em 5 lugares da
// seção (o fundo, as paredes, perto do vidro), o ponto está sempre no tubo (nunca no salão),
// a linha do meio mais perto anda 1 m (sem salto, sem buraco) e o rumo dela não quebra
{
  const L = CUM_VOLTA[CUM_VOLTA.length - 1]
  let fora = 0, salto = 0, quebra = 0, nada = 0, n = 0, rente = 0
  const ant: ({ px: number; pz: number; tx: number; tz: number } | null)[] = [null, null, null, null, null]
  for (let d = 0; d < L; d += 1) {
    const k = Math.min(VOLTA.length - 2, CUM_VOLTA.findIndex((c) => c > d) - 1), a = VOLTA[k], b = VOLTA[(k + 1) % VOLTA.length]
    const f = (d - CUM_VOLTA[k]) / Math.max(1e-9, CUM_VOLTA[k + 1] - CUM_VOLTA[k]), tx0 = b.x - a.x, tz0 = b.z - a.z, tl = Math.hypot(tx0, tz0)
    const x0 = a.x + tx0 * f, z0 = a.z + tz0 * f, nx = -tz0 / tl, nz = tx0 / tl
    ;[-13, -7, 0, 7, 13].forEach((l, j) => {
      const o = ondeEsta(x0 + nx * l, z0 + nz * l); n++
      if (o.tipo !== "avenida" || o.px === undefined) { nada++; ant[j] = null; return }
      if (Math.abs(o.e - Math.abs(l)) > 0.5) fora++
      const p = ant[j]
      if (p) {
        // no meio: a linha anda ~1 m e o rumo não quebra; nas paredes: a seção nunca anda pra trás (não se dobra)
        const dx = o.px - p.px, dz = o.pz! - p.pz
        if (j === 2 && Math.hypot(dx, dz) > 1.6) salto++
        if ((j === 1 || j === 3) && dx * p.tx + dz * p.tz < 0) salto++
        if ((j === 0 || j === 4) && dx * p.tx + dz * p.tz < 0) rente++
        if (j === 2 && Math.abs(o.tx! * p.tx + o.tz! * p.tz) < Math.cos(8 * Math.PI / 180)) quebra++
      }
      ant[j] = { px: o.px, pz: o.pz!, tx: o.tx!, tz: o.tz! }
    })
  }
  ok(nada === 0, `a volta inteira (${Math.round(L)} m, de 1 em 1 m, 5 lugares da seção) está no tubo, salões incluídos (${nada}/${n} fora)`)
  ok(fora === 0, `a distância até a linha do meio confere em todo ponto (sem outro rio roubando: ${fora})`)
  ok(salto === 0, `sem salto nem buraco: a linha do meio anda junto (${salto} saltos)`)
  ok(quebra === 0, `sem quebra no rumo do tubo (${quebra} quinas > 8° por metro)`)
  console.log(`info a 13 m do meio (rente ao vidro), a parede de dentro da curva mais fechada (a junta da TORRE 1) ainda se encosta em ${rente} metros`)
}

// 1. a seção é contínua (posição e tangente) e o perímetro volta igual
{
  let saltoMax = 0, dobraMax = 0, erroP = 0
  const passoP = 0.01
  let ant = secao(-PH + 1e-6, { l: 0, y: 0, tl: 1, ty: 0 }), p = -PH + 1e-6
  for (p += passoP; p < PH; p += passoP) {
    const c = secao(p, { l: 0, y: 0, tl: 1, ty: 0 })
    saltoMax = Math.max(saltoMax, Math.hypot(c.l - ant.l, c.y - ant.y) / passoP)
    dobraMax = Math.max(dobraMax, 1 - (c.tl * ant.tl + c.ty * ant.ty))
    erroP = Math.max(erroP, Math.abs(perimetroDe(c.l, c.y) - p))
    ant = c
  }
  ok(saltoMax < 1.01, `seção contínua: o maior passo é ${saltoMax.toFixed(4)}× o passo do perímetro`)
  ok(dobraMax < 1e-3, `a tangente não quebra (maior dobra ${dobraMax.toExponential(1)})`)
  ok(erroP < 1e-3, `perimetroDe(secao(p)) = p (erro ${erroP.toExponential(1)} m)`)
  const meio = secao(PH, { l: 0, y: 0, tl: 1, ty: 0 })
  ok(Math.abs(meio.y - TETO) < 1e-6 && Math.abs(meio.l) < 1e-6, `o meio do perímetro (${PH.toFixed(1)} m) é o meio do vidro`)
}

// um piloto no meio de um rio, indo pra parede da direita num ângulo
function piloto(v: number, angParede: number): Estado {
  const av = AVENIDAS[0], k = Math.floor(av.pts.length / 2), p = av.pts[k], q = av.pts[k + 1]
  const L = Math.hypot(q.x - p.x, q.z - p.z), tx = (q.x - p.x) / L, tz = (q.z - p.z) / L
  const s = estadoInicial("largada")
  s.x = p.x; s.z = p.z; s.onde = ondeEsta(s.x, s.z)
  const nx = tz, nz = -tx // pra direita
  const dx = tx * Math.cos(angParede) + nx * Math.sin(angParede), dz = tz * Math.cos(angParede) + nz * Math.sin(angParede)
  s.vx = dx * v; s.vz = dz * v; s.yaw = Math.atan2(dx, dz)
  return s
}
const ENT: Entrada = { frente: true, re: false, esq: false, dir: false, pulo: false, jato: false }
const TOQUE: Entrada = { ...ENT, pulo: true }

// 2. rápido + toque na parede: o loop pelo teto, de volta pro leito do outro lado
{
  const s = piloto(48, 1.2)
  s.drift.t = 7.5; s.drift.fora = 0
  // (23/12, o tubo) a volta inteira pelo círculo, de volta ao fundo
  let tocou = false, yMax = 0, loopD = 0, voltou = false, ar = false, pegou = false
  for (let i = 0; i < 120 * 8 && !voltou; i++) {
    const e = s.muro && !tocou && Math.abs(s.hp) > 2 ? TOQUE : ENT
    if (e.pulo) tocou = true
    passo(s, e, dt, V, false, i * dt)
    yMax = Math.max(yMax, s.y); if (s.loop) { pegou = true; loopD = s.loopD } if (s.ar) ar = true
    if (pegou && !s.loop && !s.ar && s.y < 1) voltou = true
  }
  ok(tocou && loopD >= PLOOP - 2 * BANDA, `rápido (48 m/s) + toque: deu a volta inteira no tubo (${loopD.toFixed(1)} m de ${PLOOP.toFixed(1)} de perímetro)`)
  ok(yMax > TETO - 0.5, `passou pelo vidro do teto (y máx ${yMax.toFixed(1)} m)`)
  ok(voltou && !ar, "voltou pro fundo do tubo, de pé, sem cair")
  ok(s.drift.t >= 7.5, `a corrente do drift não quebrou no loop (t = ${s.drift.t} s)`)
}
// 3. (23/12, o dono: "fluxo livre por toda a superfície") rápido sem o toque: no tubo
// ninguém cai: sobe a parede, passa pelo vidro se tiver embalo, e volta, sempre grudado
{
  const s = piloto(48, 1.2)
  let ar = false, hpMax = 0
  for (let i = 0; i < 120 * 6; i++) { passo(s, ENT, dt, V, false, i * dt); if (s.ar) ar = true; if (s.muro) hpMax = Math.max(hpMax, Math.abs(s.hp)) }
  ok(!ar && hpMax > A1, `rápido sem toque: anda pela superfície do tubo sem cair (até ${hpMax.toFixed(1)} m de perímetro)`)
}
// 4. devagar: sobe um pouco a curva e volta pro leito sozinho
{
  const s = piloto(12, 0.5)
  let subiu = false, voltou = false, ar = false, yMax = 0
  for (let i = 0; i < 120 * 6; i++) {
    passo(s, ENT, dt, V, false, i * dt)
    if (s.y > 0.5) subiu = true; if (s.ar) ar = true; yMax = Math.max(yMax, s.y)
    if (subiu && s.y < 0.1 && !s.ar) { voltou = true; break }
  }
  ok(subiu && voltou && !ar, `devagar (12 m/s): subiu a curva (até ${yMax.toFixed(2)} m) e voltou pro leito, sem voar`)
}
// 6. lento demais com o toque na parede: nada de loop (precisa de velocidade)
{
  const s = piloto(20, 1.3)
  let loop = false
  for (let i = 0; i < 120 * 3; i++) { passo(s, s.muro ? TOQUE : ENT, dt, V, false, i * dt); if (s.loop) loop = true }
  ok(!loop, `a 20 m/s (abaixo de ${HALFPIPE.vLoop} m/s) o toque não dá loop`)
}
// 7. no hyperlapse: virar leva pra parede; o toque lá dá o loop; sem toque, o pulinho
{
  const s = piloto(60, 0)
  s.hyper = true; s.hyperD = 1000; s.hyperLado = 0; s.vx = 0; s.vz = DRIFT.vHyper
  const dir: Entrada = { ...ENT, dir: true }
  let i = 0
  for (; i < 120 * 4 && Math.abs(s.hyperLado) < 16; i++) passo(s, dir, dt, V, false, i * dt)
  ok(Math.abs(s.hyperLado) >= 16 && !s.ar, `hyperlapse: virando chegou na parede (p = ${s.hyperLado.toFixed(1)})`)
  passo(s, { ...ENT, pulo: true }, dt, V, false, i * dt)
  let completou = false, yMax = 0
  for (let j = 0; j < 120 * 8; j++) { passo(s, ENT, dt, V, false, (i + j) * dt); yMax = Math.max(yMax, s.y); if (!s.loop) { completou = true; break } }
  ok(completou && yMax > TETO - 1 && s.hyper && !s.ar, `hyperlapse + toque: o loop pelo teto (y máx ${yMax.toFixed(1)}) e de volta pro leito, ainda no hyperlapse`)
  const h = piloto(60, 0)
  h.hyper = true; h.hyperD = 1000; h.hyperLado = 0; h.vx = 0; h.vz = DRIFT.vHyper
  let voou = 0, pousos = 0, naRampa = 0
  for (let j = 0; j < 120 * 6; j++) {
    const tinha = h.ar
    passo(h, dir, dt, V, false, j * dt); if (h.ar) voou += dt
    if (tinha && !h.ar) { pousos++; if (Math.abs(h.hyperLado) > LEITO - 0.5 && Math.abs(h.hyperLado) < A1 && h.hyperV * h.hyperLado <= 0) naRampa++ }
  }
  ok(pousos > 0 && naRampa === pousos, `hyperlapse: os pulos pousam na rampa, descendo (${naRampa}/${pousos})`)
  ok(voou > 0.2 && h.hyper, `hyperlapse sem toque: passou da beira e voou ${voou.toFixed(2)} s (segue no hyperlapse)`)
}


console.log(falhas ? `\n${falhas} FALHA(S)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
