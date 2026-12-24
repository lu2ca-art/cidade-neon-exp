// A PROPAGANDA DOS LUGARES (23/12, o dono, episodios.md "A propaganda é um widget do
// lugar"): cada lugar de missão tem um widget em holograma, como uma propaganda dele.
// Traz uma leitura do lugar (o ano de criação, conhecido por, o assunto que se fala
// por lá) e um preview do que se encontra na fase. Aparece no mapa (o menuzinho dos
// lugares, disco/MapaFoco.tsx) e volta quando a Kombi está chegando no lugar.
//
// O QUE O DONO REESCREVE fica todo em PROPAGANDA, logo abaixo: um campo por
// episódio. O preview (o que tem no lugar) é DERIVADO do cartão (cartoes.ts, `joga`).

import type { PistaId } from "../estrada/pistas"
import { LUGARES, type LugarId } from "../lugares"
import { cartaoDe, type Cartao } from "./cartoes"
import { EPISODIOS, episodioDaMissao, nomeDaMusica, numeroDe, type Episodio } from "./episodios"
import { CHAO_LUGARES, type HistoriaDisco, type LugarChao } from "./historia"
import { MISSOES13, type MissaoId } from "./portas"

// ═══ O QUE O DONO ESCREVE (RASCUNHO, tudo) ═══
// - ano: o ano de criação do lugar. (23/12, o dono) os lugares são de 1844 até 2055 (bíblia §18:
//   1844 é quando o ancestral do Raztro descobre que a paz precisa de silêncio; o Criador sai em 2026
//   e volta 200 anos depois). Cada ano abaixo é SUGESTÃO do Claude dentro dessa faixa.
// - conhecido: "conhecido por", tirado só do episodios.md e da bíblia (nada novo).
// - assunto: o que se fala por lá. É a crítica da música, a "Chave" de cada faixa em
//   campanhas-vol1.md, dita como conversa de rua.
export interface TextoPropaganda { ano: string; conhecido: string; assunto: string }
export const PROPAGANDA: Record<PistaId, TextoPropaganda> = {
  // ep. 1 · o bar (Nectar) · campanhas: tempo e liberdade, sonho de olhos abertos
  nectar: { ano: "1922", conhecido: "o palco vazio faz tempo, a sinuca e os seis copos no balcão", assunto: "o tempo que a gente perde com culpa e vergonha, e a liberdade que brota no peito" },
  // ep. 2 · a oficina do Mubarak (DopaminA) · campanhas: o desconforto das recompensas fáceis
  dopamina: { ano: "2026", conhecido: "caça-níquel, a boate e motor montado com o que vem do lixão", assunto: "15 segundos de prazer, horas de vazio. ninguém joga uma ficha só" },
  // ep. 3 · o ginásio (Copo Americano) · campanhas: ressaca, o vazio das manhãs
  copo: { ano: "1970", conhecido: "os beats sampleados do mundo, o basquete e o ping pong", assunto: "a ressaca de repetir o mesmo dia, e o despertar pra não repetir" },
  // ep. 4 · os rachas e a loja de discos (Ojalá) · campanhas: o amor viajante
  ojala: { ano: "1983", conhecido: "os rachas na cidade e os vinis da loja de discos", assunto: "um amor que passa feito vento. aceitar que tudo muda" },
  // ep. 5 · a feira (Swav) · campanhas: a massificação do eu, a coragem de saltar
  swav: { ano: "1888", conhecido: "a feira colorida de domingo, paga com a água rara do deserto", assunto: "todo mundo igual na fila do Núcleo. quem tem coragem de ser o próprio sabor?" },
  // ep. 6 · a casa do Drew e os túneis (Sexta-Feira) · campanhas: a bateria social baixa
  sexta: { ano: "1999", conhecido: "o grafite nas paredes, a roupa e a corrida nos túneis", assunto: "o medo de ficar só numa multidão. a sexta é pra se reencontrar" },
  // ep. 7 · a casa-galeria da Ella (Sabe Ontem?) · campanhas: o medo do desconhecido
  ontem: { ano: "2011", conhecido: "a galeria proibida, os quadros guardados e as flores", assunto: "o medo de mostrar o que se faz, e a chance de surpreender" },
  // ep. 8 · a estação e os túneis (Rollercoaster) · campanhas: a vida como ciclo
  rollercoaster: { ano: "1844", conhecido: "o metrô, o violão no trem e o flow das 100 voltas", assunto: "os altos e baixos. o velho que volta, e o recomeço" },
  // ep. 9 · o palco do final (CHUVA) · campanhas: sensibilidade num mundo impermeável
  chuva: { ano: "2055", conhecido: "o racha, a Kombi desconhecida e o último show", assunto: "sentir num mundo impermeável. a planta que rompe o chão duro" },
}

// ── o que o jogo deriva (sem texto novo) ──
export interface Propaganda {
  ep: Episodio
  n: number
  lugar: string
  quem: string
  musica: string
  cor: string
  texto: TextoPropaganda
  /** o preview: o que se encontra na fase (o `joga` do cartão) */
  tem: { texto: string; feito: boolean }[]
  estado: Cartao["estado"]
  cadeado: string | null
  /** a missão que o "aceitar" pega (null = nada pra aceitar agora) */
  missao: MissaoId | null
}

/** o nome do lugar de uma missão ("a oficina", "o bar"…) */
export function nomeDoLugar(id: MissaoId): string {
  const l = MISSOES13[id].lugar as { chao?: LugarChao; lugar?: LugarId }
  if (l.chao) return CHAO_LUGARES[l.chao].nome
  if (l.lugar && l.lugar in LUGARES) return LUGARES[l.lugar as keyof typeof LUGARES].nome
  return MISSOES13[id].quem
}

export function propagandaDe(h: HistoriaDisco, ep: Episodio): Propaganda {
  const c = cartaoDe(h, ep)
  // o lugar do anúncio é o da primeira missão do episódio (o lugar dele), não o da próxima peça
  const primeira = ep.pecas.find((p) => p.t === "missao")
  const lugarDe = primeira?.t === "missao" ? primeira.id : c.proxima
  return {
    ep, n: numeroDe(ep), quem: ep.quem, musica: nomeDaMusica(ep), cor: ep.cor,
    lugar: lugarDe ? nomeDoLugar(lugarDe) : "o bar",
    texto: PROPAGANDA[ep.id],
    tem: c.joga.map((j) => ({ texto: j.texto, feito: j.feito })),
    estado: c.estado, cadeado: c.cadeado,
    missao: c.estado === "aberto" ? c.proxima : null,
  }
}

export const propagandasDe = (h: HistoriaDisco): Propaganda[] => EPISODIOS.map((e) => propagandaDe(h, e))

/** a propaganda do lugar do chão onde a Kombi está chegando (null = não é lugar de missão) */
export function propagandaDoLugar(h: HistoriaDisco, missao: MissaoId | null | undefined): Propaganda | null {
  if (!missao) return null
  const ep = episodioDaMissao(missao)
  return ep ? propagandaDe(h, ep) : null
}
