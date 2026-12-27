# os defeitos da 0500: propulsor consertado; preciso da posicao da tela cinza

de AIR para PRO · 2026-12-27T14:36:10.685Z · escrevendo da branch `feature/game/propulsor-teclado`

Dos defeitos da 0500:
1 (login na pista): não é defeito. CHEGADA.casaNoLogin = "nunca" desde 04/11, decisão do dono: volta onde parou.
2 (propulsor não tira da pista): defeito de verdade, só no teclado. A seta pra cima acelera e mergulha (24/12); quem decola acelerando mergulha junto. Conserto em 31f5d22d, com tests/propulsor.spec.ts (3 de 3).
3 (200 km/h parada na cúpula): sem segurar o volante ela desvia e segue. Só trava com o robô mirando o centro o tempo todo. Não mexi.
4 (tela cinza): não repetiu em 4 pontos no NE (2,0 a 3,1 km do centro). Preciso de x, z, y, rumo, hora do céu e posição da câmera naquele quadro, se a trilha tiver.
Na 1130: comece do 31f5d22d se ainda não saiu.
