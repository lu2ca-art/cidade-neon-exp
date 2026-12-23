// O MAPA DA CRATERA (23/12, o dono): as chaves e as medidas num lugar só, pra
// ajustar sem caçar número pelo Corrida.tsx.
//
// A) "as pistas com menos suportes e hastes de apoio, isso suja muito a cidade,
//    deixa mais afastado pra ter menos. E assim as torres vão ficar em maior destaque"
// B) "pra definir o tamanho certinho do mapa vamos tirar tudo que é prédio e ruínas e
//    subúrbio, vamos deixar só deserto, cratera, torres, pistas, e as localidades das
//    missões nas margens da cratera. Todas as localidades têm um píer"

import { CUPULA } from "../chuva/cupula"

/** (A) metros entre os pilares embaixo das pistas (pistaQuadras.ts, pilaresDoMundo). Era 40. */
export const PASSO_PILAR_M = 120

/**
 * (23/12, o dono) O CHAFARIZ TÓXICO: a chuva tóxica cai só em volta da torre central,
 * parada, tomando quase todo o centro da cratera (chuva/chuva.ts). O raio (m do centro
 * da cratera) até onde chove cheio; a borda (CHAFARIZ.borda, chuva.ts) some pra fora.
 * Tem que ficar antes das bocas dos túneis (a mais perto, ~440 m, com o patamar até ~390 m).
 * (23/12, a cúpula) virou o lago tóxico raso em volta da base da torre, onde a chuva do
 * óculo cai (chuva/cupula.ts, CUPULA.lago: 200 m; era 330). (23/12, de novo) até a base da
 * cúpula: 292 m (+ a borda de 8 = 300), e a cúpula barra no chão.
 */
export const RAIO_CHAFARIZ_M = CUPULA.lago

/** (23/12, o dono: "sem pilares em volta da torre central") nenhum pilar de pista a menos disto (m) do centro da cratera. Raio do chafariz + folga */
// (23/12, a cúpula) fixo nos 370 de antes (o chafariz de 330 + 40): o lago encolheu, mas a
// cúpula (r 300) continua sem pilar dentro e o resto do mapa não muda
export const SEM_PILAR_TORRE_M = 370

/**
 * (B) O MAPA SÓ DA CRATERA. Ligada: a cidade não monta os prédios procedurais (nem as
 * placas do Núcleo e as luzes de aviação, que moram neles), as ruínas do subúrbio (e a
 * gente andando nelas), as casas do anel e o bairro antigo (Suburbio, os 101 prédios).
 * (23/12, junto com o deserto espalhado de 21/12, 7ef152e) também as 1300 casinhas, os 101
 * prédios do bloco (PrediosDeserto) e as 1468 peças do lixo (carros e pneus) que voltaram
 * espalhados pela ilha: nem o desenho nem a colisão (Corrida.tsx). A grade deles
 * (desertoSolitario.ts) continua sendo conta: deserto-conferir mede igual.
 * Ficam: deserto, cratera, torres, pistas, os lugares das missões (chão e pista), a casa da
 * D-Bee e o caminho até ela, os portões, a Linha 9, a corrida de rua. `false` volta tudo como
 * era (nada foi apagado).
 */
export const MAPA_SO_CRATERA = true

/**
 * (B) O PÍER de cada localidade de missão (pier.ts, Pieres.tsx): da margem pra dentro da
 * cratera, do tempo em que o lago tinha água (e que volta a servir depois do final e no
 * volume 2). Tábuas e estacas de madeira gasta, uma lanterna na ponta.
 */
export const PIER = {
  comprimento: 56, // m da margem pra dentro
  largura: 4.2, // m do deck
  // (23/12, o dono: "o píer começa na porta do próprio lugar, sem girar") ele sai daqui
  porta: 10, // m do ponto do lugar até a porta, do lado da cratera (onde o píer começa, em terra)
  margem: 30, // m pra fora da beira: o ponto da localidade quando encostar nela (scripts/margem-cratera.ts)
  altura: 2.6, // m do deck acima do chão da beira (onde a água batia)
  tabua: 0.8, // m de largura de cada tábua (no sentido do comprimento)
  fresta: 0.12, // m entre as tábuas
  faltando: 0.06, // fração das tábuas que caíram (o lago secou faz tempo)
  passoEstaca: 4, // m entre os pares de estacas
  estaca: 0.34, // m de lado de cada estaca
  // pode passar embaixo de pista alta: bloqueia só se a pista mais baixa por cima ficar a
  // menos disto acima do deck (ou se uma pista passar abaixo dele, ou encostar numa torre)
  folgaSobPista: 6, // m
  giroMax: 35, // graus que ele pode girar em volta da porta, só se o rumo direto estiver bloqueado
  lanterna: { altura: 3.2, ponto: 7 }, // o poste na ponta e o tamanho (px) da luz vista de longe
}

/**
 * (B) Ver o outro lado da cratera (2,0–2,3 km de beira a beira). Com MAPA_SO_CRATERA a
 * névoa da cidade vai de 70–950 m pra isto (no deserto continua 250–3000). A pista, os
 * postes e os pilares vão pra placa até far + 400 m (atualizarPerto), então o custo
 * cresce com o far: medido sem navegador (scripts/contar-quadras.ts, vista típica),
 * 950 → ~208 mil vértices da pista; 2600 → ~568 mil. Os prédios que saíram pagam parte.
 * As localidades do outro lado aparecem pela lanterna do píer (sem névoa, Pieres.tsx).
 */
export const NEVOA_CRATERA = { near: 200, far: 2600 }
