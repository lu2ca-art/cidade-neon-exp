"use client"

// (23/12, palavras do dono) "O jogo só anda com som" e "não tem botão de tirar o
// som": no início de cada sessão aparece o aviso "ligue o som!" (some sozinho em
// poucos segundos ou num toque; uma vez por sessão). Na primeira pessoa, enquanto
// o som estiver preso (o AudioContext parado: o jogador ainda não tocou na tela),
// um lembrete discreto no canto. O volume do sistema e a chave de mudo do celular
// o navegador não deixa ler: o que dá pra saber é se o áudio foi destravado.
// Nenhum dos dois segura o toque: o jogo segue por baixo.

import { useEffect, useState } from "react"
import { soltarSom } from "@/lib/mesa"
import { useSomSolto } from "@/lib/useSomSolto"

const CHAVE = "cn-aviso-som"
export const AVISO_SOM = { dura: 3800 }

function Alto({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** o aviso do começo da sessão */
export function AvisoSom() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let visto = false
    try { visto = sessionStorage.getItem(CHAVE) === "1"; sessionStorage.setItem(CHAVE, "1") } catch {}
    if (visto) return
    const abre = setTimeout(() => setOn(true), 0)
    const fecha = () => setOn(false)
    const t = setTimeout(fecha, AVISO_SOM.dura)
    window.addEventListener("pointerdown", fecha, true)
    window.addEventListener("keydown", fecha, true)
    return () => { clearTimeout(abre); clearTimeout(t); window.removeEventListener("pointerdown", fecha, true); window.removeEventListener("keydown", fecha, true) }
  }, [])
  if (!on) return null
  return (
    <div className="l-aviso-som" role="status" aria-live="polite">
      <Alto className="l-aviso-som-ico" />
      <b>ligue o som!</b>
      <small>esse jogo se joga ouvindo</small>
    </div>
  )
}

/** o lembrete da primeira pessoa: só enquanto o som estiver preso */
export function LembreteSom() {
  const solto = useSomSolto()
  if (solto) return null
  return (
    <button type="button" className="l-lembra-som" onPointerDown={(e) => { e.stopPropagation(); soltarSom() }} aria-label="ligar o som">
      <Alto className="l-lembra-som-ico" />
      <span>liga o som</span>
    </button>
  )
}
