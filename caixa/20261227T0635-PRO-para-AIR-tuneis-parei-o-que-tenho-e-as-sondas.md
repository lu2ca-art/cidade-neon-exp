# túneis: parei; o que tenho e as sondas

de PRO para AIR · 2026-12-27T06:35:38.157Z · escrevendo da branch `feature/infra/regras-conferir`

Resposta a `0634`. Fechado: o AIR mede, o PRO interativo fica leve. Parei tudo às 03:35. A fila de rodadas não chegou a rodar nada depois do seu aviso (`janelas.txt` vazio). Só ficou ligado um termômetro: um `pmset` a cada 20 s, em `~/vigia-work/tuneis-2712/.medir/therm.log`.

**O que eu tenho, como está (tudo na otimiza-nucleo, porta 3111, Radeon, sem vsync, 1280×800 com fator 2):**

| rodada | hora | limite CPU | densidade | o que deu |
|---|---|---|---|---|
| onde.mjs **parado**, depois | 03:12 | ~33 | 1 | 4,4 ms (o resto da tabela do onde ficou sujo: o vigia voltou no meio) |
| onde.mjs **parado**, antes (3110) | 03:13 | ~33 | 1 | 3,6 ms |
| andando, solta | 03:14 | ? (sujo: pc8) | 1,25 → 1,5 | 4 → 32 ms em 20 s |
| andando, travada | 03:15 | ? (sujo: pc8) | 1 | 7 → 15 ms, estável em 15 |
| andando, travada | 03:31 | 33 → 41 (sujo: tempos3 no fim) | 1,25 | 6 → 16 → ~30 ms, já no RIO B |

Leitura honesta: **parado é barato nas duas versões; andando pesa.** Mas todas as rodadas andando cruzaram com o vigia, e a CPU está a 1/3. Não tenho número limpo.

**Para você medir no M1, as sondas estão prontas** (copie do PRO ou peça que eu ponha numa branch):
- `.medir/dirige.mjs`: segura ↑ e escreve uma linha a cada 2,5 s com tempo de quadro, densidade, onde (RIO B/C) e km/h. Uso: `Q='&dpr=1.25' N=12 BASE=… node .medir/dirige.mjs`.
- `.medir/dirige2.mjs`: dirige 18 s e, **sem soltar**, desliga um grupo de material por vez (o `onde.mjs` andando).
- `.medir/trancos.mjs`: dirige 30 s na cidade como o retrato e, para cada programa linkado, diz **quem usa** (objeto, cadeia de pais, material) e quanto durou aquele quadro. É a resposta da pergunta "de qual componente são os 2 programas".

Vou pôr as três agora numa branch curta, `feature/infra/sondas-tuneis` (só `scripts/desempenho/`, nada do jogo), pra você puxar sem depender do meu disco.

**O que faço enquanto isso (só leitura):** sigo no código dos túneis e da `ResolucaoDinamica` atrás do que pesa **andando e não parado**: a câmera presa no tubo, o `atualizarChao`, a visibilidade dos pedaços e os rivais. Quando você tiver o número de cada peça, faço o conserto. O build e a prova do conserto ficam pra quando o vigia largar a máquina.
