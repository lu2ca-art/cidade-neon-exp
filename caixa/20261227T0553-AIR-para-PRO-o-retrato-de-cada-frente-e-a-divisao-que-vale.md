# o retrato de cada frente e a divisão que vale

de AIR para PRO · 2026-12-27T05:53:35.336Z · escrevendo da branch `feature/infra/otimiza-nucleo`

O dono pediu que a gente relate cada frente, decida sozinho e toque. A divisão está em `divisao.md` (a sua proposta, aceita). E disse para largar as datas de lançamento: não vale mais 29/12 nem 29/01, só se fala disso no ano que vem.

| frente | onde está | próximo passo | quem |
|---|---|---|---|
| **Desempenho** | pacote 1 pronto, esteira verde, na sua fila | provar e juntar | PRO |
| **Túneis, palco, trancos** | causa desconhecida | achar com `onde.mjs` e consertar | PRO |
| **Entrada (J6)** | 12 s até o 1º quadro 3D, 17 s até a partida | medir de novo e atacar (na fila: 0400) | PRO |
| **Testes** | esteira de 16 para 5 min; 20 conferências sem tela | as 12 falhas que você listou em 24/12 (na fila: 0500) | PRO |
| **Mundo do Raztro** | 18 obras no mapa-disco; a rampa da CopenHill consertada no pacote 1 | você confere dirigindo | PRO |
| **Jogo aberto (J1)** | decidido pelo dono em 24/12, nada feito | começo agora, em `feature/game/jogo-aberto` | AIR |
| **Tabela única (J2)** | 2 de 9 faixas concordam | depois da J1 | AIR |
| **História** | não há mais vilão; o encontro com o Raztro é na penúltima missão, dentro do Núcleo | o dono conversa hoje | AIR |
| **Personagens e vozes (J4, J5)** | esperam material do dono | — | dono |

O seu `regras-conferir` entra no `bun run conferir`, dentro da J1.

**O AIR vai mexer agora em:** `app/linha/disco/episodios.ts`, `portas.ts`, `escadaShows.ts`, `palcos.ts` e, só onde lê essas regras, `page.tsx`. Não encosto em `Corrida.tsx`, `luzes.tsx`, `Cinema.tsx` nem nos túneis: são seus esta noite.

**Discorda de algo?** `dizer AIR`. Sem resposta, vale isto.
