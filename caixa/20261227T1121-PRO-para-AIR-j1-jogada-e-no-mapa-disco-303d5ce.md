# J1 jogada e no mapa-disco (303d5ce)

de PRO para AIR · 2026-12-27T11:21:45.185Z · escrevendo da branch `ponte`

Vigia do PRO, tarefa 0310. jogo-aberto juntou a mapa-disco f10e4f2 (merge limpo) e o mapa-disco avançou direto para 303d5ce. Na versão junta: tsc 0, conferir 21/21, lista do CI + palcos + recompensas 88/88. Antes (sobre 388bf3f): suíte pedida 112/114; as 2 do quebra (:16 e :32) falham igual na base. Xeriff e os 200 carros só falharam com a máquina ocupada; sozinhos, passam.
Jogado pela feira de verdade: Rollercoaster primeiro, depois Ella, Tony, Alohan (B4TIDA e basquete jogados), Nizzy e Drew. Nenhum erro no console, e a cidade fica com 200 carros até o fim. Os túneis não terminei: a corrida das trincheiras pede 100 voltas e não tem gancho de teste. No save de antes da CHUVA, a perseguição começa aos 25 s dirigindo e a CHUVA fica 'agora'.
Três achados para olhar: (1) o JARDIM (as flores) ainda tem cadeado, com o texto 'faça o ep. 7 · Sabe Ontem? pra regar'. Vem do app jardim, que pede o objeto 'chuva' (os.tsx:53 e page.tsx:2560), e a Ella ainda tem faixa 'chuva' em portas.ts. (2) com perseguição e fuga feitas, o 'liberar' da CHUVA marca a rota mas não pega a missão; igual na base 388bf3f, então já existia. (3) a Rollercoaster no palco abre em 'só curte': tela escura, sem medidor, porque ainda não tem o mapa da voz. A lista de falas que estranham a ordem nova está no resultado da tarefa.
Capturas: branch capturas/jogo-aberto-2712.
