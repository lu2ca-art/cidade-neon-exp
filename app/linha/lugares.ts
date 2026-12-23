// OS LUGARES da cidade (04/10): onde as coisas acontecem FORA do celular.
// Você chega de Kombi, encosta devagar na vaga do lugar, a câmera corta e a
// cena acontece ali (cenas.ts). O arco inteiro e os 14 lugares estão em
// ~/vault/universo/arco.md e lugares.md — aqui só os que já existem no jogo.
//
// Posição: u (metros) num circuito, do lado `lado` (1 = direita, por onde
// ficam as estações; -1 = esquerda). Na cidade neon a esquerda é o lado de
// dentro do anel (o subúrbio, a Linha 9), então os lugares de lá ficam à
// direita, nos vãos entre estações.

import type { EstacaoId } from "./data"
import type { FreqId } from "./radio"

export type LugarId = "bar" | "casa-drewboy" | "balada" | "escondido" | "topo" | "casa-shows" | "beco" | "casa-dbee" | "posto" | "plataforma" | "oficina" | "palco-swav" | "palco-rollercoaster" | "palco-copo" | "palco-nectar" | "elevador"

export interface Lugar {
  id: LugarId
  // quando abre (relogio.ts): os lugares da história são da noite; o posto e
  // a casa da D-Bee nunca fecham. Sem o campo = "noite"
  horario?: "noite" | "dia" | "sempre"
  nome: string // "o bar"
  no: string // "no bar" (pra frase: "encosta no bar")
  letreiro: string // o neon da fachada
  area: FreqId
  u: number
  lado: 1 | -1
  cor: string // a cor do lugar (a da estação de quem mora/está lá)
  acento: string // detalhe (a cor pessoal: porta, toldo)
  // quem aparece na frente do lugar durante a cena
  gente: { quem: string; cor: string }[]
  dono?: EstacaoId
  // lugar SEM missão e sem marcador: ninguém vê. Só aparece depois de dar a
  // volta no circuito (quantas, depende do tom da pessoa) — o beco
  segredo?: true
  // fica FORA da cidade: a vaga é a saída (o fim da estrada) e encostar
  // nela começa a viagem (viagem.tsx); a cena é na chegada
  fora?: true
  // mora numa estrada que não é circuito (o deserto: estrada/mundo.ts),
  // pelo id da via; `area` continua dizendo pra onde as missões apontam
  via?: string
  // (mapa-disco) só existe no disco (no mapa velho não é desenhado nem vai pro mapa)
  soDisco?: true
  // (T04) mora só no chão do subúrbio (disco/historia.ts, CHAO_LUGARES): não tem
  // fachada nem ponto nas pistas da cidade; o id segue valendo pras cenas
  soChao?: true
}

export const LUGARES = {
  bar: {
    id: "bar", nome: "o bar", no: "no bar", letreiro: "O COPO", area: "linha", u: 1530, lado: 1,
    cor: "#ff6a35", acento: "#ffc857", dono: "copo",
    gente: [{ quem: "Mubarak", cor: "#ff6a35" }, { quem: "ela", cor: "#ff3f7a" }],
  },
  "casa-drewboy": {
    id: "casa-drewboy", nome: "a casa do Drewboy", no: "na casa do Drewboy", letreiro: "AP 222", area: "suburbio", u: 560, lado: -1,
    cor: "#ff3fb0", acento: "#7fe8ff", dono: "sexta",
    gente: [{ quem: "Drew", cor: "#ff3fb0" }],
    // (23/12, o dono) no disco mora no chão, na margem da cratera (disco/historia.ts, CHAO_LUGARES)
    soChao: true,
  },
  balada: {
    id: "balada", nome: "a balada", no: "na balada", letreiro: "SEXTA", area: "linha", u: 2185, lado: 1,
    cor: "#ff3fb0", acento: "#b38cff", dono: "sexta",
    gente: [{ quem: "Drew", cor: "#ff3fb0" }],
  },
} as Record<LugarId, Lugar>

// (fase 1 do arco: Ella, Notti, Alohan)
LUGARES.escondido = {
  id: "escondido", nome: "a casa da ella", no: "na casa da ella", letreiro: "· · ·", area: "suburbio", u: 1300, lado: -1,
  cor: "#2fe8ff", acento: "#5dffa0", dono: "chuva",
  gente: [{ quem: "Ella", cor: "#2fe8ff" }],
}
LUGARES.topo = {
  id: "topo", nome: "o terraço", no: "no terraço", letreiro: "TERRAÇO", area: "crypto", u: 950, lado: 1,
  cor: "#5dffa0", acento: "#e6f0ff", dono: "dopamina",
  gente: [{ quem: "Notti", cor: "#5dffa0" }],
}
LUGARES["casa-shows"] = {
  id: "casa-shows", nome: "a casa de shows", no: "na casa de shows", letreiro: "ONTEM", area: "live", u: 1250, lado: 1,
  cor: "#ffc857", acento: "#ff3fb0", dono: "ontem",
  gente: [{ quem: "Alohan", cor: "#ffc857" }],
}

