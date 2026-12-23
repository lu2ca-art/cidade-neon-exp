"use client"
// A SALA DO MULTIVERSO (23/12): clicou num portal do flashback no hyperlapse,
// o oval cresce até encher a tela e você está dentro do quarto do LU2CA
// (quarto3d.ts, um WebGL próprio). A corrida fica pausada o tempo todo
// (multiverso.ts: MULTIVERSO.aberto para a física e o relógio; em "dentro" os
// túneis nem desenham). Pra voltar: o ovalzinho aceso no canto (ou Esc); o
// quarto encolhe de volta pro portal e a corrida segue de onde parou. Sem texto
// de dica. Sair devolve tudo da GPU.
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { MULTIVERSO, PORTAIS_FLASHBACK, abrirMultiverso, faseMultiverso, fecharMultiverso, ouvirMultiverso, portalNaTela, versaoMultiverso, type Origem } from "./multiverso"
import { montarQuarto } from "./quarto3d"

const ENTRA_MS = 800, SAI_MS = 700, ESPERA_MS = 1500

/** a moldura cheia: o mesmo oval, grande o bastante pra cobrir a tela toda */
function cheio(o: Origem, w: number, h: number): Origem {
  const ar = o.rx / o.ry
  const dx = Math.max(o.x, w - o.x), dy = Math.max(o.y, h - o.y)
  const ry = Math.hypot(dx / ar, dy) * 1.06
  return { x: o.x, y: o.y, rx: ry * ar, ry }
}
const centro = (w: number, h: number): Origem => ({ x: w / 2, y: h / 2, rx: Math.min(w, h) * 0.12, ry: Math.min(w, h) * 0.16 })
const clip = (o: Origem) => `ellipse(${o.rx}px ${o.ry}px at ${o.x}px ${o.y}px)`

export function SalaMultiverso() {
  useSyncExternalStore(ouvirMultiverso, versaoMultiverso, versaoMultiverso)
  const aberto = MULTIVERSO.aberto, fase = MULTIVERSO.fase
  const caixa = useRef<HTMLDivElement>(null)
  const [moldura, setMoldura] = useState<Origem | null>(null)
  const [cresceu, setCresceu] = useState(false)
  const [carregou, setCarregou] = useState(false)

  // dev: abrir pelo console (window.__multiverso("tv"))
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return
    const w = window as unknown as Record<string, unknown>
    w.__multiverso = (id = "tv") => abrirMultiverso(id)
    w.__portaisNaTela = () => PORTAIS_FLASHBACK.map((p) => ({ id: p.id, o: portalNaTela(p.id, innerWidth, innerHeight) })).filter((p) => p.o)
    w.__multiversoFase = () => MULTIVERSO.fase
    return () => { delete w.__multiverso; delete w.__portaisNaTela; delete w.__multiversoFase }
  }, [])

  // o quarto: monta quando abre, desmonta (e devolve a GPU) quando fecha
  useEffect(() => {
    if (!aberto || !caixa.current) return
    setCarregou(false)
    const q = montarQuarto(caixa.current, () => setCarregou(true))
    return () => q.destruir()
  }, [aberto])

  // entrando: o portal fica aceso onde estava até o quarto carregar (no máximo
  // ESPERA_MS) e aí o oval cresce até cobrir a tela
  useEffect(() => {
    if (fase !== "entrando") return
    setMoldura(MULTIVERSO.origem ?? centro(innerWidth, innerHeight)); setCresceu(false)
    const t = setTimeout(() => setCarregou(true), ESPERA_MS)
    return () => clearTimeout(t)
  }, [fase])
  useEffect(() => {
    if (fase !== "entrando" || !carregou) return
    let r2 = 0
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setCresceu(true)) })
    const fim = setTimeout(() => faseMultiverso("dentro"), ENTRA_MS + 80)
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); clearTimeout(fim) }
  }, [fase, carregou])

  // saindo: encolhe de volta pro portal (que ficou parado onde estava) e a corrida segue
  useEffect(() => {
    if (fase !== "saindo") return
    const w = innerWidth, h = innerHeight
    const o = (aberto && portalNaTela(aberto, w, h)) || MULTIVERSO.origem || centro(w, h)
    setMoldura(o); setCresceu(false)
    const fim = setTimeout(() => { fecharMultiverso(); setMoldura(null) }, SAI_MS + 40)
    return () => clearTimeout(fim)
  }, [fase, aberto])

  const voltar = () => { if (MULTIVERSO.fase === "dentro" || MULTIVERSO.fase === "entrando") faseMultiverso("saindo") }
  useEffect(() => {
    if (!aberto) return
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); voltar() } }
    addEventListener("keydown", f)
    return () => removeEventListener("keydown", f)
  }, [aberto])

  if (!aberto) return null
  const w = typeof window === "undefined" ? 1 : innerWidth, h = typeof window === "undefined" ? 1 : innerHeight
  const o = moldura ?? MULTIVERSO.origem ?? centro(w, h)
  const atual = cresceu ? cheio(o, w, h) : o
  const ms = fase === "saindo" ? SAI_MS : ENTRA_MS
  const curva = "cubic-bezier(.7,0,.25,1)"
  const anda = `${ms}ms ${curva}`
  // no body (fora do empilhamento dos túneis): por cima de tudo, até dos avisos da página
  return createPortal(
    <div
      style={{ position: "fixed", inset: 0, zIndex: 2147483000, pointerEvents: fase === "saindo" ? "none" : "auto", touchAction: "none" }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* o quarto, recortado pelo oval que cresce */}
      <div style={{ position: "absolute", inset: 0, clipPath: clip(atual), WebkitClipPath: clip(atual), transition: `clip-path ${anda}, -webkit-clip-path ${anda}`, background: "#05030a" }}>
        <div ref={caixa} style={{ position: "absolute", inset: 0, transform: `scale(${cresceu ? 1 : 1.35})`, transformOrigin: `${o.x}px ${o.y}px`, transition: `transform ${anda}`, filter: cresceu ? "none" : "brightness(1.6) saturate(1.4)" }} />
      </div>
      {/* a borda acesa do portal, crescendo junto (some quando enche a tela) */}
      <div
        aria-hidden
        style={{
          position: "absolute", left: atual.x - atual.rx, top: atual.y - atual.ry, width: atual.rx * 2, height: atual.ry * 2, borderRadius: "50%",
          border: "3px solid #bff7ff", boxShadow: "0 0 18px 4px #7ff3ff, inset 0 0 22px 4px #ff7ce0aa", pointerEvents: "none",
          opacity: cresceu ? 0 : 1, transition: `left ${anda}, top ${anda}, width ${anda}, height ${anda}, opacity ${ms}ms ease-in`,
        }}
      />
      {/* o caminho de volta: um ovalzinho aceso no canto, sem texto */}
      {fase !== "saindo" && (
        <button
          type="button"
          aria-label="voltar"
          onClick={voltar}
          style={{
            position: "absolute", right: 14, bottom: 14, width: 26, height: 36, borderRadius: "50%", padding: 0, cursor: "pointer",
            background: "radial-gradient(closest-side, #1a0f2acc, #05030a88)", border: "2px solid #bff7ffb0", boxShadow: "0 0 10px 2px #7ff3ff88",
            opacity: fase === "dentro" ? 0.7 : 0, transition: "opacity 600ms ease",
          }}
        />
      )}
    </div>,
    document.body,
  )
}
