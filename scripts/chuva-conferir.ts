// (21/12) confere a chuva tóxica no bun, sem navegador: bun scripts/chuva-conferir.ts
// simula a zona fechando no passo fixo (1/120 s) e confere: começa longe do alvo,
// termina com o alvo fora da chuva, empurra quem fica parado, e dissipa depois
// que o jogador entra no refúgio
import { CHUVA_ESTADO, CHUVA_TOXICA, TORRE_CHUVA, dentroDaChuva, definirAlvoChuva, intensidadeNaZona, lancarChuva, passoChuva, zerarChuva, zonaNoTempo } from "../app/linha/chuva/chuva"
import { CHAO_LUGARES } from "../app/linha/disco/historia"

let falhas = 0
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "ok  " : "FALHA"} ${msg}`); if (!cond) falhas++ }
const H = 1 / 120
const C = CHUVA_TOXICA, E = CHUVA_ESTADO

// o alvo: o palco do subúrbio; o jogador do outro lado do lago, perto do bar
const alvo = { x: CHAO_LUGARES.palco.x, z: CHAO_LUGARES.palco.z }
const p = { x: CHAO_LUGARES.bar.x, z: CHAO_LUGARES.bar.z }
const dT = Math.hypot(alvo.x - TORRE_CHUVA.x, alvo.z - TORRE_CHUVA.z)
console.log(`torre→alvo ${dT.toFixed(0)} m; jogador→alvo ${Math.hypot(p.x - alvo.x, p.z - alvo.z).toFixed(0)} m`)

zerarChuva()
definirAlvoChuva(alvo)
lancarChuva(alvo)
ok(E.estado === "lancando", "lançou: estado lancando")
// no começo: nada chove ainda; a frente nasce na torre
ok(dentroDaChuva(alvo.x, alvo.z, 0) === 0 && dentroDaChuva(p.x, p.z, 0) === 0, "no aviso não chove em lugar nenhum")
const z1 = zonaNoTempo(alvo, C.avisoS + 10)
ok(z1.rc > 0 && z1.rc < Math.hypot(p.x - TORRE_CHUVA.x, p.z - TORRE_CHUVA.z), `10 s depois a frente (${z1.rc.toFixed(0)} m) ainda não chegou no jogador`)
ok(intensidadeNaZona(z1, TORRE_CHUVA.x + 10, TORRE_CHUVA.z) > 0.99, "perto da torre já chove cheio")
ok(z1.rs > Math.hypot(alvo.x - TORRE_CHUVA.x, alvo.z - TORRE_CHUVA.z) * 0.85, `o refúgio começa grande (${z1.rs.toFixed(0)} m)`)

// jogador parado longe: a chuva chega nele e fica
let tChegou = -1, t = 0
while (E.estado !== "assentada" && t < 200) { passoChuva(H, p.x, p.z); t += H; if (tChegou < 0 && E.kBruto > 0.5) tChegou = t }
ok(E.estado === "assentada", `assentou em ${t.toFixed(1)} s (aviso ${C.avisoS} + fechar ${C.fecharS})`)
ok(tChegou > C.avisoS, `a chuva chegou no jogador parado em ${tChegou.toFixed(1)} s`)
ok(E.k > 0.99, "parado longe: dentro da chuva cheia")
ok(Math.abs(E.rs - C.raioFinal) < 1, `refúgio final ${E.rs.toFixed(0)} m`)
ok(dentroDaChuva(alvo.x, alvo.z) === 0, "o alvo está fora da chuva")
ok(dentroDaChuva(alvo.x + C.raioFinal - 5, alvo.z) === 0, "a beirada de dentro do refúgio está seca")
ok(dentroDaChuva(alvo.x + C.raioFinal + C.borda + 5, alvo.z) > 0.99, "fora do refúgio chove")
ok(dentroDaChuva(-2500, -1000) > 0.99, "o deserto da ilha também (a frente cobre tudo)")
// parado não some
for (let i = 0; i < 120 * 30; i++) passoChuva(H, p.x, p.z)
ok(E.estado === "assentada" && E.k > 0.99, "30 s parado na chuva: continua (só para saindo da área)")
// protegido (hyperlapse): a tela limpa, a zona fica
for (let i = 0; i < 120 * 3; i++) passoChuva(H, p.x, p.z, true)
ok(E.k === 0 && E.estado === "assentada", "no hyperlapse a chuva não pega (e não some)")
// nos túneis (pausado): a chuva não existe ali, e a zona espera
for (let i = 0; i < 120 * 2; i++) passoChuva(H, p.x, p.z)
const tAntes = E.lancadaT
for (let i = 0; i < 120 * 3; i++) passoChuva(H, p.x, p.z, false, true)
ok(E.k === 0 && E.lancadaT === tAntes && E.estado === "assentada", "nos túneis/salas a chuva some da tela e a zona espera")
// entra no refúgio: dissipa em ~dissipaS
let td = 0
while (E.estado !== "calma" && td < 30) { passoChuva(H, alvo.x, alvo.z); td += H }
ok(E.estado === "calma", `entrou no refúgio: sumiu em ${td.toFixed(1)} s`)
ok(td > C.dissipaS * 0.9 && td < C.assentadaMinS + C.dissipaS + 1, "some gradual e rápido")
ok(E.proxima >= C.intervaloMin && E.proxima <= C.intervaloMax, `a próxima em ${(E.proxima / 60).toFixed(1)} min`)
ok(dentroDaChuva(p.x, p.z) === 0, "na calma não chove")

// enrolando: parado longe do alvo, a torre lança antes do intervalo
zerarChuva(9999)
definirAlvoChuva(alvo)
let te = 0
while (E.estado === "calma" && te < 400) { passoChuva(H, p.x, p.z); te += H }
ok(E.estado === "lancando" && Math.abs(te - C.semIrS) < 2, `parado longe da missão: a torre lança em ${te.toFixed(0)} s`)
// indo pra missão: não lança antes
zerarChuva(9999)
definirAlvoChuva(alvo)
const q = { ...p }
let ti = 0
while (E.estado === "calma" && ti < 300) { const d = Math.hypot(alvo.x - q.x, alvo.z - q.z); if (d > 300) { q.x += ((alvo.x - q.x) / d) * 8 * H; q.z += ((alvo.z - q.z) / d) * 8 * H } passoChuva(H, q.x, q.z); ti += H }
ok(E.estado === "calma", "indo devagar (8 m/s) pra missão: 300 s sem chuva")

console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
