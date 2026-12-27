// (J6, 27/12) A ENTRADA: enquanto a tela inicial espera o "continuar", o mundo do disco
// vai sendo montado em pedaços, cada um numa folga da página (requestIdleCallback).
// São as mesmas contas que o Corrida faz ao montar (o retrato de 27/12: ~2 s dos ~5,7 s
// entre o clique e o 1º quadro 3D), na mesma ordem e com o mesmo resultado:
//   - o mundo (montarMundoDisco), a Linha 9 (linha9De) e as ruínas (ruinasNoMundo) já
//     ficam guardados no módulo de cada um, e o Corrida pega o que achar pronto;
//   - o chão e as fitas da pista ficam numa reserva de uso único (chao.ts, pistaQuadras.ts).
// Nada aqui aparece na tela. Clicou no meio: o pedaço em curso termina (ele ia rodar de
// qualquer jeito) e o resto fica para o Corrida, como antes.
import { qualMapa } from "./qualMapa"
import { montarMundoDisco } from "./mundoDisco"
import { linha9De } from "./trilho9"
import { ruinasNoMundo } from "./ruinas"
import { reservarGeoChao } from "./chao"
import { circuitosDe, reservarGeoPista, reservarPistaQuadras } from "./pistaQuadras"
import { mundoRaztroPronto } from "./mundoRaztroGeo"
import { MUNDO_RAZTRO } from "../disco/mundoRaztro"
import { mesaCtx } from "@/lib/mesa"

type Folga = (f: () => void) => void
const folga: Folga = (f) => {
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 2000 })
  else setTimeout(f, 50)
}

/** Monta, um pedaço por folga, o que o Corrida vai pedir ao montar. `segue()` falso para no próximo pedaço. */
let ja = false // uma vez por visita: na volta à tela inicial, o Corrida já guardou tudo e a reserva sobraria na memória
export function aquecerEntrada(segue: () => boolean) {
  if (ja || qualMapa() !== "disco") return
  ja = true
  const M = montarMundoDisco
  const pedacos: (() => void)[] = [
    // a GPU: o 1º contexto WebGL da página é o caro (no PRO, ~0,7 s esperando a GPU subir); os
    // seguintes, ~6 ms. Um descartável, com os mesmos atributos do <Canvas> do Corrida
    () => {
      const gl = document.createElement("canvas").getContext("webgl2", { antialias: false, powerPreference: "high-performance", stencil: false })
      gl?.getExtension("WEBGL_lose_context")?.loseContext()
    },
    () => { M() },
    // o som: criar a mesa (o AudioContext) parada; o clique só solta (page.tsx, entrar → audioCtx)
    () => { mesaCtx(false) },
    () => { linha9De(M()) },
    () => { reservarGeoChao() },
    () => { ruinasNoMundo(M()) },
    // as mesmas vias que o Corrida separa (circuitos); se mudar lá, a reserva não serve e ele monta do zero
    () => { const m = M(); reservarGeoPista(m, circuitosDe(m)) },
    // as fitas cortadas em quadras (usa a reserva de cima) e as obras do Raztro
    () => { const m = M(); reservarPistaQuadras(m, circuitosDe(m)) },
    () => { if (MUNDO_RAZTRO) mundoRaztroPronto() },
  ]
  const proximo = () => {
    const p = pedacos.shift()
    if (!p || !segue()) return
    try { p() } catch { return }
    folga(proximo)
  }
  folga(proximo)
}
