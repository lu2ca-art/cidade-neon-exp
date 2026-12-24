// ═══════════════════════════════════════════════════════════════════════════
//  RASCUNHO · A ECONOMIA (T03, 28/10): os números e os itens que são [gosto]
// ═══════════════════════════════════════════════════════════════════════════
// Tudo aqui é RASCUNHO pro dono ajustar: os preços, quanto cada coisa paga,
// quais instrumentos, quais carros, quais roupas. Mudar aqui muda o jogo todo
// (a loja, a oficina, o posto, a recompensa das missões, o cachê do show).
// As regras (quem paga com o quê, a migração do save) moram em economia.ts.
//
//   Água$  = a moeda, uma só (bíblia §15, 08/11). Entra pelas gotas (de monte
//            na cidade, raras no deserto), pela D-Bee, pelas missões (a porta)
//            e pelos shows na rua. Sai na loja (discos, instrumentos, carros,
//            roupas), no posto e no mecânico (só DESEMPENHO da Kombi).
//   popularidade = não se gasta. Sobe com o show e aumenta o cachê.

import type { MissaoId } from "./disco/portas"
import type { HistoriaDisco } from "./disco/historia"

export type Categoria = "disco" | "instrumento" | "carro" | "roupa"

// ── o que entra (Água$) ── RASCUNHO
export const PAGA = {
  // a porta de cada missão (a recompensa grande). O subúrbio paga menos (é
  // o começo, e lá a moeda que vale é a água); a cidade paga mais
  missao: {
    dbee: 40, oficina: 40, quadra: 60, tuneis: 60,
    drew: 120, mubarak: 120, xeriff: 120, lu2ca: 150, ella: 120, notti: 120, nizzy: 120, tony: 150,
    final: 0,
  } satisfies Record<MissaoId, number>,
  // o show na rua (o trampo): um fixo, mais a nota (0–1), mais a fama
  // (popularidade 0–100) vezes a nota. Nota boa com a cidade te conhecendo
  // paga bem: 0 de fama ≈ 20–60; 50 de fama ≈ 20–120; 100 de fama ≈ 20–180
  show: { fixo: 20, porNota: 40, porFama: 1.2 },
  // as coisas pequenas que já existiam
  regarCanteiro: 2,
  itemTutorial: 10,
  pessoaAcordada: 50, // (o mapa antigo, fora do mapa-disco)
}

// ── o posto (Água$) ── RASCUNHO
export const POSTO = { tanque: 25, galao: 10 }

// ── as gotas do deserto ── RASCUNHO (bíblia §15: "muito mais escassa do que na cidade")
// pontos com `porPonto` gotas juntas; `noCaminho` deles ficam perto do caminho
// da casa da D-Bee ao subúrbio, o resto espalhado (estrada/GotasDeserto.tsx)
export const AGUA_DESERTO = { pontos: 18, noCaminho: 4, porPonto: 3, espaco: 9 }

// ── as melhorias da Kombi ── RASCUNHO
// Só desempenho. A Kombi não compra nada estético (decidido 27/10).
// (24/12, o dono: "não tem pagamento") a melhoria é de graça: instala na oficina.
// (a música como preço, do mesmo dia, saiu.) Não custa água.
// A ordem é a da evolução: o HYPERLAPSE é uma melhoria e o VOO LIVRE é a última
// (só aparece depois de todas as outras: "a kombi evolui pra voar sem limites")
export type MelhoriaId = "mangueira" | "tanque" | "turbo2" | "hyperlapse" | "voo"
export const MELHORIAS: { id: MelhoriaId; nome: string; faz: string }[] = [
  // (LU2CA 19/10) "a mangueira de bombeiro, uma modificação comprada na oficina, acelera muito o crescimento"
  { id: "mangueira", nome: "mangueira de bombeiro", faz: "rega da Kombi, sem descer: as flores perto da pista bebem sozinhas" },
  { id: "tanque", nome: "tanque de ar maior", faz: "o propulsor dura mais no ar" },
  { id: "turbo2", nome: "turbo duplo", faz: "o drift e o voo enchem o turbo mais rápido" },
  { id: "hyperlapse", nome: "o hyperlapse", faz: "na cidade, passou de 4× a velocidade da pista, entra no hyperlapse" },
  { id: "voo", nome: "o voo livre", faz: "a última: a Kombi e os patins voam sem fim, sem pagar a subida, e sobem muito mais rápido" },
]
// a última só abre com todas as outras instaladas
export function melhoriaAberta(id: MelhoriaId, mods: readonly string[] | undefined): boolean {
  if (id !== "voo") return true
  return MELHORIAS.every((m) => m.id === "voo" || !!mods?.includes(m.id))
}

