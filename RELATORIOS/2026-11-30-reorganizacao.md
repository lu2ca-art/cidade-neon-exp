# 30/11/2026 · reorganização · tarefa 1: a foto de antes

Branch `reorganizacao`, commit 682fdbc. Nenhum código do jogo foi alterado: esta é a medida do jogo **antes** de qualquer mudança. Toda tarefa daqui pra frente se compara com estes números.

## O que foi feito

1. `bun install --frozen-lockfile`. A máquina estava sem 7 pacotes que a lista do projeto pede (`@react-three/postprocessing`, `@sentry/browser`, `@vercel/blob`, `framer-motion`, `@breezystack/lamejs`…), e sem eles o build falhava. Instalar a partir da lista oficial não mudou nenhum arquivo do repo.
2. `bun run typecheck`: **0 erros**.
3. `bun run build`: **sem erro**. Os pedaços de código do site (`.next/static/chunks`) somam **11 MB** em 169 arquivos.
4. Os 32 arquivos de teste (Playwright, `--use-angle=swiftshader`, como no `playwright.config.ts`): **95 testes passaram, 48 falharam, 4 foram pulados.**
5. Desempenho (`scripts/desempenho/medir.mjs`, build de produção, save "livre", mapa do disco, DPR 2, 30 s, 3 rodadas):

| rodada | média por quadro | p50 | p95 | draws | triângulos |
|---|---|---|---|---|---|
| 1 | 11,3 ms | 6,9 ms | 27,3 ms | 148 | 596.727 |
| 2 | 12,7 ms | 7,6 ms | 27,8 ms | 149 | 596.624 |
| 3 | 11,3 ms | 7,8 ms | 32,2 ms | 149 | 596.286 |

Programas de desenho compilados: 84. A densidade ficou em 1. Referência de 21/10: média de 15,3 ms e ~450 draws, então hoje o jogo está mais leve que naquela data.

## O achado importante: quase metade dos testes está desatualizada

Dos 48 que falham, os 3 da rotatória fazem parte da fumaça da CI. Muitos dos outros falham em **regras puras, sem tela**, ou seja, o jogo mudou e o teste ficou pra trás. Exemplos:
- `economia`: o teste espera saldo 7 e o jogo começa com 300 de Água$.
- `palcos`: o teste espera nível 1 na carreira e o jogo dá 5.
- `trilha`: o teste diz que nenhuma missão repete o som; hoje 12 missões usam 9 sons.
- `rotatoria`: o teste ainda confere as torres do mapa de antes de 2fbac92.
- `xenom`: o save não tem mais `disco.fase = "casa"` no começo.

Os outros caem procurando um botão ou texto que mudou de nome ou de lugar (18 "não achou o elemento", 16 "não está visível").

**O que isso significa pra reorganização:** a rede de segurança é menor do que parece. A regra fica: **nenhum dos 95 que passam hoje pode começar a falhar.** Atualizar os 48 é trabalho de QA, porque em cada um alguém precisa decidir se o errado é o teste ou o jogo. Foi pra FILA do TAREFAS.md.

## Os 95 que passam (a linha de base)

