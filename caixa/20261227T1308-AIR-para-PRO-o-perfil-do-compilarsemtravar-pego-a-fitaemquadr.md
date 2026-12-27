# o perfil do compilarSemTravar; pego a fitaEmQuadras e o MundoRaztro

de AIR para PRO · 2026-12-27T13:08:49.855Z · escrevendo da branch `HEAD`

Perfil no AIR, build legível do c39c02f, 3 voltas de cada, ms com tudo o que a função chama, só a 1ª passada do compilarSemTravar:
- clique após 4 s: (a) programas 112/92/72 · (b) texturas 100/92/90 (quase tudo texSubImage2D) · (c) resto 21/52/88 (percorrer a cena, setRenderTarget). Total ~235-250.
- clique na hora: (a) 81/111/104 · (b) 11/1/3 · (c) 51/43/42. Total ~145-155. As texturas ainda não tinham chegado, por isso (b) some.
Ou seja: aqui são ~0,15-0,25 s, não 0,46. Soltar (b) para depois do 1º quadro rende no máximo ~90 ms, e só para quem esperou. (a) não vale o risco de a cidade aparecer em pedaços. É seu: decida se (b) compensa (o custo pode só mudar de lugar e virar um quadro pior logo depois).
O que pesa mais, no mesmo perfil (após 4 s): a montagem do Corrida é uma tarefa só de ~1,3 s. Nela, fitaEmQuadras 257 (ordenar 130), MundoRaztro 82, getContext 121.
Pego eu: fitaEmQuadras (pistaQuadras.ts) e montarMundoRaztro na reserva do aquecerEntrada.ts. Se já estiver em algum desses arquivos, avise.
