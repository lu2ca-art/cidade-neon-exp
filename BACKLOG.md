# BACKLOG
(o diretor mantém; fonte das decisões: ~/repos/LU2CA/projetos/cidade-neon/mapa-disco-decisoes.md, "21/10 (2)" a "21/10 (5)". O dashboard vivo lê este arquivo: `bun scripts/empresa/status.mjs` → RELATORIOS/status.json)

## Em andamento
- (nada agora: a noite fechou A1–A5b; o próximo depende das decisões do dono)

## Fila (ordenada por impacto no jogador × esforço)

### JANEIRO · a versão completa no ar na sexta 29/01/2027 (o dono, 24/12)
Decidido em 24/12: **o jogo é aberto, nada trancado**, cada pessoa começa por um lugar e ouve o disco na ordem que quiser; **cada fase se liga a algo real nos conteúdos**; e **tudo fica pronto em janeiro**. Base: RELATORIOS/2026-12-24-diretor.md (o raio-x). Marcos: 08/01 as entregas do dono · 15/01 tudo montado · 22/01 congela e gente de fora joga · 29/01 no ar.
J1. **As regras abertas: sem fila de episódios, sem cadeado, sem música presa** · narrativa · hoje só existem 2 ordens de jogar (simulado). É lógica narrativa: nota pro outro computador.
J2. **Uma tabela só de faixa, pessoa e missão** · narrativa · as três de hoje (pistas, missões, episódios) só concordam em 2 das 9 faixas; é a origem das falas trocadas.
J3. **Cada faixa funciona sozinha: chegada, jogo e show** · narrativa + gameplay · hoje só 2 das 9 têm show na história; no jogo aberto qualquer uma pode ser a primeira.
J4. **Personagens que se mexem** · arte-3d · hoje são poses paradas, sem esqueleto; gerar, animar e pôr no jogo.
J5. **As vozes no jogo** · áudio + narrativa · os amigos gravam; o que faltar, voz gerada.
J6. **A entrada sem a travada de 4 a 16 s** · performance · medir com scripts/desempenho antes e depois.
J7. **A economia com números de verdade** · gameplay · a história paga 1.100 e um show de 22 s nas torres paga de 192 a 720; a loja custa 7.780; os carros não dirigem.
J8. **Os dados do começo** · performance · marcar o túnel, as dunas, o bar, o copo e o show, e o tempo de carga e a fluidez por aparelho.
J9. **O som que vem de um lugar** · áudio · carros, rádios e neons no espaço.
J10. **O celular: instalar na tela inicial e salvar entre aparelhos** · performance + qa · teste em aparelho de verdade.
J11. **Gente de fora jogando em 22/01** · qa · 5 a 10 pessoas no próprio celular; a semana seguinte é só conserto.
J12. **Os pares de vídeo: a experiência real e a mesma no jogo, um por faixa** · diretor · o do Swav é a salada de frutas e a feira; os outros 8 são rascunho no relatório.
Entram junto em janeiro: P1 (o próximo passo no mapa, que no jogo aberto é o guia), A5c, E2, N2, M1 e a inscrição em festivais.
A5c. **O teclado e a bateria com jogo próprio** · gameplay · hoje usam a pista do Guitar Driver com as notas deles; o teclado = a trava-mente (jogo binário de concentração) e a bateria esperam o desenho do dono.
A6. **A missão do beat com o Alohan** · narrativa + gameplay · ele ensina, você faz o beat no B4TIDA, baixa o áudio, e ele te chama pra um show no Guitar Driver. Espera a decisão de quando ela vem.
V1. **As vozes: o piloto** · narrativa + áudio · o plano está em ~/repos/LU2CA/projetos/cidade-neon/plano-vozes.md; o piloto proposto é a D-Bee nas dunas pelo rádio. Espera as decisões do plano.
3c. **A câmera** · performance · ele gosta da de hoje: só otimizar se der pra aproveitar algo da Horizon (ver a mudança antiga staged no checkout principal antes).
4. **As laterais da espiral e os monumentos** · arte-3d · direita = a próxima entrada, esquerda = a seguinte, em degradê; monumento em cima da missão atual, cutscene nas 3 primeiras.
6. **Sons e acabamento** · áudio + arte-3d · rodinhas de gel no patins (no ar, o vento neon); gotas sem o spray de luz; a fala nova da D-Bee.
7. **A Kombi por dentro** · arte-3d · toca-discos, MPC, rádio, painel antigo, objetos atrás, chão de grama, teto de madeira.

