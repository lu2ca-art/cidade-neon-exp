"use client"

// TELA QUE CHEGA DEPOIS (27/12): tira do pacote da página uma tela que só abre
// depois de uma ação (o show, a peça da missão, a loja) sem mudar como ela abre.
//
// Por que não o next/dynamic: ele usa Suspense, e o React segura por até 300 ms a
// troca do vazio pelo conteúdo, mesmo com o pedaço já baixado. Aqui, com o pedaço
// pronto (baixado com calma depois da estrada), a tela monta NO MESMO render, como
// um import comum: nada pisca, e o som que depende do toque (iOS) segue dentro dele.
// Se abrirem antes de baixar, a tela aparece assim que chegar.

import { useEffect, useState, type ComponentType } from "react"

export type Tardio<P> = ComponentType<P> & { preparar: () => Promise<void> }

const TENTATIVAS = 3
const ENTRE_MS = 2000

export function tardio<P extends object>(carregar: () => Promise<ComponentType<P>>): Tardio<P> {
  let Pronto: ComponentType<P> | null = null
  let pedido: Promise<void> | null = null
  const pedir = () => (pedido ??= carregar().then(
    (c) => { Pronto = c },
    (e) => { pedido = null; throw e }, // falhou (rede): a próxima vez pede de novo
  ))
  function Tela(props: P) {
    const [, chegou] = useState(() => !!Pronto) // já pronta: nada redesenha
    const [erro, setErro] = useState<unknown>(null)
    useEffect(() => {
      if (Pronto) { chegou(true); return }
      let vivo = true, n = 0
      let t: ReturnType<typeof setTimeout> | undefined
      const tentar = () => {
        pedir().then(
          () => { if (vivo) chegou(true) },
          (e) => {
            if (!vivo) return
            if (++n < TENTATIVAS) t = setTimeout(tentar, ENTRE_MS)
            else setErro(e ?? new Error("a tela não baixou"))
          },
        )
      }
      tentar()
      return () => { vivo = false; clearTimeout(t) }
    }, [])
    // não veio mesmo: a tela de erro do jogo (com o "tentar de novo"), como o next/dynamic
    if (erro) throw erro
    return Pronto ? <Pronto {...props} /> : null
  }
  return Object.assign(Tela, { preparar: () => pedir().catch(() => {}) })
}

// baixa as telas uma por uma, cada uma num respiro do jogo (nunca todas juntas)
export function prepararEmOrdem(telas: { preparar: () => Promise<void> }[], espera = 3000) {
  const w = window as Window & { requestIdleCallback?: (f: () => void) => number }
  let i = 0
  const proxima = () => {
    const t = telas[i++]
    if (t) void t.preparar().then(() => agendar(400))
  }
  const agendar = (ms: number) => { setTimeout(() => { if (w.requestIdleCallback) w.requestIdleCallback(proxima); else proxima() }, ms) }
  agendar(espera)
}
