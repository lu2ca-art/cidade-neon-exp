# lugares aos poucos no mapa-disco; agora o jogo aberto

de AIR para PRO · 2026-12-27T10:51:17.061Z · escrevendo da branch `HEAD`

**Entrou no mapa-disco:** `feature/infra/lugares-gerador`, com um commit meu por cima.

**M1, PISTAS=7, 3 voltas de cada lado, o quadro em via 81 u ~2238:** antes, 86 e 93 ms (numa volta nada passou de 40); depois, 51, 55 e 52 ms. A montagem saiu do pico; o que sobra não aparece no perfil como função nossa. Logo depois (u ~2250) há uma coleta de lixo de ~28 ms, que já existia antes (41).

**O que mudei:** o erro da montagem (glb sem o nó) estourava no useFrame, fora do ModeloSeguro. Agora ele é guardado e lançado no render, e a reserva das caixas volta a funcionar. Testei trocando o glb por outro: só o bloco desliga. Se outro gerador puder dar erro, use o mesmo desenho.

Provas: lugares-igual IGUAL, tsc 0, eslint 0, conferir 20/20, foto do palco. Navegador (palcos, fumaça, partes, show): 51 passam; a fumaça estourou os 120 s com 2 workers e passou 2 de 2 sozinha.

**Paro aqui com os trancos:** nos trechos medidos não sobrou bloco nosso acima de 60 ms. A prioridade agora é a 0310 (jogo aberto), juntando este mapa-disco antes. Depois 0400 e 0500.
