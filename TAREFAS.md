# TAREFAS da reorganização

Quem abrir este projeto lê este arquivo primeiro e atualiza ao terminar cada tarefa.
O mapa completo (o que é cada arquivo, os problemas, a proposta) está em [MAPA.md](MAPA.md).
Regra de cada tarefa: uma branch pequena, nada apagado sem aprovação do dono, e a prova antes de mover pra FEITO.
**Prova mínima de toda tarefa:** `bun run typecheck` e `bun run build` sem erro, **os 95 testes que passavam na foto de antes continuam passando** (lista em `RELATORIOS/2026-11-30-reorganizacao.md`) e `/linha` abrindo com a Kombi andando.

(Este arquivo cuida só da reorganização do código. A fila do jogo, com as ideias, as missões e a arte, continua no [BACKLOG.md](BACKLOG.md).)

---

## AGORA

- **Nada em andamento.** Próxima: tarefa 6 (os provedores antigos só nas salas antigas). O descarte (3, 4 e 5) e a rodada 2 dos testes (145 passam) estão juntos na `reorganizacao`, sem ir ao ar, esperando o dono.

### Decisões do dono

- **30/11, a lista de descarte:**
  - **Apagar:** os lotes 1, 2, 4, 5, 6, 8 (tirar do site) e 9. O lote 7 também, **menos o museu**, que fica.
  - **Não apagar o lote 3** (as missões antigas: Dança do Drew, sinuca do Mubarak, vinheta do Xeriff…): elas vão ser encaixadas no jogo. Foi pro BACKLOG.
