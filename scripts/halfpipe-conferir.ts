// confere o half-pipe dos túneis (23/12, halfpipe.ts + fisica.ts), sem desenhar:
// bun scripts/halfpipe-conferir.ts (sai com código 1 se algo falhar)
import { A1, BANDA, HALFPIPE, PH, PLOOP, perimetroDe, secao } from "../app/linha/trincheiras/halfpipe"
import { estadoInicial, passo, type Entrada, type Estado } from "../app/linha/trincheiras/fisica"
import { FISICA } from "../app/linha/trincheiras/corrida"
import { AVENIDAS, LEITO, MEIA, RAIO_MIN, SALOES, TETO, ondeEsta, raioMinimo } from "../app/linha/trincheiras/mapa"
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
  ok(angMax < 3 * Math.PI / 180, `sem quina: o maior ângulo de um quadro pro próximo é ${(angMax * 180 / Math.PI).toFixed(2)}° (< 3°)`)
  ok(rMin >= RAIO_MIN * 0.97 && rMin > 2 * MEIA, `a curva mais fechada tem raio ${rMin.toFixed(1)} m (> 2× a meia largura ${MEIA} m: a parede de dentro não se dobra)`)
  ok(cruzou === 0, `nas emendas com os salões um rio não entra no outro (${cruzou} pontos)`)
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
// 3. rápido sem o toque: não gruda (o loop precisa do toque), sai no ar na beira
{
  const s = piloto(48, 1.2)
  let ar = false, hpMax = 0
  for (let i = 0; i < 120 * 6; i++) { passo(s, ENT, dt, V, false, i * dt); if (s.ar) ar = true; if (s.muro) hpMax = Math.max(hpMax, s.hp) }
  ok(ar && hpMax < A1 + 0.5, `rápido sem toque: sai no ar na beira (não passa de ${hpMax.toFixed(1)} m de perímetro)`)
  ok(!s.ar && s.y < 0.01 || s.muro, "e volta pro túnel")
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
// 5. o pulinho da beira: tempo no ar > 0, uma manobra no toque, pousa limpo
{
  const s = piloto(26, 1.35)
  let arT = 0, tocouAr = false, pousou = false
  for (let i = 0; i < 120 * 6; i++) {
    const e = s.ar && !tocouAr ? TOQUE : ENT
    if (e.pulo) tocouAr = true
    const tinha = s.ar
    passo(s, e, dt, V, false, i * dt)
    if (s.ar) arT += dt
    if (tinha && !s.ar) { pousou = true; break }
  }
  ok(arT > 0.3, `saiu da beira e voou ${arT.toFixed(2)} s`)
  ok(pousou && s.total.manobras === 1 && s.total.tombos === 0, `um toque no ar = uma manobra limpa (${s.total.manobras}), pousou de pé`)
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

// 8. (23/12, o dono: "o pulo sempre cai na rampa certinho, com mais embalo, não diminui")
// todo pulo da beira pousa NA RAMPA (a curva de baixo), de pé com a superfície, e com
// mais velocidade do que saiu; com manobra, mais ainda; nunca "torto"
{
  let total = 0, naRampa = 0, deMais = 0, dePe = 0, comTruque = 0, piorGanho = Infinity
  for (const v of [16, 20, 26, 32, 38]) for (const a of [0.9, 1.15, 1.4]) for (const toque of [false, true]) {
    const s = piloto(v, a)
    let vSaiu = 0, tocou = false, pousou = false
    for (let i = 0; i < 120 * 8 && !pousou; i++) {
      const e = toque && s.ar && !tocou ? TOQUE : ENT
      if (e.pulo) tocou = true
      const tinha = s.ar
      passo(s, e, dt, V, false, i * dt)
      if (!tinha && s.ar) vSaiu = s.arV0
      if (tinha && !s.ar) {
        pousou = true; total++
        const c = secao(LEITO + s.hp)
        if (s.muro && Math.abs(s.hp) > 0 && LEITO + Math.abs(s.hp) < A1) naRampa++
        if (Math.abs(s.uy - c.tl) < 1e-6 && s.uy > 0.3) dePe++
        const vDepois = Math.hypot(s.ht, s.hv)
        piorGanho = Math.min(piorGanho, vDepois / vSaiu)
        if (vDepois > vSaiu) deMais++
        if (toque && vDepois >= vSaiu * (1 + HALFPIPE.bonusPouso + HALFPIPE.bonusTruque) - 1e-6) comTruque++
      }
    }
  }
  ok(total >= 20, `${total} pulos da beira (velocidades 16–38 m/s, 3 ângulos, com e sem toque)`)
  ok(naRampa === total, `todos pousaram na rampa (a curva de baixo): ${naRampa}/${total}`)
  ok(dePe === total, `todos de pé com a superfície: ${dePe}/${total}`)
  ok(deMais === total, `todos com mais embalo que na saída: ${deMais}/${total} (o pior ganho ${(piorGanho * 100 - 100).toFixed(1)}%)`)
  ok(comTruque === total / 2, `com a manobra, ainda mais (+${Math.round((HALFPIPE.bonusPouso + HALFPIPE.bonusTruque) * 100)}%): ${comTruque}/${total / 2}`)
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