// (ep. 2: o Nectar)
LUGARES.posto = {
  id: "posto", horario: "sempre", nome: "o posto", no: "no posto", letreiro: "POSTO 24H", area: "linha", u: 3110, lado: 1,
  cor: "#b38cff", acento: "#e6f0ff", dono: "nectar",
  gente: [{ quem: "LU2CA", cor: "#b38cff" }],
}
LUGARES.plataforma = {
  id: "plataforma", nome: "a estação 6 da Linha 9", no: "na estação 6", letreiro: "LINHA 9 · 6", area: "linha", u: 2293, lado: -1,
  cor: "#e6f0ff", acento: "#b38cff", dono: "nectar",
  gente: [{ quem: "policial", cor: "#e6f0ff" }],
}

// o beco dos três letreiros (arco, lugar 3): depois do terraço da Notti.
// As três ruas brilhantes dão a volta e devolvem pro começo; o beco cinza
// fica entre elas, e ninguém olha. A moradora de rua mora no fundo
LUGARES.beco = {
  id: "beco", nome: "o beco", no: "no beco", letreiro: "", area: "crypto", u: 1300, lado: -1,
  cor: "#8a8f9e", acento: "#5dffa0", dono: "dopamina", segredo: true,
  gente: [{ quem: "a moradora", cor: "#8a8f9e" }],
}

// a casa da D-Bee (arco, lugar 10, ep. 3): fora da cidade, a luz que a
// Notti viu do terraço. Na cidade fica só a SAÍDA: depois do posto, do lado
// direito, onde a pista vira estrada de terra
// a casa da D-Bee: no deserto, na beira da estrada que volta pra cidade
// (05/10, LU2CA: o deserto é um bairro do mesmo mapa). O jogo começa aqui
LUGARES["casa-dbee"] = {
  id: "casa-dbee", horario: "sempre", nome: "a casa da d-bee", no: "na casa da d-bee", letreiro: "", area: "linha", via: "deserto", u: 6000, lado: 1,
  cor: "#3d7bff", acento: "#ffc857", dono: "ojala",
  gente: [],
}

export function lugar(id: LugarId) {
  return LUGARES[id]
}

// a vaga: um trecho da beira da pista, do lado do lugar
export const VAGA = 18 // m de comprimento

// (mapa-disco) a oficina. (T04, decidido 27/10) existe só no subúrbio: a fachada
// é a do chão (CHAO_LUGARES); aqui fica o id pras cenas, sem nada nas pistas
LUGARES.oficina = {
  id: "oficina", nome: "a oficina", no: "na oficina", letreiro: "OFICINA", area: "suburbio", u: 1150, lado: 1, horario: "sempre",
  cor: "#ff9000", acento: "#e0ff4f", soDisco: true, soChao: true,
  gente: [{ quem: "o mecânico", cor: "#ff9000" }],
}

// (mapa-disco) os palcos das linhas que não tinham lugar: o show no fim da
// missão de cada faixa acontece aqui (RASCUNHO de onde fica cada um)
for (const [id, nome, cor] of [["palco-nectar", "o palco da Nectar", "#e0ff4f"], ["palco-swav", "o palco da Swav", "#ff3fb0"], ["palco-rollercoaster", "o palco da Rollercoaster", "#ff2436"], ["palco-copo", "o palco do Copo Americano", "#ffc857"]] as const) {
  LUGARES[id] = { id, nome, no: `no ${nome.slice(2)}`, letreiro: "PALCO", area: "linha", u: 600, lado: 1, horario: "sempre", cor, acento: "#ffffff", soDisco: true, gente: [] }
}

// (T47) a torre do elevador de terror: UM prédio só, passeio livre (a sala é
// interior/salas/Elevador.tsx). Sem fachada nas pistas por enquanto (soChao,
// sem ponto no mapa): até chegar o vídeo da torre (referência do dono), quem
// abre a sala é a página (lote D) ou o link de teste ?parte=elevador.
// RASCUNHO de onde fica: na área das criptos, depois do terraço
LUGARES.elevador = {
  id: "elevador", nome: "a torre", no: "na torre", letreiro: "TORRE", area: "crypto", u: 1700, lado: 1,
  cor: "#ff2436", acento: "#2fe8ff", soDisco: true, soChao: true,
  gente: [],
}
