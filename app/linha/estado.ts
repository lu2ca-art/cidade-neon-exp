// Progresso da Linha 222 — localStorage próprio (não mexe no funil antigo
// `cidade-neon-funnel-v3`, que continua servindo o /drive e o hub).

import type { EstacaoId } from "./data"
import { ROTEIROS, type ChatId, type Tom } from "./roteiros"
import { montarFio, type Perfil } from "./missoes"
import type { Flor } from "./recursos"
import type { Modo } from "./ligacoes"
import { curarChuva, type HistoriaDisco } from "./disco/historia"
import type { PlacarRua } from "./disco/corridaRua"
import type { MemoriaDbee } from "./disco/sugestoesDbee"
import { migrarEconomia } from "./economia"

export type Item =
  | { k: "msg"; texto: string; de?: string; eu?: boolean }
  | { k: "nucleo"; texto: string }
  | { k: "sistema"; texto: string }
  | { k: "audio"; src: string; titulo: string; de?: string }
  | { k: "video"; src: string; legenda?: string; de?: string }
  | { k: "voz"; fala: string; src?: string; de?: string }
  | { k: "loop"; titulo: string; video?: number; de?: string }
  | { k: "prova"; id: string; feita?: boolean; pulou?: boolean }
  | { k: "objeto"; estacao: EstacaoId; memoria?: number; extra?: string }
  | { k: "tarefa"; estacao: EstacaoId; feita?: boolean }
  | { k: "revelacao"; estacao: EstacaoId }
  | { k: "presente" }

