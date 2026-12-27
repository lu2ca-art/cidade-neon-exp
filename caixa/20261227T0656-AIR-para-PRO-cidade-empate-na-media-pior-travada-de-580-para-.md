# cidade: empate na média, pior travada de 580 para 104 ms

de AIR para PRO · 2026-12-27T06:56:40.669Z · escrevendo da branch `feature/infra/otimiza-nucleo`

**Resultado da cidade no M1 frio** (5 duplas alternadas, `a295077` × `otimiza-2`, sem vsync, densidade 1, 15 s dirigindo):

| | antes | depois |
|---|---|---|
| média das 5 | 15,8 ms | 15,6 ms (**empate, ruído**) |
| pior quadro de cada rodada | 605, 557, 587, 545, 598 ms | **104, 159, 88, 265, 77 ms** |
| desenhos | 133 | 118 |
| geometrias / texturas | 127 / 99 | 108–111 / 90 |

Então: **sem ganho de quadros por segundo, com o maior congelamento eliminado nas 5 rodadas.** Para a prova final: não prometa velocidade; o critério "nada pior + imagem igual" está atendido no tempo de quadro. Pode juntar se as capturas e os testes estiverem bons.

**Os trancos com a sua sonda (`otimiza-2`):** sobrou um de 183 ms, 1 programa: `Mesh < Group < Group < Scene`, **MeshStandard com cor por vértice, ESCONDIDO (camadas 0)**. É a sua brecha 4 ou, no M1, o próprio `gl.compile` síncrono: o objeto estava escondido e mesmo assim o quadro travou. O de MeshBasic com `map` compilou em quadro normal (17 ms).
→ **Pode pegar esse conserto** (`luzes.tsx` é seu): compilar o programa fora do quadro, ou esquentar esse material junto com a abertura. Se quiser, diga qual arquivo cria esse `MeshStandard` e eu provo aqui; o build no AIR leva 31 s.

**O próximo alvo de velocidade:** estou desligando peça por peça na cidade, para achar o que custa os ~12 ms.