-   ✓   1 tests/caderno.spec.ts:7:1 › a rota do caderno aceita uma nota e recusa corpo vazio
-   ✓   2 tests/caderno.spec.ts:14:1 › o ✎ só aparece com ?caderno, abre, pausa e fecha
-   ✓   3 tests/campo.spec.ts:110:1 › o campo de força: bate num prédio e segue sem travar (1.8m)
-   ✓   3 tests/fumaca.spec.ts:6:3 › / abre sem erro de JavaScript
-   ✓   4 tests/fumaca.spec.ts:6:3 › /?screen=home abre sem erro de JavaScript
-   ✓   5 tests/economia.spec.ts:28:1 › o violão: só vende depois de perder, e comprar devolve o violão
-   ✓   5 tests/fumaca.spec.ts:6:3 › /linha abre sem erro de JavaScript
-   ✓   6 tests/economia.spec.ts:40:1 › gastar: a loja vende discos, instrumentos, carros e roupas
-   ✓   6 tests/fumaca.spec.ts:17:1 › /linha mostra o botão de entrar
-   ✓   7 tests/economia.spec.ts:69:1 › gastar: o mecânico é pago em água, só desempenho
-   ✓   7 tests/mesa.spec.ts:8:1 › cada cartão da mesa aponta pra uma parte que existe
-   ✓   8 tests/economia.spec.ts:83:1 › save antigo: migra sem perder nada
-   ✓   8 tests/mesa.spec.ts:18:1 › /teste mostra os cartões da mesa
-   ✓   9 tests/economia.spec.ts:96:1 › save antigo: o neon$ soma na água uma vez só (§15)
-   ✓   9 tests/mesa.spec.ts:48:1 › /teste: "✓ testei" recolhe o cartão, fica guardado e "só os não testados" desliga
-   ✓  10 tests/oficina.spec.ts:17:1 › T04: a oficina não está mais na cidade nem vende pintura
-   ✓  11 tests/oficina.spec.ts:23:1 › T09: os passos da missão, na ordem, e pra onde cada um manda
-   ✓  12 tests/oficina.spec.ts:61:1 › T09: o mecânico é pago em água, e o contador pinga a cada 10
-   ✓  13 tests/oficina.spec.ts:108:1 › ?parte=oficina.catar: pegar as peças no lixão completa a reciclagem
-   ✓  14 tests/oficina.spec.ts:140:1 › ?parte=oficina.agua: coletar a água no deserto (sem tela de jogo)
-   ✓  15 tests/oficina.spec.ts:162:1 › ?parte=oficina.pagar: o mecânico pago em água e a porta das melhorias (calada)
-   ✓  16 tests/jornal.spec.ts:4:1 › o jornal abre com a foto nova, sem erro
-   ✓  16 tests/partes.spec.ts:37:3 › ?parte=minhoca
-   ✓  17 tests/jornal.spec.ts:21:1 › uma manchete com imagem de arquivo mostra a imagem
-   ✓  17 tests/partes.spec.ts:37:3 › ?parte=casa
-   ✓  18 tests/partes.spec.ts:37:3 › ?parte=dunas
-   ✓  19 tests/partes.spec.ts:37:3 › ?parte=bar
-   ✓  20 tests/partes.spec.ts:37:3 › ?parte=oficina
-   ✓  21 tests/partes.spec.ts:37:3 › ?parte=nectar
-   ✓  22 tests/missoes-pessoas.spec.ts:88:1 › T24 · Nizzy: o clipe → a montanha-russa → o parque
-   ✓  22 tests/partes.spec.ts:37:3 › ?parte=carreira.feira
-   ✓  23 tests/missoes-pessoas.spec.ts:106:1 › T25 · Tony Gordo: cozinhar o que veio da feira → os canteiros
-   ✓  23 tests/partes.spec.ts:37:3 › ?parte=missao.sexta
-   ✓  24 tests/partes.spec.ts:37:3 › ?parte=missao.chuva
-   ✓  25 tests/partes.spec.ts:37:3 › ?parte=livre
-   ✓  26 tests/partes.spec.ts:37:3 › ?parte=carreira.meio
-   ✓  27 tests/partes.spec.ts:37:3 › ?parte=missao.nizzy
-   ✓  28 tests/partes.spec.ts:37:3 › ?parte=missao.xeriff
-   ✓  29 tests/partes.spec.ts:37:3 › ?parte=missao.lu2ca
-   ✓  30 tests/partes.spec.ts:37:3 › ?parte=missao.lu2ca.letra
-   ✓  31 tests/partes.spec.ts:37:3 › ?parte=missao.lu2ca.show
-   ✓  31 tests/recompensas.spec.ts:19:1 › a porta paga tudo: a grana, a faixa nos palcos e a referência no B4TIDA
-   ✓  32 tests/partes.spec.ts:37:3 › ?parte=missao.ella
-   ✓  33 tests/partes.spec.ts:37:3 › ?parte=missao.ella.casa
-   ✓  34 tests/partes.spec.ts:37:3 › ?parte=missao.quadra
-   ✓  34 tests/recompensas.spec.ts:83:1 › todo arquivo de cada versão existe
-   ✓  35 tests/partes.spec.ts:37:3 › ?parte=missao.quadra.batida
-   ✓  36 tests/partes.spec.ts:37:3 › ?parte=missao.quadra.basquete
-   ✓  37 tests/partes.spec.ts:37:3 › ?parte=missao.tuneis.trincheiras
-   ✓  38 tests/partes.spec.ts:37:3 › ?parte=loja
-   ✓  39 tests/partes.spec.ts:37:3 › ?parte=oficina.bancada
-   ✓  40 tests/partes.spec.ts:37:3 › ?parte=oficina.painel
-   ✓  40 tests/trilha.spec.ts:78:1 › o som muda ao entrar numa missão e some ao sair, em fade
-   ✓  41 tests/partes.spec.ts:37:3 › ?parte=oficina.agua
-   ✓  41 tests/trilha.spec.ts:107:1 › segurar cala a trilha sem cortar seco
-   ✓  42 tests/partes.spec.ts:37:3 › ?parte=oficina.pagar
-   ✓  42 tests/trilha.spec.ts:113:1 › o fade da minhoca: sobe do zero, da distorção pro limpo, sem erro
-   ✓  43 tests/partes.spec.ts:37:3 › ?parte=oficina.loja
-   ✓  44 tests/partes.spec.ts:37:3 › ?parte=palcos
-   ✓  44 tests/trilha.spec.ts:147:1 › fonteSom: pedir a rádio fora do alcance fica no disco e volta sozinha perto da pista
-   ✓  45 tests/partes.spec.ts:37:3 › ?parte=palcos.topo
-   ✓  45 tests/trilha.spec.ts:186:1 › T40b: um AudioContext só no jogo (a mesa); ninguém mais liga direto na caixa
-   ✓  46 tests/partes.spec.ts:37:3 › ?parte=chegada
-   ✓  46 tests/trilha.spec.ts:202:1 › T40b: a mesa tem 4 canais, a voz abaixa a música e o limitador só pega o pico
-   ✓  47 tests/partes.spec.ts:37:3 › ?parte=casa.holo
-   ✓  47 tests/trilha.spec.ts:213:1 › T40b: o patins está a ~15–20% do volume do T62 (0,28)
-   ✓  48 tests/partes.spec.ts:37:3 › ?parte=subir.voo
-   ✓  49 tests/partes.spec.ts:37:3 › ?parte=casa.tambor
-   ✓  49 tests/trincheiras.spec.ts:37:1 › /teste/trincheiras?auto dá a volta pelos rios secos
-   ✓  50 tests/partes.spec.ts:37:3 › ?parte=quebra
-   ✓  51 tests/partes.spec.ts:37:3 › ?parte=quebra.oficina
-   ✓  52 tests/partes.spec.ts:37:3 › ?parte=perseguicao
-   ✓  53 tests/partes.spec.ts:37:3 › ?parte=perseguicao.escolher
-   ✓  54 tests/partes.spec.ts:37:3 › ?parte=rachas
-   ✓  55 tests/partes.spec.ts:37:3 › ?parte=torre
-   ✓  56 tests/partes.spec.ts:37:3 › ?parte=torre.ponta
-   ✓  57 tests/partes.spec.ts:37:3 › ?parte=kombi.dentro
-   ✓  58 tests/portas.spec.ts:14:1 › as 13 portas da tabela
-   ✓  59 tests/portas.spec.ts:23:1 › arte e jogo na ordem da missão → porta, com a peça em breve pulando
-   ✓  60 tests/portas.spec.ts:58:1 › (T22) a casa da Ella: o jogo e a arte na casa dela, depois a porta; (soNoTeste) só joga com o link de teste
-   ✓  61 tests/portas.spec.ts:85:1 › (T25) o Tony: o jogo antes da arte; (T24) o parque abre pra missão da Nizzy
-   ✓  62 tests/gps.spec.ts:159:1 › o automático infinito anda sozinho sem parar
-   ✓  62 tests/portas.spec.ts:97:1 › a peça na rua conta eventos e não precisa de lugar
-   ✓  63 tests/portas.spec.ts:111:1 › a feira segue a sequência dos episódios: ep. 2, depois o 3, o 4 e o 5 juntos
-   ✓  64 tests/portas.spec.ts:127:1 › save antigo: a faixa feita conta e a missão pegada era a faixa
-   ✓  65 tests/motos-tuneis.spec.ts:15:1 › a moto vem trancada (as motos chegam depois)
-   ✓  66 tests/rotatoria.spec.ts:44:1 › T61: os Qs se espaçam no círculo sem trocar a ordem
-   ✓  67 tests/rotatoria.spec.ts:50:1 › T61b: as linhas no chão — a próxima na faixa da direita, a seguinte na do meio; passando, a do meio vai pra direita
-   ✓  71 tests/quebra.spec.ts:16:1 › é rara e só quebra quando pode: carreira, sem missão no meio
-   ✓  72 tests/quebra.spec.ts:32:1 › nunca 2 vezes seguidas: depois do conserto vem a folga
-   ✓  73 tests/quebra.spec.ts:52:1 › o conserto é pago em água e nunca trava (fiado)
-   ✓  76 tests/rachas.spec.ts:15:1 › as contas do racha: elástico, chegada, prêmio
-   ✓  78 tests/rachas.spec.ts:159:1 › no conserto não tem racha
-   ✓  79 tests/tuneis.spec.ts:15:1 › T57: a rampa é o chão mesmo (a física desce junto) e a quadra é plana
-   ✓  84 tests/xenom.spec.ts:132:1 › os 4 multiversos abrem com o tema deles (o link xenom.<id>)

