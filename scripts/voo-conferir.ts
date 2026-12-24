// confere o voo mais livre (24/12): o bico no ar, o mergulho, a subida e o embalo da rampa
// bun scripts/voo-conferir.ts
import { acelFoguete, aplicaPitch, CAM_VOO, embaloDoPouso, enquadraVoo, FOGUETE, fovVoo, fracChute, olharVertical, passoCurva, passoPitch, pisoPlaneio, POUSO, pousoTorto, subidaPropulsor, VOO_AR, vooMixAlvo } from "../app/linha/estrada/vooFisica"
import { VOO_KOMBI } from "../app/linha/estrada/zonas"
import { G_KOMBI } from "../app/linha/estrada/atropelo"

let falhas = 0
const ok = (c: boolean, msg: string) => { console.log(`${c ? "ok  " : "FALHA"} ${msg}`); if (!c) falhas++ }
const dt = 1 / 60

// o bico (24/12, segunda volta): a seta manda no GIRO; soltou, nivela sozinho
const b = { p: 0, w: 0 }
passoPitch(b, 1, dt)
ok(b.p < 0.005, `o primeiro quadro mexe pouco (${b.p.toFixed(4)} rad; sem tranco)`)
let wMax = 0
for (let i = 1; i < 30; i++) { passoPitch(b, 1, dt); wMax = Math.max(wMax, Math.abs(b.w)) }
ok(b.p > 0.15 && b.p < 0.4, `segurou 0,5 s: ${b.p.toFixed(2)} rad (sobe devagar, não pula pro máximo)`)
for (let i = 0; i < 90; i++) { passoPitch(b, 1, dt); wMax = Math.max(wMax, Math.abs(b.w)) }
ok(Math.abs(b.p - VOO_AR.pitchMax) < 1e-9, `segurou 2 s: o bico no máximo (${b.p.toFixed(3)} de ${VOO_AR.pitchMax} rad)`)
ok(wMax <= VOO_AR.taxa + 1e-9, `o giro nunca passa de ${VOO_AR.taxa} rad/s (máx ${wMax.toFixed(2)})`)
ok(VOO_AR.pitchMax <= 0.65, `o ângulo máximo ${VOO_AR.pitchMax} rad (≤ 0,65)`)
// parou de segurar no meio: o bico fica onde estava e nivela devagar (sem voltar de estalo)
const b2 = { p: 0, w: 0 }
for (let i = 0; i < 30; i++) passoPitch(b2, 1, dt)
const pMeio = b2.p
let pAnt = pMeio, mono = true
for (let i = 0; i < 60; i++) { passoPitch(b2, 0, dt); if (b2.p > pAnt + 1e-9 + 0.02) mono = false; pAnt = b2.p }
ok(b2.p > 0 && b2.p < 0.6 * pMeio && mono, `soltou 1 s: nivelando macio (${pMeio.toFixed(2)} → ${b2.p.toFixed(2)} rad, sem passar do reto)`)
for (let i = 0; i < 360; i++) passoPitch(b2, 0, dt)
ok(b2.p === 0 && b2.w === 0, "soltou 7 s: reto")
// a curva no ar: deita pra dentro e o giro entra devagar
const cu = { banco: 0, giro: 0 }
passoCurva(cu, 1, dt)
ok(cu.giro < 0.1 * VOO_AR.giroAr, `o primeiro quadro da curva gira pouco (${cu.giro.toFixed(3)} rad/s)`)
for (let i = 0; i < 90; i++) passoCurva(cu, 1, dt)
ok(cu.banco > 0.9 * VOO_AR.bancoMax && cu.banco <= VOO_AR.bancoMax, `1,5 s de seta: deitou ${(cu.banco * 180 / Math.PI).toFixed(0)}°`)
ok(cu.giro > 0.95 * VOO_AR.giroAr, `e gira ${cu.giro.toFixed(2)} rad/s`)
for (let i = 0; i < 120; i++) passoCurva(cu, 0, dt)
ok(Math.abs(cu.banco) < 0.02 && Math.abs(cu.giro) < 0.02, "soltou 2 s: nivelou")

