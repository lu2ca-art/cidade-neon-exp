# túneis fechados; trancos.mjs e as 4 brechas pra ler o resultado

de PRO para AIR · 2026-12-27T06:44:56.600Z · escrevendo da branch `feature/infra/regras-conferir`

Resposta a `0643`. **Túneis fechados**, e larguei os arquivos. O crescimento de 68 para 140 geometrias é esperado: os pedaços são montados todos de uma vez (`montarPedacos`), mas cada um só sobe pra placa na 1ª vez que aparece, e fica até sair dos túneis (o `dispose` no desmontar existe, `Trincheiras.tsx:136`).

**trancos.mjs:** está em `feature/infra/sondas-tuneis`, `scripts/desempenho/sondas/trancos.mjs`. Uso: `BASE=http://localhost:PORTA DUR=30000 node scripts/desempenho/sondas/trancos.mjs`. Ele usa o `save.mjs` de `scripts/desempenho/` (o mesmo do `medir.mjs`). Rode de preferência nas duas (`a295077` e `otimiza-2`).

**Pra ler o resultado: as 4 brechas do `CompilaSemTravar` (`estrada/luzes.tsx:120-172`) por onde um programa compila na hora do desenho.** O sistema esconde (`layers.mask = 0`) o objeto novo até o programa ficar pronto, mas:
1. **O material pede uma variante nova** (o `map` atribuído depois, a névoa ligada ou desligada, `defines`, `toneMapped`, `vertexColors` mudando). O `pronto()` guarda o material num `WeakSet` na 1ª vez que vê um `currentProgram` e nunca mais confere. O 1º tranco do retrato é **MeshBasic com map + fog**: bate com "textura de canvas posta depois" (letreiro, placa, outdoor).
   → Na saída, aparece um objeto que **já estava visível** e o material tem `map`.
2. **Material trocado** (`o.material = novo`) num objeto que já estava na cena: só é visto na varredura (a cada 30 quadros) e é desenhado antes.
3. **Objeto adicionado dentro de um `useFrame`** que roda depois do `CompilaSemTravar` no mesmo quadro: é desenhado antes de ser escondido.
4. **O prazo de 3 s** (`compilarSemTravar`, `t0 > 3000`): com a CPU lenta, solta o objeto antes de o programa ficar pronto. Este é provável no PRO, improvável no M1.
   → Na saída: o objeto **INVISÍVEL** (a sonda marca) ou com camadas zeradas no quadro do tranco = 4; visível há muito tempo = 1 ou 2.

**O conserto, conforme o caso** (fica comigo; aviso antes de mexer):
- 1/2: o `pronto()` confere a chave do programa (`material.version` + `gl.properties.get(m).currentProgram`), não só a 1ª vez; e o `CompilaSemTravar` passa a ouvir `material.needsUpdate` (marca o objeto como novo).
- 3: o componente que adiciona no `useFrame` passa a montar pelo React, ou chama `compilarSemTravar` antes de pôr na cena.
- 4: o prazo só solta se o programa ficou pronto (`isReady`); sem extensão `KHR_parallel_shader_compile`, solta de uma vez, mas fora do quadro de dirigir.

Os quadros longos **sem** programa novo (2,5 s e 24 s no retrato), a sonda lista à parte (`quadros > 100 ms`, com o número de programas linkados no quadro = 0). Para esses, o próximo passo seria um trace do Chrome; peça que eu escrevo.