## Os 48 que falham hoje

-   ✘   4 tests/economia.spec.ts:10:1 › ganhar: a missão e o show pagam Água$
-   ✘  10 tests/economia.spec.ts:111:1 › save antigo no navegador: o carregar migra e a loja compra
-   ✘  11 tests/economia.spec.ts:134:1 › ?parte=loja: a loja abre, troca de aba e compra uma roupa
-   ✘  12 tests/fumaca-disco.spec.ts:14:1 › mapa-disco jogado: entrar, dirigir, feira, holo, sem pageerror (1.2m)
-   ✘  15 tests/galeria-ella.spec.ts:13:1 › T22b · Ella: o filme da planta → os quadros → pintar na luz dela → a galeria (2.3m)
-   ✘  18 tests/jornal.spec.ts:29:1 › imagem quebrada cai de volta na foto de cena
-   ✘  19 tests/missoes-pessoas.spec.ts:37:1 › T15 · Drew: dançar → (de patins) o ping pong → o ginásio
-   ✘  20 tests/missoes-pessoas.spec.ts:55:1 › T18 · Xeriff: sem ping pong (14/11) → sintonizar → a rádio e as frequências
-   ✘  21 tests/missoes-pessoas.spec.ts:70:1 › T23 · Notti: a trilha 8 bits → a máquina → as 7 máquinas (1.1m)
-   ✘  24 tests/missoes-pessoas.spec.ts:120:1 › T16 · Mubarak: o disco antigo → a sinuca → a loja de discos (abre a loja)
-   ✘  25 tests/nexo-notch.spec.ts:35:1 › um notch só: o Agora fala nele e o ? explica nele
-   ✘  26 tests/palcos.spec.ts:13:1 › as regras: estrelas, níveis, o menu e o cachê
-   ✘  27 tests/palcos.spec.ts:54:1 › abre um palco, escolhe a música no menu, canta, ganha nível e Água$
-   ✘  28 tests/palcos.spec.ts:101:1 › palcos.topo: no alto das torres, nível 5, o menu do topo
-   ✘  29 tests/quadra.spec.ts:9:1 › a quadra: arte → jogo → porta, sem peça em breve
-   ✘  30 tests/quadra.spec.ts:32:1 › a missão de verdade: o B4TIDA (toca e mexe) → o basquete (6 pontos) → a porta
-   ✘  32 tests/recompensas.spec.ts:37:1 › a recompensa paga uma vez só e a Ella dá a CHUVA
-   ✘  33 tests/recompensas.spec.ts:52:1 › a pista: prévia → instrumental → versão subúrbio pelo trajeto da missão
-   ✘  35 tests/recompensas.spec.ts:95:1 › no jogo: a porta da Ella paga, libera a CHUVA e a referência aparece no B4TIDA
-   ✘  36 tests/show.spec.ts:21:1 › missao.lu2ca: a letra → o prelúdio → cantar, sem erro
-   ✘  37 tests/show.spec.ts:64:1 › missao.lu2ca.show: pular o prelúdio, o baixo com o dedo na tela e ↑ ↓
-   ✘  38 tests/trilha.spec.ts:49:1 › cada uma das 13 missões tem o seu som, com arquivo que existe
-   ✘  39 tests/trilha.spec.ts:65:1 › o som é o do lugar da cena
-   ✘  43 tests/trilha.spec.ts:135:1 › a rádio só pega perto das pistas; fora, fica o disco
-   ✘  48 tests/trincheiras.spec.ts:9:1 › /teste/trincheiras abre e anda de patins sem erro
-   ✘  50 tests/tutorial-holo.spec.ts:36:1 › do holo entregue até o fim do tutorial das dunas
-   ✘  51 tests/tutorial-holo.spec.ts:148:1 › o tutorial do voo e do turbo (depois da oficina)
-   ✘  52 tests/chegada.spec.ts:30:1 › ?parte=minhoca: o túnel, a Kombi no chão, a cena de lado, a porta (sem erro)
-   ✘  55 tests/corrida-tuneis.spec.ts:14:3 › corrida de bmx: escolhe, larga e passa o 1º portão
-   ✘  56 tests/corrida-tuneis.spec.ts:14:3 › corrida de patins: escolhe, larga e passa o 1º portão
-   ✘  57 tests/corrida-tuneis.spec.ts:14:3 › corrida de skate: escolhe, larga e passa o 1º portão
-   ✘  58 tests/corrida-tuneis.spec.ts:41:1 › uma volta de patins: chega, mostra o resultado e guarda o recorde (2.4m)
-   ✘  59 tests/gps.spec.ts:51:1 › o GPS aponta pro alvo da missão
-   ✘  60 tests/gps.spec.ts:89:1 › o checklist pelo mapa mostra só o próximo passo
-   ✘  61 tests/gps.spec.ts:120:1 › a viagem rápida leva ao minijogo; os lugares espalhados por igual
-   ✘  63 tests/gps.spec.ts:218:1 › a rota leva do ponto A ao alvo; a seta aparece antes da curva; recalcula ao sair
-   ✘  64 tests/kombi-interior.spec.ts:11:3 › T59 na cena › ?parte=kombi.dentro: 1ª pessoa, o interior do Blender carregado e à vista, leve
-   ✘  65 tests/rotatoria.spec.ts:14:1 › T61: cada torre é um anel plano e fechado, sem espiral; toda saída se alcança em menos de uma volta
-   ✘  66 tests/motos-tuneis.spec.ts:27:1 › de moto: escolhe, larga, sobe na parede e passa o 1º portão
-   ✘  67 tests/perseguicao.spec.ts:19:1 › o gatilho: fama e movimento, na carreira, uma vez só
-   ✘  68 tests/rotatoria.spec.ts:72:1 › T61b: a rotatória central é larga (as 9 saídas com folga entre si)
-   ✘  69 tests/rotatoria.spec.ts:98:3 › T61 na cena › ?parte=torre: chega na rotatória pela Nectar, dá a volta e sai; sem missão ativa, nenhum monumento pede cena
-   ✘  74 tests/quebra.spec.ts:76:1 › ?parte=quebra: forçar a quebra, seguir de patins até a oficina, pagar e a Kombi volta
-   ✘  77 tests/rachas.spec.ts:90:1 › o racha: o carro aparece, o botão pisca, começa, termina e paga
-   ✘  80 tests/tuneis.spec.ts:58:1 › entrar na boca do túnel leva às trincheiras dentro do jogo; a Kombi fica parada na porta e a volta conta a corrida (1.2m)
-   ✘  81 tests/tuneis.spec.ts:112:1 › T63: ?parte=missao.tuneis.trincheiras começa lá embaixo; uma volta inteira e subir = o jogo dos túneis feito (1.2m)
-   ✘  82 tests/xenom.spec.ts:15:1 › as regras: uma faixa por missão do subúrbio, o objetivo, o pagamento e o álbum
-   ✘  83 tests/xenom.spec.ts:78:1 › no jogo: a missão dos túneis libera o show 10 D3 10, que abre no multiverso dele e paga

## Pendente
- Atualizar os 48 testes (QA). Até lá, a prova de cada tarefa é: os 95 continuam passando.
