"use client"

// (24/12, protótipo) A TELA DA CÂMERA 360 DO TERRAÇO: pega o arrasto (dedo ou mouse) e o
// clique. O arrasto só soma no acumulador do camera360.ts (quem gira é o passo fixo da
// Corrida); o clique compara rumos (a câmera não sai do lugar) e abre o balão com o nome.

import { useEffect, useRef, useState } from "react"
import { CAM_360, COISAS_360, arrastar360, coisaNoClique, naTela360, pegar360, soltar360, yawPara } from "./camera360"
import { atalhosLiberados } from "../../teste/atalhos"
import "./terraco360.css"

export function Terraco360Tela({ onFliperama, onSair }: { onFliperama: () => void; onSair: () => void }) {
  const raiz = useRef<HTMLDivElement>(null)
  const dedo = useRef<{ id: number; x: number; y: number; x0: number; y0: number; andou: number; t: number } | null>(null)
  const [balao, setBalao] = useState<{ i: number; x: number; y: number } | null>(null)
  const [mexeu, setMexeu] = useState(false)
  const [pegou, setPegou] = useState(false)

  const fechar = () => { CAM_360.foco = -1; setBalao(null) }
  useEffect(() => () => { CAM_360.foco = -1; soltar360() }, [])
  // teste (fora do site de verdade): o estado do giro e onde cada coisa está na tela
  useEffect(() => {
    if (!atalhosLiberados()) return
    const w = window as unknown as { __t360?: () => unknown; __t360Olhar?: (i: number) => void }
    // vira a câmera de uma vez pra coisa i (o teste não precisa procurar arrastando)
    w.__t360Olhar = (i: number) => { const c = COISAS_360[i]; CAM_360.yaw = yawPara(CAM_360.px, CAM_360.pz, c.x, c.z) + 0.2; CAM_360.pitch = Math.atan2(c.y - CAM_360.py, Math.hypot(c.x - CAM_360.px, c.z - CAM_360.pz)) + 0.1; CAM_360.vYaw = 0; CAM_360.vPitch = 0 }
    w.__t360 = () => {
      const el = raiz.current, a = el ? el.clientWidth / Math.max(1, el.clientHeight) : 1
      return { ativo: CAM_360.ativo, yaw: CAM_360.yaw, pitch: CAM_360.pitch, vYaw: CAM_360.vYaw, foco: CAM_360.foco, pos: [CAM_360.px, CAM_360.py, CAM_360.pz], coisas: COISAS_360.map((c, i) => ({ id: c.id, ...naTela360(i, a) })) }
    }
    return () => { delete w.__t360; delete w.__t360Olhar }
  }, [])

  return (
    <div
      ref={raiz}
      className={`t360-raiz ${pegou ? "is-pegou" : ""}`}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return
        if (dedo.current) return
        e.currentTarget.setPointerCapture(e.pointerId)
        dedo.current = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, andou: 0, t: e.timeStamp }
        pegar360(); setPegou(true)
      }}
      onPointerMove={(e) => {
        const d = dedo.current
        if (!d || d.id !== e.pointerId) return
        const dx = e.clientX - d.x, dy = e.clientY - d.y
        d.x = e.clientX; d.y = e.clientY
        d.andou = Math.max(d.andou, Math.hypot(e.clientX - d.x0, e.clientY - d.y0))
        arrastar360(dx, dy, Math.min(e.currentTarget.clientWidth, e.currentTarget.clientHeight), (e.timeStamp - d.t) / 1000)
        d.t = e.timeStamp
        // girou: o balão (que estava preso naquele ponto da tela) fecha
        if (d.andou > 8) { if (CAM_360.foco >= 0) fechar(); if (!mexeu) setMexeu(true) }
      }}
      onPointerUp={(e) => {
        const d = dedo.current
        if (!d || d.id !== e.pointerId) return
        dedo.current = null
        soltar360(); setPegou(false)
        if (d.andou > 8) return
        // foi um toque: tem coisa ali?
        const r = e.currentTarget.getBoundingClientRect()
        const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = 1 - ((e.clientY - r.top) / r.height) * 2
        const i = coisaNoClique(nx, ny, r.width / r.height)
        if (i < 0) return fechar()
        // o balão nasce em cima da coisa (não do dedo)
        const p = naTela360(i, r.width / r.height)
        CAM_360.foco = i; CAM_360.vYaw = 0; CAM_360.vPitch = 0
        setBalao({ i, x: ((p.x + 1) / 2) * r.width, y: ((1 - p.y) / 2) * r.height })
      }}
      onPointerCancel={() => { dedo.current = null; soltar360(); setPegou(false) }}
    >
      <button type="button" className="t360-sair" onClick={onSair}>← voltar pra Kombi</button>
      {balao && (
        <div className="t360-balao" data-coisa={COISAS_360[balao.i].id} style={{ left: balao.x, top: Math.max(70, balao.y) }}>
          <span>{COISAS_360[balao.i].nome}</span>
          {COISAS_360[balao.i].id === "fliperama" && <button type="button" onClick={() => { fechar(); onFliperama() }}>{COISAS_360[balao.i].acao}</button>}
        </div>
      )}
      <p className={`t360-dica ${mexeu ? "is-fora" : ""}`}>arraste pra olhar em volta · toque no que brilha</p>
    </div>
  )
}