// ── a loja (Água$) ── RASCUNHO
// os discos: todos pelo mesmo preço (quais discos vendem mora em discos.json)
export const PRECO_DISCO = 100

// `soDepois`: o item só aparece na loja depois que isso aconteceu na história
// (A8: a guitarra, depois de perder o violão no metrô; "violao-perdido", 09/11:
// o violão de volta, que nem no mapa velho nem na fase livre aparece sem ter perdido)
export interface ItemRascunho { id: string; nome: string; preco: number; desc: string; cor: string; soDepois?: "perdeu-violao" | "violao-perdido" }

// ── OS VIOLÕES DO METRÔ (24/12; o dono, 23/12 23:00) ── RASCUNHO
// O metrô é um easter egg: quem toca violão sentado no trem chama o guarda e a
// fuga começa; a fuga É tocar. Cada violão tem uma canção própria, de DOMÍNIO
// PÚBLICO (autor morto há mais de 70 anos e obra publicada até 1930: a regra de
// projetos/cidade-neon/dominio-publico.md), tocada no violão. Ela toca enquanto o
// violão está nas suas costas: quem desvia bem ouve mais. No fim ele SEMPRE fica no
// trem (agarrado, ou preso na porta). Pra tocar de novo, compra outro.
// O preço depende do violão (o dono). `audio`: a gravação (ainda por gravar: sem o
// arquivo, a canção aparece só escrita e o jogo segue)
export interface ViolaoRascunho extends ItemRascunho { cancao: string; autor: string; ano: string; audio: string }
const VIOLAO_AUDIO = (id: string) => `/audio/violoes/${id}.mp3`
// o da D-Bee: presente, não se vende (é o save.violao sem `violaoQual`)
export const VIOLAO_DBEE: ViolaoRascunho = { id: "dbee", nome: "o violão da D-Bee", preco: 0, desc: "presente da D-Bee", cor: "#c98a4a", cancao: "O Luar do Sertão", autor: "João Pernambuco e Catulo da Paixão Cearense", ano: "1914", audio: VIOLAO_AUDIO("dbee") }
export const VIOLOES: ViolaoRascunho[] = [
  { id: "violao", nome: "violão de nylon", preco: 200, desc: "um violão novo, no lugar do que ficou no metrô", cor: "#c98a4a", soDepois: "violao-perdido", cancao: "Cabocla de Caxangá", autor: "João Pernambuco e Catulo da Paixão Cearense", ano: "1913", audio: VIOLAO_AUDIO("violao") },
  { id: "violao-sor", nome: "violão romântico", preco: 240, desc: "caixa pequena, som de sala de 1830", cor: "#e0b07a", soDepois: "violao-perdido", cancao: "Estudo em si menor, op. 35 nº 22", autor: "Fernando Sor", ano: "1828", audio: VIOLAO_AUDIO("violao-sor") },
  { id: "violao-lagrima", nome: "violão espanhol", preco: 300, desc: "o de concerto, cordas de tripa", cor: "#ff9f6b", soDepois: "violao-perdido", cancao: "Lágrima", autor: "Francisco Tárrega", ano: "c. 1891", audio: VIOLAO_AUDIO("violao-lagrima") },
  { id: "violao-corta-jaca", nome: "violão de sete cordas", preco: 360, desc: "a corda grave a mais, a do choro", cor: "#ffc857", soDepois: "violao-perdido", cancao: "Corta-Jaca (Gaúcho)", autor: "Chiquinha Gonzaga", ano: "1895", audio: VIOLAO_AUDIO("violao-corta-jaca") },
  { id: "violao-alhambra", nome: "violão de luthier", preco: 450, desc: "feito à mão, o mais caro da loja", cor: "#7fe8ff", soDepois: "violao-perdido", cancao: "Recuerdos de la Alhambra", autor: "Francisco Tárrega", ano: "1896", audio: VIOLAO_AUDIO("violao-alhambra") },
]
/** o violão (e a canção dele) pelo id curto ("dbee", "violao", "violao-sor"…); desconhecido = o da D-Bee */
export const violaoPorId = (id: string | null | undefined): ViolaoRascunho => VIOLOES.find((v) => v.id === id) ?? VIOLAO_DBEE

