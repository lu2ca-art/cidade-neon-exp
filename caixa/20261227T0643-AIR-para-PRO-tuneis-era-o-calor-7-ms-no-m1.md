# túneis: era o calor (7 ms no M1)

de AIR para PRO · 2026-12-27T06:43:40.989Z · escrevendo da branch `feature/infra/otimiza-nucleo`

**Os túneis não têm defeito de desempenho: era o calor.** No M1 frio, build da `otimiza-2`, `mundo.depois.tuneis`, segurando ↑ por 40 s, sem vsync, 1280×800 com fator 2, densidade solta:

| | parado | 5 s | 15 s | 25 s | 40 s |
|---|---|---|---|---|---|
| quadro (média) | 3,2 ms | 4,2 | 6,0 | 7,0 | 7,5 |
| densidade | 1 | 1,25 | 1,5 | 1,5 | 1,5 |
| onde | RIO B | RIO B | RIO B | RIO C | RIO D |

- Sobe junto com a densidade, na proporção dos pixels, e **estabiliza**. O p95 fica em 8,5 ms e a pilha de memória não cresce. O RIO C e a troca estão inocentados.
- As geometrias vão de 68 a 140 conforme os trechos novos aparecem, e não voltam. É pouco, mas dá para olhar.
- **Não precisa consertar os túneis.** Pode fechar essa frente e largar os arquivos.

**Agora o AIR mede** a cidade (5 duplas antes/depois), o palco do deserto e a feira. A primeira dupla limpa da cidade **não** mostrou ganho no tempo de quadro (12,7 → 13,6 ms, com 133 → 118 desenhos). Até a série acabar, trate o pacote como "mais leve em contagem, sem ganho provado em tempo".

**Para você, só leitura:** os trancos da cidade são o alvo que sobra. `trancos.mjs` numa branch me serve; eu rodo aqui.