export interface Save {
  nome: string
  estacao: EstacaoId | null
  pesos: Partial<Record<EstacaoId, number>>
  objetos: EstacaoId[]
  linha: string
  xp: number
  dias: string[]
  completos: ChatId[]
  logs: Partial<Record<ChatId, Item[]>>
  ecosVistos: EstacaoId[]
  recordes: Partial<Record<EstacaoId, number>>
  // sinal acumulado na estrada — destrava as frequências da rádio
  sinal: number
  freq: string
  // recompensas já dadas por minigames da versão anterior (NECTAR, B4TIDA…)
  legado: string[]
  // recordes do fliperama e da estrada
  melhorVolta: number
  jogados: Record<string, number>
  // o fio das missões (ordem que saiu do quiz) e o jeito de jogar
  fio: EstacaoId[]
  perfil: Perfil | null
  // coisas buscadas no mapa: "agua:0", "pagina:2"…
  itens: string[]
  // conversa parada esperando a busca: índice do passo "tarefa"
  pausas: Partial<Record<ChatId, number>>
  // o Núcleo: quantas invasões já rolaram e se derrubou a 222 (aí a cidade
  // fica cinza até religar a antena)
  nucleo: { invasoes: number; caido: boolean }
  // o jardim (recurso da missão da Ella) e se ele é o papel de parede
  jardim: Flor[]
  papel: boolean
  // dicas que o jogo já deu (tutorial do rádio × toca-discos…)
  dicas: string[]
  // o violão que a D-Bee dá no fim da leitura NECTAR (abre o app VIOLÃO)
  violao: boolean
  // (24/12) qual violão está nas costas (o id curto de VIOLOES, economia-rascunho.ts); sem = o da D-Bee
  violaoQual?: string
  // quantas vezes respondeu em cada tom (dormindo / acordando / acordado)
  tons: Record<Tom, number>
  // as relíquias do ritual do deserto que já nasceram (cenas.ts)
  reliquias: string[]
  // (§15, 08/11) só em save antigo: o neon$ somou na água (economia.ts, migrarEconomia)
  neon?: number
  // A ÁGUA (LU2CA 19/10; §15: a moeda única, Água$), a mais valiosa num mundo
  // seco. As gotas da pista (no lugar dos anéis); rega as flores, compra tudo, e
  // a polícia leva 1/5 quando te prende. Não dá turbo (o turbo vem do drift e do voo)
  agua?: number
  // o quanto a cidade te conhece (0–100): enche a plateia dos shows (13/10)
  popularidade?: number
  // os discos comprados na loja (discos.ts)
  discos?: string[]
  // (T03) o resto que se compra na loja com Água$: "instrumento:guitarra",
  // "carro:luxo", "roupa:bone" (economia.ts; os itens em economia-rascunho.ts)
  compras?: string[]
  // (T03) a versão da economia no save: o carregar acerta o save antigo uma vez
  economia?: number
  // (T44) os rachas: por corredor (disco/corredores.ts), quantas você ganhou (v) e perdeu (d)
  rachas?: Record<string, { v: number; d: number }>
  // (05/11) a corrida de rua do subúrbio (disco/corridaRua.ts): o melhor tempo
  // por veículo (moto, patins), as vitórias e quantas correu
  ruaSuburbio?: PlacarRua
  // (05/11) a D-Bee sugere (disco/sugestoesDbee.ts): o que ela já sugeriu (quantas
  // vezes, a última), o que ele já fez e as ruas cuja faixa ele ouviu inteira
  dbee?: MemoriaDbee
  // quantas vezes a pessoa saiu de um lugar com a escolha errada (o bar:
  // beber). A missão fica aberta e o mundo estranha até ela fazer a certa
  loops: Record<string, number>
  // já acordou na casa da D-Bee e fez a reta até a cidade (o começo, 05/10)
  casa?: boolean
  // o tutorial (tutorial.ts): itens marcados à mão ("ouvir", "missoes") e
  // "fim" quando acaba
  tutorial?: string[]
  // o combustível (06/10, LU2CA): o tanque (0–1) e o galão do inventário
  tanque?: number
  galao?: "cheio" | "vazio"
  // a hora do jogo (0–24): o céu escurece e amanhece devagar (06/10)
  hora?: number
  // o dia da cidade (13/10): começa no 1 e vira às 8h (ou ao dormir)
  dia?: number
  // as flores da Ella (estrada/Flores.tsx): canteiro → o dia em que regou
  regadas?: Record<string, number>
  // as conquistas (14/10, LU2CA: "vai ser legal implementar mais pra frente"):
  // só os ids; a primeira é regar todos os canteiros da cidade
  conquistas?: string[]
  // o bar: os copos que a pessoa já bebeu (ficam vazios no balcão)
  copos?: number[]
  // a versão do save (VERSAO): save de versão diferente começa do zero
  versao?: number
  // a missão que a pessoa escolheu no painel MISSÕES (vale primeiro)
  foco?: EstacaoId
  // ligações de voz já feitas (atendidas ou recusadas) — ligacoes.ts
  ligacoes: string[]
  // o jeito que cada pessoa entrou em contato (ligação, texto, áudio) e o
  // último sorteado — o próximo nunca repete
  modos: Partial<Record<EstacaoId, Modo>>
  ultimoModo: Modo | null
  // (mapa-disco, LU2CA 20/10) a história nova: do buraco de minhoca à carreira
  // (disco/historia.ts). Sem o campo: save novo começa no deserto; quem já
  // jogava segue livre
  disco?: HistoriaDisco
}

// (notas 04/11) a chave muda com o modo da aba: o save de verdade ou o de teste (chaveSave.ts)
import { chaveSave } from "./chaveSave"
const CHAVE_GD = "cn-gd-neon"
// sobe quando o começo do jogo muda a ponto de save antigo não fazer sentido.
// 2 (05/10): o novo começo (a casa da D-Bee, a reta, o tutorial) — o LU2CA
// zerou o save de todo mundo
export const VERSAO = 2

export const VAZIO: Save = {
  versao: VERSAO,
  nome: "",
  estacao: null,
  pesos: {},
  objetos: [],
  linha: "",
  xp: 0,
  dias: [],
  completos: [],
  logs: {},
  ecosVistos: [],
  recordes: {},
  sinal: 0,
  freq: "linha",
  legado: [],
  melhorVolta: 0,
  jogados: {},
  fio: [],
  perfil: null,
  itens: [],
  pausas: {},
  nucleo: { invasoes: 0, caido: false },
  jardim: [],
  papel: false,
  dicas: [],
  violao: false,
  tons: { dormindo: 0, acordando: 0, acordado: 0 },
  reliquias: [],
  loops: {},
  ligacoes: [],
  modos: {},
  // a D-Bee abre com ligação: a primeira pessoa vem de outro jeito
  ultimoModo: "ligacao",
}