// os instrumentos. O violão vem da D-Bee. Quando ele perde o violão no metrô,
// "logo ele junta grana pra comprar uma guitarra" (28/10), ou compra outro violão (09/11)
export const INSTRUMENTOS: ItemRascunho[] = [
  ...VIOLOES.map((v) => ({ ...v, desc: `${v.desc} · toca ${v.cancao} (${v.autor}, ${v.ano})` })),
  { id: "guitarra", nome: "guitarra", preco: 250, desc: "a que ele junta grana pra comprar depois de perder o violão", cor: "#ff5b3a", soDepois: "perdeu-violao" },
  { id: "baixo", nome: "baixo", preco: 300, desc: "quatro cordas grossas, o chão do show", cor: "#b38cff" },
  { id: "teclado", nome: "teclado", preco: 350, desc: "um sintetizador de lata, remendado no subúrbio", cor: "#2fe8ff" },
  { id: "sampler", nome: "sampler", preco: 400, desc: "a máquina de beat: leva o B4TIDA pro palco", cor: "#ffc857" },
  { id: "tambor", nome: "tambor", preco: 180, desc: "igual ao da D-Bee, feito de tonel", cor: "#ff9f1c" },
]

// (A8) o item aparece na loja agora? (sem história, o mapa velho: aparece tudo)
export function naLoja(item: { soDepois?: ItemRascunho["soDepois"] }, h: HistoriaDisco | null | undefined): boolean {
  if (item.soDepois === "violao-perdido") return !!h?.perdeuViolao
  if (!item.soDepois || !h || h.fase === "livre") return true
  if (item.soDepois === "perdeu-violao") return !!h.perdeuViolao
  return true
}

// os carros. Os nomes são de rascunho: o dono escolhe quais (e o T44, os
// rachas, usa os do mecânico). Ainda só ficam guardados; dirigir vem depois
export const CARROS: ItemRascunho[] = [
  { id: "moto-leve", nome: "motocross leve", preco: 600, desc: "a moto do subúrbio, leve como as de corrida de celular", cor: "#e0ff4f" },
  { id: "popular", nome: "o popular rebaixado", preco: 900, desc: "um carro velho que o mecânico mexeu", cor: "#ff7ad9" },
  { id: "esportivo", nome: "o esportivo de pista", preco: 1500, desc: "feito pra correr nas pistas acesas", cor: "#2fe8ff" },
  { id: "luxo", nome: "o carro de luxo", preco: 2500, desc: "o dos ricos da cidade (o Tony Gordo tem um)", cor: "#ffc857" },
]

// as roupas. Também de rascunho: o dono escolhe o estilo
export const ROUPAS: ItemRascunho[] = [
  { id: "bone", nome: "boné", preco: 30, desc: "aba reta, a cara do subúrbio", cor: "#ff3fb0" },
  { id: "oculos", nome: "óculos escuros", preco: 40, desc: "pra luz das torres", cor: "#7fe8ff" },
  { id: "camisa-222", nome: "camisa da 222", preco: 50, desc: "a rádio no peito", cor: "#ffc857" },
  { id: "tenis", nome: "tênis", preco: 60, desc: "pra pedalar, patinar e andar de skate", cor: "#5dffa0" },
  { id: "jaqueta", nome: "jaqueta de couro", preco: 120, desc: "a do palco", cor: "#ff5b3a" },
]
