// (23/12) o tubo dirigido como o dono: solto (o embalo), zigue-zague (o drift → turbo →
// hyperlapse), segurar um lado (a volta pelo teto, sem inverter) e toques (pulo e manobras)
import { estadoInicial, passo, PASSO, type Entrada } from "../app/linha/trincheiras/fisica"
import { FISICA } from "../app/linha/trincheiras/corrida"
import { DRIFT } from "../app/linha/trincheiras/drift"

const V = FISICA.patins
const s = estadoInicial("largada")
const nada: Entrada = { frente: true, re: false, esq: false, dir: false, pulo: false, jato: false }
let t = 0, falhas = 0
const ok = (c: boolean, m: string) => { console.log((c ? "ok   " : "FALHA") + " " + m); if (!c) falhas++ }
const kmh = () => Math.round(Math.hypot(s.vx, s.vz, s.vy) * 3.6)
function anda(seg: number, ent: (t: number) => Entrada) { const t0 = t; while (t - t0 < seg) { passo(s, ent(t - t0), PASSO, V, false, t); t += PASSO } }

anda(1, () => nada)
console.log("largada:", { muro: s.muro, onde: s.onde.tipo, kmh: kmh() })
ok(s.muro, "larga dentro do tubo")
anda(5, () => nada)
console.log("solto 6 s:", kmh(), "km/h, vmax", Math.round(V.vmax * 3.6))
ok(kmh() >= V.vmax * 3.6 * 0.9, "o embalo: sozinho chega perto da máxima")
// segurar a esquerda: dá a volta pelo tubo (o hp anda sempre no mesmo sentido do lado do piloto)
// o lado do piloto: (velocidade) × (pra cima) dá a direita; andar pra esquerda = componente negativa
let contra = 0, passos = 0, maxAlt = 0, sinal = 0, viradas = 0
const t1 = t
while (t - t1 < 8) {
  anda(PASSO, () => ({ ...nada, esq: true }))
  const fx = s.vx, fy = s.vy, fz = s.vz, ux = s.ux, uy = s.uy, uz = s.uz
  // a esquerda do piloto = up × frente (y pra cima, como three)
  const f = Math.hypot(s.ht) || 1, tx = -s.nz * Math.sign(s.ht), tz = s.nx * Math.sign(s.ht)
  const lx = uy * tz - uz * 0, ly = uz * tx - ux * tz, lz = ux * 0 - uy * tx
  const lat = fx * lx + fy * ly + fz * lz
  if (t - t1 > 0.6) { passos++; if (lat < 0) contra++ }
  maxAlt = Math.max(maxAlt, s.y)
  const sg = Math.sign(s.ht); if (sinal && sg !== sinal) viradas++; sinal = sg
  void f
}
console.log("segurando ←:", { pertoDoTeto: maxAlt.toFixed(1), contraMao: contra + "/" + passos, kmh: kmh() })
ok(maxAlt > 25, "segurando um lado, dá a volta pelo teto")
ok(contra / Math.max(1, passos) < 0.02, "pelo teto também anda pra ESQUERDA do piloto (não inverte)")
ok(!s.ar, "não cai")
// toques: pulo e manobras, sem perder velocidade
const v0 = kmh(), m0 = s.total.manobras, p0 = s.total.pousos
anda(0.05, () => ({ ...nada, pulo: true }))
anda(0.15, () => nada)
anda(PASSO, () => ({ ...nada, pulo: true }))
anda(0.1, () => nada)
anda(PASSO, () => ({ ...nada, pulo: true }))
const noAr = s.ar
anda(2, () => nada)
console.log("toques:", { noAr, manobras: s.total.manobras - m0, pousos: s.total.pousos - p0, antes: v0, depois: kmh() })
ok(noAr, "o toque pula")
ok(s.total.pousos - p0 === 1 && s.total.manobras - m0 >= 2, "no ar, cada toque é uma manobra; pousa")
ok(kmh() >= v0, "pousa sem perder velocidade")
// o drift da Kombi: segurar um lado 1,5 s (a carroceria gira e escorrega) e soltar dá o TURBO
anda(1.5, () => nada)
const pum0 = s.turboPum
let derMax = 0
const td = t
while (t - td < 1.5) { anda(PASSO, () => ({ ...nada, dir: true })); derMax = Math.max(derMax, Math.abs(s.deriva)) }
const vSolta = kmh()
let tTurbo = -1
const ts = t
while (t - ts < 1.2) { anda(PASSO, () => nada); if (tTurbo < 0 && s.turboPum > pum0) tTurbo = t - ts }
console.log("drift ->|solta:", { derivaMax: (derMax * 180 / Math.PI).toFixed(0) + "°", turbo: s.turboPum - pum0, aos: tTurbo.toFixed(2) + " s", antes: vSolta, depois: kmh() })
ok(derMax > 0.5, "no drift a carroceria gira de lado (>30°)")
ok(s.turboPum - pum0 === 1 && tTurbo < 0.6 && (kmh() > vSolta + 15 || kmh() >= V.vmax * 3.6 * DRIFT.fatorHyper - 2), "soltou o drift: o turbo dá o tranco (logo)")
// zigue-zague a cada 0,9 s até o hyperlapse
let tH = -1
const t0 = t
while (t - t0 < 30 && !s.hyper) { const lado = Math.floor((t - t0) / 0.9) % 2 === 0; anda(PASSO, () => ({ ...nada, esq: lado, dir: !lado })) }
if (s.hyper) tH = t - t0
console.log("zigue-zague: hyperlapse aos", tH.toFixed(1), "s; drift.t", s.drift.t.toFixed(1))
ok(tH > 0 && tH < 26, "o drift leva ao hyperlapse (~20 s)")
// no hyperlapse: a velocidade dobra com o tempo; o lado tem embalo (acelera e plana)
const kH0 = kmh()
anda(4, () => nada)
let latMax = 0
const tl = t
while (t - tl < 1.5) { anda(PASSO, () => ({ ...nada, esq: true })); latMax = Math.max(latMax, Math.abs(s.hyperV)) }
anda(0.6, () => nada)
const plana = Math.abs(s.hyperV)
anda(14, () => nada)
console.log("hyperlapse:", { entrou: kH0, aos20s: kmh(), ladoMax: latMax.toFixed(0), planando: plana.toFixed(0), hyper: s.hyper })
ok(s.hyper && kmh() > DRIFT.vHyper * 3.6 * 3.5, "o hyperlapse fica bem mais rápido com o tempo (>3,5× em 20 s)")
ok(latMax > 25 && plana < latMax * 0.5, "no hyperlapse o lado responde: acelera segurando e para logo ao soltar")
// (24/12) o túnel do fluxo: no hyperlapse o piloto voa longe e no alto, sem tocar a parede; freando volta pro tubo
const altoFluxo = s.y
let yawMax = 0
const yaws: number[] = []
for (let i = 0; i < 240; i++) { passo(s, nada, PASSO, V, false, t); t += PASSO; yaws.push(s.yaw) }
for (let i = 30; i < yaws.length; i++) { let dy = Math.abs(yaws[i] - yaws[i - 30]); if (dy > Math.PI) dy = 2 * Math.PI - dy; yawMax = Math.max(yawMax, dy / (30 * PASSO)) }
console.log("fluxo:", { y: altoFluxo.toFixed(0), giroMax: (yawMax * 180 / Math.PI).toFixed(0) + "°/s" })
ok(altoFluxo > 1000 && yawMax < 0.6, "no hyperlapse voa no túnel do fluxo, com curvas suaves")
let tf = 0
while (s.hyper && tf < 15) { anda(PASSO, () => ({ ...nada, re: true })); tf += PASSO }
anda(0.5, () => nada)
console.log("saiu:", { hyper: s.hyper, y: s.y.toFixed(1), muro: s.muro, kmh: kmh() })
ok(!s.hyper && s.y < 40, "freando, sai do fluxo de volta pro tubo")
console.log(falhas ? `${falhas} falha(s)` : "tudo certo")
process.exit(falhas ? 1 : 0)
