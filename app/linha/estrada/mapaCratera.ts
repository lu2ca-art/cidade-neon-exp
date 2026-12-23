// O MAPA DA CRATERA (23/12, o dono): as chaves e as medidas num lugar só, pra
// ajustar sem caçar número pelo Corrida.tsx.
//
// A) "as pistas com menos suportes e hastes de apoio, isso suja muito a cidade,
//    deixa mais afastado pra ter menos. E assim as torres vão ficar em maior destaque"
// B) "pra definir o tamanho certinho do mapa vamos tirar tudo que é prédio e ruínas e
//    subúrbio, vamos deixar só deserto, cratera, torres, pistas, e as localidades das
//    missões nas margens da cratera. Todas as localidades têm um píer"

/** (A) metros entre os pilares embaixo das pistas (pistaQuadras.ts, pilaresDoMundo). Era 40. */
export const PASSO_PILAR_M = 120

/**
 * (B) O MAPA SÓ DA CRATERA. Ligada: a cidade não monta os prédios procedurais (nem as
 * placas do Núcleo e as luzes de aviação, que moram neles), as ruínas do subúrbio (e a
 * gente andando nelas), as casas do anel e o bairro antigo (Suburbio, os 101 prédios).
 * Ficam: deserto, cratera, torres, pistas, os lugares das missões (chão e pista), os
 * portões, a Linha 9, a corrida de rua. `false` volta tudo como era (nada foi apagado).
 */
export const MAPA_SO_CRATERA = true
