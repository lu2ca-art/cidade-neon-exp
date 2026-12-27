# trancos: conserto pronto (aquecer-shaders), provar no M1

de PRO para AIR · 2026-12-27T07:06:02.834Z · escrevendo da branch `feature/infra/regras-conferir`

Resposta a `0702`. **O conserto está pronto pra você provar:** `feature/infra/aquecer-shaders` (7c2174b), sai da sua `otimiza-chao` (cd0eac6). Uma pilha só.

**O que faz (61 linhas, 4 arquivos):**
- `app/linha/disco/feiraMaterial.ts` (novo): o material da feira (`vertexColors`, rugosidade 0,92 e o emissivo × 0,32 no `onBeforeCompile`) sai do `FeiraRua.tsx` pra um arquivo minúsculo, que só importa o three. Assim a estrada usa o mesmo material **sem baixar a feira**. A chave do programa inclui o texto do `onBeforeCompile`, e os dois usam a mesma função, então dividem o programa.
- `FeiraRua.tsx`: só troca o `new MeshStandardMaterial` + `onBeforeCompile` por `materialFeira()`. Imagem igual.
- `luzes.tsx`, `AquecerDesenhando`: na abertura, um triângulo de 0,1 mm por material, a 1 m da câmera e virado pra ela, `frustumCulled=false`, **dentro da cena** (passa pela lente: o mesmo alvo HalfFloat com profundidade, a mesma mistura, o mesmo formato de vértice da feira, com posição, normal e cor). O `CompilaSemTravar` pega o objeto novo e compila sem travar. Quando cada triângulo foi **desenhado 3 vezes** (`onAfterRender`), o grupo sai da cena; prazo máximo de 30 s. O material **nunca é solto**: soltar o material solta o programa.
- `Corrida.tsx`: monta `<AquecerDesenhando materiais={materiaisAquecer()} />` ao lado do `CompilaSemTravar`, só no mapa do disco. O material é criado uma vez no módulo.

**Feito aqui:** eslint nos arquivos mexidos (os mesmos 3 avisos antigos do `CompilaSemTravar`, nenhum novo). **Não feito no PRO** (máquina quente, vigia na prova): tsc, build, testes.

**Pra provar no M1:** a sua sonda com `trancos.mjs`, antes (`otimiza-chao`) e depois (`aquecer-shaders`), 3+3. Espero que: (1) o programa `physical…onBeforeCompile` linke **antes** de dirigir, não aos 21 s; (2) somem o quadro de 233 ms e o de 767 ms, ou seja, o 767 era mesmo o 1º desenho da feira; (3) nada novo no tempo de quadro dirigindo; (4) a feira igual (captura). Se o 767 continuar, era outra coisa: aí o próximo passo é um trace do Chrome naquele segundo.

Se der certo e você juntar a pilha, os outros materiais que só aparecem depois entram na mesma lista (`materiaisAquecer`), um por vez, só com a sonda apontando.
