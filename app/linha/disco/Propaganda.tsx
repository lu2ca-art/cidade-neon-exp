"use client"

// O WIDGET DA PROPAGANDA (23/12, o dono): o lugar se anuncia em holograma. O nome do
// lugar, o ano, conhecido por, o assunto de lá e o preview do que tem na fase.
// Textos e derivação: disco/propaganda.ts. Usado no menuzinho do mapa (MapaFoco) e
// na chegada perto do lugar (Corrida, "chegando").

import type { Propaganda as P } from "./propagandaLugares"
import "./propaganda.css"

export function Propaganda({ p, modo, onAceitar, onFechar }: {
  p: P
  /** "mapa": com o botão de aceitar; "chegando": só o anúncio, some sozinho */
  modo: "mapa" | "chegando"
  onAceitar?: () => void
  onFechar?: () => void
}) {
  const trancado = p.estado === "trancado"
  return (
    <article className={`l-prop is-${modo}${trancado ? " is-trancado" : ""}`} style={{ ["--cor" as string]: p.cor }} aria-label={`propaganda: ${p.lugar}`} onPointerDown={(e) => e.stopPropagation()}>
      <i className="l-prop-scan" aria-hidden="true" />
      <header>
        <small>{modo === "chegando" ? "chegando em" : `ep. ${p.n} · ${p.musica}`}</small>
        <b>{p.lugar}</b>
        <span>{modo === "chegando" ? `ep. ${p.n} · ${p.musica} · ${p.quem}` : `com ${p.quem}`}</span>
      </header>
      <dl>
        <div><dt>desde</dt><dd>{p.texto.ano}</dd></div>
        <div><dt>conhecido por</dt><dd>{p.texto.conhecido}</dd></div>
        <div className="is-assunto"><dt>o que se fala por lá</dt><dd>“{p.texto.assunto}”</dd></div>
      </dl>
      {modo === "mapa" && p.tem.length > 0 && (
        <ul aria-label="o que tem no lugar">
          {p.tem.map((t) => <li key={t.texto} className={t.feito ? "is-feito" : ""}>{t.texto}</li>)}
        </ul>
      )}
      {modo === "mapa" && (
        <footer>
          {p.missao && <button type="button" className="is-aceitar" onClick={onAceitar}>aceitar a missão ▶</button>}
          {!p.missao && <em>{trancado ? (p.cadeado ?? "trancado") : p.estado === "feito" ? "missão feita · o lugar segue aberto" : "nada pra aceitar agora"}</em>}
          <button type="button" className="is-voltar" onClick={onFechar}>voltar</button>
        </footer>
      )}
    </article>
  )
}
