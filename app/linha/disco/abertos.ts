// (06/11) OS LUGARES DO CHÃO DO SUBÚRBIO QUE ABREM UMA EXPERIÊNCIA PRONTA
// (bíblia §4 e §6: tudo no mundo, tudo visitável desde o começo, o trancado
// com cadeado e o que libera). Chegou perto (o mesmo gatilho do chão:
// Corrida → `chao:<id>`), aparece o botão "entrar · <nome>", como o bar; a
// Kombi não para. Entrou: a página abre por cima do jogo (AppJanela, um
// iframe; o jogo pausa e volta onde estava) ou o app do celular (a loja, o
// jardim). Leve: sem three.js, sem React. Inventário em docs/suburbio-lugares.md.

import type { AppId } from "../os"
import type { PortaId } from "./portas"
import type { LugarChao } from "./historia"
import type { Categoria } from "../economia-rascunho"

export type Entrada =
  | { t: "janela"; nome: string; rota: string; icone: AppId; porta?: PortaId; pra?: string }
  | { t: "app"; nome: string; app: "loja" | "jardim"; aba?: Categoria }
  | { t: "basquete"; nome: string; porta: PortaId; pra: string }
  // (09/11, ep. 5) a barganha é ali mesmo, na banca: sem janela (page.tsx, abrirFeira)
  | { t: "feira"; nome: string }

export const ENTRADAS = {
  ginasio: { t: "janela", nome: "o ginásio", rota: "/ginasio", icone: "fliperama", porta: "ginasio", pra: "jogar" },
  galeria: { t: "janela", nome: "a galeria", rota: "/galeria", icone: "galeria", porta: "galeria", pra: "ver os quadros" },
  batida: { t: "janela", nome: "o estúdio", rota: "/batida", icone: "batida", porta: "batida-estudio", pra: "produzir" },
  // o palco do subúrbio fora das missões: a casa de shows (o show da noite)
  palco: { t: "janela", nome: "o palco", rota: "/casa-de-shows", icone: "radio" },
  // (09/11) o palco do centro do deserto: o último show e o final são missões (chegou, começa);
  // antes do show da CHUVA, o cadeado com o que libera; depois, a casa de shows como no subúrbio
  palcoDeserto: { t: "janela", nome: "o palco", rota: "/casa-de-shows", icone: "radio", porta: "shows-live", pra: "entrar" },
  discos: { t: "app", nome: "os discos", app: "loja", aba: "disco" },
  brecho: { t: "app", nome: "o brechó", app: "loja", aba: "roupa" },
  flores: { t: "app", nome: "as flores", app: "jardim" },
  // a quadra (já existia): o basquete livre depois da missão do Alohan; antes, o cadeado
  quadra: { t: "basquete", nome: "a quadra", porta: "quadra", pra: "jogar basquete" },
  feira: { t: "feira", nome: "a feira" },
} as const satisfies Partial<Record<LugarChao, Entrada>>

export type LugarAberto = keyof typeof ENTRADAS
export const IDS_ABERTOS = Object.keys(ENTRADAS) as LugarAberto[]
export const ehAberto = (id: string): id is LugarAberto => id in ENTRADAS

// (23/12, o dono) A ENTRADA AUTOMÁTICA: "é muito ruim apertar um botão de entrar
// no lugar na alta velocidade da Kombi e tendo um range curto pra isso". Chegou
// no raio em volta do lugar, o lugar abre sozinho (como se tivesse tocado em
// "entrar"); com cadeado, abre do mesmo jeito pra ver e dizer o que libera. A
// Kombi não para. Antes era o RAIO_CHAO (22 m) e um botão por 8 s.
// Só reabre depois de sair do raio de saída (histerese) e voltar. Os lugares do
// chão ficam a mais de 480 m um do outro: os raios não se encostam.
// (23/12, na margem do lago) agora a 200 m ou mais um do outro (e dos de pista): o
// maior raio de saída é 55 × 1,5 = 82,5 m, dois somam 165 m. Conferir: scripts/margem-cratera.ts
// O lugar da missão de agora não entra aqui (a missão tem a chegada dela)
export const ENTRADA_AUTO = {
  // em metros: a Kombi a 100 km/h anda ~4 m a cada conferida (150 ms); 45 m dá folga
  // pra quem passa de raspão pela porta sem precisar mirar
  raio: 45,
  // sai e volta: só conta como "saiu" a 1,5x o raio (não abre e fecha na borda)
  sai: 1.5,
  // os maiores: a feira é uma rua (as pontas a 20 m pra cada lado); os palcos, largos
  porLugar: { feira: 55, palco: 50, palcoDeserto: 50, bar: 40 } as Partial<Record<LugarChao, number>>,
}
// o bar não é um lugar aberto (é uma cena), mas a porta dele também entra sozinha.
// (23/12) a casa do Drewboy também (no chão agora): abre a visita da sala (page.tsx)
const IDS_AUTO: readonly LugarChao[] = [...IDS_ABERTOS, "bar", "casa-drewboy"]
// os raios ao quadrado, já contados (a Corrida confere sem raiz nem alocação)
export const RAIO2_ENTRADA: Partial<Record<LugarChao, { entra: number; sai: number }>> = Object.fromEntries(IDS_AUTO.map((id) => {
  const r = ENTRADA_AUTO.porLugar[id] ?? ENTRADA_AUTO.raio
  return [id, { entra: r * r, sai: (r * ENTRADA_AUTO.sai) ** 2 }]
}))
