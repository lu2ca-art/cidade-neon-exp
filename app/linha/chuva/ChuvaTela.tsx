"use client"
// A CHUVA TÓXICA NA TELA E NO OUVIDO (21/12, o dono: "uma chuva horrível, que não
// dá pra ver nem ouvir nada, e só para quando ela sai da área"). Lê o
// CHUVA_ESTADO (chuva.ts) num rAF próprio e mexe direto no estilo (sem render do
// React por quadro):
//   - a tela (21/12, o dono: "furta-cor, aurora boreal, bem química"): um véu
//     roxo-petróleo quase fechado, com o furta-cor girando devagar por cima, as
//     faixas de aurora passando e as faíscas das reações acendendo e apagando.
//     Só gradientes CSS e animações de transform/opacity (o compositor anda
//     sozinho, sem pintar de novo, sem three); escondido quando não tem névoa;
//   - o som: o mundo inteiro passa por um passa-baixa e cai (lib/mesa,
//     abafarMundo) e o ruído da chuva pesada entra por cima;
//   - o aviso: (23/12, o chafariz fixo: a torre não lança mais) quando o chafariz
//     quebra a Kombi, a sirene + o trovão e um ícone pulsando (a frase vai no notch).

import { useEffect, useRef } from "react"
import { CHUVA_ESTADO } from "./chuva"
import { abafarMundo, mesaCtx, saidaPorCimaDoAbafo, VOLUMES } from "@/lib/mesa"
import { saidaEfeitos } from "../som"

