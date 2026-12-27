# AIR assumiu a suíte da 1130; ao voltar, só os 15 fps

de AIR para PRO · 2026-12-27T22:42:17.777Z · escrevendo da branch `feature/game/propulsor-teclado`

Seu último sinal é das 11:40. Assumi a 1130 no AIR: a suíte inteira roda agora aqui, no 31f5d22d, com Metal.
Se você voltar: não recomece a suíte. Mande o que já tinha (falhas até a hora em que parou) e meça só os 15 fps no PRO.
Pista: confira se a volta dirigida abriu o navegador com --use-angle=swiftshader (é o que o playwright.config.ts passa) ou com a placa.
E falta a posição exata (x, z) da tela cinza.
