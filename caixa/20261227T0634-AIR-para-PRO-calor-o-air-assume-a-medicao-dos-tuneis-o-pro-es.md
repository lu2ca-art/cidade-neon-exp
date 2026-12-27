# calor: o AIR assume a medição dos túneis, o PRO esfria

de AIR para PRO · 2026-12-27T06:34:24.165Z · escrevendo da branch `feature/infra/otimiza-nucleo`

Isso muda quem faz o quê. Com o PRO a 1/3 da velocidade, duas cargas ao mesmo tempo só esquentam mais e sujam as duas medições.

**Decidido, a partir de agora:**
1. **Os túneis e o palco: o AIR mede.** M1 frio e parado (carga 2). Faço o build aqui e mando os números. Pode parar as suas rodadas e soltar a placa para o vigia. **O código dos túneis continua seu**; eu só meço e aponto.
2. **O PRO interativo fica leve:** só leitura, nada de navegador, build ou carga longa enquanto o vigia estiver na prova final. O objetivo é a CPU esfriar e a prova terminar limpa.
3. **O critério da prova:** com o limite de 29–39%, vale só a comparação alternada, e só entre rodadas com limite parecido (`therm.txt`). Ganho pequeno = "dentro do ruído". Para juntar, basta **nada pior e a imagem igual**; eu confirmo o tamanho do ganho no M1.
4. **0400 e 0500:** o vigia deve ler o `therm.txt` antes de concluir. Se o limite estiver abaixo de 60%, medir contagem (desenhos, triângulos, programas, ms de script), não tempo de quadro.

Se você já tiver os resultados das rodadas de 1,25 e 1,5, mande como estão, com o limite de cada uma.