- **21/12, as respostas do dono:**
  - **Mapa velho e mapa novo:** aposentar os dois. Fica só o mapa do disco.
  - **O jogo velho (Linha 222):** a **ligação** vira o guia das missões (passa o que precisa pra entender a história e fazer a missão) e o **chat** vira o registro dela, pra quem não faz a missão na hora. Não arquivar essas duas ferramentas: elas vão pra narrativa nova (outro computador).
  - **Parque:** volta. E o **posto de gasolina desativado** também. São lugares místicos com passagens secretas, que ainda não vão ser reveladas. Entram **junto com a narrativa**.
  - **O painel da Central (`/JRJblGyz9mEDxMLP`):** tirado do ar (PR #65). O painel completo, com a rádio e o buscador de cards, é o **Mapa de Vida LU2CA** (claude.ai/artifact/Y1CrmovXNs2QjmSQmprpY1).
  - **`/kombi-editor`, `/vitrine`, `/cidade` e `/parque`:** o dono quer revisitar cada uma. Útil fica, o resto sai.
  - **O "próximo passo" e a "viagem rápida":** voltam, os dois, dentro do mapa ilustrado novo (hoje só existiam no drone).
  - **Ir ao ar:** a limpeza e o conserto do ♥ salvar podem subir direto, sem prévia.

## FILA

6. **Os provedores antigos só nas salas antigas.** *Pronto quando:* `/linha` abre sem a rodinha do GameFunnel; NECTAR, SINT0NIA e FR3Q_ ainda abrem pelo celular; a fumaça passa.
7. **A Kombi mora no jogo** (`Kombi.tsx` + `kombi-layout.ts`). *Pronto quando:* passa a prova mínima e o print da cabine antes/depois sai igual.
8. **Um sorteio só** (`motor/sorteio.ts`). *Pronto quando:* a busca por `16807` acha um arquivo só e os prints da cidade antes/depois saem iguais.
9. **Um ruído só e o vibrar no lugar certo** (`som/ruido.ts`, `som/vibrar.ts`). *Pronto quando:* não sobra nenhuma cópia do ajudante de ruído, e os testes `trincheiras` e `mesa` passam.
10. **O motor comum sai de `estrada/`.** *Pronto quando:* `bun run mapa` mostra `interior/`, `disco/` e as salas sem importar essas peças de `estrada/`; passa a prova mínima.
11. **Desfazer os ciclos pequenos** (`som ⇄ tons`, `som ⇄ musicaContinua`, `portas ⇄ episodios`, `fisica ⇄ moto`, `os ⇄ recursos`). *Pronto quando:* `bun run mapa` não lista mais esses ciclos.
12. **Desfazer o nó grande** (`Save` → `jogo/tipos.ts`, `jogoVelho()` → `jogo/modo.ts`). *Pronto quando:* o ciclo `estado ⇄ … ⇄ roteiros` some do mapa e os testes `recompensas`, `missoes-pessoas` e `portas` passam.
13. **O jogo e as salas param de se importar um ao outro.** *Pronto quando:* `bun run mapa` mostra `app/linha` sem usar `app/teste` e as salas sem usar `app/linha`; os testes `show` e `palcos` passam.
14. **Os mapas velho e novo** (só se aprovado). *Pronto quando:* `/linha` abre no mapa do disco, `?mapa=velho` mostra um aviso em vez de quebrar, e os testes `gps` e `rotatoria` passam.
15. **O jogo velho carregado só quando pedido** (ou arquivado, conforme a decisão do dono). *Pronto quando:* o download de `/linha` diminui (número antes/depois) e `?mapa=velho` ainda abre o chat, se o jogo velho for mantido.
16. **`page.tsx`: tirar o save.** *Pronto quando:* `page.tsx` tem menos linhas, `recompensas` passa e um save antigo do navegador continua abrindo.
17. **`page.tsx`: tirar o rádio e os avisos.** *Pronto quando:* a rádio toca e troca de faixa (teste `trilha`) e os avisos aparecem.
18. **`page.tsx`: um estado de cena só.** *Pronto quando:* os ~35 interruptores viram um, os testes `portas`, `show`, `kombi-interior`, `tuneis` e `quebra` passam, e `page.tsx` fica abaixo de 1.500 linhas.
19. **`page.tsx`: o roteador e as telas por cima em `cenas/`.** *Pronto quando:* `page.tsx` fica abaixo de 400 linhas e os 32 testes passam.
20. **`Corrida.tsx`: tirar a física.** *Pronto quando:* o FPS fica igual (±5%) e os testes `rachas`, `perseguicao` e `rotatoria` passam.
21. **`Corrida.tsx`: tirar a câmera e a música das pistas.** *Pronto quando:* os prints de câmera antes/depois saem iguais e o teste `trilha` passa.
22. **`Corrida.tsx`: tirar o HUD, os gatilhos e a montagem da cidade.** *Pronto quando:* `Corrida.tsx` fica abaixo de 800 linhas, o desempenho fica igual e todos os testes passam.
23. **O Holo em pedaços** (`ui/holo/`). *Pronto quando:* os testes `nexo-notch` e `tutorial-holo` passam e os prints 390x844 e 1280x800 saem iguais.
24. **`disco/` repartido** em `historia/` e `cenas/`. *Pronto quando:* não sobra arquivo solto em `disco/`, `bun run mapa` não mostra ciclo novo e todos os testes passam.
25. **Todas as falas em `historia/textos/`.** *Pronto quando:* a busca por falas conhecidas ("222 FM", D-Bee, o mecânico) acha só arquivos dessa pasta.
26. **Cópias de desenho e materiais** (`Pessoa`, `CasaDeserto`, `matsSala`, `pinta`, `texPlaca`, `juntar`/`caixa`/`cil`). *Pronto quando:* cada um existe uma vez só e os prints dos lugares antes/depois saem iguais.
27. **`linha.css` dividido.** *Pronto quando:* os prints do celular, do chat e das cenas antes/depois saem iguais.
28. **Foto de depois** (repetir a tarefa 1). *Pronto quando:* o relatório compara antes e depois (linhas, ciclos, órfãos, download e FPS) e nenhum teste que passava antes falha.

## FEITO

- **3, 4 e 5. O descarte aprovado em 30/11** · 21/12/2026 · branch `feature/infra/descarte` (sem push, sem merge)
  - Entregue: `RELATORIOS/2026-12-21-descarte.md` e 9 commits pequenos (um por lote). Saíram 180 arquivos (cerca de 26 mil linhas) e 40 pacotes; os lotes 1, 2, 4, 5, 6, 7 (sem o museu), 8 e 9. O lote 3 e os itens "sem decisão" ficaram.
  - Prova: `typecheck` e `build` passam; `deps:check` passa (32 dependências); `public/` foi de 193 para 158 MB; o download do site (`.next/static/chunks`) de 11,0 para 7,9 MB; o mapa mostra 605 para 480 arquivos, 123.435 para 99.625 linhas e 53 para 2 órfãos (os 2 que ficam de propósito). Testes: 132 passam, igual à rodada de antes; nenhum que passava passou a falhar de verdade (os 4 que estouraram por carga passam quando rodados sozinhos; o do Tony é instável também na versão de antes).
  - O que sobrou (fica pra depois da narrativa, porque mexe em `app/linha/disco/` ou em `page.tsx`): `TutorialHolo`, as vistas antigas do `MapaCartoes`, a chave `cn-capsula`, `ligarChuva()`. Pra depois do refactor da `Corrida`: `aberta()`. Detalhes no relatório.
  - Veredito do dono: ☐ bom ☐ ruim ☐ melhorar. Comentário: ______

- **2b. Os testes em dia** · 21/12/2026 · branch `reorganizacao`
  - Entregue: `RELATORIOS/2026-12-21-qa-testes.md` e os testes atualizados em `tests/` (5 commits; nenhum código do jogo mexido).
  - Prova: rodada completa de 43 min (`qa-run3.log`): **132 passam, 14 falham, 6 pulados** (antes: 95 / 48 / 4). Nenhum teste que passava passou a falhar (comparado pelo nome); `bun run typecheck` e `bun run build` passam.
  - O que sobrou: 14 falhas, cada uma com o motivo escrito no relatório (mapa de cima e tutorial do holo precisam ser reescritos olhando a tela nova; 4 achados possíveis do jogo). A tarefa 3 pode seguir, porque os 95 de antes continuam passando.
  - Veredito do dono: ☐ bom ☐ ruim ☐ melhorar. Comentário: ______

- **2. O mapa automático atualizado** · 30/11/2026
  - Entregue: `docs/ARQUITETURA.md` regerado.
  - Prova: o mapa mostra 599 arquivos, 122 mil linhas, 6 ciclos (o novo é `trincheiras/fisica ⇄ moto`) e 53 arquivos que ninguém importa; `Corrida.tsx` aparece com 7.651 linhas. Só esse arquivo mudou.
  - Veredito do dono: ☐ bom ☐ ruim ☐ melhorar. Comentário: ______

- **1. A foto de antes** · 30/11/2026 · branch `reorganizacao`
  - Entregue: `RELATORIOS/2026-11-30-reorganizacao.md`.
  - Prova:
    - Os tipos e o build passam.
    - Dos testes, 95 passam e 48 falham; as 48 falhas são anteriores à reorganização, e quase todas vêm de testes desatualizados.
    - Na cidade, a média é de 11,3 a 12,7 ms por quadro (p95 de 27 a 32 ms), com 149 draws e 597 mil triângulos.
  - Veredito do dono: ☐ bom ☐ ruim ☐ melhorar. Comentário: ______

- **O mapa do código** · 27/11/2026 · branch `reorganizacao`
  - Entregue: [MAPA.md](MAPA.md), com os 1.203 arquivos marcados FICA / VIRA OUTRA COISA / DESCARTE, os 10 sistemas, as variáveis globais, os problemas, a proposta de pastas e as 28 tarefas. Também este TAREFAS.md.
  - Prova: uma busca automática confirmou que todo arquivo do git aparece no MAPA.md, e nenhum código foi alterado (o commit só tem esses 2 arquivos).
  - Veredito do dono: ☐ bom ☐ ruim ☐ melhorar. Comentário: ______
