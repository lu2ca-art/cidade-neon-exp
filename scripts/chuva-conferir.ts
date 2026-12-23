// (23/12) confere o chafariz tóxico no bun, sem navegador: bun scripts/chuva-conferir.ts
// A chuva tóxica é fixa em volta da torre central (chuva/chuva.ts): chove dentro do
// chafariz, não chove nas bocas dos túneis (nem no patamar, nem no caminho até a boca),
// nem nos lugares da margem, nem longe. Quem entra enferruja e QUEBRA a Kombi (ferrugem
// presa em 1 até o conserto); quem só passa na beirada não quebra.
import { BOCAS_SECAS, CHAFARIZ, CHUVA_ESTADO, TORRE_CHUVA, definirKombiPresa, dentroDaChuva, passoChuva, zerarChuva } from "../app/linha/chuva/chuva"
import { CHAO_LUGARES, CRATERA, bocaDoLago, LAGO } from "../app/linha/disco/historia"
import { ENTRADA_CANO } from "../app/linha/estrada/chao"
import { SEM_PILAR_TORRE_M } from "../app/linha/estrada/mapaCratera"
import { CUPULA, barreiraCupula, raioDoFunil, yDaCupula } from "../app/linha/chuva/cupula"
import { chaoEm } from "../app/linha/estrada/chao"
import { montarMundoDisco } from "../app/linha/estrada/mundoDisco"
import { montarCupula } from "../app/linha/chuva/CupulaVidro"

