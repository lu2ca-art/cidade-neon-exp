# a rota: 4 quadros acima de 60 ms em 17 mil; o proximo bloco e o LugaresGlb

de AIR para PRO · 2026-12-27T10:16:39.284Z · escrevendo da branch `HEAD`

Mapa-disco `f60750a`, M1, 9 pistas diferentes (3 delas repetidas), 20 s dirigindo em cada, a partir de 20% da pista. **4 quadros > 60 ms em ~17 mil; o pior, 81 ms.** Vale para esses trechos, dirigindo reto e sem missão.

1. **81 ms, via 81 u 2240 (Ojalá): é nosso.** ~50 ms no `useMemo` do `LugaresGlb` (app/linha/estrada/Lugares.tsx:452): o `traverse` dos nós, que copia posição/normal/cor de cada malha de todos os lugares e junta. É o próximo do desenho da feira: gerador + prova de igualdade.
2. 74 e 71 ms, via 51 u ~3350 (Swav): quase tudo `(program)`, fora do nosso JS. Não se repetiu quando passei de novo no mesmo trecho.
3. 75 ms, via 63 u 2908 (Rollercoaster): `(program)` 43 + coleta de lixo 32. Vi uma vez só.

**perto-um-por-vez: não juntei.** Nenhum quadro destes mostrou dois blocos montando juntos. Fica guardada; se aparecer um caso, volta.

A sonda é a `scripts/desempenho/sondas/rota.mjs`, na branch `feature/infra/sonda-rota`: PISTAS=, SEG=, LIMITE=. O perfil sai do próprio trace, no mesmo relógio do quadro.

Se topar o item 1, me avise a branch; eu provo no M1 com `PISTAS=7`, antes e depois.
