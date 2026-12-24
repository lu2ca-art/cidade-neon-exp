"use client"

// O MAPA EM FOCO (23/12, o dono, episodios.md "O mapa"): o primeiro clique no
// minimapa apaga o que não é mapa em volta e abre um menuzinho com os lugares, na
// lateral, embaixo do mapa. Clicou num lugar: a propaganda dele (o preview) e o
// botão de aceitar a missão; aceitou, marca no mapa e já começa a música e a
// missão. Clicar no mapa de novo abre o mapa completo (a Corrida cuida disso).
// Tocar fora fecha e volta tudo ao normal.

import { useMemo, useState } from "react"
import type { HistoriaDisco } from "./historia"
import type { MissaoId } from "./portas"
import { Propaganda } from "./Propaganda"
import { propagandasDe } from "./propagandaLugares"
import "./propaganda.css"

export function MapaFoco({ historia, missaoAtiva, onAceitar, onFechar }: {
  historia: HistoriaDisco
  missaoAtiva: MissaoId | null
  onAceitar: (id: MissaoId) => void
  onFechar: () => void
}) {
  const lista = useMemo(() => propagandasDe(historia), [historia])
  const [aberto, setAberto] = useState<string | null>(null)
  const p = lista.find((x) => x.ep.id === aberto) ?? null
  return (
    <div className="l-foco" onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onFechar() }}>
      <nav className="l-foco-menu" aria-label="os lugares do mapa">
        <small>os lugares · toque no mapa de novo pra ver a cidade toda</small>
        {lista.map((x) => (
          <button key={x.ep.id} type="button" style={{ ["--cor" as string]: x.cor }}
            className={`${x.ep.id === aberto ? "is-on" : ""} is-${x.estado}${x.missao && x.missao === missaoAtiva ? " is-ativa" : ""}`}
            aria-pressed={x.ep.id === aberto} onClick={() => setAberto(x.ep.id === aberto ? null : x.ep.id)}>
            <i aria-hidden="true" /><b>{x.lugar}</b><span>{x.n} · {x.musica}</span>
          </button>
        ))}
      </nav>
      {p && (
        <div className="l-foco-prop">
          <Propaganda key={p.ep.id} p={p} modo="mapa" onAceitar={() => { if (p.missao) onAceitar(p.missao) }} onFechar={() => setAberto(null)} />
        </div>
      )}
    </div>
  )
}
