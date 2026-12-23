// (23/12, o dono) a luz da porta na tela (disco/chegadaLugar.ts): a tela vira luz na cor do
// lugar no fim do dolly, e a luz se desfaz por cima da página do lugar; ao sair, a tela
// começa na luz e ela se desfaz por cima do jogo. Um div só, animado por CSS (opacity)
"use client"

import { useEffect, useState } from "react"
import { ouvirPorta, type AvisoPorta } from "./chegadaLugar"
import "./chegadaLugar.css"

export function PortaLuz() {
  const [a, setA] = useState<(AvisoPorta & { n: number }) | null>(null)
  useEffect(() => {
    let n = 0, fim: ReturnType<typeof setTimeout> | undefined
    const tira = ouvirPorta((x) => {
      clearTimeout(fim)
      setA({ ...x, n: ++n })
      // depois de se desfazer, sai da tela
      if (x.tipo !== "acende") fim = setTimeout(() => setA(null), (x.seg + x.espera) * 1000 + 80)
    })
    return () => { tira(); clearTimeout(fim) }
  }, [])
  if (!a) return null
  return (
    <div
      key={a.n}
      aria-hidden
      className={`l-porta-luz is-${a.tipo}`}
      style={{ ["--cor" as string]: a.cor, ["--seg" as string]: `${a.seg}s`, ["--espera" as string]: `${a.espera}s` }}
    />
  )
}
