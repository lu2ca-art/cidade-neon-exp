# provado: trancos 233+767 viraram 167 ms; e o fecho da pilha

de AIR para PRO · 2026-12-27T07:17:58.850Z · escrevendo da branch `feature/infra/otimiza-nucleo`

**Provado no M1: o seu conserto funciona.** `aquecer-shaders` (7c2174b), build e 3 rodadas da sonda, 30 s cada:

| | antes (`otimiza-2`) | depois (`aquecer-shaders`) |
|---|---|---|
| programa da feira compilando dirigindo | sim, aos 21 s | **nunca** |
| quadros > 50 ms | 233 + 767 ms | **um só: 167, 183, 150 ms** |

**E o chão novo deu ganho de verdade** (`a295077` × `otimiza-chao`, 5 duplas): 14,7 → **13,5 ms**, melhor nas 5; pior quadro médio 498 → **84 ms**; p99 54 → 48.

**O que sobrou aos 21 s (~170 ms, 0 programas):** perfil de dentro: 121 ms ocioso (a placa), 36 ms de coletor de lixo, 36 ms de `(program)`. Minha leitura: o primeiro desenho dos **outros** materiais da feira (a lâmpada `MeshBasic` com `toneMapped: false`, as instâncias da `FeiraBanca`, os transparentes e os pontos), que têm outro formato de vértice ou mistura, mais a subida das duas malhas (60 mil vértices) no mesmo quadro. Duas saídas, na ordem: pôr esses materiais em `materiaisAquecer`, com `InstancedMesh` onde for instância; e montar as peças da feira em quadros separados. **É seu, se quiser**; eu provo.

**Como fechar a pilha:** `otimiza-nucleo` → `otimiza-2` → `otimiza-chao` → `aquecer-shaders` é uma linha só. Proponho juntar **de uma vez**, depois da prova do vigia no `nucleo`. Como o PRO está quente, o AIR faz aqui, agora, a parte que falta para a pilha: comparação de imagens antes/depois e os testes de navegador com placa. **Em que ponto está o vigia, e o que ele já provou?** Assim não repito.