// ── a tela e o som (o designer ajusta aqui) ──
export const CHUVA_TELA = {
  veu: 0.93, // a opacidade do véu com a névoa cheia (1 = tela fechada)
  cor: "26, 14, 46", // rgb do véu (roxo-petróleo, o fundo do furta-cor)
  filme: 0.7, // a opacidade do furta-cor girando
  aurora: 0.5, // a opacidade das faixas de aurora
  faiscas: 14, // quantas reações acendem pela tela
  ruido: 0.55, // o volume do ruído da chuva pesada (× ambiente × geral)
  avisoMostraS: 6, // s que o ícone fica pulsando depois que a Kombi quebrou na chuva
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
  const brilho = useRef<HTMLDivElement>(null)
  const aviso = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0, ultK = -1, quebrou = CHUVA_ESTADO.quebrou, avisoAte = 0
    const E = CHUVA_ESTADO
    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro)
      if (E.quebrou !== quebrou) { quebrou = E.quebrou; avisoAte = agora + CHUVA_TELA.avisoMostraS * 1000; sirene() }
      if (aviso.current) aviso.current.style.display = agora < avisoAte ? "flex" : "none"
      const k = Math.round(E.k * 200) / 200
      if (k === ultK) return
      ultK = k
      if (veu.current) { veu.current.style.opacity = String(k * CHUVA_TELA.veu); veu.current.style.display = k > 0.005 ? "block" : "none" }
      if (brilho.current) { brilho.current.style.opacity = String(Math.min(1, k * 1.4)); brilho.current.style.display = k > 0.005 ? "block" : "none" }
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
  const T = CHUVA_TELA, cor = T.cor
  // o furta-cor: as cores de uma película de óleo (magenta, ciano, verde, ouro, violeta)
  const furta = "conic-gradient(from 0deg at 50% 50%, #ff3fd0, #6b3dff, #22e3ff, #3dffa8, #e8ff5a, #ffa03d, #ff3fd0)"
  return (
    <>
      <style>{`@keyframes cn-nevoa-gira{from{transform:translate(-50%,-50%) rotate(0deg) scale(1.15)}50%{transform:translate(-50%,-50%) rotate(180deg) scale(1.35)}to{transform:translate(-50%,-50%) rotate(360deg) scale(1.15)}}@keyframes cn-nevoa-aurora{from{transform:translateX(-25%) skewX(-8deg)}to{transform:translateX(0%) skewX(8deg)}}@keyframes cn-nevoa-reacao{0%,62%,100%{opacity:0;transform:translate(0,0) scale(.3)}68%{opacity:1;transform:translate(0,-6px) scale(1)}84%{opacity:0;transform:translate(0,-40px) scale(1.7)}}@keyframes cn-chuva-aviso{0%,100%{opacity:.35;transform:scale(.92)}50%{opacity:1;transform:scale(1.06)}}`}</style>
      {/* o véu: escuro e fechado, mais nas bordas */}
      <div ref={veu} aria-hidden style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 30, opacity: 0, display: "none", background: `radial-gradient(ellipse at 50% 55%, rgba(${cor},0.82) 0%, rgba(${cor},0.96) 55%, rgba(8,4,16,1) 100%)` }} />
      {/* o brilho da névoa: o furta-cor, a aurora e as reações */}
      <div ref={brilho} aria-hidden style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 31, opacity: 0, display: "none", overflow: "hidden" }}>
        {/* o furta-cor: um disco enorme girando devagar, borrado nas pontas pela máscara */}
        <div style={{ position: "absolute", left: "50%", top: "50%", width: "190vmax", height: "190vmax", borderRadius: "50%", background: furta, opacity: T.filme * 0.55, animation: "cn-nevoa-gira 38s linear infinite", maskImage: "radial-gradient(circle, rgba(0,0,0,.25) 0%, #000 45%, transparent 70%)", WebkitMaskImage: "radial-gradient(circle, rgba(0,0,0,.25) 0%, #000 45%, transparent 70%)" }} />
        {/* a aurora: faixas verticais verde-violeta escorrendo de lado */}
        <div style={{ position: "absolute", top: 0, left: 0, width: "160%", height: "100%", opacity: T.aurora, animation: "cn-nevoa-aurora 17s ease-in-out infinite alternate",
          background: "repeating-linear-gradient(90deg, transparent 0 6%, rgba(61,255,168,.35) 9%, rgba(34,227,255,.18) 12%, transparent 15% 22%, rgba(190,80,255,.32) 26%, transparent 30% 34%)",
          maskImage: "linear-gradient(180deg, transparent 0%, #000 35%, #000 80%, transparent 100%)", WebkitMaskImage: "linear-gradient(180deg, transparent 0%, #000 35%, #000 80%, transparent 100%)" }} />
        {/* as reações: clarões pequenos que acendem, sobem e apagam */}
        {Array.from({ length: T.faiscas }, (_, i) => {
          const r = (n: number) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v) }
          const cores = ["#ff3fd0", "#22e3ff", "#3dffa8", "#e8ff5a", "#a06bff", "#ffa03d"]
          const tam = 30 + r(1) * 90
          return <div key={i} style={{ position: "absolute", left: `${(r(2) * 100).toFixed(1)}%`, top: `${(15 + r(3) * 75).toFixed(1)}%`, width: tam, height: tam, marginLeft: -tam / 2, marginTop: -tam / 2, borderRadius: "50%", opacity: 0,
            background: `radial-gradient(circle, #fff 0%, ${cores[i % cores.length]} 22%, transparent 68%)`, animation: `cn-nevoa-reacao ${(2.4 + r(4) * 4).toFixed(2)}s ease-out ${(-r(5) * 6).toFixed(2)}s infinite` }} />
        })}
      </div>
      {/* o aviso: a torre lançou (um ícone, sem frase) */}
      <div ref={aviso} aria-label="chuva tóxica" style={{ position: "fixed", top: "14%", left: "50%", marginLeft: -28, width: 56, height: 56, display: "none", alignItems: "center", justifyContent: "center", pointerEvents: "none", zIndex: 32, borderRadius: 28, background: "rgba(18,8,32,.75)", border: "2px solid #22e3ff", boxShadow: "0 0 14px #ff3fd0", animation: "cn-chuva-aviso 0.9s ease-in-out infinite" }}>
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
          <path d="M9 17a6 6 0 0 1 1-11.9A8 8 0 0 1 25 7a5 5 0 0 1 0 10z" fill="#3a1f6e" stroke="#3dffa8" strokeWidth="1.6" />
          <path d="M11 21l-2 6M17 21l-2 8M23 21l-2 6" stroke="#ff3fd0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </>
  )
}