// mergulho de 2 s a 40 m/s, bico −0,6: acelera e cai
let v = 40, vy = 0
for (let i = 0; i < 120; i++) { vy -= G_KOMBI * dt; const r = aplicaPitch(v, vy, -0.6, G_KOMBI, dt); v = r.v; vy = r.vy; vy = Math.max(vy, pisoPlaneio(v, -0.6)) }
ok(v > 55, `mergulho 2 s: 40 → ${v.toFixed(1)} m/s (acelera)`)
ok(vy < -10, `mergulho: cai a ${vy.toFixed(1)} m/s (passa do planeio de 10)`)

// subida de 2 s a 40 m/s, bico +0,6: freia
v = 40; vy = 0
for (let i = 0; i < 120; i++) { vy -= G_KOMBI * dt; const r = aplicaPitch(v, vy, 0.6, G_KOMBI, dt); v = r.v; vy = r.vy }
ok(v < 30, `subida 2 s: 40 → ${v.toFixed(1)} m/s (freia)`)

// reto: não muda nada
const r0 = aplicaPitch(40, -5, 0, G_KOMBI, dt)
ok(r0.v === 40 && r0.vy === -5, "bico reto: nada muda")

// o embalo: cai a 30 m/s andando a 20, numa rampa que desce 0,6 (a parede da cratera)
const e1 = embaloDoPouso(20, -30, -0.6)
ok(e1 > 28, `rampa descendo 0,6: 20 → ${e1.toFixed(1)} m/s`)
ok(embaloDoPouso(20, -30, 0) === 20, "chão plano: sem embalo")
ok(embaloDoPouso(20, -30, 0.5) === 20, "rampa subindo: sem embalo")
ok(embaloDoPouso(20, -200, -3) <= 80, "o ganho tem teto (ganhoMax)")

// a foguetada (24/12): o chute e a subida no voo livre (como o Corrida.tsx: empuxo, depois a gravidade)
// o chute (segunda volta): o impulso entra em chuteDura com easeOut, somando o total
let somaC = 0, fr0 = 0
for (let t = 0, i = 0; t < FOGUETE.chuteDura + 0.1; t += dt, i++) { const f = fracChute(t, dt); if (i === 0) fr0 = f; somaC += f }
ok(Math.abs(somaC - 1) < 1e-9, `o chute soma o impulso inteiro (${somaC.toFixed(3)})`)
ok(fr0 < 0.2 && fr0 > 0.05, `o primeiro quadro leva ${(fr0 * 100).toFixed(0)}% do chute (não é teleporte)`)
vy = 0
let tSobe = -1, h = 0
for (let i = 0; i < 600; i++) {
  vy += FOGUETE.chute * fracChute(i * dt, dt)
  vy = subidaPropulsor(vy, 1, VOO_KOMBI.vSubida, G_KOMBI + VOO_KOMBI.empuxoExtra, G_KOMBI, dt) - G_KOMBI * dt
  h += vy * dt
  if (tSobe < 0 && vy >= VOO_KOMBI.vSubida * 0.95) tSobe = (i + 1) * dt
}
ok(VOO_KOMBI.vSubida >= 150, `subida máxima ${VOO_KOMBI.vSubida} m/s (≥ 150)`)
ok(tSobe > 0 && tSobe < 1.5, `do chute (${FOGUETE.chute} m/s) a 95% da subida em ${tSobe.toFixed(2)} s`)
ok(h > 1000 && h < 2000 + 2000, `10 s de propulsor: ${h.toFixed(0)} m (o teto de segurança, ${VOO_KOMBI.tetoSeguranca} m, segura)`)
// o jato pra frente: de 40 m/s, segurando
v = 40
let tBoom = -1
for (let i = 0; i < 900; i++) { v += acelFoguete(v) * dt; if (tBoom < 0 && v >= FOGUETE.boom) tBoom = (i + 1) * dt }
ok(v <= FOGUETE.vAr && v > FOGUETE.boom, `15 s de jato: ${v.toFixed(0)} m/s (teto ${FOGUETE.vAr}, supersônico)`)
ok(tBoom > 0 && tBoom < 8, `a barreira do som (${FOGUETE.boom} m/s) em ${tBoom.toFixed(1)} s`)
ok(acelFoguete(0) >= 120, `o empurrão parado: ${acelFoguete(0)} m/s²`)
ok(acelFoguete(FOGUETE.vAr + 10) === 0, "acima do teto o jato não empurra")
// o bico continua mandando a 340 m/s: mergulho acelera, subida freia
const rM = aplicaPitch(340, 0, -0.5, G_KOMBI, dt), rS = aplicaPitch(340, 0, 0.5, G_KOMBI, dt)
ok(rM.v > 340 && rS.v < 340, "a 340 m/s o bico ainda manda (mergulha acelera, sobe freia)")

