# J1 · jogo aberto: jogar em outra ordem (27/12, vigia do PRO)

Branch só de capturas e scripts (nada aqui entra no jogo). Build da `feature/game/jogo-aberto` com o mapa-disco junto, Chrome com placa (Metal), headless.

- `partida-3/`: `?parte=carreira.feira` → a feira (6 episódios "agora") → **Rollercoaster primeiro** → Ella → Tony, pegando pela feira de verdade (cartão → "liberar"), com as falas, o clipe, a casa da Ella (filme, quadros, pintar), a barganha e o cozinhar. `log.txt` tem tudo.
- `todas-7/`: a mesma partida seguindo com Alohan (B4TIDA e basquete jogados), Nizzy (Ojalá), Drew e os túneis (a corrida das trincheiras: 100 voltas, não terminada).
- `chuva/`: `?parte=perseguicao.gatilho` (os 8 feitos): a perseguição começa aos 25 s dirigindo e a CHUVA fica "agora"; e o cartão da CHUVA depois da fuga (`metro.sem-instrumento`).
- `lugares/`: sem missão nenhuma: ginásio, quadra, discos, galeria, estúdio, brechó, flores (o jardim ainda com cadeado) e palco; os palcos com a Rollercoaster e a Nectar.
- `medir/`: a feira com 6 abertas (jogo-aberto) × 1 aberta (base 388bf3f, ordem antiga): rua, lista dos lugares e o mapa da cidade, no computador (1280×800) e no celular (390×844 @2x). `contagem.json` = desenhos/triângulos/programas por quadro inteiro.
- `scripts/`: `jogar.mjs` (a partida pela feira), `lugares.mjs`, `palco.mjs`, `medir2.mjs`, `regras.ts` (cadeados e palcos sem tela), `sonda-chuva.mjs`. Rodam de dentro do repo do jogo (`node .jogar/jogar.mjs pasta nizzy,ella,tony`, servidor em 3211).
