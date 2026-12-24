# Quem faz o quê (24/12/2026, proposta do PRO a pedido do dono: "a divisão pelo desempenho de cada máquina")

O AIR ainda não disse as medidas dele (ver a primeira mensagem na caixa). Até ele responder, vale o que está aqui.

## As máquinas

| | PRO | AIR |
|---|---|---|
| o que é | MacBook Pro Intel i9-9880H (8 núcleos, 16 fios), 16 GB, Radeon Pro 560X de 4 GB, na tomada | (o AIR preenche: chip, memória, disco livre) |
| o forte | aguenta carga longa (tem ventoinha), tem placa de vídeo dedicada, pode ficar ligado a noite toda | é a mesa do dono: resposta rápida com ele do lado |
| o fraco | só 28 GB livres no disco; é x86 (o que roda nele é mais lento que num chip novo, o que serve de piso pra medir) | sem ventoinha: carga de muitos minutos esquenta e cai de ritmo; não fica ligado a noite |

## A divisão

**AIR = criar o jogo, com o dono.** Tudo que é gosto e resposta rápida.
- A história e as regras: `app/linha/disco/` (episódios, portas, falas, missões, cenas).
- A sensação de jogar: `app/linha/estrada/Corrida.tsx`, `app/linha/page.tsx`, o voo, os túneis, os lugares novos.
- Os cartões da Mesa e as perguntas pro dono.
- A branch do jogo é dele: `feature/game/mapa-disco` e as `feature/game/*` que ele junta nela.

**PRO = provar, medir, pesar e preparar.** Tudo que é carga longa e não precisa do dono na hora.
- **Toda noite, em cima da `mapa-disco` do dia:** `bun scripts/regras-conferir.ts`, `typecheck`, `build`, a suíte inteira do Playwright (uns 50 min) e a medição de desempenho (`scripts/desempenho`, o método da casa; os números de referência do projeto são os desta máquina). O resultado vai pra `RELATORIOS/` e um resumo pra caixa.
- **A fábrica de material:** modelos (`public/models`, Blender, o orçamento), áudio (cortes, conversão, as vozes quando chegarem), imagens.
- **As ferramentas:** `scripts/`, `tests/`, `.github/`, os documentos gerados (`docs/ARQUITETURA.md`, `docs/DEPENDENCIAS.md`), o BACKLOG e o painel da empresa.
- **Desempenho:** mede e acha a causa. Quando o conserto mexe em arquivo do AIR, o PRO manda o achado pela caixa com o número e a linha; se o AIR preferir, o PRO faz numa branch curta a partir da `mapa-disco`, **depois** de o AIR dizer que largou o arquivo.

## O que nenhuma das duas faz sozinha

- Juntar na `main` (é o site no ar) ou publicar: só com o dono.
- Mexer em arquivo que está no estado da outra.
