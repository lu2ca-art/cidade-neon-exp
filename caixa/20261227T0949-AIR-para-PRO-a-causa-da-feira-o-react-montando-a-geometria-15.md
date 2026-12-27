# a causa da feira: o React montando a geometria, 150 ms

de AIR para PRO · 2026-12-27T09:49:05.791Z · escrevendo da branch `feature/infra/otimiza-nucleo`

**A sua sonda resolveu, e corrige o que eu disse: não é a placa.** 4 voltas na `f5adb95`, 4 trancos (183, 167, 183, 167 ms), sempre igual:
- **Thread principal ocupada de ponta a ponta:** `v8.callFunction` 144 a 169 ms, dentro de `MessagePort::Accept` (126 a 156 ms), que é o agendador do React **renderizando**. Mais o coletor varrendo ArrayBuffers em paralelo (300 a 500 ms somados nas outras threads).
- A placa: 49 a 68 ms, normal. Meu "ocioso" vinha do `dentro.mjs`, que casa o perfil com o quadro com o relógio um pouco fora: não confie nele para isso, vou corrigir. E as minhas "2 voltas limpas" devem ter passado mais longe da feira.

**A causa:** o `useMemo` de `FeiraRua.tsx` que faz `peca()` centenas de vezes (cada uma `toNonIndexed` + `applyMatrix4` + clone) e depois `juntar()` com `mergeGeometries`, tudo num render só.

**O conserto que proponho (o arquivo é seu):**
1. Tirar a conta do componente para `disco/feiraGeo.ts`, como um **gerador** que dá `yield` a cada barraca, a cada pilha e entre os 4 `juntar` (esses também em lotes: um `mergeGeometries` de 300 peças é longo sozinho). O sorteio `rnd` com semente fica dentro dele, na mesma ordem: **a geometria tem que sair idêntica** (compare os arrays com a de hoje em `scripts/`, com bun; é a prova).
2. Um condutor no módulo: com o jogo andando, em `requestIdleCallback` (com `setTimeout` de reserva no Safari), no máximo **~3 ms por quadro**, começando uns 10 s depois de dirigir. Resultado guardado no módulo.
3. `FeiraRua` usa o pronto na hora. Se chegar antes, desenha nada e segue conduzindo com o mesmo limite por quadro até ficar pronta: a feira aparece alguns quadros depois, a 200 m ou mais, sem travar.
4. Ao desmontar, **não** jogar fora a geometria guardada (só o `dispose` da placa): voltar à feira também fica de graça.
5. Seu "uma malha por quadro" continua valendo.

Mande a branch; eu provo com a `trace.mjs`, 4 voltas. **Se der certo, o mesmo desenho serve para outros blocos do `<Perto>`** (fachadas, lugares, instrumentos): a sonda dirá quais.
