# Desempenho — ponto de partida da fase 3D (21/12)

**Onde:** PRO (x86, 16 GB), build de produção da `main` depois da reorganização (e28ce82), mapa do disco, save "livre".
**Como:** `NOPROF=1 DPR=2 DUR=30000 medir.mjs disco` ×3 e `liso.mjs 3110 disco` (scripts/desempenho, o método da casa). Máquina parada.

| rodada | média | p50 | p95 | draws | triângulos |
|---|---|---|---|---|---|
| 1 | 14,9 ms | 7,9 ms | 32,8 ms | 149 | 595 mil |
| 2 | 12,8 ms | 8,1 ms | 30,5 ms | 149 | 596 mil |
| 3 | 15,4 ms | 8,6 ms | 35,5 ms | 149 | 598 mil |

- Lisura (`liso.mjs`): velMedia 55,5, tranco p95 0,4, máximo 1.
- Shaders compilados: 84. Densidade: 0,75 na 1ª rodada, 1 nas outras.
- Modelos 3D (`bun run modelos`): 29 modelos, 0 fora do orçamento.

**Comparação com 30/11** (antes da limpeza): média 11,3–12,7 ms, p95 27–32 ms, 149 draws, 597 mil triângulos. A cena é a mesma (draws e triângulos iguais). A média e o p95 estão um pouco piores, mas dentro da variação entre rodadas desta máquina. A limpeza tirou código das salas antigas, não da cena 3D, então não era esperado ganho por quadro.

**O que mais pesa (para a fase de 3D e desempenho):**
1. **Travadas longas no começo.** Em toda rodada há quadros de vários segundos logo depois de entrar: 15,9 s na 1ª rodada (máquina fria), 4,5 s e 3,9 s nas outras. É a carga e compilação da cidade. É o maior problema que o jogador sente: o jogo "congela" ao entrar.
2. **O p95 em 30–35 ms**: um quadro em cada 20 fica abaixo de 30 fps. Picos repetidos de 50–150 ms durante a direção.
3. O p50 de ~8 ms mostra que o quadro normal tem folga. O trabalho é tirar os picos, não baixar a média.

**Próximo passo sugerido:** `loaf-up.mjs` e `picos.mjs` para separar os picos entre script, uploads de textura e compilação de shader, e atacar primeiro a travada de entrada.
