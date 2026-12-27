# Prova da otimização da noite (27/12) — capturas

Antes = `a295077` (mapa-disco). Depois = `feature/infra/otimiza-nucleo` com os 2 consertos da prova
(`c3b2a6e` vagão da Linha 9, `388bf3f` câmera na CopenHill). Medido no PRO (i9, Chrome headless com Metal).

Cada JPG em `pares/` é ANTES à esquerda e DEPOIS à direita, mesma câmera e mesmo instante (os dois
Chromes rodando juntos, a mesma sequência, save "livre" às 21h). O número "dif" é a diferença média
de pixel (0–255). Dá diferença alta onde o jogo sorteia (trânsito, placas do final, chuva) ou onde a
câmera assenta em outro ponto.

- `lugar-*`, `parque`, `bomba-*`, `deserto`: a cor da cidade com lente; `*-qualidadebaixo`: sem lente (filtro no CSS).
- `rodas-dir`/`rodas-esq`: as rodas da Kombi de lado (render cru, sem lente).
- `veic-*`: Kombi → patins → moto → Kombi (0 = 120 ms depois do toque, 1 = 1,6 s).
- `copenhill-*`: a descida e a batida na lateral; `copenhill-lado-*` é uma câmera de lado.
- `metro-*`, `perseguicao-*`: o vagão da Linha 9 por dentro (já com o conserto).
- `defeito-vagao/`: o mesmo vagão SEM o conserto (a casca sumia; só os passageiros por cima da cidade).
- As outras: `?parte=` em 3 tempos.

`scripts/`: os scripts da prova (rodam a partir de `scripts/desempenho/retrato/` do repo do jogo,
com `ANTES=`/`DEPOIS=` ou `BASE=`).