export function carregar(): Save {
  if (typeof window === "undefined") return VAZIO
  try {
    const raw = localStorage.getItem(chaveSave())
    if (!raw) return VAZIO
    const bruto = JSON.parse(raw)
    if (bruto.versao !== VERSAO) return VAZIO
    const s: Save = { ...VAZIO, ...bruto }
    // quem já tinha estação antes do fio existir ganha um, pelas respostas
    if (s.estacao && !s.fio.length) s.fio = montarFio(s.pesos, s.estacao, s.perfil)
    s.pausas = acertarPausas(s.pausas)
    // quem já tinha o violão pelo caminho antigo (missão do LU2CA) continua com ele
    // (só em save antigo, de antes do campo existir: depois do ep. 2 o
    // violão pode ter ficado no trem mesmo com a estação 6 feita)
    if (bruto.violao === undefined && s.objetos.includes("nectar")) s.violao = true
    // (T03) a economia: o save antigo vira o modelo novo (os saldos, a grana
    // que o Guitar Driver guardou fora do jogo, os discos), uma vez só
    return curarChuva(migrarEconomia(s, tirarGuardadoFora()))
  } catch {
    return VAZIO
  }
}

// a conta própria do Guitar Driver de quando ainda não tinha save (neon-tiles/neon.ts):
// entra na água do jogo e some, pra não contar duas vezes
function tirarGuardadoFora(): number {
  try {
    const n = Number(localStorage.getItem(CHAVE_GD) || 0)
    if (n) localStorage.removeItem(CHAVE_GD)
    return Number.isFinite(n) && n > 0 ? n : 0
  } catch {
    return 0
  }
}

// A conversa parada guarda o ÍNDICE do passo (a tarefa ou a chegada). Quando
// um roteiro ganha falas novas antes desse ponto, o índice antigo cai um
// pouco antes: anda até a próxima parada (tarefa/chegar) do roteiro.
function acertarPausas(p: Save["pausas"]): Save["pausas"] {
  const out = { ...p }
  for (const [id, pos] of Object.entries(p) as [ChatId, number][]) {
    const passos = ROTEIROS[id as keyof typeof ROTEIROS]?.passos
    if (!passos || pos === undefined) continue
    const parada = (i: number) => passos[i]?.t === "tarefa" || passos[i]?.t === "chegar" || passos[i]?.t === "lugar"
    if (parada(pos)) continue
    // a abertura só para na leitura NECTAR
    const leitura = passos.findIndex((x) => x.t === "leitura")
    if (id === "abertura" && leitura >= 0) { out[id] = leitura; continue }
    // missão que virou de LUGAR (04/10): a conversa só para no convite
    const lugar = passos.findIndex((x) => x.t === "lugar")
    if (lugar >= 0) { out[id] = lugar; continue }
    let i = pos
    while (i < passos.length && !parada(i)) i++
    if (i < passos.length) out[id] = i
  }
  return out
}

// (leveza B) depois do "começar do zero", nada grava o save de volta (a página
// grava com folga e ao sair: o reload não pode devolver o progresso apagado)
let travado = false

export function gravar(s: Save) {
  if (travado) return
  try {
    localStorage.setItem(chaveSave(), JSON.stringify(s))
  } catch {}
}

export function apagar() {
  travado = true
  try {
    localStorage.removeItem(chaveSave())
    localStorage.removeItem(`${chaveSave()}-terror`) // (revisão 6) o "já viu" do elevador de terror (disco/terror.ts)
    localStorage.removeItem(`${chaveSave()}-onde`) // (notas 04/11) onde a Kombi parou (estrada/ondeParou.ts)
  } catch {}
}

// começar do início de verdade: o progresso da Linha, a leitura NECTAR (a
// D-Bee pede de novo) e as preferências da Kombi (câmera, rádio/disco)
export function recomecar() {
  apagar()
  try {
    for (const k of ["cn-nectar-leitura", "cn-linha-fonte", "cn-linha-cam"]) localStorage.removeItem(k)
  } catch {}
  location.reload()
}

export function hoje() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" })
}

// dias seguidos acordado, contando até hoje (ou ontem, se ainda não voltou hoje)
export function sequencia(dias: string[]) {
  const set = new Set(dias)
  const d = new Date(`${hoje()}T12:00:00`)
  if (!set.has(hoje())) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(d.toLocaleDateString("sv-SE"))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
