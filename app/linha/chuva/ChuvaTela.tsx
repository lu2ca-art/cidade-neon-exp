"use client"
// A CHUVA TÓXICA NA TELA E NO OUVIDO (21/12, o dono: "uma chuva horrível, que não
// dá pra ver nem ouvir nada, e só para quando ela sai da área"). Lê o
// CHUVA_ESTADO (chuva.ts) num rAF próprio e mexe direto no estilo (sem render do
// React por quadro):
//   - a tela: um véu marrom-esverdeado sujo, escuro, com as gotas escorrendo
//     (gradientes CSS, sem three: custo quase zero na GPU);
//   - o som: o mundo inteiro passa por um passa-baixa e cai (lib/mesa,
//     abafarMundo) e o ruído da chuva pesada entra por cima;
//   - o aviso: quando a torre lança, a sirene + o trovão e um ícone pulsando
//     (sem frase: o jogo evita texto).

import { useEffect, useRef } from "react"
import { CHUVA_ESTADO } from "./chuva"
import { abafarMundo, mesaCtx, saidaPorCimaDoAbafo, VOLUMES } from "@/lib/mesa"
import { saidaEfeitos } from "../som"

// ── a tela e o som (o designer ajusta aqui) ──
export const CHUVA_TELA = {
  veu: 0.94, // a opacidade do véu com a chuva cheia (1 = tela fechada)
  cor: "62, 58, 30", // rgb do véu (marrom-esverdeado sujo)
  gotas: 0.55, // a opacidade das gotas escorrendo
  ruido: 0.55, // o volume do ruído da chuva pesada (× ambiente × geral)
  avisoMostraS: 6, // s que o ícone fica pulsando depois de lançar
}

// o ruído da chuva: um buffer de ruído em laço, no passa-banda
let chuvaG: GainNode | null = null
function ligarRuido(): GainNode | null {
  if (chuvaG) return chuvaG
  const c = mesaCtx(), out = saidaPorCimaDoAbafo()
  if (!c || !out) return null
  const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0)
  let b = 0
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.55 + b * 2.5 } // chiado + um ronco por baixo
  const src = c.createBufferSource()
  src.buffer = buf; src.loop = true
  const f = c.createBiquadFilter()
  f.type = "lowpass"; f.frequency.value = 2600
  chuvaG = c.createGain(); chuvaG.gain.value = 0
  src.connect(f).connect(chuvaG).connect(out)
  src.start()
  return chuvaG
}

// a sirene (uma subida lenta, duas vezes) e o trovão (ruído grave), quando a torre lança
function sirene() {
  const c = mesaCtx(), out = saidaEfeitos()
  if (!c || !out) return
  const t = c.currentTime
  const o = c.createOscillator(), g = c.createGain()
  o.type = "sawtooth"
  o.frequency.setValueAtTime(220, t)
  o.frequency.linearRampToValueAtTime(520, t + 1.6)
  o.frequency.linearRampToValueAtTime(220, t + 3.2)
  o.frequency.linearRampToValueAtTime(520, t + 4.8)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.09, t + 0.4)
  g.gain.setValueAtTime(0.09, t + 4.4)
  g.gain.linearRampToValueAtTime(0, t + 5.4)
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400
  o.connect(lp).connect(g).connect(out)
  o.start(t); o.stop(t + 5.5)
  // o trovão
  const n = c.sampleRate * 3, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2)
  const s = c.createBufferSource(); s.buffer = buf
  const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 180
  const gt = c.createGain(); gt.gain.value = 0.9
  s.connect(f).connect(gt).connect(out)
  s.start(t + 0.2)
}

export function ChuvaTela() {
  const veu = useRef<HTMLDivElement>(null)
  const gotas = useRef<HTMLDivElement>(null)
  const aviso = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0, ultK = -1, lancou = CHUVA_ESTADO.lancou, avisoAte = 0
    const E = CHUVA_ESTADO
    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro)
      if (E.lancou !== lancou) { lancou = E.lancou; avisoAte = agora + CHUVA_TELA.avisoMostraS * 1000; sirene() }
      if (aviso.current) aviso.current.style.display = agora < avisoAte ? "flex" : "none"
      const k = Math.round(E.k * 200) / 200
      if (k === ultK) return
      ultK = k
      if (veu.current) veu.current.style.opacity = String(k * CHUVA_TELA.veu)
      if (gotas.current) gotas.current.style.opacity = String(Math.min(1, k * 1.6) * CHUVA_TELA.gotas)
      abafarMundo(k)
      const g = k > 0.01 ? ligarRuido() : chuvaG
      const c = mesaCtx()
      if (g && c) g.gain.setTargetAtTime(k * CHUVA_TELA.ruido * VOLUMES.ambiente * VOLUMES.geral, c.currentTime, 0.15)
    }
    raf = requestAnimationFrame(quadro)
    return () => {
      cancelAnimationFrame(raf)
      abafarMundo(0)
      const c = mesaCtx()
      if (chuvaG && c) chuvaG.gain.setTargetAtTime(0, c.currentTime, 0.2)
    }
  }, [])
  const cor = CHUVA_TELA.cor
  return (
    <>
      <style>{`@keyframes cn-chuva-cai{from{background-position:0 0,0 0}to{background-position:-40px 900px,-25px 600px}}@keyframes cn-chuva-aviso{0%,100%{opacity:.35;transform:scale(.92)}50%{opacity:1;transform:scale(1.06)}}`}</style>
      {/* o véu: escuro no meio também, mais fechado nas bordas */}
      <div ref={veu} aria-hidden style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 30, opacity: 0, background: `radial-gradient(ellipse at 50% 55%, rgba(${cor},0.86) 0%, rgba(${cor},0.97) 55%, rgba(18,16,8,1) 100%)` }} />
      {/* as gotas escorrendo (duas camadas de riscos, em velocidades diferentes) */}
      <div ref={gotas} aria-hidden style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 31, opacity: 0, mixBlendMode: "screen",
        backgroundImage: "repeating-linear-gradient(100deg, transparent 0 7px, rgba(150,160,90,.35) 7px 8px, transparent 8px 23px), repeating-linear-gradient(97deg, transparent 0 13px, rgba(120,125,70,.28) 13px 15px, transparent 15px 41px)",
        backgroundSize: "40px 900px, 25px 600px", animation: "cn-chuva-cai .45s linear infinite" }} />
      {/* o aviso: a torre lançou (um ícone, sem frase) */}
      <div ref={aviso} aria-label="chuva tóxica" style={{ position: "fixed", top: "14%", left: "50%", marginLeft: -28, width: 56, height: 56, display: "none", alignItems: "center", justifyContent: "center", pointerEvents: "none", zIndex: 32, borderRadius: 28, background: "rgba(20,18,8,.7)", border: "2px solid #a8b83a", animation: "cn-chuva-aviso 0.9s ease-in-out infinite" }}>
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
          <path d="M9 17a6 6 0 0 1 1-11.9A8 8 0 0 1 25 7a5 5 0 0 1 0 10z" fill="#5d5a2a" stroke="#c4d24a" strokeWidth="1.6" />
          <path d="M11 21l-2 6M17 21l-2 8M23 21l-2 6" stroke="#c4d24a" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </>
  )
}