E1. **Missão recusada volta, valendo menos** · gameplay + economia · (o dono, 14/11) recusou: ela volta depois das outras ofertas, perdendo 1% da água a cada recusa, até no máximo −10%, e aí estabiliza. Nunca some.
E2. **A oficina: 5 kits de melhorias** · gameplay + economia · (o dono, 14/11) as missões pagam água; a água paga subir pra cidade e o mecânico. O Mubarak oferece 5 kits, cada um com um conjunto de tecnologias novas pra fazer as missões. Precisa do dono: o que tem em cada kit.
E3. **O lado do subúrbio que quer queimar a cidade** · narrativa · (o dono, 14/11) gente do subúrbio que tenta te convencer a NÃO liberar a água, e sim botar fogo na cidade, tomar o subúrbio e manter tudo como é (o lifestyle do subúrbio). Uma escolha moral contra o caminho do Criador.
E4. **Os apps na web em proporção áurea** · ui · (o dono, 14/11: "aterrorizante de ruim") os tamanhos e espaços seguem Fibonacci / razão áurea e se ajustam ao tamanho e formato de qualquer tela.

P1. **O próximo passo e a viagem rápida no mapa novo** · ui · (o dono, 21/12) os dois moravam só no drone, que hoje aparece uma vez numa cena. Voltam no mapa ilustrado novo. Os 2 testes do GPS estão em `test.fixme` esperando isso.
P2. **Aposentar o mapa velho e o mapa novo** · infra · (o dono, 21/12) fica só o mapa do disco. Entra na fila de descarte (TAREFAS.md).
P3. **Revisitar com o dono `/kombi-editor`, `/vitrine`, `/cidade` e `/parque`** · diretor · (o dono, 21/12) o que for útil fica, o resto sai.
N1. **A ligação como guia da missão e o chat como registro** · narrativa · (o dono, 21/12) a ligação passa o que precisa pra entender a história e fazer a missão; o chat guarda isso pra quem não faz na hora. É da narrativa nova (outro computador).
N2. **O parque e o posto de gasolina desativado voltam** · narrativa + arte-3d · (o dono, 21/12) lugares místicos com passagens secretas, ainda sem revelar. Entram junto com a narrativa.

M1. **As missões antigas encaixadas no jogo** · narrativa + gameplay · (o dono, 30/11) a Dança do Drew, a sinuca contra o Mubarak e a vinheta do Xeriff já existem no código (`app/linha/disco/pecas/`), mas nenhuma missão abre. Não apagar: trilhar um caminho pra elas voltarem. Ver MAPA.md, Parte 7, lote 3.

## Aguardando o dono (decisões de gosto/negócio)
- **Ventilar o PRO (ação física): com calor a CPU cai pra 29–39% e as medições da noite ficam lentas e instáveis** · performance (27/12)
- **Missão do Tony: o facho rosa do destino apaga quando se chega? (hoje a tela fica toda rosa enquanto a fala espera)** · ui (27/12, achado do AIR)
- **Até 08/01, pro lançamento de 29/01: as versões cantadas de Swav, Rollercoaster e Ojalá** (hoje 10,9 dos 28 min do disco tocam sem voz no jogo) · áudio (24/12)
- **Até 08/01: os versos da CHUVA** (religa a peça da letra no último show) · narrativa (24/12)
- **Até 08/01: os personagens (referência de cada um) e quem grava cada voz** · arte-3d + áudio (24/12)
- **O jogo aberto: a chegada curta (a D-Bee entrega o holo) e o final só pra quem passou pelas 9 faixas continuam?** · narrativa (24/12)
- **Os pares de vídeo: a experiência real de cada uma das outras 8 faixas** · diretor (24/12)
- **A missão do beat: logo depois da Nectar ou na linha do Alohan (Sabe Ontem?)?** · narrativa
- **As vozes: as 10 decisões do plano** (quem grava a voz de verdade, o piloto, o N3XO fala?, o Núcleo fala?, idades, dizer que é IA, etc.) · narrativa
- **Um dia inteiro só pras falas e o roteiro: marcar o dia** · narrativa
- **O disparador automático da empresa: ligar?** (o dashboard já existe; falta a decisão de permissão) · diretor
- **O holo: as perguntas de gosto** (o widget da missão reabre a cada passo cumprido? o número do anel vira o nº da missão na carreira? no celular o N3XO fica onde está?) · ui
- **O mapa-mini cobre o miolo do anel de missões (só a borda é tocável): de propósito?** · ui
- **As perguntas antigas do plano da noite de 20/10** (o bar na pista da Nectar, a música do show do prólogo, vol.2/CIDADE NEON no untitled, "mais flores, mais água", as 4 peças) · level
- **O widget dinâmico (o notch) no celular abre o menu; na web não tem esse botão: a web deveria ter também, ou o celular não deveria abrir?** · ui (14/11)
- **Os 5 kits da oficina: o nome e as tecnologias de cada um** · gameplay (14/11)
- **As prévias de 44 s das 9 faixas do vol. 1** (hoje só existem cortes de 22 s em public/audio/previews; a cidade toca o instrumental e depois a prévia) · áudio (14/11)
- **Swav: a data de lançamento (13/11) passou, mas não tem a versão cantada nem os links** · áudio (14/11)

