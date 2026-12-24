"use client"

// O MAPA EM FOCO (23/12, o dono, episodios.md "O mapa"): o primeiro clique no
// minimapa apaga o que não é mapa em volta e abre um menuzinho com os lugares, na
// lateral, embaixo do mapa. Clicou num lugar: a propaganda dele (o preview) e o
// botão de aceitar a missão; aceitou, marca no mapa e já começa a música e a
// missão. Clicar no mapa de novo abre o mapa completo (a Corrida cuida disso).
// Tocar fora fecha e volta tudo ao normal.
// (23/12, o dono) o jornal da cidade (a feira dos bandidos) também mora aqui, no alto do
// menu: os procurados de agora, o crime e a recompensa (disco/jornalCidade.ts)

import { useMemo, useState } from "react"
import type { HistoriaDisco } from "./historia"
import type { MissaoId } from "./portas"
import { Propaganda } from "./Propaganda"
import { propagandasDe } from "./propagandaLugares"
import { procuradosDe } from "./jornalCidade"
import "./propaganda.css"

export function MapaFoco({ historia, missaoAtiva, onAceitar, onFechar }: {
  historia: HistoriaDisco
  missaoAtiva: MissaoId | null
  onAceitar: (id: MissaoId) => void
  onFechar: () => void
}) {
  const lista = useMemo(() => propagandasDe(historia), [historia])
  const [aberto, setAberto] = useState<string | null>(null)
  const procurados = useMemo(() => procuradosDe(historia), [historia])
  const p = lista.find((x) => x.ep.id === aberto) ?? null
  return (
    <div className="l-foco" onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onFechar() }}>
      <nav className="l-foco-menu" aria-label="os lugares do mapa">
        <small>os lugares · toque no mapa de novo pra ver a cidade toda</small>
        {procurados.length > 0 && (
          <button type="button" className={`is-jornal${aberto === "jornal" ? " is-on" : ""}`} style={{ ["--cor" as string]: "#ff2436" }}
            aria-pressed={aberto === "jornal"} onClick={() => setAberto(aberto === "jornal" ? null : "jornal")}>
            <i aria-hidden="true" /><b>suburbandas</b><span>{procurados.length} procurados</span>
          </button>
        )}
        {lista.map((x) => (
          <button key={x.ep.id} type="button" style={{ ["--cor" as string]: x.cor }}
            className={`${x.ep.id === aberto ? "is-on" : ""} is-${x.estado}${x.missao && x.missao === missaoAtiva ? " is-ativa" : ""}`}
            aria-pressed={x.ep.id === aberto} onClick={() => setAberto(x.ep.id === aberto ? null : x.ep.id)}>
            <i aria-hidden="true" /><b>{x.lugar}</b><span>{x.n} · {x.musica}</span>
          </button>
        ))}
      </nav>
      {aberto === "jornal" && (
        <div className="l-foco-prop">
          <section className="l-prop l-jornal" style={{ ["--cor" as string]: "#ff2436" }} aria-label="o jornal da cidade">
            <div className="l-prop-scan" aria-hidden="true" />
            <header><small>o jornal da cidade</small><b>suburbandas</b><span>procurados pelo Núcleo · ordem do Raztro · entregue e ganhe</span></header>
            <ol>
              {procurados.map((x) => (
                <li key={x.id} style={{ ["--cor" as string]: x.cor }}>
                  <b>{x.nome}</b>
                  <span>crime: {x.crime}</span>
                  <em>recompensa {x.recompensa}</em>
                </li>
              ))}
            </ol>
            <footer><button type="button" className="is-voltar" onClick={() => setAberto(null)}>voltar</button></footer>
          </section>
        </div>
      )}
      {p && (
        <div className="l-foco-prop">
          <Propaganda key={p.ep.id} p={p} modo="mapa" onAceitar={() => { if (p.missao) onAceitar(p.missao) }} onFechar={() => setAberto(null)} />
        </div>
      )}
    </div>
  )
}