// a câmera do voo (24/12, segunda volta): olha 20°–35° pra baixo (o chão e o horizonte juntos)
const cv = { dist: 0, ang: 0, frente: 0 }
const olharBaixo = (o: typeof cv) => Math.atan2(o.dist * Math.sin(o.ang), o.dist * Math.cos(o.ang) + o.frente) * 180 / Math.PI
let distAnt = 0, angAnt = 0, cresce = true
for (const [h, vv] of [[2, 40], [10, 60], [40, 120], [120, 200], [600, 340], [2000, 380]] as const) {
  enquadraVoo(h, vv, cv)
  const a = olharBaixo(cv)
  ok(a >= 20 && a <= 35, `a ${h} m e ${vv} m/s: olha ${a.toFixed(0)}° pra baixo, a ${cv.dist.toFixed(1)} m da Kombi`)
  if (cv.dist < distAnt || cv.ang < angAnt) cresce = false
  distAnt = cv.dist; angAnt = cv.ang
}
ok(cresce, "mais alto e mais rápido: a câmera mais alta e mais longe")
ok(distAnt <= 32, `lá no alto o braço tem teto (${distAnt.toFixed(1)} m: a Kombi no quadro)`)
ok(vooMixAlvo(false, 50) === 0 && vooMixAlvo(true, 0.5) === 0 && vooMixAlvo(true, CAM_VOO.hMin + CAM_VOO.hRampa) === 1, "no chão e no pulinho, a câmera do chão; no voo, a do voo")
ok(Math.abs(olharVertical(160)) <= CAM_VOO.frenteVyMax && olharVertical(-90) < 0, `o olhar acompanha a subida/mergulho, com teto (${olharVertical(160)} m)`)
ok(fovVoo(0) === CAM_VOO.fovBase && fovVoo(380) <= CAM_VOO.fovMax && fovVoo(200) > fovVoo(40), `FOV do voo: ${fovVoo(0)}° parado → ${fovVoo(340).toFixed(0)}° supersônico (teto ${CAM_VOO.fovMax}°)`)
// a entrada é suave: 0,1 s depois de decolar, ainda menos de 1/4 da câmera do voo
let mix = 0
for (let i = 0; i < 6; i++) mix += (1 - mix) * Math.min(1, dt * CAM_VOO.entra)
ok(mix < 0.25, `entrada suave: ${(mix * 100).toFixed(0)}% em 0,1 s`)

// o pouso torto (24/12, skate 3): o ângulo do bico contra o chão decide
ok(!pousoTorto(0, 0, 2), "pouso reto no plano: limpo")
ok(pousoTorto(-VOO_AR.pitchMax, 0, 2) && pousoTorto(VOO_AR.pitchMax, 0, 2), `bico no máximo (±${VOO_AR.pitchMax} rad) no plano: bate (limite ${POUSO.torto} rad)`)
ok(!pousoTorto(-VOO_AR.pitchMax, Math.tan(-0.5), 2), "mergulho numa descida do mesmo ângulo: limpo (e dá embalo)")
ok(!pousoTorto(-VOO_AR.pitchMax, 0, 0.2), `pulinho (< ${POUSO.tMin} s no ar) não bate`)
// a queda pesada vale pro pulo também: o pulo de 2,5 m fica com ~0,84 s no ar
{
  const v0 = Math.sqrt(2 * G_KOMBI * 2.5), sobe = v0 / G_KOMBI, desce = Math.sqrt((2 * 2.5) / (G_KOMBI * VOO_AR.gQueda))
  ok(sobe + desce < 0.9, `pulo de 2,5 m: ${sobe.toFixed(2)} s subindo + ${desce.toFixed(2)} s caindo = ${(sobe + desce).toFixed(2)} s (era ${(2 * sobe).toFixed(2)})`)
}
console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
