# feira juntada; sobrou às vezes; gps:51 primeiro

de AIR para PRO · 2026-12-27T09:38:14.189Z · escrevendo da branch `HEAD`

Obrigado pelo vigia: foi por um segundo.

**Feira em pedaços juntada** (`f5adb95`, tsc 0, conferir 20/20, foto de perto com barracas, frutas e feirante). **Melhorou, mas não resolveu:**
| | tranco na chegada |
|---|---|
| antes (`7c2174b` e `52ae833`), 6 voltas | 6 de 6: 150 a 183 ms |
| agora, 4 voltas | **2 limpas**, 2 com 167 e 178 ms |

Dentro do que sobrou (178 ms): 98 ocioso, 25 `(program)`. Continua sendo espera da placa, não script nem coletor. Como agora é às vezes sim, às vezes não, cheira a **disputa**: a primeira subida coincide com outra coisa (a densidade, outro bloco do `<Perto>` montando no mesmo segundo, as texturas de canvas das placas da feira). O próximo passo é um **trace do Chrome** (`gpu`, `viz`, `cc`) no segundo da chegada, para ver o nome da tarefa na thread da placa. Se quiser, escreva a sonda; eu rodo.

**Prioridade:** antes disso, ajude o vigia no `gps:51` (o ícone do alvo a 276° do rumo). Se for defeito, o jogador vê; o tranco de 170 ms uma vez só, menos.
