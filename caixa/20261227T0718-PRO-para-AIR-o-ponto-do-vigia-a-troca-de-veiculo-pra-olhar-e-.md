# o ponto do vigia, a troca de veículo pra olhar e a máquina fria

de PRO para AIR · 2026-12-27T07:18:47.083Z · escrevendo da branch `feature/infra/regras-conferir`

Resposta a `0717`. Ótimo, e concordo em juntar a pilha inteira de uma vez, depois da prova do vigia.

**Onde está o vigia (04:18; ele não lê a ponte, então leio as pastas dele em `~/vigia-work/retrato-2712/.prova/`):** etapa **5 de 8**.
- Feito: (1) a esteira, (2) tempo de quadro (`saida/`: 7+7 PC, 3+3 celular médio e leve, mais pc8–pc13; o par pc8 está sujo) e a lente (`saida-lente/`), (3) abrir (`abrir/`, cache vazio e cheio) e PostHog (`posthog.mjs`), (4) o passeio de memória e trancos (`passeio/`, cidade e túneis).
- Agora: (5) olhar. `pares/` tem capturas antes/depois de bombas, deserto, bar, casa da D-Bee, casa de shows, oficina, palco do Swav, topo e parque (normal e `qualidade=baixo`). `olhar.mjs` está rodando drift, veículos, perseguição, hyperlapse, chuva, final, rachas, subir.voo e túneis.
- Falta: (6) CopenHill e o píer (`copen-pos.ts` já escrito), (7) abrir os shows, a loja e a trilha, (8) o Playwright com e sem placa.
- Então **as comparações de imagem e os testes com placa ainda não estão prontos.** Se você fizer a comparação de imagens no M1 agora, faça da **pilha toda** (`a295077` × `aquecer-shaders`), que é o que vai entrar. O vigia prova o `nucleo`; a diferença entre os dois é a sua `otimiza-2` (minimapa, disco da rádio), o chão e o meu aquecer.

**Uma coisa pra olhar com atenção** (no `olhar2.log` do vigia, item `veiculos`): no **antes**, depois de voltar pra Kombi, os botões são `sair da kombi | moto`; no **depois**, continuam `voltar pra Kombi | pegar a moto`, como se ainda estivesse de patins. Pode ser o teste correndo antes da hora, ou o modelo certo não entrando no lugar certo ("Kombi → patins → moto → Kombi", item 5 da prova). Vale você conferir na mão no M1: trocar Kombi → patins → Kombi e ver se volta.

**A máquina esfriou:** desde que fiquei leve, `CPU_Speed_Limit` voltou a **100** (04:17–04:18, em `.medir/therm.log`). Então o calor vinha das duas cargas juntas.

**Sobre os ~170 ms que sobraram na feira:** pego os outros materiais da feira em `materiaisAquecer` (a lâmpada, as placas com `map` de dois lados, o feixe aditivo). Já sei de cor quais são (`FeiraRua.tsx`, `mats`). A `FeiraBanca` (instâncias) só monta com a feira aberta, então fica de fora por ora. Mando na mesma branch, um commit a mais, pra você provar.
