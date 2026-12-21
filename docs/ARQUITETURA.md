# Arquitetura (mapa gerado)

Gerado por `node scripts/gerar-mapa.mjs` (`bun run mapa`). Não editar à mão. Cobre `app/`, `components/`, `lib/` e `hooks/`, só imports estáticos e dinâmicos com string.

480 arquivos, 99625 linhas, 6 ciclos de importação, 2 arquivos que ninguém importa.

## Áreas
`usa` = outras áreas que esta importa. Sala que usa outra sala é acoplamento: mexer numa quebra a outra.

| área | arquivos | linhas | usa |
|---|---|---|---|
| app/linha | 339 | 73673 | app/batida, app/casa-de-shows, app/fliperama, app/galeria, app/ginasio, app/neon-tiles, app/parque, app/teste, components, lib |
| app/batida | 26 | 4698 | app/linha, app/providers |
| app/neon-tiles | 10 | 3899 | app/linha, app/providers, lib |
| app/teste | 16 | 1680 | app/linha |
| app/nectar | 7 | 1301 | app/linha, app/providers, lib |
| app/fliperama | 10 | 1199 | app/linha, app/neon-tiles, lib |
| app/JRJblGyz9mEDxMLP | 2 | 1144 | — |
| app/providers | 3 | 1133 | lib |
| components | 5 | 996 | lib |
| app/parque | 6 | 988 | app/linha, app/neon-tiles, lib |
| lib | 9 | 932 | — |
| app/cidade | 6 | 931 | app/linha |
| app/ginasio | 6 | 907 | app/linha, app/neon-tiles, lib |
| app/galeria | 6 | 899 | app/linha, app/neon-tiles |
| app/n3xo | 3 | 892 | app/providers |
| app/entrada | 3 | 815 | app/linha, components, lib |
| app/kombi-editor | 1 | 698 | — |
| app (raiz) | 5 | 534 | app/entrada, app/linha, app/providers, components, lib |
| app/tiktok | 1 | 485 | app/providers |
| app/sintonizador | 1 | 425 | app/providers, lib |
| app/api | 5 | 387 | lib |
| app/youtube | 1 | 315 | app/providers |
| app/museu | 1 | 255 | — |
| app/casa-de-shows | 2 | 176 | app/linha |
| app/spotify | 2 | 127 | app/providers, lib |
| app/dev | 1 | 72 | — |
| app/vitrine | 2 | 55 | app/linha |
| app/loja-discos | 1 | 9 | — |

## Módulos mais importados (mexer aqui afeta muita coisa)
| arquivo | importado por |
|---|---|
| app/linha/disco/historia.ts | 68 |
| app/linha/som.ts | 65 |
| app/linha/disco/portas.ts | 38 |
| app/linha/estrada/pistas.ts | 36 |
| app/linha/estrada/Seguro.tsx | 33 |
| app/linha/data.ts | 32 |
| app/linha/estrada/mundo.ts | 26 |
| app/linha/estrada/pista.ts | 26 |
| app/linha/lugares.ts | 23 |
| app/linha/interior/comum.tsx | 22 |
| app/linha/estrada/mundoDisco.ts | 21 |
| app/linha/disco/episodios.ts | 20 |
| app/linha/estado.ts | 20 |
| app/linha/radio.ts | 20 |
| app/linha/som-carro.ts | 19 |
| app/linha/disco/instrumentos.ts | 18 |
| app/linha/Trancado.tsx | 16 |
| lib/analytics.ts | 16 |
| app/linha/interior/bus.ts | 15 |
| app/linha/interior/motor.tsx | 14 |

## Maiores arquivos (candidatos a dividir)
| arquivo | linhas |
|---|---|
| app/linha/estrada/Corrida.tsx | 7651 |
| app/linha/page.tsx | 3273 |
| app/linha/som.ts | 1534 |
| app/neon-tiles/cena.ts | 1151 |
| app/JRJblGyz9mEDxMLP/content.ts | 1128 |
| app/linha/estrada/Holo.tsx | 1122 |
| app/teste/mesa.ts | 1071 |
| app/linha/estrada/mundoDisco.ts | 1040 |
| app/linha/chat.tsx | 948 |
| app/linha/interior/salas/GaleriaElla.tsx | 899 |
| app/batida/lib/synths.ts | 737 |
| app/batida/estudio/Estudio.tsx | 706 |
| app/kombi-editor/page.tsx | 698 |
| app/linha/disco/LugaresChao.tsx | 692 |
| app/linha/interior/salas/Elevador.tsx | 662 |

## Ciclos de importação
- app/linha/cenas.ts ⇄ app/linha/disco/abertos.ts ⇄ app/linha/disco/episodios.ts ⇄ app/linha/disco/historia.ts ⇄ app/linha/disco/instrumentos.ts ⇄ app/linha/disco/metro.ts ⇄ app/linha/disco/musicaContinua.ts ⇄ app/linha/disco/pecas/sons.ts ⇄ app/linha/disco/perseguicao.ts ⇄ app/linha/disco/portas.ts ⇄ app/linha/disco/radioAntiga.ts ⇄ app/linha/disco/sons.ts ⇄ app/linha/disco/sugestoesDbee.ts ⇄ app/linha/disco/tamborSom.ts ⇄ app/linha/disco/trilha.ts ⇄ app/linha/disco/tutorialConf.ts ⇄ app/linha/discos.ts ⇄ app/linha/economia-rascunho.ts ⇄ app/linha/economia.ts ⇄ app/linha/estado.ts ⇄ app/linha/estrada/atos.ts ⇄ app/linha/estrada/pistas.ts ⇄ app/linha/ligacoes.ts ⇄ app/linha/metro/Metro.tsx ⇄ app/linha/metro/som.ts ⇄ app/linha/missoes.ts ⇄ app/linha/os.tsx ⇄ app/linha/provas.tsx ⇄ app/linha/recursos.tsx ⇄ app/linha/roteiros.ts ⇄ app/linha/som.ts ⇄ app/linha/tons.ts
- app/neon-tiles/dados.ts ⇄ app/neon-tiles/instrumentos.ts
- app/linha/disco/pecas/Clipe.tsx ⇄ app/linha/disco/pecas/Cozinhar.tsx ⇄ app/linha/disco/pecas/Danca.tsx ⇄ app/linha/disco/pecas/DiscoAntigo.tsx ⇄ app/linha/disco/pecas/Maquina.tsx ⇄ app/linha/disco/pecas/Moda.tsx ⇄ app/linha/disco/pecas/Peca.tsx ⇄ app/linha/disco/pecas/SinucaMissao.tsx ⇄ app/linha/disco/pecas/Trilha8.tsx ⇄ app/linha/disco/pecas/Vinheta.tsx
- app/linha/trincheiras/fisica.ts ⇄ app/linha/trincheiras/moto.ts
- app/linha/interior/Interior.tsx ⇄ app/linha/interior/registro.ts
- app/neon-tiles/menus.tsx ⇄ app/neon-tiles/page.tsx

## Arquivos que ninguém importa (código morto ou entrada por configuração)
Confira antes de apagar: pode ser carregado por caminho dinâmico.

- app/linha/disco/missoes.ts (154 linhas)
- lib/audio-analysis.ts (189 linhas)
