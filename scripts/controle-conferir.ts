// Confere o controle novo (21/12, o dono: as acrobacias viraram freio), sem tela:
// os dois lados da tela, o soltar um lado, a ré, a câmera na ré e o tempo até a
// máxima no chão. Só calcula (estrada/controle.ts), no passo fixo de 1/120 s.
//   bun scripts/controle-conferir.ts   (sai com código 1 se algo falhar)
import { CONTROLE, cameraDeRe, lerToque, pedal, type MemToque } from "../app/linha/estrada/controle"

const H = 1 / 120
let falhas = 0
const conf = (ok: boolean, txt: string) => { console.log(`${ok ? "ok   " : "FALHA"} ${txt}`); if (!ok) falhas++ }

// a velocidade
const kmh = (v: number) => v * 3.6
conf(Math.abs(kmh(CONTROLE.vChao) - 140) < 0.01, `chão: ${kmh(CONTROLE.vChao).toFixed(0)} km/h`)
conf(Math.abs(kmh(CONTROLE.vTurbo) - 177.5) < 1, `turbo: ${kmh(CONTROLE.vTurbo).toFixed(0)} km/h`)
conf(kmh(CONTROLE.vMoto) < 140 && kmh(CONTROLE.vPatins) < kmh(CONTROLE.vMoto), `moto ${kmh(CONTROLE.vMoto).toFixed(0)} · patins ${kmh(CONTROLE.vPatins).toFixed(0)} km/h`)

// do zero até a máxima do chão, com o acelerador (o celular acelera sozinho)
{
  let v = 0, t = 0, t90 = 0, t95 = 0
  while (t < 10) { v = pedal(v, true, false, CONTROLE.vChao, H); t += H; if (!t90 && v >= 0.9 * CONTROLE.vChao) t90 = t; if (!t95 && v >= 0.95 * CONTROLE.vChao) t95 = t }
  conf(t90 > 2.5 && t95 < 4.5, `0 → 90% em ${t90.toFixed(1)} s, 95% em ${t95.toFixed(1)} s (o dono: ~3–4 s)`)
}

// um roteiro de toques: [esquerda, direita, segundos]
type Saida = ReturnType<typeof lerToque>
function rodar(roteiro: [boolean, boolean, number][], v0: number) {
  const mem: MemToque = { freou: false }
  let v = v0, camRe = false
  const log: { s: Saida; v: number; camRe: boolean }[] = []
  for (const [e, d, seg] of roteiro) {
    let s = lerToque(e, d, v, mem)
    for (let t = 0; t < seg; t += H) {
      s = lerToque(e, d, v, mem)
      const gas = !s.freio && !s.semGas // no celular o acelerador é automático
      v = pedal(v, gas, s.freio, CONTROLE.vChao, H)
      camRe = cameraDeRe(camRe, v)
    }
    log.push({ s, v, camRe })
  }
  return log
}

// andando a 140, os dois lados por 1 s: freia (sem virar)
{
  const [a] = rodar([[true, true, 1]], CONTROLE.vChao)
  conf(a.s.acao === "freia" && a.s.vira === 0 && a.v < CONTROLE.vChao - 25, `os dois lados freiam: 140 → ${kmh(a.v).toFixed(0)} km/h em 1 s`)
}
// segurando até parar e mais um pouco: ré, e a câmera vira pra frente
{
  const [a] = rodar([[true, true, 4]], 20)
  conf(a.s.acao === "re" && a.v < -1 && a.camRe, `segurando parada: ré a ${kmh(-a.v).toFixed(0)} km/h, câmera na frente`)
}
// freou, soltou a direita: segue sem acelerar, desacelerando, e vira pra esquerda
{
  const [, b] = rodar([[true, true, 0.3], [true, false, 1]], 30)
  const vAntes = rodar([[true, true, 0.3]], 30)[0].v
  conf(b.s.acao === "solto" && b.s.vira === -1 && b.v < vAntes && b.v > 0, `soltou um lado: ${kmh(vAntes).toFixed(0)} → ${kmh(b.v).toFixed(0)} km/h sem acelerar, virando pra esquerda`)
}
// de ré, soltou um lado: a ré também vai parando sozinha
{
  const [, b] = rodar([[true, true, 4], [false, true, 1]], 5)
  conf(b.s.acao === "solto" && b.s.vira === 1 && b.v <= 0 && b.v > -CONTROLE.vRe, `de ré, soltou um lado: segue de ré perdendo embalo (${b.v.toFixed(1)} m/s), virando pra direita`)
}
// tirou os dedos e tocou um lado: volta a acelerar; a câmera volta pra trás
{
  const [, , c, d] = rodar([[true, true, 4], [false, false, 0.05], [false, true, 3], [false, false, 3]], 0)
  conf(c.s.acao === "acelera" && c.v > 0 && !c.camRe, `soltou tudo e tocou um lado: acelera (${kmh(c.v).toFixed(0)} km/h), câmera atrás`)
  conf(d.s.acao === "acelera", "sem dedo nenhum: o acelerador automático segue")
}
// um lado só, sem ter freado: acelera e vira
{
  const [a] = rodar([[false, true, 1]], 0)
  conf(a.s.acao === "acelera" && a.s.vira === 1 && a.v > 5, "um lado só: acelera e vira pra ele")
}

console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo")
process.exit(falhas ? 1 : 0)
