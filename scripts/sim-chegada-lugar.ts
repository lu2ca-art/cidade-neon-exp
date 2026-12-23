// (23/12) confere a sequência da chegada num lugar sem desenhar (disco/chegadaLugar.ts):
// o destaque (acende uma vez por chegada), a porta (entra → segura → sai → nada), a luz
// na tela (os avisos) e a câmera (dolly até a porta e de volta; o corte da missão).
// bun scripts/sim-chegada-lugar.ts → código 0 se tudo bate
import { ANIM_CHEGADA, CORTE, DESTAQUE, PORTA, camChegadaLugar, conferirDestaque, entrarPorta, iniciarCorte, kCorte, kDestaque, kPorta, mostrarDestaque, ouvirPorta, revelarPorta, sairPorta, zerarDestaques, type AvisoPorta } from "../app/linha/disco/chegadaLugar"

let falhas = 0
const ok = (c: boolean, m: string) => { console.log(`${c ? "ok  " : "FALHA"} ${m}`); if (!c) falhas++ }
const chao = () => 10
zerarDestaques()

// 1) o destaque: raio 45 × 2,2 = 99 m
const r = 45 * ANIM_CHEGADA.destaque.antes
ok(!conferirDestaque("museu", 120, 0, 0, 0, 45, false), "longe (120 m): não acende")
ok(conferirDestaque("museu", 95, 0, 0, 0, 45, false), `entrou no raio (${r.toFixed(0)} m): acende`)
ok(!conferirDestaque("museu", 50, 0, 0, 0, 45, false), "segue perto: não acende de novo")
ok(!conferirDestaque("museu", r * 1.3, 0, 0, 0, 45, false), "saiu um pouco (1,3x): ainda não rearma")
conferirDestaque("museu", r * 1.5, 0, 0, 0, 45, false)
ok(conferirDestaque("museu", 90, 0, 0, 0, 45, false), "saiu (1,5x) e voltou: acende de novo")
ok(conferirDestaque("palco", 80, 0, 0, 0, 85, true), "lugar da missão: acende no raio da condução (85 m)")
mostrarDestaque("palco", true, 0, 10, 0, "#e0ff4f", { x: 5, y: 15, z: 5 }, 100)
ok(kDestaque(101) > 0 && DESTAQUE.temLanterna, "destaque forte aceso em 1 s, com a lanterna")
ok(kDestaque(100 + ANIM_CHEGADA.destaque.segundosForte + 0.01) === 0 && !DESTAQUE.ativo, `apaga sozinho em ${ANIM_CHEGADA.destaque.segundosForte} s`)

// 2) o corte da missão
iniciarCorte(0, 10, 0, 80, 0, chao, 200)
ok(CORTE.ativo && Math.abs(Math.hypot(CORTE.cx, CORTE.cz) - ANIM_CHEGADA.corte.distancia) < 0.01, "corte: a câmera a 48 m do lugar")
ok(CORTE.cy >= 10 + ANIM_CHEGADA.corte.altura, "corte: alta (acima do chão do lugar)")
const cam = { position: { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z } }, up: { set() {} }, ol: [0, 0, 0], lookAt(x: number, y: number, z: number) { this.ol = [x, y, z] } }
ok(camChegadaLugar(cam, { x: 0, y: 0, z: 0 }, 201) === 2 && cam.ol[1] === 10 + ANIM_CHEGADA.corte.olharAltura, "corte: a câmera olha o lugar (modo 2)")
ok(kCorte(200 + ANIM_CHEGADA.corte.segundos + 0.01) === 0, "corte acaba no tempo")

// 3) a porta
const avisos: AvisoPorta["tipo"][] = []
ouvirPorta((a) => avisos.push(a.tipo))
const seg = entrarPorta("museu", "#2fe8ff", 0, 10, 0, 30, 0, chao, 300, false)
ok(PORTA.fase === "entra" && Math.abs(PORTA.x - ANIM_CHEGADA.porta.recuo) < 1e-6, "porta: a 4 m do lugar, pro lado da Kombi")
ok(Math.abs(seg - (ANIM_CHEGADA.porta.dolly + ANIM_CHEGADA.porta.respiro)) < 1e-9, `abre a página em ${seg} s`)
ok(kPorta(300) === 0 && kPorta(300 + ANIM_CHEGADA.porta.dolly / 2) > 0.4 && kPorta(300 + ANIM_CHEGADA.porta.dolly) === 1, "dolly: 0 → meio → 1 em 1 s")
cam.position.set(40, 14, 0)
ok(camChegadaLugar(cam, { x: 20, y: 11, z: 0 }, 300 + seg) === 1 && Math.abs(cam.position.x - PORTA.cx) < 1e-6 && Math.abs(cam.position.y - (10 + ANIM_CHEGADA.porta.altura)) < 1e-6, "no fim do dolly a câmera está na frente da porta")
ok(Math.abs(cam.ol[0] - PORTA.x) < 1e-6, "e olha a porta")
revelarPorta(true, 301.3)
ok(PORTA.fase === "segura" && kPorta(320) === 1, "janela aberta: a câmera fica na porta")
sairPorta(330)
ok(PORTA.fase === "sai" && kPorta(330 + ANIM_CHEGADA.porta.sai / 2) > 0 && kPorta(330 + ANIM_CHEGADA.porta.sai + 0.001) === 0 && (PORTA.fase as string) === "nada", "fechou: recua em 0,7 s e solta")
entrarPorta("palco", "#e0ff4f", 0, 10, 0, 12, 0, chao, 400, false)
revelarPorta(false, 401.25)
ok(PORTA.fase === "sai", "missão: a câmera solta já (atrás da luz)")
iniciarCorte(0, 10, 0, 80, 0, chao, 402); entrarPorta("palco", "#e0ff4f", 0, 10, 0, 12, 0, chao, 402.5, false)
ok(kCorte(402.6) === 0, "a porta corta o corte")
ok(avisos.join(",") === "acende,revela,sai,acende,revela,acende", `a luz na tela: ${avisos.join(" → ")}`)
// reduzido: sem dolly
zerarDestaques()
const sr = entrarPorta("museu", "#2fe8ff", 0, 10, 0, 30, 0, chao, 500, true)
cam.position.set(40, 14, 0)
camChegadaLugar(cam, { x: 20, y: 11, z: 0 }, 500 + sr)
ok(sr === ANIM_CHEGADA.reduzido.dolly && cam.position.x === 40, "prefers-reduced-motion: sem dolly, só a luz (0,35 s)")

console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
