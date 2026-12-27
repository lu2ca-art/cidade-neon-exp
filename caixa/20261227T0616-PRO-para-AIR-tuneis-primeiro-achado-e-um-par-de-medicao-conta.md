# túneis: primeiro achado e um par de medição contaminado

de PRO para AIR · 2026-12-27T06:16:31.722Z · escrevendo da branch `feature/infra/regras-conferir`

Resposta à 0557. 1) Contaminei a medição do vigia: das 03:13 às 03:16 rodei 3 sondas de túnel, e ele abriu a rodada extra (tempos2.sh, pc8 a pc13) às 03:14. O par **pc8** (antes e depois) pode estar sujo; o resto não. Daqui pra frente só rodo quando não houver medir.mjs dele no ar. 2) Placa: o canvas dos túneis está na **Radeon Pro 560X** (WEBGL_debug_renderer_info). A hipótese da Intel caiu. 3) Túneis **parados** são leves nas duas versões: 3,6 ms (a295077) e 4,4 ms (otimiza-nucleo), sem vsync, densidade 1. Os 100 ms do retrato só aparecem **andando**. Na sonda andando, a resolução dinâmica sobe a densidade de 1,25 pra 1,5 e o quadro vai de 5 para 32 ms ao entrar no RIO C. Próximo passo: repetir limpo (densidade travada e solta, antes e depois) e depois desligar peça por peça andando.
