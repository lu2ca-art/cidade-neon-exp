// (23/12, o dono) OS ANÉIS DA MISSÃO: cada lugar do chão pertence a uma missão. Tudo
// continua visitável, mas o ANEL (a entrada automática por raio, o destaque e a abertura
// sozinha) só fica ligado nos lugares da missão ativa (a aceita, h.missao) e no alvo da
// história de agora (o bar do prólogo, a oficina, as torres do final). Sem missão ativa:
// nenhum anel. Num lugar com o anel desligado, chegar perto só mostra o botão
// "entrar · <lugar>" por uns segundos (page.tsx, portaChao): nada abre sozinho.
//
// A TABELA missão → lugares sai do que já existe no código, nada inventado:
//   principal = MISSOES13[id].lugar.chao (portas.ts); missão da cidade (lugar.lugar) não tem
//               lugar no chão
//   extra     = o lugar do chão cuja porta (abertos.ts, ENTRADAS[].porta) é aberta pela
//               missão (MISSOES13[id].abre), o primeiro na ordem do `abre`; ou uma ligação
//               escrita em EXTRA_LIGADO, com o porquê
// Trocar de missão não perde nada: o progresso mora por missão (passos13, feitas13).
// Funções puras (sem React, sem three): scripts/sim-chegada-lugar.ts confere.

import { ENTRADAS, IDS_ABERTOS } from "./abertos"
import type { LugarChao } from "./historia"
import { IDS13, MISSOES13, type MissaoId } from "./portas"

// as ligações que não vêm do `abre`: onde o código já liga o lugar à missão
const EXTRA_LIGADO: Partial<Record<MissaoId, { lugar: LugarChao; porque: string }>> = {
  // o ep. 1 (episodios.ts, "nectar") é a D-Bee + os marcos do bar (o loop dos copos, o
  // Mubarak, o show da Nectar: CENA_BAR_PROLOGO e CENA_SHOW_NECTAR, lugar "bar")
  dbee: { lugar: "bar", porque: "ep. 1: os marcos do bar (copos, Mubarak, show da Nectar)" },
  // o final anda do palco até o pé da torre (page.tsx: finalAndando → alvoChao "torresFinal")
  final: { lugar: "torresFinal", porque: "o final: do palco até o pé da torre (finalAndando)" },
}

export type LugaresMissao = { principal: LugarChao | null; extra: LugarChao | null; porque: string }

function montar(id: MissaoId): LugaresMissao {
  const m = MISSOES13[id]
  const principal = m.lugar.chao ?? null
  const fixo = EXTRA_LIGADO[id]
  if (fixo) return { principal, extra: fixo.lugar, porque: fixo.porque }
  for (const porta of m.abre) {
    const lugar = IDS_ABERTOS.find((l) => { const e = ENTRADAS[l]; return "porta" in e && e.porta === porta })
    if (lugar && lugar !== principal) return { principal, extra: lugar, porque: `a missão abre a porta "${porta}" (${lugar})` }
  }
  return { principal, extra: null, porque: "" }
}

/** A TABELA ÚNICA missão → lugares do chão (principal + extra) */
export const LUGARES_DA_MISSAO = Object.fromEntries(IDS13.map((id) => [id, montar(id)])) as Record<MissaoId, LugaresMissao>

/** de que missão é o lugar (o primeiro dono na tabela; null = de nenhuma) */
export function missaoDoLugar(id: LugarChao): MissaoId | null {
  return IDS13.find((m) => LUGARES_DA_MISSAO[m].principal === id || LUGARES_DA_MISSAO[m].extra === id) ?? null
}

/** o anel deste lugar está ligado agora? (missao = a ativa; alvo = o alvo do chão da história) */
export function anelLigado(id: LugarChao, missao: MissaoId | null | undefined, alvo: LugarChao | null | undefined): boolean {
  if (alvo && id === alvo) return true
  if (!missao) return false
  const l = LUGARES_DA_MISSAO[missao]
  return !!l && (l.principal === id || l.extra === id)
}

/** chegou no raio de um lugar de entrada automática: abre sozinho (anel ligado) ou só o botão "entrar" */
export const chegadaNoLugar = (id: LugarChao, missao: MissaoId | null | undefined, alvo: LugarChao | null | undefined): "abre" | "botao" =>
  anelLigado(id, missao, alvo) ? "abre" : "botao"

/**
 * (23/12, o dono) TROCAR DE MISSÃO a qualquer momento, mesmo no meio: só a missão ativa
 * muda (h.missao). O progresso de cada missão mora por missão (passos13 "id:arte",
 * conta13, feitas13, portas) e fica onde estava; voltar pra ela segue do passo em que parou.
 * Trocou, ligam os anéis dos lugares da nova (anelLigado lê a ativa)
 */
export const trocarMissao = <H extends { missao?: string }>(h: H, id: MissaoId): H => (h.missao === id ? h : { ...h, missao: id })

/**
 * (23/12, o dono) A CONFIRMAÇÃO DA MISSÃO: o anel leva pra dentro sozinho (a condução e o
 * corte da chegada), mas não aceita sozinho. Depois do filminho, sempre um balão com
 * "começar" / "agora não" (disco/IntroMissao.tsx). A fala é a da introdução quando há
 * (introMissoes.ts); senão, o que a missão apresenta. Nunca null: toda missão confirma
 */
export function confirmacaoDaMissao(id: MissaoId, fala: { quem: string; texto: string } | null): { quem: string; texto: string } {
  if (fala) return fala
  const m = MISSOES13[id]
  return { quem: m.quem, texto: `${m.apresenta}. começar agora?` }
}

/**
 * (23/12, o dono) SAIR DA MISSÃO no meio (o botão "sair da missão", sempre à vista durante a
 * peça, o show ou a cena): fecha a peça aberta (aberta13) e o show da missão ("missao:<id>")
 * e volta pro mundo. O que já foi feito fica (passos13, conta13, feitas13, a missão ativa);
 * a peça que estava aberta e não acabou volta do começo na próxima chegada
 */
export const sairDaMissaoH = <H extends { aberta13?: string; show?: string }>(h: H): H =>
  !h.aberta13 && !h.show?.startsWith("missao:") ? h : { ...h, aberta13: undefined, show: h.show?.startsWith("missao:") ? undefined : h.show }