## Feito (com prova)
- **A suíte de testes inteira verde na mapa-disco (9cd0a07): 7 testes velhos atualizados pras decisões de 21–23/12, 1 que não vale no mapa só da cratera, 1 instável consertado; nenhuma regra de missão mexida** · qa (LU2CA fila/feito/2026-12-27-0500)
- **A entrada do jogo: do clique ao 3D em ~1,75 s (era ~5,3 s) quando a pessoa lê a tela inicial por 4 s; a cena idêntica** · performance (mapa-disco c39c02f e 3eef697d)
- **O jogo aberto jogado em outra ordem: 6 das 7 missões do meio, sem erro, cidade com trânsito** · qa (LU2CA fila/feito/2026-12-27-0310)
- **A otimização da noite de 27/12 na mapa-disco (9e46e3c): abrir −23% (4,75 → 3,64 MB), 3D ~2 s antes, pior quadro ~550 → ~85 ms, CopenHill sem quicar, imagem igual** · performance (prova: LU2CA fila/feito/2026-12-27-0230; RELATORIOS/2026-12-27-pro-noite.md)
- **O tranco de ~1 s ao chegar na feira: a abertura esquenta o shader desenhando, e a geometria é montada aos poucos (idêntica). M1: 0 quadros > 100 ms em 4 voltas** · performance (mapa-disco f60750a; sondas trancos.mjs e trace.mjs; scripts/feira-igual.ts)
- **5. O holo** (584106b) · ui · no computador, os ícones no alto e o N3XO logo abaixo; pegou a missão: a checklist aparece onde estava a feira e, 5 s depois (ou num toque), vira um ponto de luz que voa pro número do anel; tocar no anel abre a checklist junto ao mapa (prints 390x844 e 1280x800 em RELATORIOS/prints/2026-10-22; fumaça do mapa-disco passando).
- **Bug QA 010: a feira cobria "sair da kombi"** (1689cdd) · gameplay · no celular a feira desce pra baixo do botão; os dois tocáveis em 400x844 e 390x844 (prints antes/depois; fumaça do mapa-disco passando).
- **A5b. Um jogo pra cada instrumento** (9ad113c) · gameplay · antes do show, a escolha; cantar = o afinador (a voz desafina fora do meio); baixo = a corda virtual; guitarra, teclado e bateria = a pista do Guitar Driver (GPU real: as 5 opções, cantar 63 notas, baixo 39, bateria 57).
- **A5. O Guitar Driver 2: as notas** (4217d9f) · gameplay + áudio · as 9 faixas separadas no SSD; public/gd2 com voz, guitarra, baixo, teclado e bateria; bateria 84–100% e voz 100% em cima do ataque real; o maior buraco caiu de 3,3 s pra 1,7 s (RELATORIOS/2026-10-21-gameplay.md).
- **3d. O dashboard vivo da empresa** · diretor · o painel lê este BACKLOG (status.json) e mostra o que precisa do dono, cada área e todos os itens.
- **A2. O show é o Guitar Driver** (4217d9f) · gameplay · o fim da missão abre o Guitar Driver no palco do lugar, 22 s, com a plateia da popularidade (print com GPU real: a balada da Sexta, 30 pessoas, as 4 cores; o show fecha em 22 s).
- **A1. O mapa que ensina** (7ae7929) · ui · a pista disponível pulsa; tocar na oferta da feira acende a pista dela e apaga o resto 50% (print com GPU real).
- **A3. As linhas do drift** (a31248b) · arte-3d · a marca contínua no caminho de cada roda; de patins, os dois pés. A feira foi pra direita no computador (não cobre o holo).
- **A4. Estudo: como o Guitar Hero fazia as notas** (c519648) · gameplay · docs/guitar-driver-estudo.md, com o método do Guitar Driver 2 e as fontes.
- **V0. O plano das vozes** · narrativa · as 14 fichas de voz, os três canais (áudio, ligação, rádio), a direção de arte e cinema, o pipeline no VoiceStudio (o modelo padrão dele é não comercial: trocar).
- **As torres, os lançamentos, os 22 s** (cfd8f57) · level · 102 ordens de jogo simuladas, nunca duas abertas na mesma torre; o FR3Q_ libera pelas lojas; o show em 22 s.
- **O foco no mapa** (4bd2c88) · ui · com uma pista marcada, o resto apaga 50%.
- **3e. A marcação do mapa** (bb545f6) · ui · a rota brilha na cor de cada pista, sem o rosa.
- **3. A física** (a51410b) · gameplay · gravidade 24 → 9,8 m/s²; o propulsor sai a 0,4 m/s (antes 3,4); o muro devolve a Kombi (41 → 43 m/s, antes 41 → 28).
- **2b. A música é o tema da missão** (798a1c7) · áudio · sem missão, só os discos; na linha, a voz uma vez; depois, o instrumental.
- **2. Uma missão = uma música** (e2d813e) · áudio · o destaque ouvir/comprar por 14 s no fim; desempenho igual.
- **1. Missões como feira** (badb52e) · ui · pegar → checklist; 6 s parado → a Kombi vai sozinha; largar → volta pra feira.
- **As prévias do vol.1 com 22 s** (2ddb77f) · áudio · as 9 com 22,000 s.
- **A empresa-ia instalada** (c86f00f) · diretor · agentes, /triagem, BACKLOG, RELATORIOS, as regras no CLAUDE.md.
