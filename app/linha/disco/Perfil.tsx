"use client"

// O PERFIL NO HOLO (LU2CA 20/10: "rico do quê?"): as três moedas, que são os
// três atributos do personagem, e o que cada uma compra. Tocar na água abre.

import { MODS, PALCOS_POP, type ModId } from "./moedas"
import { melhoriaAberta } from "../economia-rascunho"

export function Perfil({ agua, pop, mods, onFechar }: { agua: number; pop: number; mods: string[]; onFechar: () => void }) {
  return (
    <div className="l-perfil" onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="rico do quê?">
      <header><b>rico do quê?</b><button type="button" onClick={onFechar} aria-label="fechar">×</button></header>
      <section className="is-agua">
        <span><i aria-hidden="true" /><b>{agua}</b><small>Água$</small></span>
        <p>paga tudo: discos, instrumentos, carros, roupas e o posto. As melhorias da Kombi são de graça, na oficina</p>
        <ul>{MODS.map((m) => <li key={m.id} className={mods.includes(m.id) ? "is-tem" : ""}>{m.nome}<em>{mods.includes(m.id) ? "✓" : "na oficina"}</em></li>)}</ul>
      </section>
      <section className="is-pop">
        <span><i aria-hidden="true" style={{ ["--p" as string]: `${Math.min(100, pop)}%` }} /><b>{Math.round(pop)}</b><small>popularidade</small></span>
        <p>o que não tem preço</p>
        <ul>{PALCOS_POP.map((p) => <li key={p.nome} className={pop >= p.pop ? "is-tem" : ""}>{p.nome}<em>{pop >= p.pop ? "aberto" : `${p.pop}`}</em></li>)}</ul>
      </section>
    </div>
  )
}

// A OFICINA: só desempenho. (T04, decidido 27/10) a oficina mora só no subúrbio e a
// Kombi não tem nada estético. (24/12, o dono: "não tem pagamento") a melhoria é de
// graça: o botão instala na hora. A última (o voo livre) só abre com todas as outras
export function OficinaLoja({ mods, onInstalar, onFechar }: { agua?: number; mods: string[]; onInstalar: (id: ModId) => void; onFechar: () => void }) {
  return (
    <div className="l-perfil is-oficina" onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="a oficina">
      <header><b>a oficina</b><button type="button" onClick={onFechar} aria-label="fechar">×</button></header>
      <section className="is-agua">
        <p>as melhorias são de graça: escolhe e instala</p>
        <ul>
          {MODS.map((m) => {
            const tem = mods.includes(m.id), aberta = melhoriaAberta(m.id, mods)
            return (
              <li key={m.id} className={tem ? "is-tem" : ""}>
                <span>{m.nome}<small>{m.faz}</small></span>
                {tem ? <em>✓</em> : <button type="button" disabled={!aberta} onClick={() => onInstalar(m.id)}>{aberta ? "instalar" : "depois de todas"}</button>}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