let falhas = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "ok  " : "FALHA"} ${msg}`); if (!cond) falhas++ }
const H = 1 / 120
const C = CHAFARIZ, E = CHUVA_ESTADO

// 1) chove dentro do chafariz, cheio, em toda volta
let menor = 1
for (let g = 0; g < 360; g += 3) {
  const a = (g * Math.PI) / 180
  for (const r of [0, 60, 150, C.raio * 0.6, C.raio - 5]) {
    const x = TORRE_CHUVA.x + Math.cos(a) * r, z = TORRE_CHUVA.z + Math.sin(a) * r
    // (perto de uma boca a chuva para antes: a bolha seca + a borda dela)
    if (BOCAS_SECAS.some((b) => Math.hypot(x - b.x, z - b.z) < C.secoBoca + C.borda)) continue
    menor = Math.min(menor, dentroDaChuva(x, z))
  }
}
ok(menor > 0.99, `dentro do chafariz (até ${C.raio - 5} m da torre, fora da bolha das bocas) chove cheio em toda volta (mínimo ${menor.toFixed(2)})`)
// fora da borda não chove
let maior = 0
for (let g = 0; g < 360; g += 3) {
  const a = (g * Math.PI) / 180, r = C.raio + C.borda + 1
  maior = Math.max(maior, dentroDaChuva(TORRE_CHUVA.x + Math.cos(a) * r, TORRE_CHUVA.z + Math.sin(a) * r))
}
ok(maior === 0, `a ${C.raio + C.borda + 1} m da torre já não chove`)
ok(dentroDaChuva(-2500, -1000) === 0 && dentroDaChuva(CRATERA.x + 1500, CRATERA.z) === 0, "o deserto e o resto da ilha: seco")

// 2) as bocas dos túneis: o patamar inteiro, o cano e o caminho do meio do patamar pra fora, secos
for (let n = 0; n < LAGO.bocas.rumos.length; n++) {
  const b = bocaDoLago(n)
  let pior = 0
  for (let s = -ENTRADA_CANO.frente - 10; s <= ENTRADA_CANO.dentro; s += 2) for (let v = -ENTRADA_CANO.lado; v <= ENTRADA_CANO.lado; v += 2) {
    pior = Math.max(pior, dentroDaChuva(b.x + b.ax * s - b.az * v, b.z + b.az * s + b.ax * v))
  }
  ok(pior === 0, `boca ${n} (${LAGO.bocas.rumos[n]}°, a ${b.d.toFixed(0)} m da torre): o patamar e o cano secos`)
}
ok(BOCAS_SECAS.length === 3, "as 3 bolhas secas, uma por boca")
ok(dentroDaChuva(CHAO_LUGARES.tuneis.x, CHAO_LUGARES.tuneis.z) === 0, "o ponto da missão dos túneis: seco")

// 3) os lugares da margem (todos os do chão), secos
const molhados: string[] = []
for (const [id, l] of Object.entries(CHAO_LUGARES) as [string, { x: number; z: number }][]) if (dentroDaChuva(l.x, l.z) > 0) molhados.push(id)
ok(molhados.length === 0, `nenhum lugar do chão na chuva${molhados.length ? `: ${molhados.join(", ")}` : ""}`)

// 4) sem pilar no chafariz
ok(SEM_PILAR_TORRE_M >= C.raio + C.borda, `o raio sem pilar (${SEM_PILAR_TORRE_M} m) cobre o chafariz (${C.raio + C.borda} m)`)

// 4b) (23/12, a cúpula) a forma nova: a chuva cai do óculo num funil em volta da torre até o
// lago em volta da base; tudo dentro da cúpula, e a cúpula antes das bocas
const cen = montarMundoDisco().central
const F = CUPULA.funil, pe = F[F.length - 1]
ok(Math.hypot(cen.x - TORRE_CHUVA.x, cen.z - TORRE_CHUVA.z) < 1, "a chuva cai em volta da torre central (o centro da cratera)")
ok(F[0][0] <= CUPULA.oculo && Math.abs((yDaCupula(CUPULA.oculo) ?? 0) - F[0][1]) < 12, `o funil sai do óculo (r ${CUPULA.oculo} m, a ${yDaCupula(CUPULA.oculo)?.toFixed(0)} m de altura)`)
// o funil não encosta no prédio (r 52, até 1,08x embaixo), no pilar (até 1,45x) nem na casa das bombas (1,9x)
let folga = Infinity
const fundoTorre = chaoEm(TORRE_CHUVA.x, TORRE_CHUVA.z) - 3 // o pé do pilar (Torre.tsx)
for (let y = pe[1]; y <= F[0][1]; y += 2) {
  const fp = Math.max(0, Math.min(1, (-12 - y) / (-12 - fundoTorre))) // o pilar abre de 1,02x (em cima) a 1,45x (no fundo)
  const rp = y > -12 ? cen.nucleo * 1.08 : y > fundoTorre + 14 ? cen.nucleo * (1.02 + 0.43 * fp) : cen.nucleo * 1.9
  folga = Math.min(folga, raioDoFunil(y) - rp)
}
ok(folga > 4, `o funil passa em volta da torre sem tocar (folga mínima ${folga.toFixed(1)} m)`)
ok(pe[1] <= chaoEm(TORRE_CHUVA.x + pe[0], TORRE_CHUVA.z) + 1, `o pé do funil chega no chão do lago (${pe[1]} m, o chão ali ${chaoEm(TORRE_CHUVA.x + pe[0], TORRE_CHUVA.z).toFixed(0)} m)`)
ok(pe[0] < C.raio - 40, `o funil cai dentro do lago (pé r ${pe[0]} m, o lago ${C.raio} m)`)
ok(dentroDaChuva(TORRE_CHUVA.x + pe[0], TORRE_CHUVA.z + 3) > 0.99, "embaixo do funil chove cheio")
ok(C.raio + C.borda <= CUPULA.raio && C.raio + C.borda >= CUPULA.raio - 2, `o lago (${C.raio} + ${C.borda} m) vai até a base da cúpula (${CUPULA.raio} m)`)
ok(CUPULA.lago === C.raio, "o espelho (CUPULA.lago) é a zona da chuva (CHAFARIZ.raio)")
const bocaPerto = Math.min(...LAGO.bocas.rumos.map((_, n) => bocaDoLago(n).d))
ok(CUPULA.raio + 60 < bocaPerto, `a cúpula (${CUPULA.raio} m) para antes das bocas (a mais perto a ${bocaPerto.toFixed(0)} m)`)
ok((yDaCupula(cen.raio) ?? 0) > cen.topo + 25, `a cúpula passa por cima da rotatória (a ${(yDaCupula(cen.raio) ?? 0).toFixed(0)} m em r ${cen.raio}, a pista a ${cen.topo})`)

{
  // a cúpula montada: leve (treliça + vidro, 2 malhas) e a base pisando no chão
  const g = montarCupula(), nt = g.trelica.attributes.position.count / 3, nv = g.vidro.attributes.position.count / 3
  ok(nt + nv < 12000, `a cúpula: ${nt} triângulos de treliça + ${nv} de vidro (limite 12 mil)`)
  const P = g.vidro.attributes.position.array as ArrayLike<number>
  let pior = 0
  for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i] - TORRE_CHUVA.x, P[i + 2] - TORRE_CHUVA.z) > CUPULA.raio - 1) pior = Math.max(pior, Math.abs(P[i + 1] - chaoEm(P[i], P[i + 2])))
  ok(pior < 2, `a base da cúpula encosta no chão em toda volta (pior ${pior.toFixed(1)} m)`)
}

// 4c) (23/12, o dono: "impenetrável por enquanto") a barreira no chão
{
  const R = CUPULA.raio, cx = TORRE_CHUVA.x, cz = TORRE_CHUVA.z
  // dirigindo reto pra torre a 40 m/s, no chão, em toda volta: para na base e nunca entra
  let maisPerto = Infinity
  for (let g = 0; g < 360; g += 10) {
    const a = (g * Math.PI) / 180
    let x = cx + Math.cos(a) * (R + 80), z = cz + Math.sin(a) * (R + 80)
    for (let i = 0; i < 120 * 6; i++) {
      x -= Math.cos(a) * 40 * H; z -= Math.sin(a) * 40 * H
      const e = barreiraCupula(cx, cz, x, z, chaoEm(x, z) + 0.3, chaoEm(x, z), 1.6, H)
      if (e) { x += e[0]; z += e[1] }
      maisPerto = Math.min(maisPerto, Math.hypot(x - cx, z - cz))
    }
  }
  ok(maisPerto >= R + 1.6 - 1e-6, `no chão, a 40 m/s reto pra torre: para na base (o mais perto ${maisPerto.toFixed(1)} m, a base ${R})`)
  ok(dentroDaChuva(cx + R + 1.6, cz) === 0, "encostado na base, de fora: a chuva não pega (a tela não molha)")
  ok(barreiraCupula(cx, cz, cx + R - 5, cz, chaoEm(cx + R - 5, cz) + CUPULA.barreira.altura + 5, chaoEm(cx + R - 5, cz), 1.6, H) === null, `voando a mais de ${CUPULA.barreira.altura} m do chão: passa`)
  // caiu lá dentro (de uma pista): sai sozinho, devagar, e não enferruja
  let x = cx + 120, t2 = 0
  for (; t2 < 60 && Math.hypot(x - cx, 0) < R + 1.6 - 1e-6; t2 += H) { const e = barreiraCupula(cx, cz, x, cz, chaoEm(x, cz), chaoEm(x, cz), 1.6, H); if (e) x += e[0] }
  ok(t2 < 15, `caiu dentro a 120 m da torre: sai em ${t2.toFixed(1)} s`)
  ok(C.penetravel === false, "CHAFARIZ.penetravel = false (a ferrugem por atravessar fica desligada)")
  // os lugares do chão e as bocas, fora da cúpula com folga
  const perto = Object.entries(CHAO_LUGARES as Record<string, { x: number; z: number }>).filter(([, l]) => Math.hypot(l.x - cx, l.z - cz) < R + 20).map(([id]) => id)
  ok(perto.length === 0, `nenhum lugar do chão dentro da cúpula (+20 m)${perto.length ? `: ${perto.join(", ")}` : ""}`)
  // as pistas que entram na cúpula: andam nas vias, a barreira (só no chão) não pega nelas
  const M = montarMundoDisco()
  const entram: string[] = []
  let maisBaixa = Infinity
  for (const v of M.vias) { let dentro = false; for (let i = 0; i < v.n; i++) if (Math.hypot(v.px[i] - cx, v.pz[i] - cz) < R) { dentro = true; maisBaixa = Math.min(maisBaixa, v.py[i] - chaoEm(v.px[i], v.pz[i])) } if (dentro) entram.push(String(v.id)) }
  console.log(`     (info) pistas que passam dentro da cúpula: ${entram.length} (${entram.slice(0, 8).join(", ")}${entram.length > 8 ? "…" : ""}); a mais baixa a ${maisBaixa.toFixed(0)} m do chão`)
  ok(!entram.length || maisBaixa > CUPULA.barreira.altura, "as pistas dentro da cúpula passam acima da barreira")
}

// 5) (penetravel: false) nada enferruja; ligando penetravel, quem atravessa se lasca
definirKombiPresa(false); zerarChuva()
for (let i = 0; i < 120 * 20; i++) passoChuva(H, TORRE_CHUVA.x + 50, TORRE_CHUVA.z)
ok(!E.presa && E.ferrugem === 0, "impenetrável: nem 20 s dentro (caído de uma pista) enferruja")
C.penetravel = true
// 5) quem atravessa se lasca: indo da beira até a torre, a Kombi quebra
definirKombiPresa(false); zerarChuva()
const quebrouAntes = E.quebrou
let t = 0, quebrouEm = -1
const x0 = TORRE_CHUVA.x + C.raio + 200, z0 = TORRE_CHUVA.z
for (let x = x0; x > TORRE_CHUVA.x && t < 120; x -= 30 * H) { if (passoChuva(H, x, z0)) { quebrouEm = t; break } t += H }
ok(quebrouEm > 0 && E.presa && E.quebrou === quebrouAntes + 1, `entrando a 30 m/s, quebrou ${quebrouEm.toFixed(1)} s depois de sair (${(30 * quebrouEm - 200).toFixed(0)} m pra dentro da borda)`)
// quebrada: a ferrugem fica em 1 mesmo saindo
for (let i = 0; i < 120 * 60; i++) passoChuva(H, -2500, -1000)
ok(E.presa && E.ferrugem === 1, "quebrada, longe da chuva por 60 s: a ferrugem continua 1")
// no hyperlapse / pausado não quebra de novo nem solta
const q2 = E.quebrou
for (let i = 0; i < 120 * 3; i++) passoChuva(H, TORRE_CHUVA.x, TORRE_CHUVA.z, true)
ok(E.quebrou === q2 && E.k < 0.2, "protegido (hyperlapse/cena) dentro do chafariz: a tela limpa")
// o conserto (a oficina): solta e zera
definirKombiPresa(false)
ok(!E.presa && E.ferrugem === 0, "consertada: ferrugem 0, solta")
// 6) passando de raspão na borda (só a franja) e saindo: não quebra
zerarChuva()
let raspao = false
for (let i = 0; i < 120 * 1.5; i++) raspao = passoChuva(H, TORRE_CHUVA.x + C.raio + C.borda * 0.75, TORRE_CHUVA.z) || raspao
for (let i = 0; i < 120 * 30; i++) passoChuva(H, -2500, -1000)
ok(!raspao && !E.presa && E.ferrugem === 0, "1,5 s na franja da borda e saindo: não quebra, a ferrugem some")
C.penetravel = false
// 7) pausado (túneis): a tela limpa e nada muda
zerarChuva()
for (let i = 0; i < 120 * 5; i++) passoChuva(H, TORRE_CHUVA.x, TORRE_CHUVA.z, false, true)
ok(!E.presa && E.k === 0, "nos túneis/salas (pausado) não chove nem quebra")

console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
