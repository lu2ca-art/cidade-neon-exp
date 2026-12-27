# Medição de desempenho

Scripts pra medir o jogo no Chrome com a GPU de verdade (headless, Metal no Mac).
Rodam contra um build de produção (`bun run build && PORT=3110 bun run start`);
a URL leva `?medir`, que expõe `__cena`, `__gl` e `__cam` também em produção.

| script | o que mede | uso |
|---|---|---|
| `medir.mjs` | tempo de quadro (média, p50, p95), draw calls, triângulos, shaders compilados no meio da corrida, densidade escolhida | `NOPROF=1 DPR=2 DUR=30000 node scripts/desempenho/medir.mjs disco .` |
| `liso.mjs` | lisura: o tranco da câmera de um quadro pro outro, com engasgos de 0–15 ms injetados | `node scripts/desempenho/liso.mjs 3110 disco` |
| `loaf-up.mjs` | os quadros longos (Long Animation Frames): script x desenho, e os uploads de textura/buffer em cada um | `node scripts/desempenho/loaf-up.mjs disco` |
| `picos.mjs` | o perfil de CPU só de dentro dos picos | `node scripts/desempenho/picos.mjs disco` |

**O save.** Por padrão os scripts semeiam o save "livre" (`cn-linha-222` com
`disco.fase="livre"`, o de quem já jogava; `save.mjs`), pulam as cenas, clicam
"dar partida" e seguram ArrowUp: a Kombi dirige na cidade. Com save novo o jogo
abre na história do começo (a casinha parada, ~65 draws, 4–6 ms, `velMedia` 0) e
os números não servem pra comparar. `SAVE=novo` mede o começo de propósito.

Variáveis: `SAVE` (`livre` por padrão; `novo` = save vazio), `DPR` (densidade do aparelho; o Mac retina é 2), `DUR` (ms medidos),
`CAM` (`dentro` = na 1ª pessoa, a Kombi por dentro; `fora`), `NOPROF=1` (sem o profiler, que pesa), `Q` (mais parâmetros na URL:
`&dpr=1.25` fixa a densidade, `&lente=0|1|2` fixa a lente), `BASE` (outra URL).

Referência (21/10, M1, retina, mapa-disco, build de produção, save "livre",
3 rodadas de `NOPROF=1 DPR=2 DUR=30000 medir.mjs disco`): média 15,3 ms,
p50 12,5 ms, p95 30,9 ms, ~450 draws, ~725 mil triângulos, densidade sem
assentar (0,875–1,125); `liso.mjs` velMedia 55,6. Relatório:
`operacional/empresa/relatorios/2026-10-21-perf-001.md` (no repo LU2CA).

Referência antiga (19/10): média 12–13 ms, p50 ~9 ms, p95 ~31 ms, densidade
assenta em 0,75; mapa velho 5 ms, densidade 1,25–1,375.

## O retrato (27/12): `retrato/`

Os scripts do retrato completo, os mesmos do save "livre" e do Chrome com Metal (`retrato/comum.mjs`).
Rodam contra o build de produção na 3110, como os outros.

| script | o que mede |
|---|---|
| `retrato/perfil.mjs` | perfil de CPU dirigindo 30 s: as 40 funções mais pesadas por tempo próprio, com arquivo e linha do código-fonte (pelos source maps) e o total do coletor de lixo. Precisa de um build com source maps do navegador (`productionBrowserSourceMaps: true`; sem minificar: `experimental.turbopackMinify: false`, em outro `distDir`) |
| `retrato/cena-memoria.mjs` | quem desenha (as malhas que o three.js mandou desenhar em 3 quadros, por triângulos, com material e `frustumCulled`) e as contagens da cena; a memória (`performance.memory`, `__gl.info`) ao entrar, aos 2 e aos `MIN` (6) minutos dirigindo, e depois de um GC |
| `retrato/abrir.mjs` | tudo que `/linha?mapa=disco` baixa até poder dirigir (cache vazio), por tipo e os 30 maiores, o tempo até o primeiro quadro 3D, e o Coverage do JS por arquivo |
| `retrato/lugares.mjs` | 15 s de quadros + o resumo de quem desenha em vários `?parte=` (padrão: `mundo.raztro mundo.depois.tuneis missao.tony rachas final.show`) |
