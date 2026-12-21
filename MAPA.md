# MAPA da Cidade Neon

Feito em 27/11/2026, na branch `reorganizacao`, **sem mexer em nenhum código**.
Regra da casa: **nada inútil, nada escondido**. Cada arquivo, função, variável global e asset tem uma linha aqui, com uma de três marcas:

- **FICA**: tem função clara e está em uso.
- **VIRA OUTRA COISA**: serve, mas está no lugar errado, repetido ou grande demais. A linha diz como.
- **DESCARTE**: não serve mais. A linha diz por quê e qual é a prova (em geral, "ninguém importa", conferido com busca no repo inteiro, incluindo carregamento dinâmico e testes).

**Nada foi apagado.** O descarte só acontece depois que o dono aprovar a lista da [Parte 7](#7-lista-para-aprovar-o-descarte).

Como ler este arquivo:
- Partes 1 a 6: o resumo, o que o dono pediu.
- Parte 7: a lista de descarte, juntada num lugar só, pra aprovar.
- Parte 8 (anexos A a F): a ficha completa de cada área, com **uma linha por arquivo**, as funções dos arquivos grandes, as variáveis globais, os problemas e a proposta, área por área.

---

## Números gerais

| o quê | quanto |
|---|---|
| arquivos no git | 1.203 |
| arquivos de código do site (`app/`, `components/`, `lib/`, `hooks/`) | ~690 |
| linhas de código desses arquivos | ~95 mil |
| o jogo de verdade (`app/linha`, servido em lu2ca.art/linha) | 361 arquivos, ~80 mil linhas |
| assets em `public/` (tudo isso é baixável no site) | 286 arquivos, 193 MB |
| imagens de render do Blender em `docs/blender` | 40 PNGs, 47 MB |
| candidatos a descarte em assets | ~31,6 MB |
| componentes de interface prontos (shadcn) que ninguém usa | 55 de 56, ~6 mil linhas |

O endereço `/` manda direto pra `/linha` (em `next.config.mjs`). Ou seja: **o jogo é `/linha`**. O resto de `app/` são salas antigas, ferramentas (B4TIDA) e editores.

Aviso: o mapa automático `docs/ARQUITETURA.md` (feito pelo `bun run mapa`) está velho. Ele diz que `Corrida.tsx` tem 4.582 linhas e `page.tsx` 1.250; hoje são 7.650 e 3.259.

---

## 1. A estrutura de pastas

Aqui vai a visão de cima. **A linha de cada arquivo está nos anexos** (Parte 8), na mesma ordem destas pastas.

```
cidade-neon-exp/
├── app/                         as páginas do site. Cada pasta = um endereço (lu2ca.art/<pasta>)
│   ├── layout.tsx, globals.css  a moldura de todas as páginas (provedores, fontes, estilo)
│   ├── page.tsx                 o celular v1 antigo (2.024 linhas). NUNCA aparece: "/" vai pra /linha   → Anexo E
│   ├── linha/                   ★ O JOGO (361 arquivos)
│   │   ├── page.tsx             o "maestro": abre tudo, decide qual tela aparece (3.259 linhas)   → Anexo C
│   │   ├── estrada/             a cidade aberta: a Kombi andando, física, câmera, mapa, HUD, Holo (115)   → Anexo A
│   │   ├── disco/               a história do disco: missões, cenas dos lugares, shows, feira, save da história (134)   → Anexo B
│   │   ├── interior/            as salas 3D por dentro (bar, galeria da Ella, elevador, quarto…)   → Anexo C
│   │   ├── trincheiras/         os túneis: patins, BMX, skate, moto, terror   → Anexo C
│   │   ├── metro/, sinuca/, grafite/   minijogos   → Anexo C
│   │   ├── rede/                terreno e ruas do mapa "novo"   → Anexo C
│   │   └── som.ts, estado.ts, roteiros.ts, chat.tsx, os.tsx…  som, save, falas, celular   → Anexo C
│   ├── batida/                  B4TIDA, o estúdio musical (ferramenta, não é o jogo)   → Anexo D
│   ├── neon-tiles/              GUITAR DRIVER. Também guarda o motor dos shows e a carteira "neon" do jogo   → Anexo D
│   ├── fliperama/, ginasio/, galeria/, parque/, casa-de-shows/, nectar/, spotify/, sintonizador/,
│   │   youtube/, feel-good/, tiktok/, n3xo/, cidade/, vitrine/, museu/, loja-discos/   salas e apps   → Anexo D
│   ├── drive/, drive-v2/, drive-cockpit/   o carro antigo (sem caminho a partir do jogo)   → Anexo D
│   ├── kombi-editor/, cockpit-editor/, pistas-editor/, van-preview/, dev/, teste/   editores e testes   → Anexo D
│   ├── JRJblGyz9mEDxMLP/        painel interno num endereço secreto, sem senha   → Anexo D
│   ├── providers/               GameFunnel e AudioPlayer: o "save" e o player do jogo antigo   → Anexo E
│   └── api/                     4 rotas do servidor   → Anexo E
├── components/                  peças de interface: ui/ (shadcn), DriveCockpit/ (carro antigo + a Kombi), DriveHUD/   → Anexo E
├── lib/                         utilidades: analytics, mesa de som, rádio, layout da Kombi…   → Anexo E
├── hooks/                       ganchos do carro antigo + 2 cópias de arquivos do ui/   → Anexo E
├── styles/                      uma cópia velha do globals.css   → Anexo E
├── public/                      imagens, sons, modelos 3D, vídeos, fontes (193 MB)   → Anexo F
├── docs/                        notas de design, revisões, planos (106)   → Anexo F
├── blender/                     arquivos e scripts do Blender (62)   → Anexo F
├── scripts/                     ferramentas: medir desempenho, gerar mapa, simular física (37)   → Anexo F
├── tests/                       testes automáticos Playwright (33)   → Anexo F
├── tools/, .github/, .claude/, RELATORIOS/   ferramentas, CI, agentes da empresa, relatórios   → Anexo F
└── BACKLOG.md, CLAUDE.md, AGENTS.md, README.md, configs   → Anexo F
```

---

## 2. Os sistemas do jogo e onde cada um mora

| sistema | onde mora hoje | observação |
|---|---|---|
| **Renderização** | 4 jeitos diferentes. React Three Fiber: `estrada/Corrida.tsx` (a cidade), `interior/Interior.tsx` + `interior/salas/*`, `trincheiras/Trincheiras.tsx`, `viagem.tsx`, cenas de `disco/`. three.js puro: `metro/cena.ts`, `neon-tiles/cena.ts`. Canvas 2D: `sinuca/desenho.ts`, `grafite/motor.ts`. HTML/CSS: o celular, o chat, os painéis (`linha.css`, 3.193 linhas). | As peças de motor que todo mundo usa (`Seguro`, `Perto`, `luzes`, `resolucao`, `qualidade`, `Cinema`, `glbUso`, `geo`) moram dentro de `estrada/`, mesmo servindo o jogo inteiro. |
| **Câmera** | Não existe arquivo de câmera. A da cidade está no laço de cada quadro do `Corrida.tsx` (linhas ~6729–7313). Outras: `estrada/Drone.tsx`, `interior/motor.tsx › Camera`, `estrada/Cinema.tsx`, `trincheiras/Trincheiras.tsx › Mundo`, `metro/cena.ts`, `trincheiras/PocoTerror.tsx`. | A feira e o final mandam na câmera por objetos soltos (`CAM_FEIRA` em `disco/feira.ts`, `CAM_ROTEIRO` em `disco/final.ts`) que o `Corrida` lê. |
| **Controles** | Cada um lê o seu. Cidade: `Corrida.tsx` (teclado, toque). Salas: `interior/Interior.tsx`, `interior/comum.tsx › Toque`. Minijogos: `sinuca/Sinuca.tsx`, `metro/Metro.tsx`, `trincheiras/Trincheiras.tsx`, `grafite/motor.ts`, `disco/PingPong`, `disco/Tambor`… Voz: `ligacao.tsx`. | Não há módulo comum de controles. |
| **Física e colisão** | A Kombi: `Corrida.tsx › passo` (linhas 5114–6488, ~1.375 linhas), mais `estrada/pista.ts`, `chao.ts`, `atropelo.ts`, `zonas.ts`, `ruinas.ts`, `casasAnel.ts`. Túneis: `trincheiras/fisica.ts` + `moto.ts`. Sinuca: `sinuca/fisica.ts`. Metrô: `metro/jogo.ts`. | Os dos túneis, sinuca e metrô já são separados da tela e testáveis (`scripts/sim-*.ts`). O da Kombi não. |
| **Áudio e música** | Centro: `app/linha/som.ts` (1.534 linhas, 65 arquivos usam). Por baixo: `lib/mesa.ts` (a mesa de som: 4 canais). Música da história: `disco/trilha.ts`, `disco/musicaContinua.ts`, `disco/radios.ts`, `disco/pecas/sons.ts`. Rádio: `radio.ts`, `programa.ts`. Cópias: `metro/som.ts`, `sinuca/som.ts`, `grafite/spray.ts`, `som-carro.ts`. Shows: `neon-tiles/som.ts`. | Ida e volta: `som.ts ⇄ tons.ts`, `som.ts ⇄ disco/musicaContinua.ts`. O player antigo (`app/providers`) não passa pela mesa, então o "mudo" do jogo não o alcança. |
| **Interface** | O celular: `os.tsx`. O Holo (a tela do jogo por cima da cidade): `estrada/Holo.tsx` (1.121 linhas). HUD da corrida: `Corrida.tsx` (linhas 2922–3655). Mapa: `disco/MapaNovo`, `estrada/Mapa.tsx`, `Drone.tsx`, `Oculos.tsx`, `disco/MapaCartoes.tsx`. Telas: `telas.tsx`, `loja.tsx`, `recursos.tsx`, `Trancado.tsx`. Pedaços soltos dentro de `page.tsx` (painel de missões, avisos). | 5 lugares desenham mapa. |
| **Minigames** | Sinuca (`sinuca/`), metrô (`metro/`), grafite (`grafite/` + `disco/Grafite`), túneis (`trincheiras/`), provas (`provas.tsx`), shows/GUITAR DRIVER (`disco/Show*.tsx` + `neon-tiles/`), ping-pong, basquete, tambor, feira (`disco/`), ginástica (`app/ginasio`), beat (`disco/BatidaMissao`, `estrada/KombeatStudio`). | Quem abre e fecha todos é o `page.tsx`. |
| **Puzzles** | Não é um sistema separado: a ordem dos letreiros (`cena.tsx › Ordem`, `interior/salas/Beco.tsx`), ligar pontos no grafite, as provas, o beco secreto (conta voltas dentro do `Corrida.tsx`). | |
| **Narrativa e diálogos** | Jogo do disco: `disco/historia.ts` (75 arquivos usam), `disco/portas.ts` (as 13 missões), `disco/episodios.ts`, `cenas.ts` + `cena.tsx`, `estrada/atos.ts`, `estrada/manifestos/`, `ganchoCena.ts`. Jogo velho (desligado desde 19/11): `roteiros.ts`, `chat.tsx`, `ligacoes.ts`, `ligacao.tsx`, `missoes.ts`, `tutorial.ts`, `nucleo.tsx`, `chegada.tsx`, `viagem.tsx`. | Muitas falas estão escritas direto no código (`page.tsx`, `Corrida.tsx › FALAS`), longe dos arquivos de roteiro: difícil pro dono achar. |
| **Estados do jogo e troca de cenas** | `page.tsx`: a "tela" tem 11 valores (entrada, chegada, casa, chat, home, app, corrida, final…) e, por cima, **~35 interruptores separados** (cena, show, feira, oficina, trincheiras, elevador, posto, jornal…). A estrada pausa por uma conta que junta 17 condições. Quem troca de cena: `onHistoria` (recebe da estrada "chao:bar", "chao:tuneis", "subiu"…), `abrirCena` e os vários `fim*`. Save: `estado.ts`, `chaveSave.ts`, `disco/historia.ts`. Qual mapa: `estrada/qualMapa.ts`. | Não existe uma resposta única pra "em que cena estou?". É a maior fonte de "mexi aqui e quebrou ali". |

---

## 3. Como os sistemas se ligam e as variáveis globais

### As ligações

```
                 page.tsx  (o maestro: importa ~100 arquivos de disco/, cria ~35 estados de cena)
                    │
   ┌────────────────┼──────────────────┬───────────────────┐
estrada/Corrida   interior/Interior   trincheiras/         disco/Show*, Feira, Oficina…
(cidade, física,  (salas 3D)          (túneis)             (cenas da história)
 câmera, HUD)          │                  │                     │
   │  manda eventos ───┴── onHistoria ────┴─────────────────────┘  pro page.tsx trocar de cena
   │
   ├── lê/escreve objetos soltos (VELO, NAV, DRONE, GUIA, CAM_FEIRA, CAM_ROTEIRO…)
   ├── disco/historia.ts e disco/portas.ts (a história e as missões)
   └── som.ts ── lib/mesa.ts (a mesa de som)
                 ↑
   neon-tiles/ (motor dos shows + carteira "neon") ← disco/Show*, fliperama, ginásio, galeria, parque
```

Ligações tortas (ida e volta, que fazem um arquivo quebrar o outro):
- `som.ts ⇄ tons.ts`; `som.ts ⇄ disco/musicaContinua.ts`.
- O nó grande: `estado.ts ⇄ ligacoes.ts ⇄ missoes.ts ⇄ os.tsx ⇄ recursos.tsx ⇄ roteiros.ts`. Contando os que só pegam "o formato" de outro, são 32 arquivos amarrados. A causa é o formato do save (`Save`) e a chave `jogoVelho()` morarem em arquivos que também têm lógica.
- `disco/portas.ts ⇄ disco/episodios.ts`; `trincheiras/fisica.ts ⇄ moto.ts`; `interior/Interior ⇄ registro` (esse é inofensivo); `neon-tiles/dados ⇄ instrumentos`; `neon-tiles/menus ⇄ page`.
- **O jogo e as salas se importam um ao outro**: `app/linha` usa `ginasio`, `galeria`, `parque`, `fliperama`, `casa-de-shows`, `teste`; e essas salas usam `app/linha`. O jogo depende até da pasta de testes (`teste/atalhos.ts`, usado por 6 arquivos do jogo).
- Páginas usadas como biblioteca: `lib/hub-apps.ts` e `n3xo/page.tsx` importam de `n3xo/privado/[member]/page.tsx`.

### As variáveis globais (o estado que vários arquivos compartilham)

| nome | onde nasce | quem usa | marca |
|---|---|---|---|
| save do jogo (`cn-linha-222…`, via `chaveSave()`) | `estado.ts`, `chaveSave.ts` | o jogo todo | FICA |
| `${chaveSave()}-onde`, `-terror` | `estrada/ondeParou.ts`, túneis | onde a Kombi parou; o terror dos túneis | FICA |
| `cn-linha-cam`, `cn-oculos`, `cn-aneis`, `cn-dica-mapa2b`, `cn-monumentos-cena`, `cn-nectar-leitura`, `cn-gd-neon`, `gd-chart-<faixa>` | estrada, Holo, disco, neon-tiles | preferências e progresso guardados no navegador | FICA |
| `cn-capsula` | `disco/capsula.ts` | grava e **ninguém lê** | DESCARTE |
| `cn-linha-222-antes-do-teste` | `chaveSave.ts` | sobra do jeito antigo do teste | DESCARTE |
| `cidade-neon-funnel-v2` / `-v3`, `cn-completed-missions`, `cn-collected-rewards`, `cidade-neon-grupo-msgs` | `app/providers/GameFunnelProvider.tsx` | o save do jogo antigo; o jogo novo só lê o v3 (`os.tsx › legadoFeito`) | VIRA OUTRA COISA: fica só pras salas antigas |
| `cn-dev-panel-unlocked`, `b4tida-admin` | painel de dev, B4TIDA | destravar ferramentas | FICA |
| `window.__grafite`, `__cnQuebrar`, `__vista`, `__cdVista`, `__cdIr`, `__camLog`, `__ppBot`, `__parqueK`, `__cenasPedidas`, `__bq` | `Corrida.tsx` (linhas ~2711–2774, 3974–4850) e outros | ganchos pros testes automáticos dirigirem o jogo | VIRA OUTRA COISA: juntar num arquivo só de atalhos de teste |
| ~25 objetos exportados que um arquivo escreve e outro lê: `VELO`, `NAV`, `DRONE`, `GUIA`, `CHUVA_MANIFESTO`, `VIDA_JOGADOR`, `OLHAR_ESTUDIO`, `CAM_LINHA9`, `CAM_FEIRA`, `CAM_ROTEIRO`… | `estrada/`, `disco/` | a cidade lê a cada quadro (rápido, mas invisível) | VIRA OUTRA COISA: um arquivo `jogo/sinais.ts` que lista todos |
| 12 variáveis soltas do Holo | `estrada/Holo.tsx` | a interface do Holo | VIRA OUTRA COISA: um `holo/estado.ts` |
| ~11 "mini-estados" feitos à mão (valor + lista de quem escuta) | espalhados em `disco/` | avisam mudanças | VIRA OUTRA COISA: um ajudante só |
| contexto `GameFunnel` e `AudioPlayer` | `app/providers/` + `app/layout.tsx` | envolvem **todas** as páginas, inclusive o jogo, que não usa nenhum dos dois (e mostra uma rodinha de carregando antes de abrir) | VIRA OUTRA COISA: só nas salas antigas |
| a carteira "neon" | `neon-tiles/neon.ts` | 6 salas escrevem no save do jogo | VIRA OUTRA COISA: ir pra `lib/` ou `jogo/` |
| a mesa de som (AudioContext + 4 canais) | `lib/mesa.ts` | todo o som do jogo | FICA |
| analytics (PostHog, Sentry) | `lib/analytics.ts`, provedores | o site todo | FICA |
| troca do `THREE.Object3D.prototype.add` | `estrada/luzes.tsx:104` | muda o three.js pra **todas** as salas | VIRA OUTRA COISA: deixar explícito, num arquivo do motor |
| evento `cn:cena` | `estrada/ganchoCena.ts` | só os testes escutam | FICA (é pra teste); documentar |

A lista completa, área por área, está nos anexos ("Variáveis globais e estado compartilhado").

---

## 4. Os pontos problemáticos

**Arquivos grandes demais**

| arquivo | linhas | o problema |
|---|---|---|
| `app/linha/estrada/Corrida.tsx` | 7.650 | Faz tudo: estado e regras (87 estados, 157 efeitos), HUD, física (`passo`: 1.375 linhas), câmera, música das pistas e gatilhos de missão num laço só de 825 linhas, e ainda monta a cidade. Importa ~70 arquivos. |
| `app/linha/page.tsx` | 3.259 | Um componente de ~2.930 linhas, com 75 estados, 89 efeitos e ~35 interruptores de cena. Mistura save, rádio, relógio, missões dos dois jogos, feira, shows, oficina, túneis e testes. |
| `app/drive/page.tsx` | 2.528 | O carro antigo, sem caminho a partir do jogo. |
| `app/page.tsx` | 2.024 | O celular v1, que nunca aparece. |
| `app/linha/som.ts` | 1.534 | 5 sons diferentes num arquivo; 65 arquivos dependem dele. |
| `components/DriveCockpit/CyberpunkCity.tsx`, `CockpitScene.tsx` | 1.373, 1.215 | Carro antigo. |
| `app/neon-tiles/cena.ts` | 1.150 | O GUITAR DRIVER, que é também o motor dos shows do jogo. |
| `app/linha/estrada/Holo.tsx` | 1.121 | A interface inteira do Holo + 12 variáveis soltas. |
| `app/linha/estrada/mundoDisco.ts` | 1.039 | O mapa do disco + o cálculo de rota. |
| `app/linha/chat.tsx` | 947 | `ChatVelho` sozinho tem ~580 linhas (jogo velho). |
| `app/linha/interior/salas/GaleriaElla.tsx` | 898 | 23 componentes num arquivo. |
| `app/linha/disco/LugaresChao.tsx`, `portas.ts`, `historia.ts` | 691, 528, 518 | 8 lugares juntos; missões + regras + recompensas + instrumentos + músicas juntos; save + mapa + falas juntos. |
| `app/linha/linha.css` | 3.193 | O estilo de tudo num arquivo só. |

**Código repetido**
- O sorteio com semente (o número `16807`, `semente()`, `makeRand`, `seededRandom`) está copiado em uns **30 arquivos**.
- O ajudante de ruído e envelope de som está copiado em `metro/som.ts`, `sinuca/som.ts`, `grafite/spray.ts` e `som-carro.ts`. Os três primeiros começam até com o mesmo comentário.
- `Pessoa` desenhada 3 vezes (`Lugares`, `Cabine`, `Fachadas3D`); `CasaDeserto` 3 vezes; `pinta()` 2; `texPlaca()` 2; `juntar`/`caixa`/`cil` 2 (`LugaresChao`, `FeiraRua`).
- Os materiais das salas: `matsBar` e `matsGaleria` copiam `matsSala`.
- O cálculo de rota existe em 4 lugares (`rota.ts`, `calcularRotaRede`, `calcularRotaDisco`, `nav.ts`), e o mapa na tela em 5.
- Dois metrôs (`estrada/Metro.tsx`, que é do mapa velho, e `Linha9.tsx`); dois parques (`app/parque` e `estrada/Parque.tsx`, desligado); duas pinturas (`galeria/pintar` e a casa da Ella); duas tabelas de BPM das mesmas faixas (uma o dobro da outra); `cidade/radio.ts` repete `linha/radio.ts`.
- Volante, Retrovisor, TocaDiscos, PadsMPC e Câmbio existem em `CockpitScene.tsx` **e** em `Kombi.tsx`.
- `hooks/use-toast.ts` e `hooks/use-mobile.ts` são cópias idênticas das de `components/ui/`; `styles/globals.css` é uma cópia velha de `app/globals.css`.
- `ilha.json` é uma cópia à mão de `trincheiras/mapa.ts`.
- Dois estúdios B4TIDA (v1 e v2), e o v1 ainda liga o motor de áudio a cada visita.

**Funções que fazem várias coisas**
- `Corrida.tsx`: o laço de cada quadro (câmera + música + gatilhos + beco secreto) e `passo` (toda a física).
- `page.tsx › LinhaPage` e `onHistoria` (~135 linhas que decidem o que abre em cada lugar).
- `app/page.tsx › CidadeNeonExperience` (~1.750 linhas, 40 estados).
- `chat.tsx › ChatVelho`, `trincheiras/geo.ts` (malhas + grafite), `Trincheiras.tsx` (HUD + 3D + elevadores + terror).

**Dependências embaralhadas**
- Os ciclos da Parte 3.
- `estrada/` virou o depósito do motor: `Seguro` é usado por 33 arquivos; `manifestos/comum.ts` por ~30 arquivos de `interior/`; `pistas.ts` por ~40 de `disco/`.
- `disco/pecas/sons.ts` virou o sintetizador de efeitos do jogo todo; `disco/Show.tsx` serve de biblioteca pros outros shows.
- O jogo velho (~3.600 linhas) está desligado mas é baixado por todo jogador, e há 24 `!HIST` misturando os dois jogos no `page.tsx`.
- Três mapas vivos (`mundo.ts` velho, `mundoRede.ts` novo, `mundoDisco.ts` disco). Você recusou o "novo" em 18/10, e o disco é o padrão desde 19/11, mas `?mapa=velho` e `?mapa=novo` ainda funcionam.
- O carro antigo (`/drive`, `/drive-v2`) abre `/linha` inteiro dentro do celular dele.

**Outros achados que não são de organização, mas convém saber**
- `app/JRJblGyz9mEDxMLP`: um painel interno de 1.127 linhas num endereço secreto, **sem senha**.
- Os editores (`/kombi-editor`, `/cockpit-editor`, `/pistas-editor`), `/cidade`, `/parque`, `/van-preview` e `/vitrine` estão abertos em lu2ca.art. Só `/teste` se esconde em produção.
- `public/loja-discos/disco-01, -10, -11, -12.mp3` são arquivos MIDI com nome de mp3: tocam silêncio no porta-luvas do `/drive-v2`.
- `museu/satelite-1.jpg` tem 3,8 MB e vai cru como textura.
- `.claude/hooks/session-start.sh` roda `pnpm install`, que o CLAUDE.md proíbe.
- `RELATORIOS/status.json` é de 22/10 e o BACKLOG mudou em 15/11, então o dashboard da empresa está mostrando coisa velha.
- A CI roda só 7 dos 32 testes. `economia.spec.ts` e `trilha.spec.ts` não precisam de placa de vídeo e podiam entrar.
- O ícone "o parque" ainda entra no mapa (`Mapa.tsx:168`, `pontosMapa.ts:105`), mas o parque está desligado.
- Possível bug (lido, não testado): abrir uma música antiga do B4TIDA v1 pela biblioteca manda pra `/batida`, mas o v2 não lê esse pedido.

---

## 5. A proposta de nova organização

Princípio: **uma pasta por cena, um arquivo por sistema**. O `page.tsx` vira só o porteiro que pergunta "qual cena está aberta?" e mostra essa.

```
app/linha/
├── page.tsx                  só o porteiro (meta: < 400 linhas)
├── jogo/                     o "cérebro" que hoje está espalhado
│   ├── cenaAtual.ts          UM estado de cena (substitui os ~35 interruptores) + abrir()/fechar()
│   ├── useSave.ts            carregar/gravar o save          ← sai de page.tsx
│   ├── tipos.ts              o formato do Save, sem lógica   ← sai de estado.ts (desfaz o nó de 32)
│   ├── modo.ts               jogoVelho(), qualMapa            ← sai de roteiros.ts e estrada/qualMapa.ts
│   ├── roteador.ts           "a Kombi chegou em X, abre Y"    ← onHistoria/abrirCena/pegarMissao do page.tsx
│   └── sinais.ts             os objetos compartilhados (VELO, NAV, CAM_*…), listados num lugar só
├── motor/                    peças 3D que todo mundo usa     ← saem de estrada/
│   ├── Seguro, Perto, luzes, resolucao, qualidade, Cinema, glbUso, geo, pecas, MetroModelo
│   ├── sorteio.ts            UMA semente()                   ← substitui ~30 cópias
│   └── materiais.ts          matsSala e cia                  ← tira as cópias das salas
├── som/                      ← som.ts dividido + as cópias juntadas
│   ├── mixagem.ts, efeitos.ts, player.ts, voz.ts, pistaSom.ts, radioAntiga.ts, tom.ts (+ tons.ts)
│   ├── ruido.ts              o ruído/envelope único           ← sai de metro/, sinuca/, grafite/, som-carro
│   ├── vibrar.ts             vib/tremor                       ← sai de som-carro.ts (20 arquivos usam)
│   └── radio/                radio.ts, programa.ts, radios.ts
├── historia/                 ← disco/historia.ts e disco/portas.ts divididos
│   ├── save.ts, missoes.ts (as 13), episodios.ts, recompensas.ts, atos.ts, pistas.ts
│   └── textos/               TODAS as falas num lugar só (as de page.tsx, Corrida › FALAS, disco/*)
├── ui/
│   ├── holo/                 Holo.tsx em pedaços (Radio, Notch, Apps, Ajustes, Clima…) + estado.ts
│   ├── celular/              os.tsx, telas, loja, recursos, Trancado + o CSS dele
│   ├── mapa/                 MapaNovo + pontosMapa (UMA lista de ícones) + nav (UMA rota)
│   └── avisos.ts
├── cenas/                    uma pasta por cena
│   ├── cidade/               ← estrada/: Corrida.tsx só junta as peças (meta: < 800 linhas)
│   │   ├── fisica/           passo (1.375 linhas), pista, chao, atropelo, zonas
│   │   ├── camera/           câmera da cidade, drone
│   │   ├── hud/              HudCorrida.tsx
│   │   ├── desenho/          Torre, Portões, Lugares, Fachadas, Pessoa (uma só), CasaDeserto (uma só)…
│   │   ├── kombi/            Kombi222, Cabine, InteriorKombi, + Kombi.tsx e kombi-layout ← vêm de components/ e lib/
│   │   └── final/            FinalPovo, Floresta, MundoDepois
│   ├── salas/                ← interior/ (Bar, GaleriaElla em pedaços, Elevador, Quarto…)
│   ├── tuneis/               ← trincheiras/ + metro/
│   ├── show/                 ← disco/Show* + o motor dos shows que hoje mora em neon-tiles/
│   ├── feira/, oficina/, casa-deserto/, entrega/, lugar/ (cena.tsx, cenas.ts, filmes)…  ← saem de disco/
│   └── minijogos/            sinuca/, grafite/, pingpong/, basquete/, tambor/, provas/
├── velho/                    o jogo velho inteiro, carregado só com ?mapa=velho (ou arquivado: decisão sua)
└── caderno/                  as ferramentas do dono: Caderno, congelar, replay, parte

app/(antigo)/                 as salas antigas com os provedores GameFunnel e AudioPlayer só pra elas
app/batida/                   fica onde está (é ferramenta, não jogo); o estúdio v1 sai ou vira arquivo
app/teste/                    fica (só desenvolvimento); teste/atalhos.ts vai pra dentro do jogo
lib/neon.ts                   a carteira "neon"                 ← sai de neon-tiles/neon.ts
```

**O que sai de onde, em resumo:**
- De `page.tsx` saem o save, o rádio, os avisos, o roteador, as ~12 telas por cima e as falas.
- De `Corrida.tsx` saem a física, a câmera, a música das pistas, os gatilhos de missão, a montagem da cidade, o HUD e os atalhos de teste.
- De `estrada/` sai o motor comum, o Holo, os dados de música e história, e os mapas velho e novo (se você aprovar).
- De `disco/` sai tudo pras pastas de cena e de história; vira uma pasta de missões.
- De `som.ts` saem 8 arquivos, e as 4 cópias viram um `ruido.ts`.
- De `components/DriveCockpit/` e `lib/` vai a Kombi pro jogo. O resto do carro antigo fica isolado.
- De `app/layout.tsx` saem os provedores antigos, que passam a envolver só as salas antigas.

O detalhe de cada movimento, área por área, está nos anexos ("Proposta de reorganização").

---

## 6. As tarefas pequenas para a reorganização

Regra de todas: uma tarefa = uma branch pequena = um commit que dá pra desfazer. **Prova mínima de toda tarefa:** `bun run typecheck` e `bun run build` sem erro, o teste de fumaça (`bun run test` com os 7 da CI) passando, e `/linha` abrindo com a Kombi andando. Cada tarefa abaixo diz a prova a mais.

1. **Foto de antes.** Rodar typecheck, build, os 32 testes (os de placa de vídeo no Mac) e `scripts/desempenho`; guardar os números em `RELATORIOS/`. *Pronto quando:* existe um relatório com quais testes passam hoje, o tamanho do download de `/linha` e o FPS de referência.
2. **Atualizar o mapa automático.** Rodar `bun run mapa`. *Pronto quando:* `docs/ARQUITETURA.md` mostra `Corrida.tsx` com 7.650 linhas e o ciclo `trincheiras/fisica ⇄ moto`, e só esse arquivo mudou.
3. **Descarte, lote 1: código que ninguém importa** (só os itens que você aprovar: shadcn sem uso, órfãos de `components/` e `lib/`, as cópias em `hooks/` e `styles/`). *Pronto quando:* a prova mínima passa, `bun run mapa` mostra menos órfãos e as dependências que só esses arquivos usavam saem do `package.json` com `bun run deps:check` passando.
4. **Descarte, lote 2: assets sem uso** (os aprovados). *Pronto quando:* a busca pelo nome de cada um não acha nada no código, a prova mínima passa e `public/` fica menor (número no relatório).
5. **Descarte, lote 3: lixo da raiz e funções vazias** (`disco.png`, `disco.cpuprofile`, `disco-links.json`, `untitled-*.png`, `ligarChuva`/`volumeChuva`, `aberta()`, `cn-capsula`…). *Pronto quando:* passa a prova mínima.
6. **Os provedores antigos só nas salas antigas.** *Pronto quando:* `/linha` abre sem a rodinha do GameFunnel; NECTAR, SINT0NIA e FR3Q_ ainda abrem pelo celular; a fumaça passa.
7. **A Kombi mora no jogo** (`Kombi.tsx` + `kombi-layout.ts` → `cenas/cidade/kombi/`). *Pronto quando:* passa a prova mínima e o print da cabine antes/depois sai igual.
8. **Um sorteio só** (`motor/sorteio.ts`). *Pronto quando:* a busca por `16807` acha um arquivo só e os prints da cidade antes/depois saem iguais (mesma semente = mesma cidade).
9. **Um ruído só e o vibrar no lugar certo** (`som/ruido.ts`, `som/vibrar.ts`). *Pronto quando:* não sobra nenhuma cópia do ajudante de ruído; `sinuca`, `metro` e grafite fazem som (testes `trincheiras` e `mesa` passam).
10. **O motor comum sai de `estrada/`** (`Seguro`, `Perto`, `luzes`…). *Pronto quando:* `bun run mapa` mostra que `interior/`, `disco/` e as salas não importam mais nada de `estrada/` pra essas peças; a prova mínima passa.
11. **Desfazer os ciclos pequenos**: `som ⇄ tons`, `som ⇄ musicaContinua`, `portas ⇄ episodios`, `fisica ⇄ moto`, `os ⇄ recursos`. *Pronto quando:* `bun run mapa` não lista mais esses ciclos.
12. **Desfazer o nó grande**: `Save` → `jogo/tipos.ts`, `jogoVelho()` → `jogo/modo.ts`. *Pronto quando:* `bun run mapa` não lista o ciclo `estado ⇄ … ⇄ roteiros`; os testes `recompensas`, `missoes-pessoas` e `portas` passam.
13. **O jogo e as salas param de se importar um ao outro** (`teste/atalhos.ts` → jogo; carteira neon → `lib/neon.ts`; motor dos shows → `cenas/show/`). *Pronto quando:* `bun run mapa` mostra `app/linha` sem usar `app/teste` e as salas sem usar `app/linha`; os testes `show` e `palcos` passam.
14. **Os mapas velho e novo** (só se você aprovar): para `velho/_arquivo` ou fora. *Pronto quando:* `/linha` abre no mapa do disco, `?mapa=velho` mostra um aviso em vez de quebrar e os testes de mapa (`gps`, `rotatoria`) passam.
15. **O jogo velho carregado só quando pedido** (ou arquivado: decisão sua). *Pronto quando:* o download de `/linha` diminui (número do build antes/depois) e `?mapa=velho` ainda abre o chat (se mantido).
16. **`page.tsx`: tirar o save** (`jogo/useSave.ts`). *Pronto quando:* `page.tsx` tem menos linhas, `tests/saveDoJogo.ts` e `recompensas` passam e um save antigo do navegador continua abrindo.
17. **`page.tsx`: tirar o rádio e os avisos.** *Pronto quando:* a rádio toca e troca de faixa (teste `trilha`) e os avisos aparecem.
18. **`page.tsx`: um estado de cena só** (`jogo/cenaAtual.ts`). *Pronto quando:* os ~35 interruptores viram um; os testes `portas`, `show`, `kombi-interior`, `tuneis` e `quebra` passam; `page.tsx` fica abaixo de 1.500 linhas.
19. **`page.tsx`: o roteador e as telas por cima** em `cenas/<nome>/`. *Pronto quando:* `page.tsx` fica abaixo de 400 linhas e todos os 32 testes passam.
20. **`Corrida.tsx`: tirar a física** (`passo` → `cenas/cidade/fisica/`). *Pronto quando:* o FPS do `scripts/desempenho` fica igual (±5%) e os testes `rachas`, `perseguicao` e `rotatoria` passam.
21. **`Corrida.tsx`: tirar a câmera e a música das pistas.** *Pronto quando:* os prints de câmera antes/depois saem iguais e o teste `trilha` passa.
22. **`Corrida.tsx`: tirar o HUD, os gatilhos de missão e a montagem da cidade.** *Pronto quando:* `Corrida.tsx` fica abaixo de 800 linhas, o desempenho fica igual e todos os testes passam.
23. **O Holo em pedaços** (`ui/holo/`). *Pronto quando:* os testes `nexo-notch` e `tutorial-holo` passam e os prints 390x844 e 1280x800 saem iguais.
24. **`disco/` repartido** em `historia/` e `cenas/` (incluindo `historia.ts` e `portas.ts` divididos). *Pronto quando:* não sobra arquivo solto em `disco/`; `bun run mapa` sem ciclo novo; todos os testes passam.
25. **Todas as falas em `historia/textos/`.** *Pronto quando:* a busca por falas conhecidas ("222 FM", D-Bee, o mecânico) acha só arquivos de `historia/textos/`.
26. **Cópias de desenho e materiais** (`Pessoa`, `CasaDeserto`, `matsSala`, `pinta`, `texPlaca`, `juntar`/`caixa`/`cil`). *Pronto quando:* cada um existe uma vez só e os prints dos lugares antes/depois saem iguais.
27. **`linha.css` dividido** por pasta. *Pronto quando:* os prints do celular, do chat e das cenas antes/depois saem iguais.
28. **Foto de depois.** Repetir a tarefa 1. *Pronto quando:* o relatório compara antes e depois (linhas, ciclos, órfãos, download e FPS) e nenhum teste que passava antes passa a falhar.

---

## 7. Lista para aprovar o descarte

Em 9 lotes. Nada foi apagado ainda.

**Decisão do dono (30/11/2026):**
- **Apagar:** lotes 1, 2, 4, 5, 6, 8 (tirar do site) e 9. O lote 7 também, **menos o museu**, que fica.
- **Ficam de fora dos lotes, sem decisão ainda** (eu não apago): `public/museu/satelite-2.jpg` e `satelite-5.jpg` (o museu fica), `lib/audio-analysis.ts` (o gerador antigo de notas do GUITAR DRIVER), `public/loja-discos/manifest.json`, `STATE_AUDIT_REPORT.md`.
- **Não apagar o lote 3:** essas missões passam a ser **VIRA OUTRA COISA**. A ideia é trilhar um caminho pra encaixar elas no jogo.

| # | lote | o que é | o jogador nota? |
|---|---|---|---|
| 1 | **Peças de interface nunca usadas** | 55 peças prontas que vieram instaladas e ninguém usa (~6 mil linhas) | não |
| 2 | **Lixo solto e cópias** | prints na raiz, arquivos vazios, cópias idênticas, funções vazias, 2 desenhos de exemplo | não |
| 3 | **Sobras de missões antigas** (FICAM: vão ser encaixadas no jogo) | Dança do Drew, sinuca contra o Mubarak, vinheta do Xeriff, tutorial de recompensa desligado, os mapas em cartões antigos, o modelo antigo de missões. Nenhuma missão abre | não |
| 4 | **B4TIDA v1** | as telas antigas do estúdio (bateria, baixo, guitarra, piano, pad, voz, mixagem). O estúdio que abre hoje é o v2 | não |
| 5 | **O carro antigo** | `/drive`, `/drive-v2`, `/drive-cockpit`, os editores do cockpit e das pistas, a tela hacker (~5 mil linhas). Nada do jogo leva até eles. A Kombi do jogo **não** está aqui (ela fica) | só quem tiver o link direto |
| 6 | **O celular v1 e o que só ele abria** | a página inicial antiga, `/ligacao`, `/radio`, `/tiktok/final`, `/confirmacao`, os 2 sons de ligação | só quem tiver o link direto |
| 7 | **Salas escondidas** | FEEL.GOOD, sala branca (o museu **fica**, decisão de 30/11). Escondidas desde outubro | só quem tiver o link direto |
| 8 | **4 programas antigos da Rádio 222** | `programa-06, 07, 08, 13.mp3` (29 MB). Nenhum código toca. Se você quer guardar o áudio, eu tiro do site e você guarda fora | não |
| 9 | **A van e testes velhos** | `/van-preview` + o modelo da van, 2 pastas de testes antigos que nada roda | não |

<details>
<summary>Ver a lista completa, item por item (só se quiser conferir)</summary>

### A. app/linha/estrada
- `Corrida.tsx` › `aberta` (596) — sempre devolve `true` (resto de regra antiga). **DESCARTE**.

### B. app/linha/disco
- `TutorialHolo.tsx` (51) — sobrou só o `RecompensaHolo`, que está desligado (`CONFIG_TUTORIAL.recompensa = false`, nunca aparece). **DESCARTE**: tutorial antigo, trocado pela trilha de pedras (tirar também o import na page)
- `pecas/Danca.tsx` (102) — Drew (antigo): dançar no ritmo. **DESCARTE**: nenhuma missão em portas.ts abre "danca" (só Peca.tsx registra); o cena.tsx tem a sua própria Danca
- `pecas/SinucaMissao.tsx` (34) — Mubarak (antigo): sinuca contra ele. **DESCARTE**: nenhuma missão abre "sinuca" (portas.ts: "a sinuca saiu daqui"); a sinuca vive no SinucaBar
- `pecas/Vinheta.tsx` (105) — Xeriff (antigo): gravar a vinheta. **DESCARTE**: nenhuma missão abre "vinheta" (o Xeriff virou ping pong)
- `missoes.ts` (153) — o modelo antigo das "4 peças" e dos golpes. **DESCARTE**: ninguém importa (o próprio arquivo diz "SUBSTITUÍDO por portas.ts"; os `./missoes` do repo apontam pra `app/linha/missoes.ts`, outro arquivo)

- `MapaCartoes.tsx` › `VistaCidade`, `VistaSuburbio`, `VistaTuneis`, `Icone`, `Voce`, `lupa` — as vistas de mapa antigas — DESCARTE (o botão só mostra "feira"; o mapa agora é o MapaNovo)
- localStorage `cn-capsula` — `capsula.ts` — page grava; **ninguém lê** — DESCARTE

### C. app/linha (o resto)
- `som.ts` › `ligarChuva()` e `volumeChuva()` — funções vazias ("ficam como no-op pra quem ainda chama"); `volumeChuva` ninguém chama, `ligarChuva` só `page.tsx` (linha 2016). **DESCARTE**.
- `som.ts` › `ligarChuva`, `volumeChuva` — vazias. **DESCARTE**.
- `cn-linha-222-antes-do-teste` — sobra do jeito antigo do teste; `chaveSave.ts › desfazerJeitoAntigo` arruma e apaga. **DESCARTE** (depois que ninguém mais tiver esse save velho).

### D. as outras salas de app/
- `app/batida/bateria/page.tsx` (132) — tela antiga (v1) da bateria. **DESCARTE**: o estúdio v2 é a entrada desde 13/10 ("as telas por instrumento da v1 continuam nas rotas antigas", page.tsx); nenhuma tela do repo leva a `/batida/bateria` (a busca por "/batida/" só acha `/batida/biblioteca` e a pasta de sons).
- `app/batida/baixo/page.tsx` (167) — tela antiga do baixo. **DESCARTE**: mesma prova (ninguém leva até ela).
- `app/batida/guitarra/page.tsx` (18) — tela antiga da guitarra. **DESCARTE**: mesma prova.
- `app/batida/guitarra/pro/page.tsx` (17) — guitarra "pro" antiga. **DESCARTE**: só a própria v1 leva até ela (ModeToggle).
- `app/batida/piano/page.tsx` (19) — tela antiga do synth. **DESCARTE**: mesma prova.
- `app/batida/piano/pro/page.tsx` (17) — synth "pro" antigo. **DESCARTE**: mesma prova.
- `app/batida/pad/page.tsx` (19) — tela antiga do pad. **DESCARTE**: mesma prova.
- `app/batida/pad/pro/page.tsx` (17) — pad "pro" antigo. **DESCARTE**: mesma prova.
- `app/batida/voz/page.tsx` (333) — gravação de voz antiga (MediaRecorder). **DESCARTE**: substituída por `estudio/voz.ts`; nenhuma tela leva até ela.
- `app/batida/mixagem/page.tsx` (125) — mixagem e exportar da v1. **DESCARTE**: substituída por `estudio/exportar.ts`; nenhuma tela leva até ela.
- `app/batida/components/AddTrackBar.tsx` (40) — botão "adicionar faixa" da v1. **DESCARTE**: só as telas v1 usam.
- `app/batida/components/AutoplayPicker.tsx` (35) — escolha de padrão automático da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/BarLengthPicker.tsx` (36) — escolha de compassos da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/BarPager.tsx` (42) — paginação de compassos da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ChordInstrumentPage.tsx` (242) — a tela-modelo dos instrumentos de acorde da v1. **DESCARTE**: só guitarra/piano/pad v1 usam.
- `app/batida/components/ChordPalette.tsx` (42) — paleta de acordes v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ChordStepStrip.tsx` (67) — trilho de acordes v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ChordTray.tsx` (92) — bandeja de acordes v1 (pro). **DESCARTE**: só a v1 usa.
- `app/batida/components/GuitarFretboard.tsx` (311) — o braço da guitarra desenhado (v1). **DESCARTE**: só a v1 usa (dá pra reaproveitar o desenho se um dia o estúdio quiser braço).
- `app/batida/components/InstrumentHeader.tsx` (48) — cabeçalho das telas v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/InstrumentIcon.tsx` (81) — ícones de instrumento. **DESCARTE**: nenhum arquivo importa.
- `app/batida/components/ModeToggle.tsx` (52) — troca "tocar/pro" da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/PianoKeyboard.tsx` (180) — teclado v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ProChordPage.tsx` (239) — tela-modelo "pro" da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/StepGrid.tsx` (74) — grade de passos v1. **DESCARTE**: só bateria/baixo v1 usam.
- `app/batida/components/TimbrePicker.tsx` (46) — escolha de timbre v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/VoicingStepGrid.tsx` (83) — grade de voicing v1. **DESCARTE**: só a v1 usa.
- `app/batida/lib/engine.ts` (221) — motor de som da v1. **DESCARTE** junto com a v1 (só o CurrentSongContext usa).
- `app/batida/lib/format.ts` (12) — nome do timbre pra mostrar. **DESCARTE**: só `mixagem` (v1) usa.
- `app/batida/lib/patterns.ts` (53) — padrões automáticos v1. **DESCARTE**: só componentes v1 usam.
- `app/batida/lib/useNoteTray.ts` (53) — bandeja de notas v1. **DESCARTE**: só componentes v1 usam.
- `app/museu/page.tsx` (254) — museu 3D "quem inspira" (pinturas e recortes). Escondido desde 06/10. **FICA** (decisão do dono, 30/11).
- `app/feel-good/page.tsx` (314) — FEEL.GOOD, ligar música a palavra (b-side), usa o funil antigo. Escondido; o outro link é o `app/page.tsx` morto. **DESCARTE** (a confirmar com o dono).
- `app/final/sala-branca/page.tsx` (190) — a sala branca do fim (link do álbum). Escondida; o outro link é `tiktok/final` (também morto). **DESCARTE** (a confirmar): o fim do jogo novo é `linha/disco/FinalTela.tsx`.
- `app/drive/page.tsx` (2.528) — o carro antigo: estrada em canvas, painel, rádio por frequência, missões, mapa, e o celular num iframe que aponta pra `/?screen=home`. **DESCARTE**: só `app/page.tsx` (morto), `app/hacker` (morto) e `app/dev/mobile-preview` levam até ele; e o iframe dele hoje carrega o `/linha` inteiro dentro do carro (porque `/` virou `/linha`).
- `app/drive-v2/page.tsx` (967) — a Kombi com física Rapier e cidade Cyberpunk. **DESCARTE**: nenhum link no repo (só aparece como texto em `os.tsx`, pra fechar a janela). Obs.: a skill `drive-v2-tracks` ainda fala dele.
- `app/drive-cockpit/page.tsx` (90) — demo do cockpit com toca-discos. **DESCARTE**: nenhum link.
- `app/hacker/page.tsx` (359) — a tela "hacker" com chuva de letras que leva pro `/drive`. **DESCARTE**: só `app/page.tsx` (morto) leva até ela.
- `app/ligacao/page.tsx` (362) — tela de ligação. **DESCARTE**: nenhum arquivo aponta pra `/ligacao`.
- `app/radio/page.tsx` (320) — rádio antiga com estações. **DESCARTE**: nenhum arquivo aponta pra `/radio`; o jogo tem `linha/radio.ts`.
- `app/tiktok/final/page.tsx` (382) — feed "final" que leva à sala branca. **DESCARTE**: só `app/page.tsx` (morto) leva até ele.
- `app/confirmacao/3-desbloqueio/page.tsx` (20) — só manda pro `/neon-tiles`. **DESCARTE**: só `app/page.tsx` (morto) e `components/ConfirmationOverlay.tsx` (que ninguém importa) apontam; as irmãs `1-arquetipos` e `2-colunas` nem existem.
- `app/cockpit-editor/page.tsx` (519) — editor de blocos do cockpit que gera `lib/cockpit-layout.ts`. **DESCARTE**: esse layout só é lido por `app/drive`, `app/drive-cockpit` e `components/DriveCockpit/CockpitScene` (que só esses dois usam).
- `app/pistas-editor/page.tsx` (529) — editor das 3 pistas em spline; guarda em `pistas-editor-v1`, lido por `hooks/useEditedCircuits` → `CyberpunkCity` → só o `/drive-v2`. Diz exportar pra `lib/road-circuits.ts`, que ninguém importa. **DESCARTE** junto com o drive-v2.
- `app/drive/page.tsx` (2.528) — **DESCARTE inteiro**
- `app/drive-v2/page.tsx` (967) — **DESCARTE inteiro**
- `app/pistas-editor/page.tsx` (529) — **DESCARTE**: `PistasEditorPage` (116–529) faz tudo; `circuitFromNormalized`.
- `app/cockpit-editor/page.tsx` (519) — **DESCARTE**: `CockpitEditorPage` (219–519), `CubeMesh`, `ObjectCard`.
- `app/tiktok/final/page.tsx` (382) — **DESCARTE**: `TikTokFinalPage` (51–382).
- `app/ligacao/page.tsx` (362) — **DESCARTE**: `LigacaoPage` (um componente só).
- `app/hacker/page.tsx` (359) — **DESCARTE**: `MatrixPerspective` (a chuva de letras), `HackerPage`.
- `app/batida/voz/page.tsx` (333) — **DESCARTE**: `VozPage` (30–324), `FxSlider`.
- `app/radio/page.tsx` (320) — **DESCARTE**: `RadioPage` (um componente só).
- `app/batida/components/GuitarFretboard.tsx` (311) — **DESCARTE** com a v1: `GuitarFretboard`, `computeBarreShape`.
- `b4tida-active-slot` — `batida/lib/CurrentSongContext.tsx`: slot aberto da v1. **DESCARTE** com a v1.
- `cockpit-editor-objects-v1` (cockpit-editor) **DESCARTE**; `kombi-editor-objects-v1` (kombi-editor) **FICA**; `pistas-editor-v1` (pistas-editor **e** `hooks/useEditedCircuits.ts`, que muda as pistas do drive-v2) **DESCARTE**.
- ouvintes de mensagem em `drive/page.tsx`, `drive-v2/page.tsx` (AudioBridge do celular antigo) **DESCARTE**; em `sintonizador/page.tsx` (estado do rádio do carro antigo) **VIRA OUTRA COISA**.

### E. components, lib, hooks, provedores, raiz de app/
- `app/page.tsx` (2024 linhas) — o celular da v1 (ligação, hacker, Spotify, grupo do WhatsApp, NECTAR, home de apps, painel dev). **DESCARTE**: `/` sempre redireciona pra `/linha` (`next.config.mjs`), então esta página nunca renderiza. Os iframes de `/drive` (linha 1840) e `/drive-v2` (linha 901) que apontam pra `/?screen=home` também caem na /linha.
- `components/ConfirmationOverlay.tsx` (129 linhas) — um aviso por cima da tela sobre as confirmações do funil. **DESCARTE**: 0 importadores (só o próprio arquivo cita o nome).
- `components/theme-provider.tsx` (11 linhas) — o tema claro/escuro do shadcn (next-themes). **DESCARTE**: 0 importadores, e o jogo é sempre escuro (`bg-black` na moldura).
- `components/DriveCockpit/SportsCar.tsx` (203 linhas) — um carro esportivo synthwave feito de caixinhas. **DESCARTE**: 0 importadores.
- `components/DriveCockpit/VoxelCity.tsx` (232 linhas) — uma cidade de blocos com o pack Monogon. **DESCARTE**: 0 importadores (ele é que importa `CyberpunkCity`, ninguém importa ele).
- `components/ui/accordion.tsx` (66 linhas) — lista que abre e fecha. **DESCARTE**: 0 importadores.
- `components/ui/alert-dialog.tsx` (157 linhas) — janela de "tem certeza?". **DESCARTE**: 0 importadores.
- `components/ui/alert.tsx` (66 linhas) — caixa de aviso. **DESCARTE**: 0 importadores.
- `components/ui/aspect-ratio.tsx` (11 linhas) — caixa de proporção fixa. **DESCARTE**: 0 importadores.
- `components/ui/avatar.tsx` (53 linhas) — foto redonda de perfil. **DESCARTE**: 0 importadores.
- `components/ui/badge.tsx` (46 linhas) — etiqueta pequena. **DESCARTE**: 0 importadores.
- `components/ui/breadcrumb.tsx` (109 linhas) — trilha "início > pasta > página". **DESCARTE**: 0 importadores.
- `components/ui/button-group.tsx` (83 linhas) — grupo de botões. **DESCARTE**: 0 importadores.
- `components/ui/calendar.tsx` (213 linhas) — calendário (react-day-picker). **DESCARTE**: 0 importadores.
- `components/ui/card.tsx` (92 linhas) — cartão. **DESCARTE**: 0 importadores.
- `components/ui/carousel.tsx` (241 linhas) — carrossel (embla). **DESCARTE**: 0 importadores.
- `components/ui/checkbox.tsx` (32 linhas) — caixinha de marcar. **DESCARTE**: 0 importadores.
- `components/ui/collapsible.tsx` (33 linhas) — bloco que recolhe. **DESCARTE**: 0 importadores.
- `components/ui/command.tsx` (184 linhas) — paleta de comandos (cmdk). **DESCARTE**: 0 importadores.
- `components/ui/context-menu.tsx` (252 linhas) — menu do botão direito. **DESCARTE**: 0 importadores.
- `components/ui/dialog.tsx` (143 linhas) — janela por cima. **DESCARTE**: só o `command.tsx` (também sem uso) importa.
- `components/ui/drawer.tsx` (135 linhas) — gaveta que sobe (vaul). **DESCARTE**: 0 importadores.
- `components/ui/dropdown-menu.tsx` (257 linhas) — menu suspenso. **DESCARTE**: 0 importadores.
- `components/ui/empty.tsx` (104 linhas) — tela de "vazio". **DESCARTE**: 0 importadores.
- `components/ui/field.tsx` (244 linhas) — campo de formulário. **DESCARTE**: 0 importadores.
- `components/ui/form.tsx` (167 linhas) — formulário (react-hook-form). **DESCARTE**: 0 importadores.
- `components/ui/hover-card.tsx` (44 linhas) — cartão ao passar o mouse. **DESCARTE**: 0 importadores.
- `components/ui/input-group.tsx` (169 linhas) — campo com ícone ou botão. **DESCARTE**: 0 importadores.
- `components/ui/input-otp.tsx` (77 linhas) — campo de código de 6 dígitos. **DESCARTE**: 0 importadores.
- `components/ui/input.tsx` (21 linhas) — campo de texto. **DESCARTE**: só `input-group` e `sidebar` (sem uso) importam.
- `components/ui/item.tsx` (193 linhas) — linha de lista. **DESCARTE**: 0 importadores.
- `components/ui/kbd.tsx` (28 linhas) — desenho de tecla. **DESCARTE**: 0 importadores.
- `components/ui/label.tsx` (24 linhas) — rótulo de campo. **DESCARTE**: só `field` e `form` (sem uso) importam.
- `components/ui/menubar.tsx` (276 linhas) — barra de menus. **DESCARTE**: 0 importadores.
- `components/ui/navigation-menu.tsx` (166 linhas) — menu de navegação. **DESCARTE**: 0 importadores.
- `components/ui/pagination.tsx` (127 linhas) — paginação. **DESCARTE**: 0 importadores.
- `components/ui/popover.tsx` (48 linhas) — balãozinho. **DESCARTE**: 0 importadores.
- `components/ui/progress.tsx` (31 linhas) — barra de progresso. **DESCARTE**: 0 importadores.
- `components/ui/radio-group.tsx` (45 linhas) — escolha única. **DESCARTE**: 0 importadores.
- `components/ui/resizable.tsx` (56 linhas) — painéis de tamanho ajustável. **DESCARTE**: 0 importadores.
- `components/ui/scroll-area.tsx` (58 linhas) — área com rolagem. **DESCARTE**: 0 importadores.
- `components/ui/select.tsx` (185 linhas) — caixa de seleção. **DESCARTE**: 0 importadores.
- `components/ui/separator.tsx` (28 linhas) — linha divisória. **DESCARTE**: só peças sem uso (`button-group`, `field`, `item`, `sidebar`) importam.
- `components/ui/sheet.tsx` (139 linhas) — painel lateral. **DESCARTE**: só `sidebar` (sem uso) importa.
- `components/ui/sidebar.tsx` (725 linhas) — barra lateral completa. **DESCARTE**: 0 importadores.
- `components/ui/skeleton.tsx` (13 linhas) — "esqueleto" de carregamento. **DESCARTE**: só `sidebar` (sem uso) importa.
- `components/ui/slider.tsx` (63 linhas) — controle deslizante. **DESCARTE**: 0 importadores.
- `components/ui/sonner.tsx` (25 linhas) — avisos flutuantes (sonner). **DESCARTE**: 0 importadores.
- `components/ui/spinner.tsx` (16 linhas) — rodinha de carregando. **DESCARTE**: 0 importadores.
- `components/ui/switch.tsx` (31 linhas) — chave liga/desliga. **DESCARTE**: 0 importadores.
- `components/ui/table.tsx` (116 linhas) — tabela. **DESCARTE**: 0 importadores.
- `components/ui/tabs.tsx` (66 linhas) — abas. **DESCARTE**: 0 importadores.
- `components/ui/textarea.tsx` (18 linhas) — caixa de texto grande. **DESCARTE**: só `input-group` (sem uso) importa.
- `components/ui/toast.tsx` (129 linhas) — aviso flutuante (Radix). **DESCARTE**: só `toaster` e os dois `use-toast` (sem uso) importam.
- `components/ui/toaster.tsx` (35 linhas) — onde os avisos aparecem. **DESCARTE**: 0 importadores.
- `components/ui/toggle-group.tsx` (73 linhas) — grupo de botões liga/desliga. **DESCARTE**: 0 importadores.
- `components/ui/toggle.tsx` (47 linhas) — botão liga/desliga. **DESCARTE**: só `toggle-group` (sem uso) importa.
- `components/ui/tooltip.tsx` (61 linhas) — dica ao passar o mouse. **DESCARTE**: só `sidebar` (sem uso) importa.
- `components/ui/use-mobile.tsx` (19 linhas) — "é celular?". **DESCARTE**: 0 importadores, e é cópia idêntica de `hooks/use-mobile.ts` (`diff` sem diferença).
- `components/ui/use-toast.ts` (191 linhas) — controle dos avisos. **DESCARTE**: 0 importadores, e é cópia idêntica de `hooks/use-toast.ts`.
- `lib/audio-analysis.ts` (188 linhas) — lia a música e criava as notas do GUITAR DRIVER sozinho. **DESCARTE**: 0 importadores (`analyzeAudioForTiles` não é chamado em lugar nenhum).
- `lib/road-circuits.ts` (80 linhas) — as 3 pistas (magenta, ciano, amarela) em pontos. **DESCARTE**: 0 importadores. Só aparece como texto num comentário do `/pistas-editor`. A `CyberpunkCity` tem as pistas dela por dentro.
- `hooks/use-mobile.ts` (19 linhas) — "é celular?" do shadcn. **DESCARTE**: só `components/ui/sidebar` (sem uso) importa.
- `hooks/use-toast.ts` (191 linhas) — controle dos avisos do shadcn. **DESCARTE**: só `components/ui/toaster` (sem uso) importa.
- `styles/globals.css` (125 linhas) — uma cópia antiga do começo do `app/globals.css` (só as cores do shadcn). **DESCARTE**: ninguém importa. O `components.json` aponta pro `app/globals.css`, e a busca por `styles/globals` não acha nada.
- `classifyExternalDestination` / `withUtm` — classificam e marcam links externos (Spotify, untitled…) com UTM. Só existem aqui. **DESCARTE** (se algum dia precisar, o lugar é `lib/analytics.ts`).
- `HACKER_LINES`, `TRACKS`, `participants`, `NECTAR_QUESTIONS`, `NECTAR_RESULTS` — os textos e dados da v1. **DESCARTE**
- `MatrixRain` — a chuva de letras da cena do hacker. **DESCARTE**
- `HackerLine` — uma linha de texto "embaralhando" na cena do hacker. **DESCARTE**
- `CidadeNeonWrapper` (export default) — só envolve a experiência num `Suspense`. **DESCARTE**
- `CidadeNeonExperience` — **faz coisa demais**: um único componente de cerca de 1.750 linhas com 40 `useState` e 25 `useEffect`. Controla 10 "fases" (start, incoming-call, active-call, hacker, spotify, phone-home, whatsapp-group, post-confirm-group, nectar-splash, nectar-login), a ligação com áudio, o chat do grupo (`addBotMessages`, `handleGroupSend`), as missões (`getMissions`, `getCompletedConfirmations`, `handleMissionClick`), os ícones (`getIconSvg` e `renderAppIcon`, cópia do `components/AppIcon.tsx`), o deslizar da tela (`handleSwipeStart/End`) e a senha do painel dev (`submitDevPassword`). Também guarda as chaves `cn-completed-missions`, `cn-collected-rewards` e `cn-dev-panel-unlocked`. **DESCARTE**
- `computeAllRoadPoints` (export) — devolve todos os pontos das pistas. Só a `VoxelCity` (sem uso) chama. **DESCARTE** junto com a VoxelCity.

### F. assets, raiz, docs, blender, scripts, testes
- `STATE_AUDIT_REPORT.md` (4 KB) — auditoria de 30/03/2026 do estado da home antiga (`app/page.tsx`), que hoje nunca abre. **DESCARTE**: fala de uma página aposentada
- `disco.png` (2,8 MB) — print solto que entrou por engano no commit "T57" (28/10); nenhum código nem teste cita. **DESCARTE**
- `disco.cpuprofile` (41 bytes) — perfil de CPU vazio (`{"nodes":[],...}`), sobra de uma medição (o `scripts/desempenho/medir.mjs` grava arquivos assim em outra pasta); entrou no mesmo commit "T57". **DESCARTE**
- `disco-links.json` (113 KB) — despejo de depuração dos shaders (programas de desenho) de uma medição; mesmo commit "T57"; nenhum código cita. **DESCARTE**
- `untitled-list.png` (450 KB) e `untitled-now.png` (343 KB) — prints da página da Untitled de 26/06 (commit do player de onda); nenhum código cita. **DESCARTE** (ou **VIRA OUTRA COISA**: ir pra pasta de referências fora do repo)
- `.vscode/settings.json` — vazio (`{}`). **DESCARTE** (não faz nada)
- `styles/globals.css` — CSS que veio do v0; nada cita (o usado é `app/globals.css`, que o `components.json` aponta). **DESCARTE**
- `public/audio/dbee-call.mp3` (488 KB) — som de ligação da home antiga; só `app/page.tsx` cita, e essa página (a home antiga) nunca abre: o `next.config.mjs` manda `/` pra `/linha`. **DESCARTE**: junto com a home antiga (`app/page.tsx`), que ninguém mais vê
- `public/audio/phone-disconnect.mp3` (500 KB) — som de ligação da home antiga; só `app/page.tsx` cita, e essa página (a home antiga) nunca abre: o `next.config.mjs` manda `/` pra `/linha`. **DESCARTE**: junto com a home antiga (`app/page.tsx`), que ninguém mais vê
- `public/loja-discos/manifest.json` (4 KB) — lista dos discos da loja antiga com tamanhos; nenhum código cita (a mesma lista mora em `lib/inventory-items.ts`). **DESCARTE**: nenhum código cita
- `public/models/van.glb` (368 KB) — a van, só usada pela página `/van-preview`, que nenhum lugar do jogo abre. **DESCARTE**: junto com a `/van-preview` (ninguém chega nela)
- `public/museu/satelite-2.jpg` (772 KB) — foto de satélite do museu; o `app/museu/page.tsx` só usa os satélites 1, 3 e 4. **DESCARTE**: nenhum código cita
- `public/museu/satelite-5.jpg` (528 KB) — foto de satélite do museu; o `app/museu/page.tsx` só usa os satélites 1, 3 e 4. **DESCARTE**: nenhum código cita
- `public/placeholder-logo.svg` (4 KB) — desenho de exemplo que veio com o v0. **DESCARTE**: nenhum código cita
- `public/placeholder.svg` (4 KB) — desenho de exemplo que veio com o v0. **DESCARTE**: nenhum código cita
- `public/radio-222/programa-06.mp3` (8.7 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito
- `public/radio-222/programa-07.mp3` (6.2 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito
- `public/radio-222/programa-08.mp3` (7.1 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito
- `public/radio-222/programa-13.mp3` (7.1 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito
- `docs/linha-222/testes/bar2.mjs`, `beco.mjs`, `carona.mjs`, `chegada.mjs`, `ep2.mjs`, `ep3.mjs`, `fase1.mjs`, `loja.mjs`, `missoes.mjs`, `orcamento-uma.mjs`, `orcamento.mjs`, `passa.mjs`, `plataformas.mjs`, `sala.mjs`, `tutorial.mjs`, `tutorial2.mjs` (4–8 KB cada) — testes de ponta a ponta da Linha 222 de outubro (bar, beco, carona, chegada, episódios 2 e 3, fase 1, loja, missões, orçamento por sala, plataformas, tutorial). **DESCARTE** (ou `docs/arquivo/` se quiser o histórico)
- `van_orcamento.mjs` — dieta da van (só a `/van-preview` usa a van). **DESCARTE** junto com a `/van-preview`
- `scripts/linha-testes/LEIA-ME.md`, `carro.mjs`, `direcao.mjs`, `fluxo.mjs`, `garfo.mjs`, `grupo.mjs`, `nucleo.mjs`, `radio.mjs`, `sobre.mjs` (30/09–02/10) — testes de navegador da primeira Linha 222 (chegada, quiz, estações, bifurcação), contra porta 3222. Nada os roda; o fluxo que testam (quiz, estações) não é mais o jogo. **DESCARTE** (ou arquivo)


</details>

---

## 8. Anexos: a ficha completa de cada área

### Anexo A: app/linha/estrada (a cidade aberta)



Resumo: esta pasta é **o mundo aberto inteiro** (dirigir a Kombi pelas pistas, o deserto, o subúrbio, o mapa, o GPS, o holo, as ruas-manifesto). Tudo gira em volta de `Corrida.tsx` (7.650 linhas, 26% da pasta). O jogo ainda carrega **três mapas**: o disco (o de verdade, padrão desde 19/11), o "velho" (`?mapa=velho`) e o "novo" (`?mapa=novo`, que o dono chamou de "a pior versão até hoje" em 18/10). Muita coisa aqui só existe por causa desses dois mapas antigos.

Conferência de "quem importa": feita com `git grep` no repo todo (app, tests, scripts, inclusive `import()` dinâmico e `.json`/`.css`). **Nenhum arquivo da pasta está totalmente sem uso** — mas alguns só servem a mapas antigos, a uma vitrine de teste ou estão desligados.

#### Arquivos

##### Centro do jogo
- `estrada/Corrida.tsx` (7650 linhas) — o jogo de dirigir inteiro: estado, HUD, física, câmera, som das pistas, gatilhos de missão, a cena 3D. Usado por `page.tsx`. **VIRA OUTRA COISA**: quebrar em ~8 arquivos (ver Proposta).
- `estrada/Seguro.tsx` (38) — "rede de segurança": se um pedaço da cena quebra, só ele some. Usado por 33 arquivos de várias pastas. **VIRA OUTRA COISA**: mover pra uma pasta comum do motor (não é da estrada).
- `estrada/Perto.tsx` (145) — só monta o que está perto da câmera (economia). Usado por disco, trincheiras e estrada. **VIRA OUTRA COISA**: pasta comum do motor.
- `estrada/estatico.tsx` (112) — congela objetos que não se mexem (economia). **FICA** (motor comum no futuro).
- `estrada/luzes.tsx` (234) — gerencia as luzes da cidade (poucas luzes reais vão pra perto da câmera). Também usado por disco/Campo e disco/Rachas. **VIRA OUTRA COISA**: motor comum; atenção: altera `THREE.Object3D.prototype.add` (linha 104) pra todo o three.js.
- `estrada/resolucao.tsx` (89) — resolução dinâmica (baixa a nitidez quando o aparelho engasga). Usado por disco, trincheiras. **VIRA OUTRA COISA**: motor comum.
- `estrada/qualidade.ts` (72) — nível gráfico (alto/médio/leve), guardado no aparelho. **VIRA OUTRA COISA**: motor comum (usado por disco/Inicio, trincheiras).
- `estrada/MedirAparelho.tsx` (31) — mede o aparelho nos primeiros segundos e escolhe a qualidade. **FICA** (junto de qualidade.ts).
- `estrada/Cinema.tsx` (97) — a "lente" do jogo: bloom, grão, vinheta. Usado também por interior e trincheiras. **VIRA OUTRA COISA**: motor comum (pós-processamento).
- `estrada/velo.ts` (15) — intensidade do "hyperlapse" (efeito de velocidade) dividida entre física, câmera e lente. **FICA**.
- `estrada/glbUso.ts` (28) — segura/solta modelos .glb temporários da memória. **Ninguém na estrada usa**; só disco/EntregaCena, interior/Elevador, trincheiras/PocoTerror. **VIRA OUTRA COISA**: mover pra pasta comum.

##### Os três mapas (o mundo e as ruas)
- `estrada/pista.ts` (170) — a matemática de uma via (curva pré-calculada onde o carro anda). Base de tudo. **FICA**.
- `estrada/mundo.ts` (523) — o mapa "velho" (circuitos das rádios) + os tipos `Mundo`/`Via` que os três mapas usam. **VIRA OUTRA COISA**: tirar os tipos pra um `tipos.ts`; o mapa velho vai pro arquivo morto.
- `estrada/mundoDisco.ts` (1039) — **o mapa de verdade**: o disco com as pistas saindo da torre. **FICA** (dividir: traçado / alturas / rota).
- `estrada/mundoRede.ts` (270) — o mapa "novo" (`?mapa=novo`), recusado pelo dono em 18/10. **VIRA OUTRA COISA**: arquivo morto (só roda com `?mapa=novo`).
- `estrada/qualMapa.ts` (24) — decide qual dos três mapas a aba usa (padrão: disco). **FICA** enquanto existirem os 3; some junto com eles.
- `estrada/polvo-desenho.json` (1 linha, 4 KB) — o desenho das pistas do disco feito no editor. Usado por mundoDisco. **FICA**.
- `estrada/vinil.json` (1 linha, 67 KB) — o traçado do mapa ilustrado (torres, faixas). Usado por mundoDisco. **FICA**.
- `estrada/pistas.ts` (93) — cada pista = uma faixa do Vol.1 (BPM, duração, cor). Usado por ~40 arquivos. **VIRA OUTRA COISA**: é dado da música, não da estrada → pasta de dados.
- `estrada/distritos.ts` (76) — os bairros e suas cores (gases nobres). **FICA**.
- `estrada/pistaQuadras.ts` (425) — corta asfalto, postes e pilares em quadras (só desenha o que está perto). **FICA**.
- `estrada/geo.ts` (184) — texturas e fitas de asfalto geradas no código. Usado também por interior, trincheiras, casa-de-shows. **FICA** (motor comum no futuro).
- `estrada/chao.ts` (374) — o chão do disco: dunas, lixo, bocas dos túneis (desenho + física usam a mesma altura). **FICA**.
- `estrada/areia.ts` (159) — material de areia com ondulação de vento. **FICA**.
- `estrada/raioCidade.ts` (48) — até onde vai a cidade (borda do deserto). **FICA**.
- `estrada/anel.ts` (57) — as linhas coloridas no chão da rotatória que guiam pra cada entrada. **FICA**.
- `estrada/ilha.ts` (98) — contas do cone/túneis por baixo da ilha flutuante. **FICA**.
- `estrada/ilha.json` (1 linha, 5 KB) — cópia da rede de túneis (trincheiras/mapa.ts). **VIRA OUTRA COISA**: é cópia; gerar a partir de trincheiras/mapa.ts por script, senão as duas divergem.
- `estrada/DesenhoIlha.tsx` (50) — desenha o cone e os túneis por fora da ilha. **FICA**.
- `estrada/casasAnel.ts` (77) — onde ficam as ~1300 casinhas na beira da cratera. **FICA**.
- `estrada/DesenhoCasasAnel.tsx` (36) — desenha essas casinhas (uma malha só). **FICA**.
- `estrada/Torre.tsx` (91) — as torres do disco (central e das pontas). **FICA**.
- `estrada/Portoes.tsx` (139) — os portais de neon nas entradas das pistas. **FICA**.

##### Rota, GPS e mapas na tela
- `estrada/rota.ts` (82) — caminho mais curto entre dois pontos (escolhe a conta certa pra cada um dos 3 mapas). **VIRA OUTRA COISA**: juntar com nav.ts.
- `estrada/nav.ts` (266) — o GPS "tipo Waze": rota, manobras, "recalculando". **FICA** (absorver rota.ts).
- `estrada/alvoMissao.ts` (104) — fonte única de onde fica a missão (mapa, feixe e gatilho). **FICA**.
- `estrada/pontosMapa.ts` (124) — o que o mapa mostra (fonte única dos ícones). **FICA**, mas `Mapa.tsx` › `blipsDo` ainda faz a mesma coisa em paralelo.
- `estrada/Gps.tsx` (222) — a barrinha de GPS em cima da tela + "próximo passo" + viagens rápidas. **FICA**.
- `estrada/gps.css` (51) — estilo do GPS. **FICA**.
- `estrada/RotaPista.tsx` (172) — a faixa luminosa no asfalto mostrando o caminho. **FICA**.
- `estrada/FeixeGuia.tsx` (50) — a coluna de luz alta no lugar da missão. **FICA**.
- `estrada/Mapa.tsx` (580) — minimapa redondo + mapa grande 2D. **VIRA OUTRA COISA**: no disco o mapa grande já é o drone/disco/MapaNovo; parte do arquivo (carta, flores, parque) só serve aos mapas antigos.
- `estrada/carta.ts` (101) — pinta o mapa ilustrado em canvas, só no mapa "novo". **VIRA OUTRA COISA**: arquivo morto junto com mundoRede.
- `estrada/Drone.tsx` (638) — o drone: o mapa em tela cheia é a própria cidade vista de cima, ao vivo. **FICA** (separar câmera do desenho dos ícones).
- `estrada/Oculos.tsx` (170) — `OculosMapa`: o mapa que acende no ar com os óculos. **VIRA OUTRA COISA**: `OculosHud` (linhas 30–91) ninguém usa (o Holo substituiu) → apagar essa parte.

##### Holo (a interface)
- `estrada/Holo.tsx` (1121) — o "celular" do jogo: rádio, notch, mensagens, tutorial, dicas, ícones, clima, ajuda, ajustes. Usado por page.tsx e disco. **VIRA OUTRA COISA**: não é da estrada; virar pasta `hud/holo/` com um arquivo por peça.

##### A Kombi e os veículos
- `estrada/Kombi222.tsx` (328) — a Kombi desenhada no código; hoje serve de reserva e de "só efeitos" (luzes) por cima da escaneada. **FICA**.
- `estrada/KombiHerbal.tsx` (103) — a Kombi escaneada (modelo de verdade). Usado também por app/cidade e interior/Posto. **FICA**.
- `estrada/Cabine.tsx` (168) — a Kombi por dentro, em primeira pessoa (junta as 4 peças abaixo). **FICA**.
- `estrada/InteriorKombi.tsx` (446) — painel, volante, velocímetro feitos no código. **FICA** (mas parte dele é sobreposta pelo InteriorModelado; conferir o que ainda aparece).
- `estrada/InteriorModelado.tsx` (85) — o interior modelado no Blender. **FICA**.
- `estrada/EstudioKombi.tsx` (319) — o fundo da Kombi como estúdio (sofá, ripas, mesa). **FICA**.
- `estrada/InstrumentosKombi.tsx` (123) — a prateleira de instrumentos dentro da Kombi (tocáveis). **FICA**.
- `estrada/KombeatStudio.tsx` (135) — o modo "Kombeat": câmera vai pra dentro, escolher disco / fazer beat / tocar. **FICA**.
- `estrada/Patins.tsx` (107) — o personagem de patins quando a gasolina acaba. **FICA**.
- `estrada/pecas.ts` (52) — material único das peças do Blender (moto, patins, skate). Usado por trincheiras/Pilotos e disco/pecas. **VIRA OUTRA COISA**: pasta comum de veículos.
- `estrada/carros.ts` (90) — os carros da cidade (perfil extrudado). Usado também por disco/Rachas, Veiculos, economia. **FICA**.
- `estrada/atropelo.ts` (68) — regra única de atropelar (carros e robôs voam). **FICA**.
- `estrada/zonas.ts` (75) — com que veículo dá pra andar em cada zona. **FICA**.
- `estrada/ondeParou.ts` (64) — guarda onde a Kombi parou pra voltar no mesmo lugar. **FICA**.

##### O que tem na cidade
- `estrada/Lugares.tsx` (512) — fachadas dos lugares de missão, PIN, quem espera na porta, o beco, a casa do deserto. **FICA** (tem cópias de `Pessoa` e `CasaDeserto`, ver Problemas).
- `estrada/Fachadas.tsx` (58) — prévias leves dos lugares que são páginas (paginas.ts). **FICA**.
- `estrada/Fachadas3D.tsx` (411) — arquitetura própria de cada lugar (ginásio, bar, brechó…). **Só a vitrine de teste `app/vitrine/fachadas` usa; o jogo não.** **VIRA OUTRA COISA**: ou entra no jogo no lugar das caixas de Lugares/Fachadas, ou vai pra pasta da vitrine.
- `estrada/Bombas.tsx` (138) — os postos de rua (modelo do Blender). **FICA**.
- `estrada/postos.ts` (21) — onde ficam os postos. **FICA**.
- `estrada/Monumentos.tsx` (183) — o monumento da missão ativa (um só por vez). **FICA**.
- `estrada/Outdoors.tsx` (91) — outdoors surrealistas com a frase da missão. **Só aparece no mapa "novo"** (Corrida.tsx:4709). **VIRA OUTRA COISA**: arquivo morto junto com mundoRede.
- `estrada/OutdoorsNucleo.tsx` (37) — as placas da corporação Núcleo nas fachadas. **FICA**.
- `estrada/outdoorsDados.ts` (195) — dados, atlas e shader dessas placas. **FICA**.
- `estrada/outdoorsArte.ts` (436) — pinta a arte de cada propaganda do Núcleo. **FICA**.
- `estrada/Metro.tsx` (264) — o monotrilho antigo. **Só roda no mapa "velho"** (Corrida.tsx:7408, `!relevoNovo`); mas disco/metro.ts e disco/MetroTuneis importam peças dele. **VIRA OUTRA COISA**: separar o que o disco usa; o resto vai pro arquivo morto.
- `estrada/MetroModelo.tsx` (80) — o trem modelado no Blender. Usado por Linha9, interior/Vagao, trincheiras. **FICA**.
- `estrada/Linha9.tsx` (218) — a Linha 9 de verdade (o metrô do disco), por fora e a viagem por dentro. **FICA**.
- `estrada/trilho9.ts` (202) — o traçado e as contas da Linha 9. **FICA**.
- `estrada/Parque.tsx` (331) — o parque com montanha-russa. **Desligado** (`PARQUE_CONF.ligado: false`, linha 48, desde 09/11). **VIRA OUTRA COISA**: arquivo morto; manter só a posição (PARQUE) se o espaço continuar reservado.
- `estrada/ParqueModelo.tsx` (115) — o modelo do parque. Só o Parque usa. **VIRA OUTRA COISA**: arquivo morto junto com o Parque.
- `estrada/Suburbio.tsx` (55) — o subúrbio Xenom (modelo de 101 prédios). **FICA**.
- `estrada/RuinasSuburbio.tsx` (74) — as ruínas do subúrbio postas no chão. **FICA**.
- `estrada/ruinas.ts` (62) — onde ficam as ruínas + colisão. **FICA**.
- `estrada/ruinasDados.ts` (265) — gerado pelo Blender (não editar). **FICA**.
- `estrada/RuinasLuz.tsx` (382) — as ruínas acendendo de noite (janelas, letreiros, fogo). **FICA**.
- `estrada/luzesRuinas.ts` (132) — onde cada luz das ruínas vai. **FICA**.
- `estrada/VidaSuburbio.tsx` (359) — a gente andando nas ruínas (desenho). **FICA**.
- `estrada/vidaNasRuas.ts` (404) — a lógica de quem anda, para, dança. **FICA**.
- `estrada/VidaMiuda.tsx` (236) — gatos, cachorros, varal, fumaça. **FICA**.
- `estrada/Flores.tsx` (76) — os canteiros da Ella (regar). **FICA**.
- `estrada/canteiros.ts` (64) — dados dos canteiros. **FICA**.
- `estrada/floresGeo.ts` (123) — o desenho de cada espécie de flor. **FICA**.
- `estrada/FloresAsfalto.tsx` (75) — flores nas rachaduras do asfalto. **Só no mapa "novo"** (Corrida.tsx:7414). **VIRA OUTRA COISA**: arquivo morto ou trazer pro disco (decisão do dono).
- `estrada/floresDaRua.ts` (40) — dados dessas flores. **VIRA OUTRA COISA**: idem FloresAsfalto.
- `estrada/Gotas.tsx` (106) — gotas de chuva "na tela" da pessoa. **FICA** (nome confunde com as gotas que se pegam; renomear `GotasNaTela`).
- `estrada/GotasDeserto.tsx` (100) — as gotas-joia pra pegar no deserto. **FICA**.
- `estrada/joia.ts` (84) — o desenho da gota-joia. **FICA**.
- `estrada/Respirar.tsx` (69) — minigame de respirar pra fugir do Núcleo. **FICA**.

##### Final da história
- `estrada/FinalPovo.tsx` (475) — o final (a revolta): câmera roteirizada, plateia, água. **FICA**.
- `estrada/FinalMultidao.tsx` (62) — a multidão do final (carrega sob demanda). **FICA**.
- `estrada/Floresta.tsx` (271) — o deserto vira floresta depois do final. **FICA**.
- `estrada/MundoDepois.tsx` (342) — a cidade depois do final (plantas nos prédios, cabines nas torres). **FICA**.
- `estrada/atos.ts` (55) — os três atos: quais pistas acendem. **VIRA OUTRA COISA**: é regra de história → pasta da história (disco/episodios).
- `estrada/ganchoCena.ts` (51) — pedido de cena (cutscene) provisório. Usado por cenas.ts, filmes.ts, CenaFilme. **VIRA OUTRA COISA**: pasta de narrativa; o evento "cn:cena" que ele dispara ninguém escuta no app (só testes).
- `estrada/creditos.ts` (4) — créditos dos modelos de terceiros (tela de créditos). **VIRA OUTRA COISA**: pasta de dados/telas.

##### Ruas-manifesto (cada rua vira a música dela)
- `estrada/manifestos/Manifestos.tsx` (139) — monta o manifesto da rua onde a Kombi está. **FICA**.
- `estrada/manifestos/registro.ts` (39) — lista: qual rua tem qual manifesto. **FICA**.
- `estrada/manifestos/tipos.ts` (87) — os tipos do manifesto. **VIRA OUTRA COISA**: também é importado pela batida (studio), grafite e trincheiras — os tipos compartilhados (ex. do tempo da música) devem sair pra pasta comum.
- `estrada/manifestos/comum.ts` (121) — peças comuns (tempo da faixa, névoa, sorteio). Usado por ~30 arquivos de interior/disco/parque. **VIRA OUTRA COISA**: só uma parte é de manifesto; o resto é utilitário comum.
- `estrada/manifestos/ceu.ts` (23) — a rua pode pedir outra hora pro céu. **FICA**.
- `estrada/manifestos/Chuva.tsx` (356) — Chuva (Ella). **FICA**.
- `estrada/manifestos/CopoAmericano.tsx` (262) — Copo Americano (Mubarak). **FICA**.
- `estrada/manifestos/DopaminA.tsx` (280) — DopaminA (o vício). **FICA**.
- `estrada/manifestos/Nectar.tsx` (436) — Nectar (letra e flores). **FICA** (carro-chefe do próximo drop).
- `estrada/manifestos/Ojala.tsx` (340) — Ojalá (D-Bee). **FICA**.
- `estrada/manifestos/Rollercoaster.tsx` (348) — Rollercoaster (Nizzy). **FICA**.
- `estrada/manifestos/SabeOntem.tsx` (273) — Sabe Ontem? (o tempo). **FICA**.
- `estrada/manifestos/Sexta.tsx` (279) — Sexta-Feira (Drew). **FICA**.
- `estrada/manifestos/Swav.tsx` (347) — Swav (Tony Gordo). **FICA**.

#### Funções principais

##### `Corrida.tsx` (7650 linhas) — 4 blocos gigantes
- `Corrida.tsx` › `Corrida` (linhas 611–3655, ~3000 linhas) — o "cérebro" do jogo: 87 `useState`, 124 `useEffect`, regras de missão, rádio, história, teclado/toque, atalhos de teste, e (2922–3655) todo o HUD em HTML. **VIRA OUTRA COISA — faz coisas demais** (estado + regras + interface + som).
- `Corrida.tsx` › `CenaBase`/`Cena` (3901–7597, ~3700 linhas) — a cena 3D. Dentro dela:
  - 3901–5113: monta a cidade inteira (asfalto, prédios, postes, chuva, colisores) em `useMemo`s. **VIRA OUTRA COISA** → `montarCidade.ts`.
  - `passo` (5114–6488, ~1375 linhas) — a física: aceleração, drift, voo, pulo, colisão, patins, moto, túneis. **VIRA OUTRA COISA** → `fisica.ts`.
  - o `useFrame` (6489–7313, ~825 linhas) — por quadro: gatilho de missão, posto, beco, música de cada pista, zona do som, **e** a câmera inteira. **VIRA OUTRA COISA** → `camera.ts` + `somDasPistas.ts` + `gatilhos.ts`.
  - JSX da cena (7315–7597): ~50 componentes montados. **FICA**.
- `Corrida.tsx` › `guardado` / `soltar` / `useMesmo` (3670–3710) — cache dos objetos 3D entre visitas. **VIRA OUTRA COISA** → motor comum.
- `Corrida.tsx` › `mundo` (3723) — escolhe qual dos 3 mapas montar. **FICA** (simplifica quando sobrar só o disco).
- `Corrida.tsx` › `retomarJogo` / `novoJogo` (3815, 3832) — onde a Kombi nasce. **FICA** → `nascer.ts`.
- `Corrida.tsx` › `grudar` (502), `amortece` (562), `soltarFaiscas` (7612) — física/efeitos soltos. **VIRA OUTRA COISA** → `fisica.ts`.
- `Corrida.tsx` › `Caminhante` (3789), `ItemGirando` (7628), `SetaElev` (7644) — pecinhas 3D. **FICA** (arquivo próprio).
- `Corrida.tsx` › `aberta` (596) — sempre devolve `true` (resto de regra antiga). **DESCARTE**.

##### `Holo.tsx` (1121)
- `HoloSom`, `avisarRadio`, `SalvarRadio` — a rádio no holo. FICA (→ `holo/Radio.tsx`).
- `notch`, `useNotch`, `MsgNoNotch`, `pedraNoNotch`, `pedraNaTela` — as mensagens no "notch". FICA (→ `holo/Notch.tsx`).
- `nexoTutorial`, `useNexoTutorial`, `useDica`, `DicaNoNotch` — tutorial e dicas. FICA (→ `holo/Tutorial.tsx`).
- `HoloLetreiro`, `HoloIcones`, `HoloFeira`, `HoloClima`, `HoloAnel`, `HoloApps` (+ `MiniMpc/MiniTrilha/MiniFone/MiniAcesso/MiniIris/MiniFreq/MiniStream`), `HoloDestaque`, `HoloAjuda`, `AjudaControles`, `HoloAjustes`, `HoloIlha` — cada um uma peça da tela. FICA, cada um no seu arquivo.

##### `mundoDisco.ts` (1039)
- `montarMundoDisco` (531–975, ~445 linhas) — monta o disco inteiro: traçado, alturas, torres, espiral, colisões. **VIRA OUTRA COISA** (longo demais; dividir traçado / alturas / torres).
- `tracado`, `reamostrar`, `lapidar`, `gota`, `alturas`, `curvaSuave`, `espacarNoCirculo`, `crescer` — a geometria das pistas. FICA.
- `calcularRotaDisco` (983) — rota no disco. VIRA OUTRA COISA → junto do nav.ts.
- `chegadaNaTorre`, `espalharNaPista`, `naAnel/naTorre/naTorreDaPonta` — FICA.

##### `Drone.tsx` (638)
- `HoloDrone` (361–569) — o mapa-drone: ícones, rota, barra. FICA (mistura desenho de ícones + rota + interface).
- `cameraDrone`, `ligarDrone/mostrarDrone/arrastarDrone/zoomDrone/centrarDrone` — a câmera do drone. FICA (→ `camera/drone.ts`).
- `acender`, `acenderVias`, `texIcone`, `escreverRota`, `escreverReta`, `atualizarBarra` — FICA.

##### `Mapa.tsx` (580)
- `Mapa` (192–580) — minimapa + mapa grande 2D + toque pra marcar destino. VIRA OUTRA COISA (parte só serve mapas antigos).
- `blipsDo` (159) — lista dos ícones. **VIRA OUTRA COISA**: duplica `pontosMapa.ts`; o Drone ainda usa este.
- `uDaMissao`, `noMundo` — usados pelo Drone. VIRA OUTRA COISA → `pontosMapa.ts`.

##### `mundo.ts` (523)
- `montarMundo` e `montarCircuito/montarSaida/montarDescida/montarDeserto` — o mapa velho. VIRA OUTRA COISA (arquivo morto).
- `posicao`, `territorio`, `distritoDe`, `saidaEm`, `rumo`, tipos `Mundo/Via/Faixa` — usados pelos 3 mapas. FICA (→ `mundo/tipos.ts`).

##### `Lugares.tsx` (512)
- `Lugares`, `LugaresGlb`, `LugaresCorpo`, `Fachada`, `Pin`, `Vaga`, `Beco`, `poseLugar`, `matsCidade` — FICA.
- `Pessoa` (61), `CasaDeserto` (277) — **VIRA OUTRA COISA**: há cópias com o mesmo nome em Cabine.tsx:72, Fachadas3D.tsx:44/358 e disco/CasaDeserto.tsx.

##### `FinalPovo.tsx` (475)
- `FinalPovo`, `montarCena`, `FinalVivo` (183–355: câmera roteirizada + plateia + som), `NucleoFrito`, `Agua` — FICA (FinalVivo mistura câmera e cena).

##### `InteriorKombi.tsx` (446)
- `InteriorKombi`, `texturaPainel`, `texturaVelocimetro`, `margarida`, `criaPoe`, `lata` — FICA. `pinta` (53) é cópia de `EstudioKombi.tsx:26`.

##### `manifestos/Nectar.tsx` (436)
- `Nectar`, `palavrasDaLetra`, `atlasDas` — FICA.

##### `outdoorsArte.ts` (436)
- `bloco`, `quebra`, `pilha`, `retan`, `arred`, `disco`, `estouro`, `raios`, `listras`, `seta`, `divisa`, `coracao` + o array `ANUNCIOS` — FICA.

##### `pistaQuadras.ts` (425)
- `montarGeoPista`, `EmQuadras`, `GradeXZ`, `fitaEmQuadras`, `copiarFita`, `postesDoMundo`, `pilaresDoMundo`, `cortarPelaNevoa`, `tingirApagadas`, `quadraDo` — FICA.

##### `Fachadas3D.tsx` (411)
- `Fachada3D` + `Ginasio`, `Bar`, `Brecho`, `Oficina`, `Balada`, `CasaDeShows`, `Galeria`, `Fliperama`, `Posto`, `Estacao`, `Predinho`, `Casinha`, `CasaElla`, `CasaDeserto` — VIRA OUTRA COISA (fora do jogo; só a vitrine).

##### `vidaNasRuas.ts` (404)
- `criarAndantes`, `andar`, `posicionar`, `abrirCaminho`, `recuar`, `criarParados`, `trocarTurno`, `ruasDoSuburbio`, `naCalcada`, `semente` — FICA (`semente` é cópia, ver Problemas).

##### `RuinasLuz.tsx` (382)
- `RuinasLuz`, `janelasAcesas`, `atlasLetreiros`, `materialLetreiros`, `materialBrilhos` — FICA.

##### `chao.ts` (374)
- `chaoEm`, `alturaExata`, `beiraDaIlha`, `zonaLixo`, `geoChao`, `geoBoca`, `naBoca`, `passouGabarito`, `lixoNoChao`, `quadraLocal` — FICA. `hash/ruido/fbm` (20–28) repetem o que existe em `rede/terreno.ts`.

##### Outros acima de ~300 linhas
- `VidaSuburbio.tsx` › `VidaSuburbio`, `geoPessoa`, `materialPessoa` — FICA.
- `manifestos/Chuva.tsx` › `Chuva`, `geoFlor` — FICA.
- `manifestos/Rollercoaster.tsx` › `Rollercoaster`, `malhaRC` — FICA.
- `manifestos/Swav.tsx` › `Swav` — FICA. `manifestos/Ojala.tsx` › `Ojala` — FICA.
- `MundoDepois.tsx` › `MundoDepois`, `useMundoDepois`, `Plantas`, `PlantasQuadra`, `Cabines`, `instanciar`, `geoDe` — FICA.
- `Parque.tsx` › `Parque`, `Trilhos`, `RodaGigante`, `Estacao`, `Gente`, `novoPasseio`, `areaDoParque` — VIRA OUTRA COISA (desligado).
- `Kombi222.tsx` › `Kombi222`, `Cupula`, `Roda`, `texPlaca` — FICA (`texPlaca` tem gêmea em disco/CorridaDeRua.tsx:105).
- `EstudioKombi.tsx` › `EstudioKombi`, `concha`, `texturaFios`, `texturaTom`, `texturaDAW`, `uvNoEspaco` — FICA.

#### Variáveis globais e estado compartilhado

##### Guardado no aparelho (localStorage / sessionStorage)
- `cn-oculos` — Corrida.tsx:1327/1434 — holo ligado/desligado. FICA.
- `cn-aneis`, `cn-dica-mapa2b`, `cn-linha-cam` — Corrida.tsx — viagens rápidas, dica do mapa, câmera da Linha 9. FICA (juntar num lugar só de preferências).
- `cn-monumentos-cena` — Monumentos.tsx:50 — cenas de monumento já vistas. FICA.
- `cn-flores-asfalto` — floresDaRua.ts:12 — flores do asfalto regadas (só mapa novo). VIRA OUTRA COISA (some com o mapa novo).
- `<save>-onde` — ondeParou.ts:26 — onde a Kombi parou. FICA.
- `cn-qualidade` — qualidade.ts:13 — nível gráfico medido. FICA.
- `cn-mapa` (sessionStorage) — qualMapa.ts — qual dos 3 mapas a aba usa. VIRA OUTRA COISA (some quando sobrar só o disco).

##### Eventos
- `"cn:cena"` — ganchoCena.ts:50 dispara; **ninguém escuta no app** (só tests/galeria-ella e tests/rotatoria). VIRA OUTRA COISA (ligar ao sistema de cenas ou tirar).

##### `window.__*` (ganchos de teste)
- `__vel, __irPara, __via, __irAte, __marcarVia, __marcar, __irRetorno, __voarSobre, __tom, __hora, __procurado, __pular, __estacoes, __marcos, __sinal, __estado, __irFlor` — Corrida.tsx:916, 2714–2774 — atalhos de teste (fora da produção). FICA (→ arquivo `atalhosTeste.ts`).
- `__cena, __gl, __cam, __jogo, __M, __travas, __olhar, __colisores, __bater` — Corrida.tsx:3980–4850 — usados pelos scripts de desempenho e Playwright (`?medir`). FICA (mesmo arquivo).
- `__vista`, `__camLog` — Corrida.tsx:7014–7021 — câmera fixa e log de câmera pra testes. FICA.
- `__drone` (Drone.tsx:521), `__nav` (Gps.tsx:113), `__rotaPista` (RotaPista.tsx:98), `__metro` (Metro.tsx:143), `__qualidade` (MedirAparelho.tsx:27), `__luzReg` (luzes.tsx:196), `__parqueK` (Parque.tsx:261), `__semCarta` (Mapa.tsx:238), `__holo` (Holo.tsx:1120, só com `?teste-holo`), `__cenasPedidas` (ganchoCena.ts:49) — ganchos de teste. FICA.
- `THREE.Object3D.prototype.add` trocado + marca `__avisaNovo` — luzes.tsx:101–108 — muda o three.js inteiro, pra todas as salas. VIRA OUTRA COISA (isolar/documentar; é um "remendo global").

##### Objetos do módulo que várias partes mexem (estado escondido)
- `MUNDO`, `TEX_BASE`, `GUARDADOS`, `RETOMAR`, `avisoGabarito` — Corrida.tsx:3656–3741, 525 — o mapa montado e o cache 3D, vivos entre visitas. FICA (→ `cache.ts`).
- `VELO` — velo.ts — escrito pela física, lido por câmera e Cinema. FICA.
- `DRONE`, `ACESO`, `ACENDE` — Drone.tsx — estado do drone, mexido por Corrida, Mapa e page. FICA.
- `NAV` — nav.ts — a rota atual; escrita pelo Gps, lida por Corrida, Mapa, RotaPista, disco/DbeeSugere. FICA.
- `GUIA` — alvoMissao.ts:73 — a dica da missão escrita pela Corrida, lida pelo HUD. FICA.
- `QUALIDADE`, `DPR`, `TROCA`, `POS` — qualidade.ts / resolucao.tsx / luzes.tsx — nível e resolução do momento. FICA.
- `CEU_MANIFESTO`, `CHUVA_MANIFESTO`, `CAMERA_RUA` — manifestos/ceu.ts, comum.ts — o manifesto escreve, a Corrida lê. FICA.
- `VIDA_JOGADOR`, `VIDA_POVO` — VidaSuburbio.tsx:167/199 — Corrida escreve a posição; a vida do subúrbio lê. FICA.
- `OLHAR_ESTUDIO` (KombeatStudio.tsx:20), `CAM_LINHA9` (Linha9.tsx:24), `FLORESTA_FRENTE` (Floresta.tsx:36), `AREIA_VERDE` (areia.ts:55), `U` (RuinasLuz.tsx:19), `PERTO_EXTRA` (Perto.tsx:36), `PARQUE_CONF` (Parque.tsx:48) — "recados" entre arquivos por objeto compartilhado. FICA, mas ver Problemas (muitos fios invisíveis).
- Holo.tsx: `avisoN`, `notchN`, `notchUltima`, `PEDRA_NOTCH`, `PEDRA_TELA`, `notchMontado`, `notchPassando`, `NEXO_TUT`, `dicaN`, `iconesVivos`, `jaMostrou`, `AJUDA_ON` (linhas 86–932) — estado da interface fora do React. VIRA OUTRA COISA (um "estado do holo" só).
- Caches de material/textura (`MATS`, `ATLAS`, `MAT`, `TEX`, `CARTA`, `CACHE`, `GRADE`, `grade`, `hCasa`, `TEX_PAINEL`, `ALVO`, `NOVOS`, `ouvindo`, `seq`, `ultima`, `nasceu`) — Lugares, Bombas, Floresta, MetroModelo, ParqueModelo, MundoDepois, KombiHerbal, outdoorsDados, areia, chao, carta, mundoDisco, mundoRede, vidaNasRuas, luzes, Gotas, ondeParou — "monta uma vez e guarda". FICA (padrão repetido; poderia ser um ajudante só).

#### Sistemas encontrados

- **Renderização (3D)**: Corrida.tsx (CenaBase), pistaQuadras, geo, estatico, Perto, luzes, resolucao, qualidade, Cinema, + todos os desenhos (Torre, Portoes, Lugares, Fachadas, Bombas, Suburbio, Ruinas*, Vida*, Floresta, MundoDepois, OutdoorsNucleo, DesenhoIlha, DesenhoCasasAnel, Linha9, MetroModelo, Gotas*, joia, areia). Usados por fora: Seguro/Perto/luzes/resolucao/Cinema/estatico/geo/MetroModelo por **disco/, interior/, trincheiras/, app/ginasio, app/casa-de-shows, app/parque**.
- **Câmera**: dentro do `useFrame` de Corrida.tsx (6489–7313), Drone.tsx (`cameraDrone`), FinalPovo.tsx (`FinalVivo`), Linha9 (`CAM_LINHA9`), KombeatStudio (`OLHAR_ESTUDIO`), manifestos/comum (`CAMERA_RUA`). Usa disco/final (`CAM_ROTEIRO`), disco/feira (`CAM_FEIRA`). **Não há um arquivo de câmera**: cada câmera vive num lugar.
- **Controles**: Corrida.tsx (teclado `TECLAS_DIRECAO` linha 558, toque, `Input`), Drone (arrastar/zoom), Mapa (tocar pra marcar), Respirar (segurar o dedo).
- **Física e colisão**: Corrida.tsx `passo` (5114–6488), `grudar`, pista.ts, chao.ts (altura do chão = física), atropelo.ts, ruinas.ts/casasAnel.ts (caixas de colisão), zonas.ts. Usa disco/Campo (colisão de prédios), disco/Robos, disco/tuneis, disco/elevadores.
- **Áudio e música**: dentro do `useFrame` de Corrida (pista = toca-discos, zona do som, rádio), KombeatStudio, InstrumentosKombi, Respirar. Importa de `../som`, `../som-carro`, `../disco/sons`, `../disco/radios`, `../disco/radioAntiga`, `../radio`, `../programa`. Dados da música: pistas.ts (usado por ~40 arquivos de disco/).
- **Interface (HUD)**: Corrida.tsx (2922–3655), Holo.tsx, Gps.tsx + gps.css, Mapa.tsx, Drone.tsx (`HoloDrone`), Oculos.tsx. Holo é importado por page.tsx e disco/DbeeSugere, MapaCartoes, TrilhaPedrasTela.
- **Minigames**: Respirar (respiração), regar flores (Flores + `Prova` de ../provas), Parque (desligado), KombeatStudio (beat), Rachas/CorridaDeRua/Veiculos (moram em disco/, montados pela Corrida).
- **Puzzles**: nada próprio aqui (o beco secreto que conta voltas fica no `useFrame` de Corrida).
- **Narrativa e diálogos**: atos.ts, ganchoCena.ts, Monumentos.tsx, FinalPovo/Floresta/MundoDepois (o final), manifestos/* (a história contada pelas músicas), falas soltas em Corrida (`FALAS` 7600, `PILOTO_DESCE` 117). Importa muito de disco/historia, disco/final, disco/episodios, disco/portas, ../roteiros, ../missoes, ../cenas.
- **Estados do jogo e troca de cenas**: Corrida.tsx (fase da história, entrar em lugar → `onVisitar`, `CARREGAR_PAGINA` 3744, viagem da Linha 9, metrô por dentro via `dynamic(import("../metro/Metro"))` 602), ondeParou.ts, qualMapa.ts, alvoMissao.ts. Quem manda de fora: `page.tsx`.

#### Problemas

1. **`Corrida.tsx` com 7.650 linhas** faz tudo: estado (87 useState, 157 useEffect no arquivo), regras de missão, HUD, física (`passo`, 1.375 linhas), câmera + música + gatilhos num único `useFrame` de 825 linhas (6489–7313), montagem da cidade (3901–5113). Importa de ~70 arquivos. Qualquer mudança pequena mexe nesse arquivo.
2. **Três mapas vivos ao mesmo tempo** (`mundo.ts` velho, `mundoRede.ts` novo, `mundoDisco.ts` disco). Código só do "velho": Metro.tsx (Corrida:7408). Só do "novo": mundoRede.ts, carta.ts, Outdoors.tsx (Corrida:4709), FloresAsfalto.tsx + floresDaRua.ts (Corrida:7414). O dono recusou o "novo" em 18/10 e o disco é o padrão desde 19/11. Corrida tem dezenas de `"disco" in M` / `"ligacoes" in M` por causa disso.
3. **Rotas em 4 lugares**: rota.ts (`calcularRota`), mundoRede.ts (`calcularRotaRede`), mundoDisco.ts (`calcularRotaDisco`), nav.ts (`rotaNav`).
4. **Mapas na tela em 5 lugares**: Mapa.tsx, Drone.tsx, Oculos.tsx (`OculosMapa`), disco/MapaNovo, disco/MapaCartoes. E a lista de ícones em dois: `Mapa.tsx › blipsDo` e `pontosMapa.ts` (este foi criado pra ser a fonte única, mas o Drone ainda usa `blipsDo`).
5. **O parque aparece no mapa mas está desligado**: `PARQUE_CONF.ligado = false` (Parque.tsx:48), porém `Mapa.tsx:168` e `pontosMapa.ts:105` ainda põem o ícone "o parque". Conferir se o ícone aparece pra pessoa.
6. **Código repetido (concreto)**:
   - `pinta()` igual em EstudioKombi.tsx:26 e InteriorKombi.tsx:53.
   - `semente()` (sorteio com semente) em 4 arquivos: luzesRuinas.ts:25, casasAnel.ts:26, manifestos/comum.ts:57, vidaNasRuas.ts:52.
   - `Pessoa` em Lugares.tsx:61, Cabine.tsx:72, Fachadas3D.tsx:44 (+ geoPessoa em VidaSuburbio.tsx:40).
   - `CasaDeserto` em Lugares.tsx:277, Fachadas3D.tsx:358 e disco/CasaDeserto.tsx:50.
   - `texPlaca()` em Kombi222.tsx:18 e disco/CorridaDeRua.tsx:105.
   - ruído do terreno (`hash/ruido/fbm`) em chao.ts:20–28 e rede/terreno.ts:20–24.
   - "monta o material uma vez e guarda" (`let MATS = null`) repetido em 6+ arquivos.
   - Três jeitos de desenhar fachada: Lugares.tsx, Fachadas.tsx, Fachadas3D.tsx (este fora do jogo).
   - Dois metrôs: Metro.tsx (velho) e Linha9.tsx + trilho9.ts (disco).
7. **Código parado**: `OculosHud` (Oculos.tsx:30–91) ninguém usa; `aberta()` em Corrida.tsx:596 sempre `true`; Parque + ParqueModelo desligados; evento `cn:cena` sem ninguém escutando; Fachadas3D só na vitrine.
8. **Arquivos fora do lugar** (a pasta "estrada" virou depósito do motor): Seguro (33 usuários), Perto, luzes, resolucao, qualidade, Cinema, glbUso (nenhum usuário na estrada), pecas, MetroModelo, `manifestos/tipos.ts` (usado pelo studio batida e grafite), `manifestos/comum.ts` (usado por ~30 arquivos de interior/), pistas.ts (dado da música), Holo.tsx (interface geral), atos.ts / ganchoCena.ts (história), creditos.ts.
9. **Muitos "fios invisíveis"**: ~25 objetos exportados que um arquivo escreve e outro lê (VELO, NAV, DRONE, GUIA, CHUVA_MANIFESTO, VIDA_JOGADOR, OLHAR_ESTUDIO, CAM_LINHA9…) + 12 variáveis soltas no Holo.tsx. Funciona e é rápido, mas não dá pra ver quem mexe em quê sem procurar no repo inteiro.
10. **Remendo global no three.js**: luzes.tsx:104 troca `Object3D.prototype.add` pra todas as salas do jogo.
11. **Ciclo de importação (só de tipos)**: estrada/pistas.ts → ../som (tipo `Tom`) → … → disco/portas → estrada/atos.ts → estrada/pistas.ts (31 arquivos no ciclo, puxado por som.ts ⇄ tons.ts e estado.ts ⇄ missoes.ts). Não quebra o jogo, mas amarra a pasta à rede de estado/som.
12. **Nomes confusos**: `Gotas.tsx` (gota na tela) × `GotasDeserto.tsx` (gota pra pegar); `Metro.tsx` (velho) × `../metro/Metro.tsx` (por dentro) × `MetroModelo.tsx`; pares dado/desenho com nomes que não batem (postos.ts↔Bombas.tsx, canteiros.ts↔Flores.tsx, floresDaRua.ts↔FloresAsfalto.tsx, trilho9.ts↔Linha9.tsx, vidaNasRuas.ts↔VidaSuburbio.tsx, ilha.ts↔DesenhoIlha.tsx).
13. **`ilha.json` é cópia** de trincheiras/mapa.ts — se um mudar, o outro fica velho.

#### Proposta de reorganização (só desta área)

Princípio: "uma pasta por cena, um arquivo por sistema". A cena aqui é **a cidade (mundo aberto)**. Sugestão de pastas:

```
app/linha/cidade-aberta/          (hoje: estrada/)
  Corrida.tsx                     ← só junta as peças (meta: < 800 linhas)
  estado/      useCorrida.ts (os useState/useEffect de regra), nascer.ts, cache.ts, atalhosTeste.ts
  fisica/      fisica.ts, pista.ts, chao.ts, atropelo.ts, zonas.ts
  camera/      camera.ts, drone.ts
  som/         somDasPistas.ts
  missao/      gatilhos.ts, alvoMissao.ts, Monumentos.tsx, FeixeGuia.tsx
  mapa/        mundoDisco.ts, tipos.ts, distritos.ts, anel.ts, ilha.ts, raioCidade.ts, pistaQuadras.ts
  gps/         nav.ts, Gps.tsx, gps.css, RotaPista.tsx, pontosMapa.ts, Mapa.tsx
  hud/         HudCorrida.tsx
  desenho/     Torre, Portoes, Lugares, Fachadas, Bombas, OutdoorsNucleo(+dados/arte), Suburbio, ruinas/, vida/, flores/, Linha9, DesenhoIlha, CasasAnel, Gotas*
  kombi/       Kombi222, KombiHerbal, Cabine, InteriorKombi, InteriorModelado, EstudioKombi, InstrumentosKombi, KombeatStudio, Patins
  final/       FinalPovo, FinalMultidao, Floresta, MundoDepois
  manifestos/  (como está)
```

Movimentos concretos:
- **Corrida.tsx se divide**: linhas 5114–6488 (`passo`) saem para `fisica/fisica.ts`; a parte de câmera do `useFrame` (6729–7313, a partir de "── câmera") sai para `camera/camera.ts`; a parte de música do `useFrame` (6679–6728, "a pista é o toca-discos" … "zona do som") sai para `som/somDasPistas.ts`; gatilhos de missão/posto/beco (6620–6678) saem para `missao/gatilhos.ts`; 3901–5113 saem para `mapa/montarCidade.ts`; 2922–3655 (HUD) saem para `hud/HudCorrida.tsx`; 2711–2774 + 3974–4850 (`window.__*`) saem para `estado/atalhosTeste.ts`; `guardado/soltar/useMesmo` (3664–3710) saem para `estado/cache.ts`.
- **Holo.tsx sai da estrada** e vira `app/linha/hud/holo/` com um arquivo por peça (Radio, Notch, Tutorial, Apps, Ajuda, Ajustes, Clima, Ilha…) + `estado.ts` reunindo as 12 variáveis soltas.
- **Motor comum** (`app/linha/motor/`): Seguro.tsx, Perto.tsx, estatico.tsx, luzes.tsx, resolucao.tsx, qualidade.ts, MedirAparelho.tsx, Cinema.tsx, glbUso.ts, geo.ts, pecas.ts, MetroModelo.tsx, e um `sorteio.ts` com a `semente()` única (apaga as 4 cópias).
- **Dados da música/história** (`app/linha/dados/` ou junto de disco/): pistas.ts, atos.ts, creditos.ts; `ganchoCena.ts` vai para junto de `cenas.ts`/`filmes.ts`.
- **manifestos/tipos.ts e manifestos/comum.ts**: o pedaço usado pela batida, grafite e interior sai para `motor/`; fica em manifestos só o que é de manifesto.
- **Rotas**: `rota.ts` + `calcularRotaDisco` (mundoDisco.ts:983) entram em `gps/nav.ts`; `calcularRotaRede` vai embora com o mapa novo.
- **Ícones do mapa**: `blipsDo`, `uDaMissao`, `noMundo` saem de Mapa.tsx para `gps/pontosMapa.ts`; Drone passa a ler só de lá.
- **Cópias**: `Pessoa` e `CasaDeserto` viram um componente só em `desenho/` (usado por Lugares, Cabine, Fachadas3D e disco/CasaDeserto); `pinta()` fica só em EstudioKombi; `texPlaca()` fica só em Kombi222.
- **Arquivo morto** (`app/linha/_arquivo/mapas-antigos/`, fora do build ou apagado — decisão do dono): mundo.ts (menos os tipos, que vão pra `mapa/tipos.ts`), mundoRede.ts, carta.ts, Outdoors.tsx, FloresAsfalto.tsx, floresDaRua.ts, Metro.tsx (depois de tirar o que disco/metro.ts usa), qualMapa.ts, Parque.tsx, ParqueModelo.tsx, `OculosHud` (Oculos.tsx:30–91). **Antes**, perguntar ao dono: "posso aposentar o mapa velho e o mapa novo? o jogo hoje só usa o disco" e "o parque volta um dia?".
- **Fachadas3D.tsx**: decisão do dono — ou substitui as caixas de Lugares/Fachadas no jogo, ou vai para `app/vitrine/fachadas/`.
- **Renomear**: Gotas.tsx → GotasNaTela.tsx; postos.ts → bombas.ts (par de Bombas.tsx); canteiros.ts → flores.ts; trilho9.ts → linha9.ts.
- **ilha.json**: passar a ser gerado por script a partir de trincheiras/mapa.ts (não copiado à mão).

### Anexo B: app/linha/disco (a história do disco)



"disco" é a gaveta de tudo do jogo novo (o "mapa-disco"): regras das missões, telas por cima do jogo, cenas 3D de vários lugares, textos, sons e lojinhas de estado. Quem monta quase tudo daqui são três arquivos de fora: `app/linha/page.tsx` (as telas), `app/linha/estrada/Corrida.tsx` (as cenas 3D e o HUD) e `app/linha/cena.tsx` (as cenas da casa da D-Bee).

Legenda das origens: "page" = app/linha/page.tsx; "Corrida" = app/linha/estrada/Corrida.tsx; "tests/" = testes do Playwright.

#### Arquivos

##### Telas e componentes React (`.tsx`)
- `BatidaCasa.tsx` (33 linhas) — abre o estúdio B4TIDA por cima do jogo com o som do instrumento que a pessoa sampleou na casa da D-Bee. **FICA**
- `BatidaMissao.tsx` (70) — a missão do Alohan: o B4TIDA numa janela (iframe) e o botão "entregar" quando o estúdio avisa que a pessoa tocou e mexeu. **FICA**
- `Campo.tsx` (151) — o campo de força holográfico em volta dos prédios (só o desenho; a física de grudar mora no Corrida). **FICA**
- `CasaDeserto.tsx` (145) — a casinha da D-Bee no deserto, com a coluna de luz. **FICA**
- `CorridaDeRua.tsx` (359) — a corrida de rua do subúrbio: a pista em 3D e o placar por cima. **FICA**
- `CozinhaTony.tsx` (91) — o fogão da feira em 3D, onde aparecem os ingredientes da peça "cozinhar". **FICA**
- `DbeeSugere.tsx` (236) — decide QUANDO a D-Bee fala no notch e marca o destino (puxa coisas de 20 arquivos). **FICA**
- `Elevadores3D.tsx` (210) — os elevadores modelados (.glb) nas torres de cima e de baixo. **FICA**
- `EntregaCena.tsx` (356) — a cena da entrega: o "hack" do holo, o corredor das incubadoras e a ida pra sala de controle. **VIRA OUTRA COISA**: separar o Hack (tela) do Corredor (3D) em 2 arquivos
- `EntregaHolo.tsx` (52) — a mão da D-Bee entregando o holo pro jogador (cena da casa). **FICA**
- `EscolhaEsporte.tsx` (30) — a escolha entre basquete, ping pong ou ginástica no ginásio. **FICA**
- `FeiraBanca.tsx` (365) — a barganha em 3D: os legumes subindo na frente da banca. **FICA**
- `FeiraRua.tsx` (304) — a rua da feira em 3D (barracas, frutas, placas). **VIRA OUTRA COISA**: usar os ajudantes de geometria comuns (hoje copia `juntar`/`caixa`/`cil` do LugaresChao)
- `FeiraTela.tsx` (130) — o que fica por cima na barganha: o pincel, o bolso, a conta. **FICA**
- `FinalTela.tsx` (77) — a tela que conduz a sequência do final (captura, incubadoras, show). **FICA**
- `Freq.tsx` (191) — o FR3Q_ com cara de Untitled (as prévias de 22 s) dentro do Visor. **FICA**
- `Grafite.tsx` (294) — o grafite nos túneis: ligar os pontos e pintar a arte. **VIRA OUTRA COISA**: mover pra `app/linha/grafite/` (o motor já mora lá)
- `Inicio.tsx` (74) — a página inicial do jogo (o disco girando, os atos, as moedas, "entrar"). **FICA**
- `InstrumentosCasa.tsx` (354) — os 11 instrumentos ancestrais nas prateleiras da casa da D-Bee (tocáveis). **FICA**
- `InstrumentosNoMundo.tsx` (61) — os marcos dos instrumentos escondidos no chão (pedras + luz). **FICA**
- `IntroMissao.tsx` (46) — o balão de fala que apresenta cada missão. **FICA**
- `Jornal.tsx` (148) — o jornal "Suburbandas" depois do show (manchete e "print" desenhado). **FICA**
- `Letra.tsx` (77) — a missão do LU2CA: montar a estrofe verso por verso. **FICA**
- `LugaresChao.tsx` (691) — o subúrbio no chão: bar, palco do deserto, boca do túnel, quadra, lixo do lixão, águas, fachadas das lojas. **VIRA OUTRA COISA**: quebrar em um arquivo por lugar + tirar os ajudantes de geometria pra um arquivo comum
- `MapaCartoes.tsx` (368) — hoje só abre na aba "feira" (a lista de cartões das missões + o cartão). **VIRA OUTRA COISA**: as 3 vistas de mapa (cidade/subúrbio/túneis, ~150 linhas) não aparecem mais (o botão só mostra "feira"); virar `FeiraCartoes.tsx` só com a lista e o cartão
- `MapaNovo.tsx` (77) — o mapa novo: a cartografia 3D (/mapa-ilustrado) numa janela por cima do jogo. **FICA**
- `MenuPalcos.tsx` (128) — o menu dos palcos (a escada dos shows e as músicas de cada um). **FICA**
- `MetroFuga.tsx` (43) — liga a fuga do metrô (app/linha/metro) à história. **FICA**
- `MetroTuneis.tsx` (71) — o trem parado nos túneis: "entrar no trem" pra jogar a fuga de novo. **FICA**
- `Minhoca.tsx` (124) — o buraco de minhoca do começo (o shader dos fachos de luz). **FICA**
- `OficinaTelas.tsx` (111) — as telas da missão da oficina (montagem e pagamento). **FICA**
- `Perfil.tsx` (49) — o "rico do quê?": Água$, popularidade e melhorias no holo. **FICA**
- `PingPong.tsx` (101) — ping pong contra o robô. **FICA**
- `Rachas.tsx` (345) — os rachas contra os carros do mecânico (3D + placar). **FICA**
- `Robos.tsx` (136) — os robôs que andam no deserto e voam quando a Kombi bate. **FICA**
- `RobosCaidos.tsx` (223) — os robôs meio enterrados que tremem e rolam. **VIRA OUTRA COISA**: juntar com Robos.tsx num só arquivo/pasta "robôs" (mesmo sorteio copiado nos dois)
- `SalaControle.tsx` (137) — a sala de controle do Núcleo (a revelação do plano). **FICA**
- `Show.tsx` (311) — o show = Guitar Driver no palco da missão (a guitarra). **FICA**
- `ShowAfinador.tsx` (330) — cantar = equilibrar a agulha do afinador; também a plateia que canta junto. **FICA**
- `ShowBanda.tsx` (122) — antes do show, escolher o instrumento (cada um é um jogo). **FICA**
- `ShowCorda.tsx` (239) — o baixo = a corda virtual. **FICA**
- `ShowNoBar.tsx` (32) — o show da Nectar no bar (assistir ou tocar). **FICA**
- `ShowTuneis.tsx` (110) — o botão e a escolha do show nos túneis. **FICA**
- `SinucaBar.tsx` (22) — a sinuca livre do bar (abre app/linha/sinuca). **FICA**
- `Tambor.tsx` (361) — o minijogo do tambor com a D-Bee (repetir as frases). **FICA**
- `TrilhaPedrasTela.tsx` (202) — o tutorial "trilha de pedras": o balãozinho preso na coisa certa da tela. **FICA**
- `TutorialHolo.tsx` (51) — sobrou só o `RecompensaHolo`, que está desligado (`CONFIG_TUTORIAL.recompensa = false`, nunca aparece). **DESCARTE**: tutorial antigo, trocado pela trilha de pedras (tirar também o import na page)
- `TvHolo.tsx` (267) — a TV do YouTube dentro do holo (e o seu estado). **FICA**
- `Veiculos.tsx` (126) — os 3 veículos parados depois da perseguição. **FICA**
- `Violao.tsx` (246) — o violão no mundo, no tom da faixa que está tocando. **FICA**
- `Visor.tsx` (55) — a janela que abre links de fora (Untitled, stream…) dentro do jogo. **FICA**
- `iconesPedras.tsx` (74) — os ícones animados de cada pedra da trilha. **FICA**

##### Peças das missões (`pecas/`)
- `pecas/Peca.tsx` (63) — abre a peça (minijogo) certa da missão por cima do jogo. **FICA**
- `pecas/Clipe.tsx` (80) — Nizzy: cortar as câmeras do clipe no tempo da batida. **FICA**
- `pecas/Cozinhar.tsx` (92) — Tony: escolher 3 ingredientes e segurar o fogo. **FICA**
- `pecas/Danca.tsx` (102) — Drew (antigo): dançar no ritmo. **DESCARTE**: nenhuma missão em portas.ts abre "danca" (só Peca.tsx registra); o cena.tsx tem a sua própria Danca
- `pecas/DiscoAntigo.tsx` (71) — Mubarak: escolher um vinil antigo e ouvir. **FICA**
- `pecas/Maquina.tsx` (39) — Notti: uma partida numa máquina do fliperama. **FICA**
- `pecas/Moda.tsx` (86) — Drew: montar o look reciclado. **FICA**
- `pecas/SinucaMissao.tsx` (34) — Mubarak (antigo): sinuca contra ele. **DESCARTE**: nenhuma missão abre "sinuca" (portas.ts: "a sinuca saiu daqui"); a sinuca vive no SinucaBar
- `pecas/Trilha8.tsx` (69) — Notti: a trilha de 8 bits. **FICA**
- `pecas/Vinheta.tsx` (105) — Xeriff (antigo): gravar a vinheta. **DESCARTE**: nenhuma missão abre "vinheta" (o Xeriff virou ping pong)
- `pecas/conf.ts` (143) — os números e textos de rascunho de todas as peças. **FICA**
- `pecas/sons.ts` (120) — os bipes, ruídos e a música das peças. **VIRA OUTRA COISA**: é o sintetizador de efeitos do jogo todo (feira, instrumentos, loja usam); mover pra `app/linha/audio/efeitos.ts`
- `pecas/pecas.css` (149) — o visual das peças. **FICA**

##### Regras, dados e estado (`.ts`)
- `abertos.ts` (40) — os lugares do subúrbio que abrem uma página/app pronto ("entrar · loja"). **FICA**
- `achados.ts` (46) — o que está no chão agora (peças do lixão, boca do túnel) + quem está perto. **FICA**
- `agora.ts` (41) — a frase "Agora: …" do próximo passo da missão. **FICA**
- `amigos.ts` (62) — quem está na lista de amigos do notch e quem manda mensagem agora. **FICA**
- `amigosTextos.ts` (120) — os textos das mensagens dos amigos (rascunho). **FICA**
- `beatDoCaminho.ts` (63) — toca em loop a música que a pessoa fez no B4TIDA a caminho do ginásio. **FICA**
- `brilho.ts` (19) — o que acabou de liberar brilha no mapa e no drone. **FICA**
- `capsula.ts` (19) — diz se o Guitar Driver já está livre; grava "cn-capsula" que ninguém lê. **VIRA OUTRA COISA**: manter só `guitarLivre`; a gravação é sobra
- `cartoes.ts` (137) — os cartões das missões (texto, recompensa, checklist). **FICA**
- `corredores.ts` (109) — os carros e as regras dos rachas. **FICA**
- `corridaRua.ts` (286) — o traçado e as regras da corrida de rua. **FICA**
- `elevadores.ts` (81) — as regras de subir e descer pelos 3 elevadores. **FICA**
- `ella.ts` (125) — a missão da Ella (a ordem dentro da galeria). **FICA**
- `entrega.ts` (133) — as regras de entregar um personagem ao Núcleo. **FICA**
- `entregaTextos.ts` (26) — textos da entrega (rascunho). **FICA**
- `episodios.ts` (140) — os 9 episódios: a ordem do jogo numa tabela. **FICA**
- `escadaShows.ts` (69) — a escada dos shows (do bar ao show final). **FICA**
- `feira.ts` (142) — as regras da barganha e o estado ao vivo da feira e da cozinha. **FICA**
- `feiraSons.ts` (27) — os sons da feira. **FICA**
- `feiraVeg.ts` (168) — os desenhos 3D dos legumes. **FICA**
- `final.ts` (258) — o roteiro do final (a revolta, o show) e o estado ao vivo dele. **FICA**
- `finalTextos.ts` (21) — textos do final (rascunho). **FICA**
- `historia.ts` (518) — o "save" da história + coordenadas do mundo + falas + roteiros das cenas da casa e do bar. **VIRA OUTRA COISA**: separar em 4 (tipos/save, lugares no mapa, falas, cenas)
- `instrumentoAmostra.ts` (115) — transforma o som de cada instrumento ancestral em sample pro B4TIDA. **FICA**
- `instrumentos.ts` (133) — os 11 instrumentos ancestrais e o timbre de cada um. **FICA**
- `instrumentosLoja.ts` (49) — os instrumentos que dá pra comprar no trem. **FICA**
- `instrumentosMundo.ts` (77) — onde estão os instrumentos escondidos e quais já achou. **FICA**
- `introMissoes.ts` (100) — as falas de apresentação de cada missão (rascunho). **FICA**
- `letras.ts` (46) — os versos da missão da letra. **FICA**
- `linksFaixas.ts` (95) — o "♥ salvar" (links das faixas no streaming). **FICA**
- `metro.ts` (105) — o metrô na história (pegam ele, perde o violão). **FICA**
- `missoes.ts` (153) — o modelo antigo das "4 peças" e dos golpes. **DESCARTE**: ninguém importa (o próprio arquivo diz "SUBSTITUÍDO por portas.ts"; os `./missoes` do repo apontam pra `app/linha/missoes.ts`, outro arquivo)
- `moedas.ts` (14) — o tipo das melhorias da Kombi. **VIRA OUTRA COISA**: só reexporta de economia-rascunho; juntar no Perfil ou na economia
- `musicaContinua.ts` (83) — a lógica da música contínua (qual faixa toca nas pistas e na rua). **FICA**
- `oficina.ts` (172) — as regras da missão da oficina. **FICA**
- `palcos.ts` (132) — os palcos como Guitar Hero (setlists, estrelas). **FICA**
- `perseguicao.ts` (154) — a perseguição única da Kombi e os 3 veículos. **FICA**
- `pistasLiberadas.ts` (90) — que versão de cada faixa toca (prévia, instrumental, subúrbio). **FICA**
- `portas.ts` (528) — as 13 missões (a tabela) + as regras (passo, porta, recompensa) + a ordem dos instrumentos na Kombi. **VIRA OUTRA COISA**: separar a tabela MISSOES13 (dados) das regras; a parte da Kombi vai pra instrumentos
- `povo.ts` (36) — quanta gente já veio com a gente (a plateia). **FICA**
- `procurados.ts` (38) — os cartazes de "procurado" das missões (rascunho). **FICA**
- `quebra.ts` (93) — a Kombi que quebra de vez em quando. **FICA**
- `radioAntiga.ts` (62) — em que zona a pessoa está (cidade/subúrbio/deserto/túneis) pro filtro de rádio antigo. **FICA**
- `radios.ts` (266) — as duas rádios (Cidade Neon e Xenom). **FICA**
- `recompensas.ts` (55) — o que a porta de cada missão paga. **FICA**
- `showNosTuneis.ts` (80) — as regras do show nos túneis. **FICA**
- `sons.ts` (81) — o som de cada missão. **FICA**
- `sugestoesDbee.ts` (405) — o catálogo do que a D-Bee pode sugerir + a memória dela. **FICA** (grande, mas é catálogo)
- `tamborSom.ts` (107) — as amostras do djembê. **FICA**
- `tamborVivo.ts` (51) — o fio entre o minijogo do tambor e os tambores 3D da casa. **FICA**
- `terror.ts` (73) — o elevador de terror. **FICA**
- `trilha.ts` (265) — a troca de som entre missões e o fade da minhoca (usado pelo som.ts). **FICA**
- `trilhaPedras.ts` (217) — o roteiro do tutorial (as pedras). **FICA**
- `tuneis.ts` (65) — descer e subir pelos túneis. **FICA**
- `tutorialConf.ts` (105) — a configuração do tutorial antigo + estado da pose usado pela trilha de pedras. **VIRA OUTRA COISA**: juntar com trilhaPedras.ts
- `videosFaixas.ts` (53) — os links do YouTube de cada faixa. **FICA**
- `vinhetasXenom.ts` (114) — as falas do locutor da Rádio Xenom. **FICA**
- `violaoTeoria.ts` (58) — acordes e escalas do violão. **FICA**
- `vitrine.ts` (81) — o "modo vitrine": o texto do cadeado do que ainda está trancado. **FICA**
- `xenom.ts` (139) — os 4 shows do subúrbio Xenom. **FICA**

##### Estilos (`.css`)
- `corridaRua.css` (8) — o visual da corrida de rua. **VIRA OUTRA COISA**: juntar com rachas-tela.css (8 linhas)
- `entrega.css` (36) — o visual da entrega. **FICA**
- `feira.css` (13) — o visual da barganha. **FICA**
- `mapaCartoes.css` (135) — o visual do mapa/cartões. **VIRA OUTRA COISA**: limpar a parte das vistas que não aparecem mais
- `rachas-tela.css` (23) — o placar das corridas (rachas, corrida de rua e veículos usam). **FICA**
- `trilhaPedras.css` (76) — o visual da trilha de pedras. **FICA**
- `tutorial.css` (59) — o visual da entrega do holo (e do tutorial antigo). **FICA**
- `tvHolo.css` (87) — o visual da TV do holo. **FICA**
- `violao.css` (31) — o visual do violão. **FICA**

#### Funções principais

- `LugaresChao.tsx` › `LugaresChao` — monta todos os lugares do chão do subúrbio — FICA (vira "índice" depois de quebrar)
- `LugaresChao.tsx` › `PalcoDeserto` / `PalcoDesertoGlb` — o palco do deserto — VIRA OUTRA COISA (arquivo próprio)
- `LugaresChao.tsx` › `Fachada` + `texLetreiro` — a fachada com letreiro neon de cada lugar — VIRA OUTRA COISA
- `LugaresChao.tsx` › `BocaTunel` — a entrada dos túneis — VIRA OUTRA COISA (vai pra túneis)
- `LugaresChao.tsx` › `Quadra` — a quadra do ginásio — VIRA OUTRA COISA
- `LugaresChao.tsx` › `LixoNoLixao` / `AguasNoDeserto` — os itens a coletar — VIRA OUTRA COISA (vão pra oficina)
- `LugaresChao.tsx` › `LugaresCaixas` / `LugaresGlb` / `LugaresAbertos` — as lojas que abrem páginas (versão caixa e versão .glb) — VIRA OUTRA COISA
- `LugaresChao.tsx` › `juntar`, `caixa`, `cil`, `Peca3` — ajudantes de geometria, também usados por InstrumentosNoMundo — VIRA OUTRA COISA (arquivo comum de 3D)
- `portas.ts` › `MISSOES13` — a tabela das 13 missões (~130 linhas de dados) — VIRA OUTRA COISA (arquivo de dados)
- `portas.ts` › `passoAgora`, `checklist13`, `pecaAgora13`, `concluir`, `abrirPorta`, `trancado`, `sincronizar`, `disponiveis`, `ofertas13` — as regras das missões — FICA
- `portas.ts` › `recompensaDe` — o que a missão paga — VIRA OUTRA COISA (já existe recompensas.ts)
- `portas.ts` › `ordemKombi`, `naKombi`, `instrumentosGanhos` — os instrumentos na Kombi — VIRA OUTRA COISA (instrumentos)
- `portas.ts` › `musicasDoGuitar`, `quemLibera` — que músicas o Guitar Driver tem — VIRA OUTRA COISA (palcos.ts)
- `historia.ts` › `HistoriaDisco`, `historiaDe`, `comHistoria`, `INICIO` — o save da história — FICA
- `historia.ts` › `CASA`, `QUEDA`, `CHEGADA`, `CRATERA`, `ILHA`, `CHAO_LUGARES`, `PONTO_BAR`… — coordenadas do mundo — VIRA OUTRA COISA (arquivo "lugares do mapa")
- `historia.ts` › `FALAS_DUNAS`, `FALAS_CASA`, `FALAS_DUNAS_SUB` — falas — VIRA OUTRA COISA (textos)
- `historia.ts` › `CENA_CASA_*`, `CENA_BAR_PROLOGO`, `CENA_SHOW_NECTAR` — roteiros de cena — VIRA OUTRA COISA (junto do cenas.ts)
- `sugestoesDbee.ts` › `SUGESTOES_DBEE`, `ABERTOS_DBEE`, `RUAS_DBEE`, `MISSOES_DBEE` — o catálogo de sugestões — FICA
- `sugestoesDbee.ts` › `escolherDbee` — escolhe a sugestão da vez — FICA
- `sugestoesDbee.ts` › `lerMemoriaDbee`, `mudarMemoriaDbee`, `ouvirMemoriaDbee`… — a memória da D-Bee (estado global) — VIRA OUTRA COISA (arquivo de estado separado do catálogo)
- `MapaCartoes.tsx` › `MapaCartoes` — a janela (só aba feira) — FICA
- `MapaCartoes.tsx` › `Feira`, `CartaoMissao`, `Retrato` — a lista e o cartão — FICA
- `MapaCartoes.tsx` › `VistaCidade`, `VistaSuburbio`, `VistaTuneis`, `Icone`, `Voce`, `lupa` — as vistas de mapa antigas — DESCARTE (o botão só mostra "feira"; o mapa agora é o MapaNovo)
- `FeiraBanca.tsx` › `FeiraBanca` — a barganha 3D (cria, anima e testa toque num componente só) — FICA
- `FeiraBanca.tsx` › `texEtiquetas`, `pintarCartaz` — texturas desenhadas — FICA
- `FeiraRua.tsx` › `FeiraRua` — a rua da feira — FICA
- `FeiraRua.tsx` › `caixa`, `cil`, `juntar`, `peca`, `rnd` — cópias dos ajudantes — VIRA OUTRA COISA (usar o arquivo comum)
- `FeiraRua.tsx` › `barraca`, `pastel`, `moenda`, `bacia`, `carrinho`, `pilha`, `placa` — peças da feira — FICA
- `CorridaDeRua.tsx` › `CorridaRuaCena` — pista 3D + regra da corrida a cada quadro (~150 linhas, faz muita coisa) — FICA, mas dividir desenho/lógica
- `CorridaDeRua.tsx` › `CorridaRuaHud` — o placar — FICA
- `CorridaDeRua.tsx` › `geoPortaoRua`, `geoArco`, `texPlaca`, `quadro`, `deitado` — geometrias — FICA
- `Rachas.tsx` › `RachasVivos` — carros andando + oferta + largada + rival + chegada, tudo junto (~195 linhas) — VIRA OUTRA COISA (separar "carros passeando" do "racha")
- `Rachas.tsx` › `RachasCena`, `RachasHud`, `novoEstadoRacha`, `moldeMexido` — FICA
- `InstrumentosCasa.tsx` › `InstrumentosCasa` — monta as prateleiras e o toque — FICA
- `InstrumentosCasa.tsx` › `Modelo` / `ModeloGlb` / `Peca` — um instrumento (desenhado ou .glb) — FICA
- `InstrumentosCasa.tsx` › `Sampler`, `Cadeado`, `vaga`, `CASA_INSTRUMENTOS`, `MG` — FICA
- `EntregaCena.tsx` › `EntregaCena` — controla as etapas — FICA
- `EntregaCena.tsx` › `Hack` — a tela das propagandas invadindo — VIRA OUTRA COISA (arquivo próprio)
- `EntregaCena.tsx` › `Corredor`, `Cena`, `Mundo`, `MundoGlb`, `montarCorredor`, `montarDrone`, `blip` — o corredor das incubadoras — FICA
- `Show.tsx` › `ShowPista` — o Guitar Driver no palco (~220 linhas: carregar, desenhar, pontuar) — FICA
- `Show.tsx` › `musicaDoShow`, `ajustarShow`, `carregarChart`, `NOME_INST` — ajudantes de todos os shows — VIRA OUTRA COISA (um `shows/comum.ts`, pra o ShowAfinador/Banda/Corda não dependerem do Show da guitarra)
- `ShowAfinador.tsx` › `ShowAfinador` — cantar/plateia + sinuca junto (faz muita coisa) — FICA
- `ShowAfinador.tsx` › `curvaDistorcao` — distorção da voz (mesmo nome de outra função diferente em trilha.ts) — VIRA OUTRA COISA (renomear)
- `ShowAfinador.tsx` › `AFINADOR`, `PLATEIA` — números — FICA
- `Tambor.tsx` › `Tambor` — o minijogo — FICA
- `Tambor.tsx` › `bater`, `baterSint`, `tique`, `env`, `bufRuido`, `toqueDela` — sons sintetizados do tambor — VIRA OUTRA COISA (juntar com tamborSom.ts)

#### Variáveis globais e estado compartilhado

"Lojinha" = variável solta no arquivo + lista de "ouvintes" avisados quando muda (um mini-estado global fora do React).

- `ATIVOS` + `ouvintes` + `chaoDentro` — `achados.ts` — page escreve quais itens valem; LugaresChao e Corrida leem; Corrida/page mexem em `chaoDentro` — FICA
- `MEM` + `ouvintesMem` (memória da D-Bee) — `sugestoesDbee.ts` — DbeeSugere, amigos, estado.ts e Mapa leem/escrevem — VIRA OUTRA COISA (arquivo de estado próprio)
- `zona` + `ouvintes` + `ouvintesZona` — `radioAntiga.ts` — Corrida escreve a zona; radios, DbeeSugere, page leem — FICA
- `freqAgora`, `ligada`, `contexto`, `est`, `pedidoRua`, `pendente` — `radios.ts` — estado da rádio; Corrida/page/programa.ts usam — FICA
- localStorage `cn-radios` e `cn-radios-zona` — `radios.ts` — só o próprio arquivo — FICA
- `ouvidas`, `faixaRua`, `brilhoT` + ouvintes — `musicaContinua.ts` — som.ts, TvHolo, Violao, Holo, sugestoesDbee — FICA
- `tv` + `ouvintes` + `apiP` (o player do YouTube) — `TvHolo.tsx` — TvHolo, Visor, DbeeSugere, Holo — VIRA OUTRA COISA (estado da TV num `.ts` separado da tela)
- localStorage `cn-tv-canto` — `TvHolo.tsx` — onde a TV fica na tela — FICA
- localStorage `<save>-terror` — `terror.ts` — se já viu o elevador de terror; PocoTerror/Trincheiras/EntregaCena — FICA
- localStorage `cn-capsula` — `capsula.ts` — page grava; **ninguém lê** — DESCARTE
- `ouvintes` (pedidos de entrega) — `entrega.ts` — MapaCartoes pede, page ouve — FICA
- `FINAL_VIVO`, `foto`, `ouvintes`, `nasceNoPalco` — `final.ts` — page, Corrida, FinalPovo, FinalMultidao, Monumentos, MundoDepois, Trincheiras — FICA
- `CAM_ROTEIRO` (câmera do roteiro) — `final.ts` — feira.ts, Corrida, FinalPovo — VIRA OUTRA COISA (é a câmera do jogo, mora no "final" mas a feira usa)
- `CAM_FEIRA`, `COZINHA_VIVA`, `BANCA_FEIRA`, `ouvintes` — `feira.ts` — FeiraBanca, CozinhaTony, FeiraRua, pecas/Cozinhar, Corrida, page — FICA
- `BRILHO` — `brilho.ts` — page escreve; Drone, Mapa, musicaContinua leem — FICA
- `SHOW_TUNEIS_AGORA` — `showNosTuneis.ts` — ShowTuneis escreve; trincheiras/PalcoTuneis lê — FICA
- `POSE_TUT` — `tutorialConf.ts` — Corrida escreve (via page), trilhaPedras/TrilhaPedrasTela leem — FICA
- `TEM`, `NA_KOMBI`, `pedidos` + ouvintes — `instrumentosMundo.ts` — Corrida, InstrumentosKombi, KombeatStudio, InstrumentosNoMundo — FICA
- `subida`, `descida`, `nasceNaPorta`, `foraEmCima`, `veiculoDoTunel` — `elevadores.ts` — Corrida, Trincheiras, page — FICA
- `subiuEm`, `consumida`, `parada`, `fora` — `tuneis.ts` — Corrida e page — FICA
- `mov` (TAMBOR_VIVO) — `tamborVivo.ts` — Tambor escreve, interior/salas/Djembe lê por quadro — FICA
- `atual`, `segurando` — `beatDoCaminho.ts` — o loop do beat tocando — FICA
- `carregando`, `roda` — `tamborSom.ts` — cache das amostras — FICA
- `prontos`, `fazendo` — `instrumentoAmostra.ts` — cache dos samples pro B4TIDA — FICA
- `buf`, `elP` — `pecas/sons.ts` — cache do ruído e do `<audio>` da música — FICA
- `ruido` — `Tambor.tsx` — cache do ruído (outra cópia do mesmo tipo de cache do pecas/sons) — VIRA OUTRA COISA
- `MUSICAS`, `tetoPx` — `Show.tsx` — cache — FICA
- `aquecendo` — `Violao.tsx` — FICA
- `teste` — `linksFaixas.ts` — cache de "estou em teste?" — FICA
- `COMPRADOS` — `instrumentosLoja.ts` — tabela fixa — FICA
- `MATS`, `MATS_ABERTOS` — `Elevadores3D.tsx`, `LugaresChao.tsx` — materiais 3D reaproveitados — FICA
- `s` (semente do sorteio) — `FeiraRua.tsx` — VIRA OUTRA COISA (o mesmo sorteio "16807" está copiado em Robos, RobosCaidos, Jornal, Rachas e ~25 arquivos fora daqui)
- `window.__caidos` — `RobosCaidos.tsx` — só com `MEDIR` ligado, pra medição; ninguém mais lê — FICA (ferramenta de medição)
- mensagens `postMessage` `cn: "batida-missao"`, `"batida-missao-pedir"`, `"batida-missao-musica"` — `BatidaMissao.tsx` ↔ estúdio /batida — FICA
- mensagem `postMessage` `mapaNeon: 1` (`tipo: "aceitar"`) — `MapaNovo.tsx` ↔ /mapa-ilustrado — FICA

#### Sistemas encontrados

- **Renderização 3D (cenas no mundo)**: Campo, CasaDeserto, CorridaDeRua, CozinhaTony, Elevadores3D, EntregaCena, SalaControle, FeiraBanca, FeiraRua, feiraVeg, InstrumentosCasa, InstrumentosNoMundo, LugaresChao, Rachas, Robos, RobosCaidos, Veiculos. Quem monta: estrada/Corrida.tsx (quase todos), trincheiras/Trincheiras.tsx (Elevadores3D), interior/salas/CasaDbee e Djembe (InstrumentosCasa), page (EntregaCena). Usam: three, @react-three/fiber/drei, estrada/ (Seguro, Perto, luzes, carros, pista, mundoDisco, chao, atropelo, raioCidade, glbUso, outdoors), trincheiras/ (geoCorrida, mapa, PocoTerror), interior/ (bus, comum).
- **Câmera**: não tem câmera própria; ela é dirigida por objetos compartilhados lidos no Corrida: `CAM_FEIRA` (feira.ts), `CAM_ROTEIRO` (final.ts). EntregaCena e SalaControle movem a própria câmera.
- **Controles**: cada minijogo lê dedo/mouse/teclado sozinho (PingPong, Tambor, ShowCorda, ShowAfinador, FeiraTela, Grafite, Violao, pecas/*). Não há um módulo comum de controle.
- **Física e colisão**: leve, dentro das cenas (Robos/RobosCaidos voam e rolam; Rachas e CorridaDeRua conferem a posição na pista). A física da Kombi mora em estrada/Corrida.tsx; regras de proximidade (`chao:<id>`, `instrumento:<id>`) em achados.ts e instrumentosMundo.ts.
- **Áudio e música**: trilha.ts, sons.ts, musicaContinua.ts, pistasLiberadas.ts, radios.ts, radioAntiga.ts, vinhetasXenom.ts, beatDoCaminho.ts, tamborSom.ts, tamborVivo.ts, instrumentos.ts, instrumentoAmostra.ts, instrumentosLoja.ts, feiraSons.ts, pecas/sons.ts. Usam: app/linha/som.ts, som-carro.ts, lib/mesa.ts, app/neon-tiles/som.ts, app/batida/estudio. São usados por: som.ts (trilha, musicaContinua — e som.ts é usado por eles: ida e volta), app/batida/estudio/sons.ts (instrumentoAmostra, instrumentos), programa.ts (radios).
- **Interface (telas por cima do jogo)**: Inicio, Perfil, Visor, Freq, TvHolo, IntroMissao, Jornal, MenuPalcos, MapaCartoes, MapaNovo, FinalTela, FeiraTela, OficinaTelas, TrilhaPedrasTela, iconesPedras, EscolhaEsporte, DbeeSugere. Montadas por page.tsx e estrada/Corrida.tsx; usam estrada/Holo, estrada/Mapa, Trancado.tsx, lib/analytics.
- **Minigames**: PingPong, Tambor, Letra, Violao, Grafite, BatidaMissao, BatidaCasa, pecas/* (Clipe, Cozinhar, DiscoAntigo, Maquina, Moda, Trilha8), shows (Show, ShowAfinador, ShowBanda, ShowCorda, ShowNoBar, ShowTuneis, SinucaBar), corridas (CorridaDeRua, Rachas). Usam: app/neon-tiles (motor do Guitar Driver), app/fliperama (Maquina), app/linha/sinuca, app/linha/grafite, app/linha/metro, app/batida (iframe).
- **Puzzles**: Grafite (ligar os pontos), feira (barganha: feira.ts + FeiraTela/FeiraBanca), oficina (oficina.ts + OficinaTelas), elevador de terror (terror.ts).
- **Narrativa e diálogos**: historia.ts (falas e cenas), introMissoes.ts, amigos.ts + amigosTextos.ts, sugestoesDbee.ts + DbeeSugere.tsx, cartoes.ts, procurados.ts, entregaTextos.ts, finalTextos.ts, vinhetasXenom.ts, letras.ts, ella.ts, agora.ts. Usam app/linha/cenas.ts; são usados por page, cena.tsx, estrada/Mapa, estado.ts.
- **Estados do jogo e troca de cenas**: historia.ts (o save), portas.ts (as 13 missões), episodios.ts (a ordem), recompensas.ts, vitrine.ts, abertos.ts, metro.ts, perseguicao.ts, quebra.ts, tuneis.ts, elevadores.ts, entrega.ts, final.ts, escadaShows.ts, palcos.ts, xenom.ts, povo.ts, capsula.ts, trilhaPedras.ts, tutorialConf.ts. São a base de quase tudo: historia.ts é importado por ~75 arquivos e portas.ts por ~45 (incluindo app/linha/estado.ts, economia.ts, estrada/*, trincheiras/*, interior/registro.ts, app/batida/estudio/Estudio.tsx e 12 testes).

#### Problemas

- **Arquivo grande demais**: `LugaresChao.tsx` (691) junta 8 lugares diferentes; `portas.ts` (528) mistura dados, regras, recompensa, Kombi e Guitar Driver; `historia.ts` (518) mistura save, coordenadas, falas e roteiros de cena; `sugestoesDbee.ts` (405) mistura catálogo e estado.
- **Código morto**: `missoes.ts` (ninguém importa); `pecas/Danca.tsx`, `pecas/Vinheta.tsx`, `pecas/SinucaMissao.tsx` (registradas no Peca.tsx, mas nenhuma missão abre); `TutorialHolo.tsx` (`RecompensaHolo` desligado por configuração); as 3 vistas de mapa dentro de `MapaCartoes.tsx` (~150 linhas: o botão só mostra "feira"); a gravação `cn-capsula` (ninguém lê).
- **Código repetido**:
  - `juntar`, `caixa`, `cil`, `Peca3` existem em `LugaresChao.tsx` (exportados) e de novo, copiados, em `FeiraRua.tsx`; versões parecidas em trincheiras/Pilotos, metro/cena, estrada/carros, estrada/Lugares, estrada/Bombas, Corrida.
  - o sorteio com semente (`* 16807 % 2147483647`) está copiado em `Robos.tsx` e `RobosCaidos.tsx` (a mesma função `sorteio`), `FeiraRua.tsx`, `Jornal.tsx` (2×), `Rachas.tsx` e em ~25 arquivos fora de disco.
  - o padrão "variável + Set de ouvintes" (mini-estado) está reescrito à mão em ~11 arquivos: achados, radioAntiga, radios, musicaContinua, TvHolo, entrega, final, feira, instrumentosMundo, sugestoesDbee, brilho.
  - texturas de letreiro em canvas: `texLetreiro`/`texGabarito`/`texQuadra`/`texAlambrado` (LugaresChao), `texPlaca` (CorridaDeRua), `texEtiquetas`/`pintarCartaz` (FeiraBanca), `atlasPlacas` (FeiraRua).
  - som sintetizado do tambor feito 2 vezes: `baterSint` em `Tambor.tsx` e as amostras em `tamborSom.ts`; o bipe da entrega (`blip` em EntregaCena) repete o `bip` de `pecas/sons.ts`.
  - duas funções chamadas `curvaDistorcao` diferentes (`trilha.ts` e `ShowAfinador.tsx`).
  - dois CSS de corrida: `corridaRua.css` (8) e `rachas-tela.css` (23).
- **Funções que fazem muita coisa**: `RachasVivos` (passeio dos carros + oferta + corrida + chegada), `CorridaRuaCena`, `ShowPista`, `ShowAfinador` (cantar + plateia + sinuca), `EntregaCena` (hack + corredor), `DbeeSugere` (importa de 20 arquivos).
- **Dependências enroladas**:
  - `portas.ts` ↔ `episodios.ts` se importam um ao outro (ciclo de verdade, com valores).
  - `som.ts` (fora) ↔ `musicaContinua.ts` se importam um ao outro.
  - `historia.ts` ↔ `portas.ts`/`metro.ts`/`tutorialConf.ts` (ciclos só de "tipos", sem risco no jogo, mas difíceis de ler).
  - `app/linha/estado.ts` (o núcleo do save) importa de disco (historia, corridaRua, sugestoesDbee): o núcleo depende da gaveta.
  - `InstrumentosNoMundo.tsx` importa ajudantes de geometria do `LugaresChao.tsx` (uma cena dependendo de outra cena).
  - `pecas/sons.ts` é usado fora das peças (feira, instrumentos, InstrumentosCasa, instrumentosLoja).
  - `Show.tsx` serve de "biblioteca" para ShowAfinador, ShowBanda, ShowCorda, ShowNoBar, ShowTuneis e até Jornal.
  - `CAM_ROTEIRO` mora no final.ts mas a feira usa.
- **Pasta mal nomeada**: "disco" não diz nada; ela guarda o jogo inteiro (cenas, dados, telas, sons, textos misturados num nível só, 125 arquivos soltos).

#### Proposta de reorganização (só desta área)

Ideia: `app/linha/disco/` deixa de existir; cada coisa vai pra pasta da cena (lugar) ou do sistema. Nomes abaixo são sugestão.

- **Núcleo da história** → `app/linha/historia/`
  - `historia.ts` sai de disco e vira `historia/save.ts` (tipos + `historiaDe`/`comHistoria`); as coordenadas (`CASA`, `CRATERA`, `ILHA`, `CHAO_LUGARES`…) vão para `historia/lugaresNoMapa.ts`; `FALAS_*` vão para `historia/textos/falas.ts`; `CENA_*` vão para junto de `app/linha/cenas.ts`.
  - `portas.ts` sai e vira `historia/missoes/regras.ts` + `historia/missoes/dados.ts` (MISSOES13); `ordemKombi/naKombi/instrumentosGanhos` vão para `instrumentos/`; `musicasDoGuitar/quemLibera` vão para `shows/palcos.ts`.
  - `episodios.ts`, `recompensas.ts`, `vitrine.ts`, `agora.ts`, `povo.ts`, `cartoes.ts`, `procurados.ts` vão para `historia/` (e quebrar o ciclo portas ↔ episodios pondo `feita13` num arquivo de base que os dois leem).
  - `missoes.ts` → apagar.
- **Textos de rascunho que o dono reescreve** → `app/linha/historia/textos/`: `introMissoes.ts`, `amigosTextos.ts`, `entregaTextos.ts`, `finalTextos.ts`, `letras.ts`, `vinhetasXenom.ts`, `procurados.ts` (um lugar só pro dono mexer).
- **D-Bee narradora** → `app/linha/dbee/`: `DbeeSugere.tsx`, `sugestoesDbee.ts` (o catálogo) + `dbee/memoria.ts` (o estado que hoje está no fim do sugestoesDbee), `amigos.ts`.
- **Tutorial** → `app/linha/tutorial/`: `trilhaPedras.ts` + `tutorialConf.ts` (juntos), `TrilhaPedrasTela.tsx`, `iconesPedras.tsx`, `trilhaPedras.css`, `brilho.ts`. `TutorialHolo.tsx` → apagar.
- **Cena: casa da D-Bee** → `app/linha/cenas/casa-dbee/`: `CasaDeserto.tsx`, `Tambor.tsx` + `tamborSom.ts` + `tamborVivo.ts`, `EntregaHolo.tsx`, `InstrumentosCasa.tsx`, `BatidaCasa.tsx`, `tutorial.css`.
- **Cena: deserto** → `app/linha/cenas/deserto/`: `Minhoca.tsx`, `Robos.tsx` + `RobosCaidos.tsx` (juntar), `Campo.tsx` (ou `cenas/cidade/`).
- **Cena: subúrbio (chão)** → `app/linha/cenas/suburbio/`: `LugaresChao.tsx` quebrado em `PalcoDeserto.tsx`, `Fachadas.tsx`, `Quadra.tsx`, `LojasAbertas.tsx` (+ `abertos.ts`), e `achados.ts`.
- **Cena: feira** → `app/linha/cenas/feira/`: `FeiraRua.tsx`, `FeiraBanca.tsx`, `FeiraTela.tsx`, `CozinhaTony.tsx`, `feira.ts`, `feiraSons.ts`, `feiraVeg.ts`, `feira.css`, e `pecas/Cozinhar.tsx`.
- **Cena: oficina** → `app/linha/cenas/oficina/`: `oficina.ts`, `OficinaTelas.tsx`, `quebra.ts`, e `LixoNoLixao`/`AguasNoDeserto` (saem do LugaresChao).
- **Cena: túneis** → junto de `app/linha/trincheiras/`: `tuneis.ts`, `BocaTunel` (sai do LugaresChao), `Grafite.tsx` (ou para `app/linha/grafite/`), `elevadores.ts` + `Elevadores3D.tsx`, `terror.ts`, `MetroTuneis.tsx`.
- **Cena: metrô** → `app/linha/metro/`: `metro.ts`, `MetroFuga.tsx`.
- **Cena: entrega e final** → `app/linha/cenas/final/`: `entrega.ts`, `EntregaCena.tsx` (separar `Hack.tsx`), `SalaControle.tsx`, `entrega.css`, `final.ts`, `FinalTela.tsx`. `CAM_ROTEIRO` sai do final.ts e vai para um `app/linha/camera/roteiro.ts` (a feira e o final usam).
- **Corridas** → `app/linha/corridas/`: `CorridaDeRua.tsx` + `corridaRua.ts`, `Rachas.tsx` + `corredores.ts`, `Veiculos.tsx` + `perseguicao.ts`, um CSS só (juntar `corridaRua.css` em `rachas-tela.css`).
- **Shows** → `app/linha/shows/`: `Show.tsx` (só a guitarra) + novo `shows/comum.ts` (`musicaDoShow`, `ajustarShow`, `carregarChart`, `NOME_INST`), `ShowAfinador.tsx`, `ShowBanda.tsx`, `ShowCorda.tsx`, `ShowNoBar.tsx`, `ShowTuneis.tsx`, `SinucaBar.tsx`, `MenuPalcos.tsx`, `palcos.ts`, `escadaShows.ts`, `showNosTuneis.ts`, `xenom.ts`, `Jornal.tsx`, `capsula.ts` (só `guitarLivre`).
- **Minijogos das missões** → `app/linha/missoes/pecas/` (a pasta `pecas/` inteira muda de lugar), mais `PingPong.tsx`, `Letra.tsx`, `EscolhaEsporte.tsx`, `BatidaMissao.tsx`, `beatDoCaminho.ts`. Apagar `Danca.tsx`, `Vinheta.tsx`, `SinucaMissao.tsx` e tirar do `Peca.tsx`.
- **Instrumentos** → `app/linha/instrumentos/`: `instrumentos.ts`, `instrumentoAmostra.ts`, `instrumentosMundo.ts`, `InstrumentosNoMundo.tsx`, `instrumentosLoja.ts`, `Violao.tsx` + `violaoTeoria.ts` + `violao.css`.
- **Áudio e rádio** → `app/linha/audio/`: `trilha.ts`, `sons.ts` (renomear `somDasMissoes.ts`), `musicaContinua.ts`, `pistasLiberadas.ts`, `radios.ts`, `radioAntiga.ts`, e `pecas/sons.ts` vira `audio/efeitos.ts` (o sintetizador de bipes de todo mundo).
- **Holo e telas gerais** → `app/linha/holo/`: `TvHolo.tsx` (+ separar `tvEstado.ts`), `tvHolo.css`, `videosFaixas.ts`, `linksFaixas.ts`, `Visor.tsx`, `Freq.tsx`, `Perfil.tsx` (+ absorver `moedas.ts`), `Inicio.tsx`, `IntroMissao.tsx`, `MapaNovo.tsx`, e `MapaCartoes.tsx` → `holo/FeiraCartoes.tsx` (sem as vistas mortas; limpar `mapaCartoes.css`).
- **Ajudantes comuns** → `app/linha/comum/`: `geometria.ts` (`juntar`, `caixa`, `cil`, `Peca3`, saindo do LugaresChao e da FeiraRua), `sorteio.ts` (o sorteio com semente), `loja.ts` (o mini-estado "valor + ouvintes" usado por ~11 arquivos), `texturaTexto.ts` (letreiros em canvas).
- **Ella** → `app/linha/interior/salas/` (junto da `GaleriaElla.tsx`, que já é quem usa): `ella.ts`.

### Anexo C: app/linha (o resto: page, som, save, salas, minijogos)



112 arquivos, ~31.600 linhas. O jogo abre em `/linha` (o `/` redireciona pra cá). Quem decide tudo é `page.tsx`.

Uma coisa importante pra entender esta pasta: hoje existem **dois jogos morando juntos**.
- **O jogo do disco** (a história nova: buraco de minhoca, casa da D-Bee, bar, oficina, carreira, feira, túneis). É o padrão desde 19/11, em produção também (`estrada/qualMapa.ts`).
- **O jogo velho** (a "Linha 222": 9 estações, chats do N3XO, ligações de voz, invasões do Núcleo, tutorial do posto, a viagem do ep. 3). Ele está **desligado, mas não apagado**: só liga com `?mapa=velho`. A chave é `jogoVelho()` em `roteiros.ts` (e `HIST`/`D` dentro de `page.tsx`).

Como isso foi levantado: um script que lê todos os `import` (inclusive os `import()` dinâmicos com texto) de `app/`, `components/`, `lib/`, `hooks/`, `tests/` e `scripts/`. **Nenhum arquivo desta área ficou sem ninguém importando** (fora `page.tsx` e `layout.tsx`, que o Next.js abre sozinho). Então não há arquivo inteiro pra jogar fora; o que existe é código desligado dentro de arquivos vivos.

#### Arquivos

**Raiz de app/linha**
- `app/linha/page.tsx` (3259 linhas) — o maestro do jogo: guarda o save, decide qual tela/cena aparece, liga a estrada, as salas, os shows, os minijogos, a rádio, o caderno. **VIRA OUTRA COISA**: dividir. Hoje é 1 componente de ~2.930 linhas com 75 `useState`, 89 `useEffect`, 50 `useRef`. Ver "Proposta".
- `app/linha/layout.tsx` (26) — moldura da rota /linha: fonte condensada, título/imagem de compartilhar e o Caderno do dono por cima. **FICA**.
- `app/linha/linha.css` (3193) — todo o visual em HTML do jogo (classes `l-*`): celular, chat, avisos, painéis, holo. Também usado por `app/teste/jornal` e `app/teste/tambor`. **VIRA OUTRA COISA**: quebrar por tela (celular, chat, cena, painéis) junto de quem usa.
- `app/linha/estado.ts` (277) — O SAVE: o formato do save (`Save`, 84 campos), carregar, gravar, apagar, recomeçar. **FICA** (mas tirar dele as dependências de roteiros/missões, ver Problemas).
- `app/linha/chaveSave.ts` (59) — decide se a aba usa o save de verdade (`cn-linha-222`) ou o de teste (`cn-linha-222-teste`). Lido por 12 arquivos (inclusive outros apps: casa-de-shows, nectar, neon-tiles). **FICA**.
- `app/linha/economia.ts` (128) — regras do dinheiro (Água$): ganhar, gastar, comprar, cachê do show, migração do save antigo. **FICA**.
- `app/linha/economia-rascunho.ts` (103) — os números de gosto do dono (preços, quanto paga cada missão, itens da loja). Não é rascunho morto: 11 arquivos usam, inclusive testes. **VIRA OUTRA COISA**: renomear para algo como `economia-numeros.ts` (o nome "rascunho" engana).
- `app/linha/discos.ts` (62) + `app/linha/discos.json` (858) — os discos da loja e suas faixas. **FICA**. (Detalhe: `discos.ts` re-exporta `PRECO_DISCO` de `economia-rascunho.ts`.)
- `app/linha/vinis.json` (8) — lista dos vinis (rádio, loja, peça DiscoAntigo; gerado por `scripts/vinis/baixar.mjs`). **FICA**.
- `app/linha/data.ts` (173) — as 9 estações do Vol.1 (faixa, personagem, cor, data). O arquivo mais importado da área (32 arquivos, inclusive disco/ e estrada/). **FICA**.
- `app/linha/lugares.ts` (145) — os lugares da cidade (bar, beco, topo, posto…), horário e área. 24 importadores. **FICA**.
- `app/linha/paginas.ts` (53) — lugares que abrem outra página (ginásio, galeria, fliperama) e a volta pra cidade. 13 importadores. **FICA**.
- `app/linha/relogio.ts` (48) — o relógio do jogo (dia de 20 min, turnos, horário dos lugares). **FICA**.
- `app/linha/ceu.ts` (46) — cores do céu, sol e lua pela hora. Só a estrada e `/cidade` usam. **VIRA OUTRA COISA**: mover para `estrada/` (é do mundo 3D, não da página).
- `app/linha/clima.ts` (18) — sorteio das pancadas de chuva. Só `estrada/Corrida` e `/cidade` usam. **VIRA OUTRA COISA**: mover para `estrada/`.
- `app/linha/radio.ts` (97) — frequências da Rádio 222 e o que cada uma libera. 20 importadores. **FICA**.
- `app/linha/programa.ts` (182) — a programação da rádio (sacola embaralhada por lugar, guarda posição). **FICA** (junto de `radio.ts` numa pasta `radio/`).
- `app/linha/som.ts` (1534) — O SOM do jogo: AudioContext único, música (Player), vozes (Voz), toca-discos (Disco), a música da pista (PistaSom), abafar/mudo, efeitos curtos. Importado por 65 arquivos. **VIRA OUTRA COISA**: dividir em pasta `som/` (ver Proposta).
- `app/linha/tons.ts` (36) — tabela gerada (por `scripts/linha-tons.py`) com o tom de cada faixa. **FICA** (mas o tipo `Tom` deve morar aqui, não em som.ts, pra acabar com o ciclo).
- `app/linha/som-carro.ts` (219) — motor da Kombi, patins, e a vibração do celular (`vib`, `tremor`). **VIRA OUTRA COISA**: `vib` é usada por 20 arquivos que não têm nada a ver com carro (sinuca, bar, cenas…) → sair pra `som/vibrar.ts`; o resto (motor, patins) vai pra `estrada/`.
- `app/linha/cena.tsx` (477) — a legenda/tarja de cinema de uma cena de lugar, escolhas nos três tons, os gestos (copos, dança, fuga, silêncio, ordem). **FICA**.
- `app/linha/cenas.ts` (470) — os textos/roteiros das cenas de cada lugar + relíquias e copos. **FICA**.
- `app/linha/CenaFilme.tsx` (78) — toca o "filminho" dentro de uma cena. **FICA**.
- `app/linha/filmes.ts` (8) — índice dos filminhos (hoje só o da Ella). **VIRA OUTRA COISA**: juntar com `CenaFilme.tsx` ou `estrada/ganchoCena.ts`.
- `app/linha/roteiros.ts` (532) — conversas do jogo velho (ROTEIROS, ECOS), a lista de VOZES (cor/nome de quem fala, usada no jogo todo) e a chave `jogoVelho()`. **VIRA OUTRA COISA**: separar `VOZES` e `jogoVelho()` (usados por todos) dos roteiros velhos.
- `app/linha/missoes.ts` (321) — as missões do jogo velho (9 estações). No disco, `ativa()` devolve nada e `abertas()` lista vazia. **VIRA OUTRA COISA**: mover para a pasta do jogo velho (e não confundir com `disco/missoes.ts`).
- `app/linha/tutorial.ts` (67) — checklist do tutorial velho (encher tanque, posto…). No disco `emTutorial()` é sempre falso. **VIRA OUTRA COISA**: pasta do jogo velho.
- `app/linha/chat.tsx` (947) — as conversas no celular/painel. No disco, `Chat` vira `ChatDesligado` (não mostra nada); `ChatVelho` (~580 linhas) só roda no jogo velho. **VIRA OUTRA COISA**: pasta do jogo velho.
- `app/linha/ligacoes.ts` (231) + `app/linha/ligacao.tsx` (251) — ligações de voz com microfone (dados + tela). Só o jogo velho dispara (`!HIST`). **VIRA OUTRA COISA**: pasta do jogo velho.
- `app/linha/nucleo.tsx` (144) — a invasão do Núcleo (janelas de vírus). Só no jogo velho (`podeInvadir = !HIST…`). **VIRA OUTRA COISA**: pasta do jogo velho.
- `app/linha/chegada.tsx` (326) — a chegada de Kombi na cidade (primeira vez). Só o caminho velho de `entrar()` leva até a tela "chegada". **VIRA OUTRA COISA**: pasta do jogo velho.
- `app/linha/viagem.tsx` (442) — a viagem de estrada pra fora da cidade (ep. 3), cena 3D própria. Só aberta por `abrirCena` no jogo velho. **VIRA OUTRA COISA**: pasta do jogo velho.
- `app/linha/telas.tsx` (414) — telas de fora do celular: Entrada, Bloqueio, Mapa (LINHA 9), Rádio, Final. No disco, Entrada é trocada por `disco/Inicio`, Bloqueio e Mapa se fecham sozinhos. **VIRA OUTRA COISA**: separar `Radio` (vivo) do resto (velho).
- `app/linha/os.tsx` (597) — o celular: Home, ícones, janela de app, N3XO, Fliperama, Objetos, Ouvir, `AppTopo`. **VIRA OUTRA COISA**: `N3xoVelho` e `APPS_VELHOS` vão pro velho; `AppTopo`/`AppJanela` (usados pela loja, recursos, estrada) viram peças de interface.
- `app/linha/loja.tsx` (192) — o app LOJA (discos, instrumentos, carros, roupas). **FICA**.
- `app/linha/capa.tsx` (107) — capas dos discos desenhadas em código. **FICA**.
- `app/linha/roupasVintage.tsx` (329) — desenhos em SVG das roupas do brechó. **FICA**.
- `app/linha/recursos.tsx` (361) — o Jardim (flor da Ella) e o Violão (apps que as missões liberam). **FICA**.
- `app/linha/provas.tsx` (583) — os minijogos curtos (regar, sintonia, respira, espelho, caderno, violão); usados nas peças das missões do disco. **FICA**.
- `app/linha/objetos.tsx` (86) — desenhos em traço dos objetos das estações. **FICA**.
- `app/linha/plataformas.tsx` (134) — botões "ouvir no Spotify/Apple/YouTube/Deezer" e pré-save. **FICA**.
- `app/linha/posto.tsx` (113) — a cena dentro do posto (falas do LU2CA, encher tanque/galão). **FICA** (mas o nome repete `interior/salas/Posto.tsx`; renomear para `PostoCena.tsx`).
- `app/linha/Trancado.tsx` (61) + `app/linha/trancado.css` (20) — o cadeado "trancado, abre quando…". Usado por 16 arquivos, inclusive batida, fliperama, galeria, ginásio. **VIRA OUTRA COISA**: mover pra `components/` (é peça de toda a plataforma).
- `app/linha/util.ts` (44) — link de calendário e compartilhar. **FICA**.
- `app/linha/Caderno.tsx` (242) — o caderno de notas do dono (liga com `?caderno`), congela o jogo e grava o replay. **VIRA OUTRA COISA**: pasta `caderno/` com os 3 abaixo.
- `app/linha/congelar.ts` (68) — para o relógio do jogo enquanto o caderno está aberto. **VIRA OUTRA COISA**: pasta `caderno/`.
- `app/linha/replay.ts` (79) — grava os últimos ~8 s da tela pro caderno. **VIRA OUTRA COISA**: pasta `caderno/`.
- `app/linha/parte.ts` (77) — nomes das partes do jogo (pra nota sair marcada). **VIRA OUTRA COISA**: pasta `caderno/`.
- `app/linha/parteTeste.ts` (304) — `?parte=…` troca o save por um pronto daquela parte (só fora da produção). Usado por page, Corrida e um teste. **VIRA OUTRA COISA**: ferramenta de teste → mover pra `app/teste/`.

**interior/ — as salas 3D por dentro (React Three Fiber)**
- `app/linha/interior/Interior.tsx` (87) — o palco 3D das salas: carrega a sala pedida, câmera, arrastar pra olhar. **FICA**.
- `app/linha/interior/registro.ts` (60) — lista de quais lugares têm sala e como baixar cada uma (sob demanda). **FICA**.
- `app/linha/interior/motor.tsx` (79) — peças comuns: câmera de cinema, toque livre, olhar em volta. **FICA**.
- `app/linha/interior/bus.ts` (54) — o "fio" entre a legenda da cena e a sala 3D (quem fala, gesto, sinais de volta). **FICA**.
- `app/linha/interior/comum.tsx` (415) — peças de toda sala: paredes, neon, NPC, multidão, chuva, cidade ao fundo, ritmo. Usado também por estrada, ginásio, parque, casa-de-shows. **FICA** (é uma biblioteca; poderia ir pra uma pasta `3d/` compartilhada).
- `app/linha/interior/modelo.tsx` (56) — carrega sala feita no Blender (.glb) com 4 materiais. **FICA** (e virar o único lugar disso, ver Problemas).
- `app/linha/interior/salas/Bar.tsx` (384) — o bar (Mubarak, os copos). **FICA**.
- `app/linha/interior/salas/Balada.tsx` (250) — a balada. **FICA**.
- `app/linha/interior/salas/Beco.tsx` (148) — o beco dos três letreiros. **FICA**.
- `app/linha/interior/salas/CasaDbee.tsx` (331) — a casa da D-Bee (instrumentos, djembê). **FICA**.
- `app/linha/interior/salas/Djembe.tsx` (309) — o tambor 3D tocável (não é sala; usado pela CasaDbee e por `app/teste/tambor`). **VIRA OUTRA COISA**: sair de `salas/` (ex.: `interior/pecas/Djembe.tsx`).
- `app/linha/interior/salas/Elevador.tsx` (661) — o elevador de terror. **FICA**.
- `app/linha/interior/salas/Escondido.tsx` (220) — a laje/casa da Ella (grow). **FICA**.
- `app/linha/interior/salas/GaleriaElla.tsx` (898) — a galeria da Ella (quadros, pintar). **FICA** (grande: separar plantas/cavalete).
- `app/linha/interior/salas/Posto.tsx` (124) — o posto 3D. **FICA**.
- `app/linha/interior/salas/Quarto.tsx` (199) — quarto do Drewboy. **FICA**.
- `app/linha/interior/salas/Shows.tsx` (163) — a casa de shows vazia. **FICA**.
- `app/linha/interior/salas/Topo.tsx` (109) — o terraço da Notti. **FICA**.
- `app/linha/interior/salas/Vagao.tsx` (283) — o vagão da linha 9. **FICA**.

**metro/ — a fuga do metrô (three.js puro)**
- `app/linha/metro/Metro.tsx` (263) — o componente do minijogo (canvas + HUD). Usado por disco/MetroFuga, MetroTuneis, estrada/Corrida, Linha9. **FICA**.
- `app/linha/metro/cena.ts` (546) — o desenho 3D do trem. **FICA**.
- `app/linha/metro/jogo.ts` (337) — a lógica da fuga (passo fixo). **FICA**.
- `app/linha/metro/mundo.ts` (120) — a planta do trem + avisos "tocou violão no trem". **FICA**.
- `app/linha/metro/piloto.ts` (51) — piloto automático pra teste (`?auto`). **FICA**.
- `app/linha/metro/som.ts` (201) — sons sintetizados do metrô. **VIRA OUTRA COISA**: repete o "fazer ruído / envelope" da sinuca e do spray (juntar num ajudante comum em `som/`).
- `app/linha/metro/metro.css` (45) — estilo do HUD. **FICA**.

**sinuca/ — o minijogo de sinuca (canvas 2D)**
- `app/linha/sinuca/Sinuca.tsx` (156) — o componente. Usado por disco/SinucaBar e disco/pecas/SinucaMissao. **FICA**.
- `app/linha/sinuca/jogo.ts` (518) — junta física, regras, IA, desenho, toque. **FICA**.
- `app/linha/sinuca/fisica.ts` (314) — física das bolas. **FICA**.
- `app/linha/sinuca/regras.ts` (98) — regras do 8 ball. **FICA**.
- `app/linha/sinuca/ia.ts` (167) — o Mubarak jogando. **FICA**.
- `app/linha/sinuca/desenho.ts` (354) — pinta mesa, bolas, taco. **FICA**.
- `app/linha/sinuca/som.ts` (106) — sons da sinuca. **VIRA OUTRA COISA**: mesmo ajudante de ruído do metrô.
- `app/linha/sinuca/sinuca.css` (38) — **FICA**.

**grafite/ — o grafite dos túneis (canvas 2D)**
- `app/linha/grafite/motor.ts` (362) — ligar pontos → a arte aparece em spray. Usado só por disco/Grafite. **FICA**.
- `app/linha/grafite/spray.ts` (82) — som do spray. **VIRA OUTRA COISA**: mesmo ajudante de ruído; e exporta um `silenciar` com o mesmo nome do `silenciar` de som.ts (confunde).
- `app/linha/grafite/paredes.ts` (99) — as 8 paredes livres (desenho e jeito de guardar). **FICA**.
- `app/linha/grafite/tipos.ts` (58) — o formato de um grafite. **FICA**.
- `app/linha/grafite/grafites/index.ts` (7), `coracao.ts` (33), `estrela.ts` (32), `raio.ts` (24) — os 3 desenhos (marcados RASCUNHO: "trocar pelo desenho do artista"). **FICA** (conteúdo a trocar, código vivo).
- `app/linha/grafite/grafite.css` (47) — estilo do grafite. Só arquivos de disco/ usam (Grafite, MetroTuneis, ShowTuneis). **FICA**.

**trincheiras/ — os túneis (React Three Fiber)**
- `app/linha/trincheiras/Trincheiras.tsx` (607) — a cena dos túneis: andar, corrida de BMX/skate/patins/moto, elevadores, grafite, palco, trem. Aberto por `disco/tuneis.ts`. **FICA** (grande; ver Funções).
- `app/linha/trincheiras/mapa.ts` (210) — o desenho do mapa (rios, salões, torres). 15 importadores. **FICA**.
- `app/linha/trincheiras/geo.ts` (636) — as malhas dos túneis + a pintura dos grafites nas paredes. **VIRA OUTRA COISA**: a parte de grafite (pintarTag, pintarGrafite, atlas, assinar…) é outro sistema → `grafite/` ou `atlasParedes.ts`.
- `app/linha/trincheiras/geoCorrida.ts` (139) — malhas da corrida (portões, trilho, rivais). **FICA**.
- `app/linha/trincheiras/fisica.ts` (262) — física do patins/BMX/skate e da corrida. **FICA**.
- `app/linha/trincheiras/moto.ts` (302) — física da moto. **FICA** (tem ciclo com fisica.ts).
- `app/linha/trincheiras/corrida.ts` (205) — regras da corrida e recordes. **FICA**.
- `app/linha/trincheiras/Pilotos.tsx` (412) — os corpos do ciclista, skatista, motoqueiro (também usados pela estrada). **FICA**.
- `app/linha/trincheiras/PocoTerror.tsx` (404) — a cena do poço do elevador de terror (RASCUNHO). Também usado por disco/EntregaCena. **FICA**.
- `app/linha/trincheiras/PalcoTuneis.tsx` (221) — o palco do show nos túneis. **FICA**.
- `app/linha/trincheiras/ParedesPintadas.tsx` (35) — as paredes livres pintadas. **FICA**.
- `app/linha/trincheiras/atlasParedes.ts` (114) — a textura das paredes livres. **FICA**.
- `app/linha/trincheiras/RioDepois.tsx` (97) — o rio que volta depois do final. **FICA**.
- `app/linha/trincheiras/TremTuneis.tsx` (45) — o trem parado no salão. **FICA**.
- `app/linha/trincheiras/trincheiras.css` (97) — **FICA**.

**rede/ — o mapa de ruas**
- `app/linha/rede/rede.ts` (214) — as ruas como um grafo (cruzamentos). Usado por estrada e `/cidade`. **VIRA OUTRA COISA**: mover pra `estrada/` ou `lib/mundo/` (ninguém em app/linha fora estrada usa).
- `app/linha/rede/terreno.ts` (70) — altura, costa, bairro do terreno. Mesmo caso. **VIRA OUTRA COISA**: junto com rede.ts.

**DESCARTE (nada de arquivo inteiro).** Verificado com o grafo de imports (estáticos + dinâmicos): todo arquivo tem quem use. `economia-rascunho.ts` e `parteTeste.ts` estão vivos (11 e 3 importadores). O que dá pra apagar é **por dentro** dos arquivos:
- `som.ts` › `ligarChuva()` e `volumeChuva()` — funções vazias ("ficam como no-op pra quem ainda chama"); `volumeChuva` ninguém chama, `ligarChuva` só `page.tsx` (linha 2016). **DESCARTE**.
- `som.ts` › `saidaMusicaLimpa`, `TRILHA_LUGAR`, `definirTom` — exportados mas só usados dentro de som.ts. Tirar o `export`.

#### Funções principais

**page.tsx**
- `page.tsx` › `LinhaPage` (linhas 279–3212) — TUDO: save, telas, cenas, rádio, missões, shows, minijogos, testes. **VIRA OUTRA COISA** (faz coisa demais).
  - dentro dela: `entrar` (porta de entrada: minhoca, casa, estrada ou chat velho), `abrirCena` (encostou num lugar → abre a cena certa; ramo disco e ramo velho), `onHistoria` (~135 linhas: recebe da estrada "chao:bar", "chao:tuneis", "subiu", "flor", "quebrou"… e decide o que abre — é o roteador do disco), `fimShow` (~105 linhas), `fimCena`, `chegouNaMissao`, `abrirPortaDe`, `descerTrincheiras`/`subirDasTrincheiras`, `abrirApp`, `abrirChat`/`fimChat` (velho), `fimLigacao` (velho), `abrirFeira`, `entrarNoChao`, `tocarRadio`, `gravarJa`/`agendarGravar` (gravar o save com folga de 3 s), `avisar` (fila de avisos). E 31 funções `cOn…` só pra repassar à estrada.
- `page.tsx` › `confShow` — traduz o id de um show ("xenom:", "palco:", "tuneis:", "rua:", "missao:") em faixa, lugar e cor. **VIRA OUTRA COISA**: mover pra `disco/palcos.ts` ou `disco/Show`.
- `page.tsx` › `missaoDoSave`, `feiraDoSave`, `hist13` — leem a missão/feira do save. **VIRA OUTRA COISA**: são regras do disco → `disco/portas.ts`/`disco/feira.ts`.
- `page.tsx` › `useFixo`, `useMesmo`, `RelogioVivo` — truques pra a estrada não redesenhar à toa. **VIRA OUTRA COISA**: `lib/` ou `hooks/`.
- `page.tsx` › `FeiraOfertas`, `OuvirFim` — pedaços de tela. **VIRA OUTRA COISA**: arquivos próprios em `disco/`.

**som.ts**
- `som.ts` › `audioCtx`, `saidaEfeitos`, `saidaSom`, `saidaAmbiente` — porta de entrada pro som (repassam a mesa de `lib/mesa.ts`). **FICA**.
- `som.ts` › `abafar`, `abaixarUmPouco`, `silenciar`, `silenciarKombi`, `fazerMusica`, `mudo`, `calarPraTv` — controles do volume da música por situação. **FICA** (em `som/mixagem.ts`).
- `som.ts` › `gota`, `corda`, `violao`, `drone`, `estatica`, `moeda`, `vento`, `chiadoCurto`, `chiadoCamera` — efeitos sintetizados. **VIRA OUTRA COISA**: `som/efeitos.ts`.
- `som.ts` › classe `DetectorDeTom`, `tomDaMusica`, `nomeDoTom` — descobre o tom da música tocando. **VIRA OUTRA COISA**: `som/tom.ts` (junto de tons.ts).
- `som.ts` › `radioAntiga` (+ montar/aplicar) — efeito de rádio velho. **VIRA OUTRA COISA**: `som/radioAntiga.ts`.
- `som.ts` › classe `Player` (`player`) — toca a rádio. **FICA** (em `som/player.ts`).
- `som.ts` › classe `Voz` (`voz`) — falas gravadas. **FICA** (em `som/voz.ts`).
- `som.ts` › classe `Disco` (`disco`) e `fonteSom` — o toca-discos da Kombi e a escolha rádio/disco. **FICA** (em `som/disco.ts`).
- `som.ts` › classe `PistaSom` (~400 linhas, `pistaSom`) — a música de cada pista da cidade. **VIRA OUTRA COISA**: arquivo próprio; faz muita coisa.
- `som.ts` › `trilha` — a trilha das missões (a classe mora em `disco/trilha.ts`). **FICA**.
- `som.ts` › `ligarChuva`, `volumeChuva` — vazias. **DESCARTE**.

**chat.tsx**
- `Chat` — escolhe entre desligado e velho. **FICA** enquanto o velho existir.
- `ChatVelho` (~580 linhas) — a conversa inteira do jogo velho (mensagens, áudio, vídeo, provas, objetos, revelação, ir pra estrada). **VIRA OUTRA COISA** (faz coisa demais; pasta velho).
- `Bolha`, `AudioBolha`, `ObjetoCard`, `TarefaCard`, `Revelacao`, `VozBolha`, `LoopCard`, `BolhaPainel` — balões da conversa. **VIRA OUTRA COISA** (junto do ChatVelho).
- `lerLeitura`, `calcularEstacao`, `contagem` — leitura NECTAR e qual estação você é. **VIRA OUTRA COISA** (velho).

**os.tsx**
- `Home`, `IconeApp`, `Glifo`, `APPS`, `DOCK` — a tela de apps. **FICA**.
- `AppTopo`, `AppJanela`, `Volta` — moldura de app (usada por loja, recursos, estrada). **VIRA OUTRA COISA**: `ui/`.
- `N3xo`/`N3xoVelho`, `chamados`, `LEGADO`, `legadoFeito`, `APPS_VELHOS` — jogo velho. **VIRA OUTRA COISA**: pasta velho.
- `Fliperama`, `Objetos`, `Ouvir` — apps do celular. **FICA**.

**telas.tsx**
- `Entrada` — tela inicial do velho (o disco usa `disco/Inicio`). **VIRA OUTRA COISA** (velho).
- `Bloqueio`/`BloqueioVelho`, `Mapa`/`MapaVelho`, `FichaEstacao`, `Final` — velho. **VIRA OUTRA COISA**.
- `Radio` — o app da rádio. **FICA** (mover pra `radio/`).

**provas.tsx**
- `Prova` (escolhe), `Regar`, `Sintonia`, `Respira`, `Espelho`, `Caderno`, `Violao` — os minijogos de 15–40 s. **FICA** (um arquivo por prova numa pasta `provas/` ajudaria; ~80–120 linhas cada).

**cena.tsx / cenas.ts**
- `cena.tsx` › `CenaLugar` (~200 linhas) — a cena por cima da estrada: legenda, escolha, gesto, filme, tambor, entrega do holo. **FICA** (grande, mas é um papel só).
- `cena.tsx` › `Copos`, `Danca`, `Fuga`, `Silencio`, `Ordem`, `Linha`, `Ganho`, `Dica3d` — os gestos em 2D. **FICA**.
- `cenas.ts` › `CENAS`, `cenaDe`, `CENA_INICIO`, `CENA_MUBARAK_DREW`, `COPOS`, `RELIQUIAS` — o texto das cenas. **FICA**.

**roteiros.ts / missoes.ts / estado.ts**
- `roteiros.ts` › `jogoVelho`, `VELHO_NO_DISCO` — a chave que liga/desliga o jogo velho. **VIRA OUTRA COISA**: arquivo próprio (`modo.ts`), é usado por todo mundo.
- `roteiros.ts` › `VOZES` — quem fala e com que cor (o jogo todo usa). **VIRA OUTRA COISA**: arquivo próprio (`vozes.ts`).
- `roteiros.ts` › `ROTEIROS`, `ECOS`, `BOAS_VINDAS` — textos do velho. **VIRA OUTRA COISA** (velho).
- `missoes.ts` › `MISSOES`, `alvoDe`, `ativa`, `abertas`, `etapaDe`, `montarFio`, `MEMORIAS`… — missões do velho. **VIRA OUTRA COISA** (velho; `MEMORIAS` também é usado por cena.tsx).
- `estado.ts` › `carregar`, `gravar`, `apagar`, `recomecar`, `hoje`, `sequencia`, `VAZIO` — o save. **FICA**. `acertarPausas` (conserta conversas velhas paradas) **VIRA OUTRA COISA** (velho).

**viagem.tsx / chegada.tsx / recursos.tsx / roupasVintage.tsx**
- `viagem.tsx` › `Viagem`, `Mundo` — a estrada pra fora da cidade (3D). **VIRA OUTRA COISA** (velho).
- `chegada.tsx` › `Chegada` + sons `estaloVinil`, `clique`, `jingle`, `vibrar` — a chegada velha. **VIRA OUTRA COISA** (velho; e os sons repetem o que som.ts já tem).
- `recursos.tsx` › `Jardim`, `JardimFundo`, `Violao`, `FlorSvg`, `JardimSvg` — **FICA**.
- `roupasVintage.tsx` › `RoupaVintage`, `temDesenhoVintage` + 8 desenhos — **FICA**.

**interior/**
- `comum.tsx` › `Sala`, `Caixa`, `Neon`, `Npc`, `Toque`, `Multidao`, `useRitmo`, `AnelRitmo`, `Chuva`, `Cidade`, `useExplorar` — **FICA**.
- `salas/GaleriaElla.tsx` › `SalaGaleriaElla` + 22 componentes (`Planta`, `CopaCannabis`, `Cavalete` ~160 linhas, `Quadros`, `Goteiras`, `useAudioCasa`, `matsGaleria`…). **VIRA OUTRA COISA**: `Cavalete`/pintura e `Planta` em arquivos próprios; `matsGaleria` repete `modelo.tsx`.
- `salas/Elevador.tsx` › `SalaElevador` (~175 linhas), `PecasGlb`, `Camas`, `Robos`, `Capsulas`, `useSom`, `usePainel` — **FICA** (o `useSom` local poderia ir pra som/).
- `salas/Bar.tsx` › `SalaBar`, `BarModelado`, `BarCaixas`, `matsBar`, `Copo`, `Palco`… — **FICA**; `matsBar` repete `modelo.tsx`.
- `salas/Djembe.tsx` › `DjembeSeu`, `DjembeDela`, `criarKit` (sintetiza o tambor) — **VIRA OUTRA COISA** (sair de salas/; o som do tambor junto de `disco/tamborSom.ts`).
- `salas/CasaDbee.tsx` › `SalaCasaDbee`, `CasaDisco`, `Fumaca`, `Quadro`, `Janela` — **FICA**.

**trincheiras/**
- `Trincheiras.tsx` › `Trincheiras` (~290 linhas: HUD, escolha do veículo, elevadores, cadeados, terror, ganchos de teste `__estado`) e `Mundo` (~200 linhas: cena 3D, câmera, laço do jogo). **VIRA OUTRA COISA**: separar HUD/menus do 3D.
- `geo.ts` › ~40 funções: malhas (`trechoRio`, `salao`, `montarPedacos`…) e grafite (`pintarTag`, `pintarGrafite`, `texturaAtlas`, `assinarGrafiteNaParede`, `paredesLivres`…). **VIRA OUTRA COISA** (dois sistemas num arquivo).
- `fisica.ts` › `passo` (~125 linhas: patins, grind, manobras, tombo), `passoCorrida`, `estadoInicial`. **FICA**.
- `moto.ts` › `passoMoto` (~115 linhas), `pilotoMoto`, `tranco`. **FICA**.
- `Pilotos.tsx` › `Ciclista`, `Skatista`, `Motoqueiro` (+ versões .glb e procedurais). **FICA**.
- `PocoTerror.tsx` › `PocoTerror`, `montar` (~140 linhas montando o poço), `Mundo`, `Cena`. **FICA**.

**metro/ / sinuca/ / grafite/**
- `metro/jogo.ts` › classe `Fuga` (~280 linhas) — **FICA**.
- `metro/cena.ts` › classe `Cena` (desenho three.js) — **FICA**.
- `sinuca/jogo.ts` › classe `Jogo` (~475 linhas: física + regras + IA + toque + desenho + som). **FICA** (é o "juntador"; aceitável).
- `sinuca/fisica.ts` › `passo`, `tacar`, `rack`, `mirar`… — **FICA**.
- `sinuca/desenho.ts` › `Vista`, `Bolas`, `pintarMesa`, `pintarTaco` — **FICA**.
- `grafite/motor.ts` › classe `Motor` (~330 linhas, 4 camadas de canvas) — **FICA**.

#### Variáveis globais e estado compartilhado

**O save (localStorage)**
- `cn-linha-222` — o save de verdade (JSON inteiro do `Save`). Escreve: `estado.ts › gravar` (chamado pelo `page.tsx` no máximo a cada 3 s, e na hora ao sair/esconder a aba/abrir app/caderno). Lê: `estado.ts › carregar`, e por fora `app/casa-de-shows`, `app/nectar`, `app/neon-tiles`, `app/cidade`, `app/teste`. **FICA**.
- `cn-linha-222-teste` — o save do modo teste. Escreve: `parteTeste.ts`, `app/teste/atalhos.ts`. **FICA**.
- `cn-linha-222-antes-do-teste` — sobra do jeito antigo do teste; `chaveSave.ts › desfazerJeitoAntigo` arruma e apaga. **DESCARTE** (depois que ninguém mais tiver esse save velho).
- `<chave do save>-terror` e `<chave do save>-onde` — "já viu o terror" (`disco/terror.ts`) e onde a Kombi parou (`estrada/ondeParou.ts`); `estado.ts › apagar` limpa. **FICA** (mas seria melhor dentro do próprio save).
- `cn-gd-neon` — dinheiro que o Guitar Driver guardou antes de ter save; `estado.ts` soma uma vez e apaga. **FICA** (migração).
- `cn-linha-222-radio` — posição da rádio por lugar (`programa.ts`). **FICA**.
- `cn-linha-fonte` — rádio ou disco tocando (`som.ts`). **FICA**.
- `cn-linha-cam` — câmera dentro/fora da Kombi (escreve `parteTeste.ts`; usa a estrada). **FICA**.
- `cn-linha-mic-negado` — microfone recusado nas ligações (`ligacao.tsx`). **VIRA OUTRA COISA** (velho).
- `cn-nectar-leitura` — resultado da leitura NECTAR (escreve `app/nectar`, lê `chat.tsx`). **VIRA OUTRA COISA** (velho).
- `cidade-neon-funnel-v3` — o funil antigo do site; `os.tsx` lê. **VIRA OUTRA COISA** (velho).
- `cn-caderno`, `cn-caderno-notas`, `cn-caderno-pendentes` — o caderno do dono (`Caderno.tsx`). **FICA**.
- `trincheiras-corrida-v1` — recordes da corrida dos túneis (`trincheiras/corrida.ts`). **FICA** (único fora do padrão `cn-`).
- `cn-monumentos-cena` — só apagado por `parteTeste.ts`. **FICA** (teste).

**sessionStorage (vale só na aba)**
- `cn-modo-teste` — esta aba usa o save de teste (`chaveSave.ts`). **FICA**.
- `cn-de-cidade` — veio de um lugar-página e deve voltar pra estrada (`paginas.ts`). **FICA**.
- `cn-mapa` — disco/novo/velho (`estrada/qualMapa.ts`, lido por `roteiros.ts › jogoVelho`). **FICA**.

**Eventos e mensagens**
- `cn-caderno` (evento da janela) — `Caderno.tsx` avisa aberto/fechado; `page.tsx` ouve e pausa. **FICA**.
- `postMessage` `cn-pop`/`cn-pop-ok` e `cn-neon`/`cn-neon-saldo` — os apps dentro do celular (Guitar Driver) pedem popularidade e dinheiro; `page.tsx` responde. **FICA**.
- `interior/bus.ts` › `estado` + `ouvintes` (cena → sala: quem fala, gesto) e `sinais` (sala → cena: "fim-gesto", "fala", "bebeu"). Escreve: `cena.tsx`, `posto.tsx`, salas. Lê: `Interior.tsx`, salas, `page.tsx` (ouvirSala). **FICA**.
- `metro/mundo.ts` › `OUVINDO_VIOLAO`, `MUDOU_TREM` — avisos "tocou violão no trem" (page, disco/Violao). **FICA**.
- `som.ts` › `aoMusicaPropriaF`, `ouvintesFonte`, `player.ouvir` — avisos de som. **FICA**.

**Variáveis soltas no módulo (um valor só pro jogo todo)**
- `som.ts` › `ctx` (o AudioContext, vem de `lib/mesa.ts`), `abafando`, `silenciando`, `silenciandoKombi`, `abaixando`, `fazendo`, `musicaPausada`, `tomAtual`, `fonteAtual`, `radioPega`, `radioAdiada`, `pelaTv`, `ra`/`radioAntigaQuer`, `droneNodes`, `somCena` + os únicos `player`, `voz`, `disco`, `pistaSom`, `trilha`. Lidos por 65 arquivos. **FICA** (é o certo pro som ser um só), mas dividir por assunto.
- `interior/motor.tsx` › `toqueLivre` e `olhar` (yaw/pitch/arrastando/travado) — escreve `Interior.tsx`, lêem as salas. **FICA**.
- `interior/registro.ts` › `pedidas` (salas já baixadas). **FICA**.
- `interior/modelo.tsx` › `FABRICA`; `salas/Bar.tsx` › `MATS_BAR`; `salas/GaleriaElla.tsx` › `MATS_GAL` — materiais criados uma vez. **VIRA OUTRA COISA**: juntar tudo em `FABRICA`.
- `salas/Djembe.tsx` › `kit` — o som do tambor. **FICA**.
- `estado.ts` › `travado` — depois de "apagar tudo" nada grava. **FICA**.
- `roteiros.ts` › `mapaLido` — guarda qual mapa a aba está jogando. **FICA**.
- `parteTeste.ts` › `parteAberta`, `irTorre` — qual parte de teste abriu (page.tsx e Corrida leem). **FICA** (teste).
- `programa.ts` › `estado`; `rede/rede.ts` › `cache`; `congelar.ts` › `real`; `replay.ts` › `rec`, `pedacos`, `ligado`…; `som-carro.ts` › `ultimoEvento`, `proxTremor`, `ruidoBuf`. **FICA**.
- `metro/som.ts` › `ruido`, `branco`; `sinuca/som.ts` › `ruido`; `grafite/spray.ts` › `ruido`, `chiado` — o mesmo "buffer de ruído" feito 4 vezes. **VIRA OUTRA COISA**: um só.
- `metro/cena.ts` › `HOSPEDADA`, `SALA`; `trincheiras/geo.ts` › `assinados`, `atlasAtual`, `tagLivre`, `lugaresCache`, `paredesCache`; `trincheiras/atlasParedes.ts` › `est`, `atlas`, `versaoTag`. **FICA** (caches de desenho).

**Ganchos de teste pendurados na janela (`window.__…`)**
- `page.tsx`: `__cnOnde` (onde o jogo está; o Caderno lê), `__cnMissao`, `__cnChao`, `__cnQuebrar`, `__cnPerseguir`. `CenaFilme.tsx`: `__pularFilme`. `Interior.tsx`: `__sala`. `comum.tsx`/salas: `__gesto`. `Bar.tsx`: `__beber`. `GaleriaElla.tsx`: `__pintarElla`. `metro/Metro.tsx`: `__metro`. `sinuca/Sinuca.tsx`: `__sinuca`. `grafite/motor.ts`: `__grafite`. `som.ts`: `__pistaSom`, `__pistaSomFim`. `Trincheiras.tsx`: `__gl`, `__cena`, `__cam`, `__estado`. `viagem.tsx`: `__viagem`. Usados pelos testes Playwright e pelo dono. **FICA** (mas `__cnOnde` é lido pelo Caderno em produção: é dado de verdade passando por fora; e alguns não checam se é produção).

#### Sistemas encontrados

**Estados do jogo e troca de cenas** — `page.tsx` (o centro), `estado.ts`, `chaveSave.ts`, `parteTeste.ts`, `interior/registro.ts`, `paginas.ts`, `estrada/qualMapa.ts` (fora do escopo).
Como funciona hoje:
1. **Abrir**: um `useEffect` de entrada decide o save (real ou teste), aplica `?parte=`, carrega do localStorage, marca o dia e põe `pronto`. Sem `pronto`, a página é uma tela vazia.
2. **A "tela"** (`tela.t`) tem 11 valores: `entrada`, `bloqueio`, `chegada`, `deserto`, `casa`, `reta`, `chat`, `home`, `app`, `corrida`, `final`. `corrida` = a estrada (o mundo 3D). `home`/`app`/`chat` = o celular.
3. **Mas a tela não é tudo**: por cima dela, ~35 outros estados decidem o que aparece, cada um um `useState` separado: `cena` (cena de lugar, com 9 "especiais": disco-casa, disco-bar, oficina, show-nectar, galeria-ella…), `minhoca`, `noPosto`, `noElevador`, `viagem`, `trincheiras`, `metroTuneis`, `palcoTuneis`, `sinucaBar`, `showAgora` (no save), `letraAgora`, `batidaMissao`, `basquete`, `esporteEscolha/Jogo`, `pingpong`, `provaMissao`, `oficinaTela`, `feiraAgora`, `finalAgora`, `entregaAgora`, `introMissao`, `jornal`, `visor`, `rua`, `janelaChao`, `portaChao`, `ligacao`, `invasao`, `painelMissoes`… Não existe uma lista única de "em que cena estou": cada tela checa várias dessas.
4. **A estrada fica montada por baixo**: `estrada` liga na primeira vez que a tela vira `corrida` e não desliga mais; o celular abre por cima e a Kombi continua. Ela **sai** só quando `emSala` (sala 3D, viagem, posto, elevador ou trincheiras) — pra não ter dois 3D ao mesmo tempo — e volta com `voltaDaSala` (retoma de onde estava).
5. **A estrada pausa** por uma conta única (`corridaPausada`) que junta 17 condições (visor, show, jornal, pingpong, caderno, recompensa, rua, prova, letra, oficina, trincheiras, sinuca, janela, esportes, entrega…).
6. **Quem troca de cena**: (a) a estrada manda eventos por `onHistoria` ("chao:bar", "chao:tuneis", "chao:torre", "subiu", "flor", "quebrou", "instrumento:…") e `onVaga`/`abrirCena` (encostou num lugar); (b) os fins de cada cena (`fimCena`, `fimShow`, `fimMinhoca`, `fimCasaDisco`, `fimOficina`…) setam o próximo estado; (c) o próprio save: a fase da história (`historiaDe(save).fase`: minhoca → casa → dunas → bar → oficina → subir → carreira → livre) decide o que cada evento abre.
7. **Salas 3D** carregam sob demanda: `interior/registro.ts` diz quem tem sala e baixa antes (`precarregarSala`); `page.tsx` usa `dynamic()` pra 15 cenas pesadas (Corrida, Interior, Viagem, Trincheiras, Feira, Sinuca, Grafite, MetroTuneis, Entrega, Basquete, PingPong, Ginástica, Batidas).
8. **Gravar**: o save vai pro localStorage com folga (3 s), e hora/tanque/sinal moram em refs até virar um "marco" (troca de turno, tanque na reserva).
Importa de: praticamente tudo (page.tsx tem ~120 linhas de import, ~100 de `disco/`). Importado por: ninguém (é a rota). `estado.ts` é importado por 23.

**Renderização** — 4 jeitos diferentes:
- React Three Fiber (`<Canvas>`): `interior/Interior.tsx` (+ todas as `salas/`), `trincheiras/Trincheiras.tsx`, `trincheiras/PocoTerror.tsx`, `viagem.tsx`. A estrada (`estrada/Corrida`) é outro canvas, fora do escopo.
- three.js puro (WebGLRenderer próprio): `metro/cena.ts`.
- Canvas 2D: `sinuca/desenho.ts`, `grafite/motor.ts`, e texturas desenhadas em canvas (salas, `trincheiras/geo.ts`, `atlasParedes.ts`, `provas.tsx`, `recursos.tsx`).
- HTML/CSS: celular, chat, cenas, painéis (`linha.css`).
- Peças 3D comuns: `interior/comum.tsx` (usado também por estrada, ginásio, parque, casa-de-shows), `interior/modelo.tsx` (salas do Blender), `trincheiras/geo.ts`, `metro/cena.ts`. Proteção contra erro e GLB: vêm de `estrada/Seguro`, `estrada/glbUso`.

**Câmera** — `interior/motor.tsx` (`Camera`: câmera de cinema por plano, `olhar` arrastando), `estrada/Cinema` (lente, fora do escopo, usado por Interior/viagem/Trincheiras), `Trincheiras.tsx › Mundo` (câmera em 3ª pessoa própria), `metro/cena.ts` (câmera própria), `PocoTerror.tsx` (1ª pessoa). O "cinema" (corte pro lugar) é um estado da página (`cinemaReal`) repassado pra estrada.

**Controles** — Toque/arrasto: `Interior.tsx` (olhar, toque livre), `interior/comum.tsx › Toque`, `sinuca/Sinuca.tsx` (puxar taco), `grafite/motor.ts` (ligar pontos), `metro/Metro.tsx`. Teclado: `Trincheiras.tsx`, `metro/Metro.tsx`, `sinuca/jogo.ts`, `Elevador.tsx`, `PocoTerror.tsx`, `viagem.tsx`, `chat.tsx`, `Caderno.tsx`. Voz (microfone): `ligacao.tsx`. Cada minijogo lê o próprio controle; não há um módulo de controles comum.

**Física e colisão** — `sinuca/fisica.ts` (bolas, 2D), `trincheiras/fisica.ts` + `moto.ts` (patins, BMX, skate, moto; colisão com torres em `mapa.ts › batenaTorre`), `metro/jogo.ts` (fuga, empurrar caixas), `metro/mundo.ts` (planta/limites). Todos em "passo fixo" e sem React (dá pra testar sem tela: `scripts/sim-*.ts` usam os das trincheiras). Ciclo: `trincheiras/fisica.ts ⇄ moto.ts`.

**Áudio e música** — `som.ts` (centro: 65 importadores), `tons.ts`, `som-carro.ts`, `metro/som.ts`, `sinuca/som.ts`, `grafite/spray.ts`, `programa.ts` + `radio.ts` (rádio), sons soltos em `chegada.tsx` e `salas/Djembe.tsx`, `salas/Elevador.tsx › useSom`, `salas/GaleriaElla.tsx › useAudioCasa`. Por baixo de tudo, `lib/mesa.ts` (o AudioContext e os 4 canais). `som.ts` importa de `disco/trilha.ts`, `disco/musicaContinua.ts`, `lib/mesa`, `lib/analytics`. Ciclo: `som.ts ⇄ tons.ts` (tons.ts pega o tipo `Tom` de som.ts; som.ts pega a tabela de tons.ts).

**Interface** — `os.tsx` (celular), `telas.tsx`, `loja.tsx`, `capa.tsx`, `roupasVintage.tsx`, `recursos.tsx`, `objetos.tsx`, `plataformas.tsx`, `Trancado.tsx`, `linha.css`, e os pedaços de tela dentro de `page.tsx` (painel de missões, dormir, caixa da missão, avisos). Ciclo: `os.tsx ⇄ recursos.tsx` (os usa `JardimFundo`; recursos usa `AppTopo`).

**Minigames**
- Sinuca: `sinuca/*` → usado por `disco/SinucaBar`, `disco/pecas/SinucaMissao`.
- Metrô (fuga): `metro/*` → usado por `disco/MetroFuga`, `disco/MetroTuneis`, `estrada/Corrida`, `estrada/Linha9`.
- Grafite: `grafite/*` → usado por `disco/Grafite`, `trincheiras/geo.ts`, `atlasParedes.ts`, `page.tsx`.
- Trincheiras (corrida de patins/BMX/skate/moto + passeio): `trincheiras/*` → aberto por `disco/tuneis.ts`; `Pilotos.tsx` também na estrada.
- Provas (regar, sintonia, respira, espelho, caderno, violão): `provas.tsx` → `chat.tsx`, `cena.tsx`, `os.tsx`, `page.tsx` (peças das missões), estrada.
- Gestos das cenas (copos, dança, fuga, silêncio, ordem): `cena.tsx` (2D) e as salas 3D (`GESTOS_3D` no registro).
- Os outros minijogos (basquete, pingpong, ginástica, batida, feira, show) moram em `disco/` e `app/ginasio`, mas é o `page.tsx` que abre e fecha todos.

**Puzzles** — não há um sistema de puzzle separado. O que existe: a ordem dos letreiros (`cena.tsx › Ordem`, `salas/Beco.tsx`), o grafite de ligar pontos (`grafite/motor.ts`), as provas (`provas.tsx`), e na história do disco as peças/portas (em `disco/`).

**Narrativa e diálogos**
- Jogo do disco: as cenas (`cenas.ts` + `cena.tsx` + `interior/bus.ts` + salas), as falas soltas `falaIntro` no `page.tsx` (muitas escritas direto no código, ex. "uma kombi velha subiu do subúrbio…"), `VOZES` de `roteiros.ts`, e o resto em `disco/`.
- Jogo velho: `roteiros.ts` (conversas), `chat.tsx` (mostra), `ligacoes.ts` + `ligacao.tsx` (ligações), `missoes.ts` (o fio de missões), `tutorial.ts`, `nucleo.tsx`, `chegada.tsx`, `viagem.tsx`, `telas.tsx`.
- Ciclo grande (do `docs/ARQUITETURA.md`): `estado.ts ⇄ ligacoes.ts ⇄ missoes.ts ⇄ os.tsx ⇄ recursos.tsx ⇄ roteiros.ts`. Por quê: `estado.ts` precisa de `ROTEIROS` e `montarFio` (pra consertar save velho); `missoes.ts` precisa de `jogoVelho()` que mora em `roteiros.ts`; `roteiros.ts` pega um tipo de `missoes.ts`; `os.tsx` pega `sequencia` do `estado.ts`; `recursos.tsx` pega `AppTopo` do `os.tsx`. Contando também os imports "só de tipo", o nó é maior: 32 arquivos amarrados (inclui `som.ts`, `tons.ts`, `economia*.ts`, `discos.ts`, `cenas.ts`, `provas.tsx`, `metro/som.ts`, `metro/Metro.tsx` e uns 15 de `disco/`/`estrada/`). A maioria desses laços extras é só de tipo (não quebra o jogo), mas amarra os arquivos.

**Outros**: o caderno do dono (`Caderno.tsx`, `congelar.ts`, `replay.ts`, `parte.ts`); dinheiro (`economia.ts`, `economia-rascunho.ts`, `discos.ts`); tempo e mundo (`relogio.ts`, `ceu.ts`, `clima.ts`, `rede/*`); o ciclo `interior/Interior.tsx ⇄ interior/registro.ts` (registro baixa o Interior adiantado com `import()`, Interior lê a lista do registro — inofensivo, é só pra baixar antes).

#### Problemas

1. **`page.tsx` faz tudo.** 3.259 linhas; o componente `LinhaPage` sozinho tem ~2.930 linhas, 75 estados, 89 efeitos, 50 refs, ~120 linhas só de import (puxa ~100 arquivos de `disco/`, além de `../ginasio/*` e `../teste/atalhos`). Mistura: save, rádio, relógio, missões do velho, missões do disco, feira, shows, final, oficina, trincheiras, elevador, posto, testes. Qualquer mudança aqui arrisca quebrar outra parte; é o arquivo que mais causa "mexi numa coisa e quebrou outra".
2. **Não existe um "estado de cena" único.** A cena atual é deduzida de ~35 variáveis. A pausa da estrada junta 17 condições numa linha; `emSala` junta 5. Fácil esquecer uma (ex.: abrir duas coisas por cima uma da outra).
3. **Dois jogos no mesmo código.** O jogo velho (~3.600 linhas: `chat.tsx`, `ligacao(s)`, `nucleo.tsx`, `chegada.tsx`, `viagem.tsx`, `tutorial.ts`, `missoes.ts`, partes de `telas.tsx`/`os.tsx`/`roteiros.ts`) está desligado no disco mas é importado direto pelo `page.tsx`, então baixa junto pra todo mundo. E `page.tsx` tem 24 `!HIST` + 4 `!D` misturando os dois.
4. **`som.ts` grande demais** (1.534 linhas, 65 importadores, 5 classes). `PistaSom` sozinha tem ~400 linhas.
5. **Som duplicado.** `metro/som.ts`, `sinuca/som.ts`, `grafite/spray.ts` e `som-carro.ts` cada um cria o próprio "buffer de ruído" e o próprio "envelope" (mesmo código copiado; os 3 primeiros começam com o mesmo comentário). `chegada.tsx`, `Djembe.tsx`, `Elevador.tsx › useSom` e `GaleriaElla.tsx › useAudioCasa` sintetizam som à parte também. Todos usam o mesmo `audioCtx()` (isso está certo), só o ajudante é que se repete. E há dois `silenciar` diferentes (`som.ts` e `grafite/spray.ts`).
6. **`vib` (vibrar o celular) mora em `som-carro.ts`** e é usada por 20 arquivos que não têm carro (sinuca, bar, cenas, tambor…).
7. **Materiais das salas repetidos.** `matsBar` (Bar.tsx) e `matsGaleria` (GaleriaElla.tsx) copiam `matsSala` de `interior/modelo.tsx` (só muda a opacidade do vidro, que `matsSala` já aceita como parâmetro). Mesma coisa com `BarModelado`/`GaleriaModelada` vs `SalaGlb`.
8. **Ciclos de import**: `som.ts ⇄ tons.ts`; `estado ⇄ ligacoes ⇄ missoes ⇄ os ⇄ recursos ⇄ roteiros` (o de verdade, sem contar tipos: `os ⇄ recursos` e `missoes → roteiros → (tipo) missoes`); `interior/Interior ⇄ registro`; `trincheiras/fisica ⇄ moto` (novo, não está no ARQUITETURA.md).
9. **`docs/ARQUITETURA.md` está velho**: diz que `page.tsx` tem 1.250 linhas (hoje 3.259) e `som.ts` 745 (hoje 1.534). Precisa rodar `bun run mapa` de novo.
10. **Arquivos fora do lugar**: `ceu.ts`, `clima.ts`, `rede/*` (só a estrada e `/cidade` usam); `Trancado.tsx` (usado por 5 apps diferentes); `Djembe.tsx` dentro de `salas/` sem ser sala; `parteTeste.ts` (ferramenta de teste no meio do jogo); a pintura de grafite dentro de `trincheiras/geo.ts`; `grafite.css` em `grafite/` mas só usado por `disco/`.
11. **Nomes que confundem**: `cena.tsx` × `cenas.ts` × `metro/cena.ts`; `posto.tsx` × `interior/salas/Posto.tsx`; `missoes.ts` × `disco/missoes.ts`; `economia-rascunho.ts` (vivo, não rascunho); `fisica.ts` em sinuca e trincheiras.
12. **Arquivos/funções que fazem muitas coisas**: `chat.tsx › ChatVelho` (~580 linhas), `trincheiras/geo.ts` (malhas + grafite), `Trincheiras.tsx` (HUD + 3D + elevadores + terror), `GaleriaElla.tsx` (898 linhas, 23 componentes), `linha.css` (3.193 linhas pra tudo).
13. **Código morto por dentro**: `ligarChuva`/`volumeChuva` vazias em `som.ts`; `CHAVE_SAVE_ANTES` (migração antiga).
14. **Textos de narrativa espalhados no código**: várias falas ("222 FM", D-Bee, mecânico) estão escritas direto no `page.tsx`, não num arquivo de roteiro — difícil pro dono achar e mudar.

#### Proposta de reorganização (só desta área)

Ideia: **uma pasta por cena, um arquivo por sistema.** O `page.tsx` vira só o "porteiro" que decide qual cena está aberta.

1. **Um estado de cena só.** Criar `app/linha/jogo/cenaAtual.ts` com um tipo único (`{ t: "estrada" } | { t: "sala", ... } | { t: "trincheiras", ... } | { t: "show", ... } | { t: "minijogo", qual } ...`) e uma função `abrir(cena)` / `fechar()`. Os ~35 `useState` de cena saem de `page.tsx` e viram esse um. `corridaPausada` e `emSala` passam a ser perguntas simples sobre a cena atual.
2. **`page.tsx` dividido:**
   - save (carregar, gravar com folga, `vivo`, `onHora`, `onTanque`, `onSinal`, `onAgua`) sai de `page.tsx` e vai para `app/linha/jogo/useSave.ts`.
   - rádio (`tocarRadio`, `proxRadio`, efeitos das rádios por zona, widget) sai de `page.tsx` e vai para `app/linha/radio/useRadio.ts`.
   - avisos (`avisar`, fila) sai e vai para `app/linha/ui/useAvisos.ts`.
   - `onHistoria`, `abrirCena` (ramo disco), `chegouNaMissao`, `abrirPortaDe`, `pegarMissao`, `missaoDoSave`, `feiraDoSave`, `confShow` saem e vão para `app/linha/disco/roteador.ts` (o "o que abre quando a Kombi chega em X").
   - cada bloco de tela por cima (show, letra, batida, basquete, esportes, oficina, feira, final, entrega, trincheiras + grafite + show/metro dos túneis) sai do JSX de `page.tsx` e vira um componente em `app/linha/cenas/<nome>/` que recebe a cena atual e chama `fechar()`.
   - `useFixo`, `useMesmo`, `RelogioVivo` saem e vão para `hooks/` (ou `app/linha/jogo/ganchos.ts`).
   - `FeiraOfertas` vai para `disco/FeiraOfertas.tsx`; `OuvirFim` vai para `disco/OuvirFim.tsx`.
   - falas escritas no `page.tsx` ("222 FM", D-Bee, mecânico) vão para um arquivo de texto em `disco/` (ex.: `disco/falasDaCidade.ts`).
3. **Jogo velho numa pasta só:** `chat.tsx`, `ligacao.tsx`, `ligacoes.ts`, `nucleo.tsx`, `chegada.tsx`, `viagem.tsx`, `tutorial.ts`, `missoes.ts`, `ROTEIROS`/`ECOS`/`BOAS_VINDAS` (de `roteiros.ts`), `Entrada`/`Bloqueio`/`Mapa`/`Final` (de `telas.tsx`), `N3xo`/`chamados`/`LEGADO`/`APPS_VELHOS` (de `os.tsx`) e `acertarPausas` (de `estado.ts`) vão para `app/linha/velho/`. Os efeitos de ligação/invasão/grupo/tutorial do `page.tsx` vão para `app/linha/velho/useJogoVelho.ts`, carregado com `dynamic()` só quando `jogoVelho()` for verdadeiro. (Decisão de negócio pro dono: se o jogo velho não vai mais voltar, essa pasta inteira pode ser arquivada.)
4. **Chave do modo e vozes:** `jogoVelho()` + `VELHO_NO_DISCO` saem de `roteiros.ts` e vão para `app/linha/jogo/modo.ts` (junto de `qualMapa`); `VOZES` sai de `roteiros.ts` e vai para `app/linha/vozes.ts`. Isso desfaz o ciclo `estado ⇄ missoes ⇄ roteiros`.
5. **Save sem amarras:** o tipo `Save` sai de `estado.ts` e vai para `app/linha/jogo/tipos.ts` (só o formato, sem lógica). `estado.ts` fica só com carregar/gravar/apagar. Desfaz boa parte do nó de 32 arquivos (muitos só precisam do tipo).
6. **Som numa pasta `app/linha/som/`:** `som.ts` vira `som/index.ts` (só reexporta) + `som/mixagem.ts` (abafar, silenciar, fazerMusica, mudo), `som/efeitos.ts` (gota, corda, moeda, vento…), `som/player.ts`, `som/voz.ts`, `som/disco.ts`, `som/pistaSom.ts`, `som/radioAntiga.ts`, `som/tom.ts` (+ `tons.ts` e o tipo `Tom` → acaba o ciclo som⇄tons). `som/ruido.ts` novo com o buffer de ruído e o envelope, usado por `metro/som.ts`, `sinuca/som.ts`, `grafite/spray.ts`, `som-carro.ts`. `vib`/`tremor` saem de `som-carro.ts` e vão para `som/vibrar.ts`. `montarMotor`/`montarPatins` (o resto de `som-carro.ts`) vão para `estrada/somMotor.ts`. Apagar `ligarChuva`/`volumeChuva`.
7. **Interface:** `Trancado.tsx` + `trancado.css` vão para `components/Trancado.tsx`. `AppTopo`, `AppJanela`, `Volta` saem de `os.tsx` e vão para `app/linha/ui/App.tsx` (desfaz `os ⇄ recursos`). `linha.css` é dividido: `ui/celular.css`, `ui/chat.css` (velho), `cenas/cena.css`, `ui/paineis.css`.
8. **Salas:** `matsBar` e `matsGaleria` saem de `Bar.tsx`/`GaleriaElla.tsx` e passam a usar `matsSala(op)` de `interior/modelo.tsx`; `BarModelado`/`GaleriaModelada` passam a usar uma versão de `SalaGlb` que aceita materiais extras. `salas/Djembe.tsx` sai de `salas/` e vai para `interior/pecas/Djembe.tsx`. Em `GaleriaElla.tsx`, `Cavalete`/pintura vão para `salas/galeria/Cavalete.tsx` e `Planta`/`CopaCannabis` para `salas/galeria/Planta.tsx`. `posto.tsx` vira `interior/PostoCena.tsx`.
9. **Cenas de lugar:** `cena.tsx`, `cenas.ts`, `CenaFilme.tsx`, `filmes.ts` vão para `app/linha/cenas/lugar/` (`CenaLugar.tsx`, `textos.ts`, `Filme.tsx`, `filmes.ts`).
10. **Mundo:** `ceu.ts`, `clima.ts`, `relogio.ts` e `rede/rede.ts` + `rede/terreno.ts` vão para `app/linha/mundo/` (ou `estrada/`), já que quem usa é a estrada e `/cidade`.
11. **Grafite:** a parte de pintura de `trincheiras/geo.ts` (`pintarTag`, `pintarGrafite`, `pintarTagLivre`, `texturaAtlas`, `repintar`, `definirGrafitesAssinados`, `assinarGrafiteNaParede`, `lugaresGrafite`, `grafitePerto`, `paredesLivres`, `paredeLivrePerto`, `geoParedesLivres`) sai e vai para `trincheiras/grafiteNaParede.ts` (ao lado de `atlasParedes.ts`). `grafite/grafite.css` vai pra junto de `disco/Grafite.tsx`.
12. **Trincheiras:** em `Trincheiras.tsx`, o HUD/menus (escolha do veículo, cadeados, elevadores) saem para `trincheiras/Hud.tsx`; `Mundo` fica sozinho em `trincheiras/Mundo.tsx`. Quebrar o ciclo `fisica ⇄ moto` passando os tipos `Entrada`/`Estado` para `trincheiras/tipos.ts`.
13. **Ferramentas:** `parteTeste.ts` vai para `app/teste/parteTeste.ts`. `Caderno.tsx`, `congelar.ts`, `replay.ts`, `parte.ts` vão para `app/linha/caderno/`. `economia-rascunho.ts` é renomeado para `economia-numeros.ts`.
14. **Rádio:** `radio.ts`, `programa.ts` e `Radio` (de `telas.tsx`) vão para `app/linha/radio/`.

Ordem sugerida (do menor risco pro maior): 13 → 7 → 6 → 4/5 → 8–12 → 3 → 2 → 1. Depois de cada passo: `bun run typecheck`, `bun run test` e `bun run mapa` pra conferir que os ciclos diminuíram.

### Anexo D: as outras salas de app/ (B4TIDA, GUITAR DRIVER, carro antigo, editores…)



Como ler: o jogo de hoje é o `/linha`. O endereço `/` manda direto pro `/linha`
(next.config.mjs, `redirects`), então o celular antigo (`app/page.tsx`, a "v1")
**ninguém mais vê**. Tudo que só era aberto a partir dele ficou sem porta.

As salas chegam no jogo de três jeitos:
1. **Pelo celular do jogo** (`app/linha/os.tsx`, lista `APPS`): o app abre numa
   janela por cima do jogo (um iframe, `AppJanela`). Aparecem hoje: NECTAR
   (`/nectar`), B4TIDA (`/batida`), GUITAR DRIVER (`/neon-tiles`), SINT0NIA
   (`/sintonizador`), FR3Q_ (`/spotify/auto-chuva`), //LOOP (`/tiktok/feed`),
   STR34M (`/youtube/cidade-neon`). Estão na lista mas **escondidos**
   (`ESCONDIDOS`, desde 06/10 e 14/10): museu, feel-good, galeria, sala branca,
   fliperama.
2. **Pelas portas do mundo** (`app/linha/paginas.ts` e `app/linha/disco/abertos.ts`):
   chegou perto, entra. Ginásio (`/ginasio`), galeria (`/galeria`), casa de
   shows (`/casa-de-shows`), fliperama (`/fliperama`) e o estúdio (`/batida`).
   A estrada (`app/linha/estrada/Corrida.tsx`, `CARREGAR_PAGINA`) já baixa essas
   páginas durante a cutscene de entrada.
3. **Por peças importadas direto** pelo código do jogo (sem abrir a página):
   os jogos do fliperama, os esportes do ginásio, o motor do GUITAR DRIVER, o
   trilho do parque, as obras e o som da galeria, os tipos e o "exportar" da B4TIDA,
   os atalhos de teste.

Total desta área: 33 pastas, ~31.300 linhas. As maiores: batida (57 arquivos,
7.530 linhas), neon-tiles (11, 4.130), drive (1 arquivo, 2.528), teste (17, 1.719).

#### Arquivos

##### app/batida — a B4TIDA (estúdio de música; é uma ferramenta, não uma cena do jogo)
- `app/batida/page.tsx` (21 linhas) — a porta do estúdio: abre o estúdio novo (v2); com `?tranca=` mostra só o cadeado. É aberta pelo celular (B4TIDA), pela porta "o estúdio" do subúrbio (abertos.ts) e em janela por `linha/estrada/KombeatStudio.tsx`, `linha/disco/BatidaCasa.tsx` e `linha/disco/BatidaMissao.tsx`. **FICA**
- `app/batida/layout.tsx` (29) — embrulha todas as telas da B4TIDA: pausa a música do jogo, cala o rádio do carro e liga o "CurrentSongProvider" da versão antiga. **VIRA OUTRA COISA**: ficar só com o "pausa/cala" — hoje ele cria o motor de som da v1 (`lib/engine.ts`, um AudioContext a mais) mesmo quando a pessoa só usa o estúdio v2.
- `app/batida/estudio/Estudio.tsx` (705) — o estúdio numa tela só (v2): seções, arranjo, faixas, gravar, mandar a música pra cidade; conversa com a missão do jogo por mensagem (`batida-missao`). **FICA** (grande; ver Funções)
- `app/batida/estudio/Gaveta.tsx` (406) — a gaveta do instrumento embaixo: tocar, editar a grade, trocar o som, gravar voz. **FICA**
- `app/batida/estudio/armazem.ts` (86) — guarda as músicas no aparelho (IndexedDB `b4tida-estudio`) e converte as da versão antiga. **FICA**
- `app/batida/estudio/climas.ts` (57) — "começa no clima de…": música já pronta no BPM e no tom de cada faixa do LU2CA. **FICA**
- `app/batida/estudio/exportar.ts` (173) — renderiza, masteriza e gera WAV/MP3 com a marca. Também usado pelo jogo (`linha/disco/beatDoCaminho.ts`). **FICA**
- `app/batida/estudio/motor.ts` (307) — o relógio e a mesa de som do estúdio (toca à frente do tempo, sem atraso). **FICA**
- `app/batida/estudio/sons.ts` (201) — os sons: timbres da v1 + o pack Cidade Neon tirado das stems + instrumentos ancestrais do jogo (importa de `linha/disco`). **FICA**
- `app/batida/estudio/tipos.ts` (94) — o "desenho" de uma música (faixas, seções, eventos). Também usado pelo jogo (`BatidaMissao.tsx`, `beatDoCaminho.ts`). **FICA**
- `app/batida/estudio/voz.ts` (183) — gravar voz sem atraso (calibra o atraso do microfone). **FICA**
- `app/batida/estudio/estudio.css` (166) — o visual do estúdio. **FICA**
- `app/batida/biblioteca/page.tsx` (155) — só pro LU2CA: ouvir o que as pessoas mandaram, marcar destaque pra rádio, abrir no estúdio. Aberta pelo botão "biblioteca" do estúdio (só aparece com a marca `b4tida-admin` no aparelho). **FICA**
- `app/batida/bateria/page.tsx` (132) — tela antiga (v1) da bateria. **DESCARTE**: o estúdio v2 é a entrada desde 13/10 ("as telas por instrumento da v1 continuam nas rotas antigas", page.tsx); nenhuma tela do repo leva a `/batida/bateria` (a busca por "/batida/" só acha `/batida/biblioteca` e a pasta de sons).
- `app/batida/baixo/page.tsx` (167) — tela antiga do baixo. **DESCARTE**: mesma prova (ninguém leva até ela).
- `app/batida/guitarra/page.tsx` (18) — tela antiga da guitarra. **DESCARTE**: mesma prova.
- `app/batida/guitarra/pro/page.tsx` (17) — guitarra "pro" antiga. **DESCARTE**: só a própria v1 leva até ela (ModeToggle).
- `app/batida/piano/page.tsx` (19) — tela antiga do synth. **DESCARTE**: mesma prova.
- `app/batida/piano/pro/page.tsx` (17) — synth "pro" antigo. **DESCARTE**: mesma prova.
- `app/batida/pad/page.tsx` (19) — tela antiga do pad. **DESCARTE**: mesma prova.
- `app/batida/pad/pro/page.tsx` (17) — pad "pro" antigo. **DESCARTE**: mesma prova.
- `app/batida/voz/page.tsx` (333) — gravação de voz antiga (MediaRecorder). **DESCARTE**: substituída por `estudio/voz.ts`; nenhuma tela leva até ela.
- `app/batida/mixagem/page.tsx` (125) — mixagem e exportar da v1. **DESCARTE**: substituída por `estudio/exportar.ts`; nenhuma tela leva até ela.
- `app/batida/components/AddTrackBar.tsx` (40) — botão "adicionar faixa" da v1. **DESCARTE**: só as telas v1 usam.
- `app/batida/components/AutoplayPicker.tsx` (35) — escolha de padrão automático da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/BarLengthPicker.tsx` (36) — escolha de compassos da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/BarPager.tsx` (42) — paginação de compassos da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ChordInstrumentPage.tsx` (242) — a tela-modelo dos instrumentos de acorde da v1. **DESCARTE**: só guitarra/piano/pad v1 usam.
- `app/batida/components/ChordPalette.tsx` (42) — paleta de acordes v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ChordStepStrip.tsx` (67) — trilho de acordes v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ChordTray.tsx` (92) — bandeja de acordes v1 (pro). **DESCARTE**: só a v1 usa.
- `app/batida/components/GuitarFretboard.tsx` (311) — o braço da guitarra desenhado (v1). **DESCARTE**: só a v1 usa (dá pra reaproveitar o desenho se um dia o estúdio quiser braço).
- `app/batida/components/InstrumentHeader.tsx` (48) — cabeçalho das telas v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/InstrumentIcon.tsx` (81) — ícones de instrumento. **DESCARTE**: nenhum arquivo importa.
- `app/batida/components/ModeToggle.tsx` (52) — troca "tocar/pro" da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/PhoneShell.tsx` (16) — moldura de celular. **FICA** enquanto a biblioteca usar (ela usa); o resto é v1.
- `app/batida/components/PianoKeyboard.tsx` (180) — teclado v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/ProChordPage.tsx` (239) — tela-modelo "pro" da v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/StepGrid.tsx` (74) — grade de passos v1. **DESCARTE**: só bateria/baixo v1 usam.
- `app/batida/components/TimbrePicker.tsx` (46) — escolha de timbre v1. **DESCARTE**: só a v1 usa.
- `app/batida/components/VoicingStepGrid.tsx` (83) — grade de voicing v1. **DESCARTE**: só a v1 usa.
- `app/batida/lib/CurrentSongContext.tsx` (184) — a "música atual" da v1 (4 slots + motor v1). **VIRA OUTRA COISA**: só a biblioteca (pra abrir música antiga) e a v1 usam; trocar pela conversão do `armazem.ts` e tirar do layout.
- `app/batida/lib/engine.ts` (221) — motor de som da v1. **DESCARTE** junto com a v1 (só o CurrentSongContext usa).
- `app/batida/lib/format.ts` (12) — nome do timbre pra mostrar. **DESCARTE**: só `mixagem` (v1) usa.
- `app/batida/lib/patterns.ts` (53) — padrões automáticos v1. **DESCARTE**: só componentes v1 usam.
- `app/batida/lib/useNoteTray.ts` (53) — bandeja de notas v1. **DESCARTE**: só componentes v1 usam.
- `app/batida/lib/render.ts` (119) — render offline da v1. **FICA** enquanto a biblioteca tocar músicas antigas (a biblioteca usa).
- `app/batida/lib/storage.ts` (57) — os 4 slots antigos (IndexedDB `b4tida-db`). **FICA** (o estúdio v2 lê uma vez pra converter).
- `app/batida/lib/biblioteca.ts` (77) — ler/marcar as músicas mandadas. **FICA**
- `app/batida/lib/synths.ts` (736) — todos os sons sintetizados (bateria, baixo, guitarra, piano, pad). Usado pelo v2 (`estudio/sons.ts`). **FICA** (grande; ver Funções)
- `app/batida/lib/theory.ts` (123) — teoria musical (escalas, acordes, notas). **FICA**
- `app/batida/lib/mixgraph.ts` (138) — reverb/delay compartilhados. **FICA**
- `app/batida/lib/dsp.ts` (77) — efeitos de áudio. **FICA**
- `app/batida/lib/amostras.ts` (105) — carregar amostras das faixas. **FICA**
- `app/batida/lib/timbres-faixas.ts` (147) — timbres tirados das faixas. **FICA**
- `app/batida/lib/climas.ts` (74) — climas das faixas (tom, BPM). **FICA**
- `app/batida/lib/types.ts` (181) — tipos da v1, ainda usados pelo v2 (`sons.ts`, `armazem.ts`). **FICA**

##### app/neon-tiles — GUITAR DRIVER (jogo de tocar as faixas; o motor também é usado pelos shows do jogo)
- `app/neon-tiles/page.tsx` (587) — o GUITAR DRIVER inteiro: carreira de palcos, show, loja, cachê. Aberto pelo celular. **FICA**
- `app/neon-tiles/cena.ts` (1.150) — desenha tudo em 2D: palco, banda, galera, braço com as notas, HUD, cutscenes. Importado pelos shows do jogo (`linha/disco/Show.tsx`, `ShowCorda.tsx`, `ShowAfinador.tsx`, `ShowBanda.tsx`). **VIRA OUTRA COISA**: é o motor de show do jogo inteiro; mudar pra uma pasta compartilhada (ver Proposta).
- `app/neon-tiles/cenarios.ts` (235) — o cenário de cada lugar atrás do palco. **FICA** (vai junto com cena.ts)
- `app/neon-tiles/dados.ts` (258) — faixas, palcos, instrumentos, save (`cn-guitar-driver`). Importado pelos shows do jogo. **VIRA OUTRA COISA**: separar o que é da carreira do GUITAR DRIVER do que é dado de faixa usado pelos shows.
- `app/neon-tiles/motor.ts` (92) — as regras do show (acertou/errou, frases de NEON). Importado pelos shows do jogo. **VIRA OUTRA COISA**: vai pra pasta compartilhada.
- `app/neon-tiles/som.ts` (225) — o som em camadas (a sua parte some quando erra), áudio cifrado. Importado pelos shows e por `beatDoCaminho.ts`. **VIRA OUTRA COISA**: vai pra pasta compartilhada.
- `app/neon-tiles/instrumentos.ts` (466) — guitarras e baixos desenhados como os de verdade (SVG). Importado pelos shows. **FICA** (vai junto)
- `app/neon-tiles/menus.tsx` (541) — as telas fora do show: título, carreira, setlist, loja, opções, calibrar, resultado. **FICA**
- `app/neon-tiles/editor.tsx` (236) — editor de notas pro LU2CA ajustar cada música. **FICA** (ferramenta do dono dentro do jogo)
- `app/neon-tiles/neon.ts` (99) — o dinheiro (Água$): dentro do jogo pede ao jogo por mensagem (`cn-neon`, `cn-pop`); sozinho mexe no save. Usado por fliperama, ginásio, galeria, pintar, parque. **VIRA OUTRA COISA**: é a carteira de todas as salas; não deveria morar dentro do GUITAR DRIVER (ver Proposta).
- `app/neon-tiles/gd.css` (241) — visual do GUITAR DRIVER. **FICA**

##### app/fliperama — as máquinas retrô
- `app/fliperama/page.tsx` (96) — o salão do fliperama (ficha, recorde, cadeado). Porta do mundo (paginas.ts, depois de Rollercoaster). O comentário do topo ("ainda solto da cidade") está velho. **FICA**
- `app/fliperama/linha9.tsx` (250) — o comilão no labirinto do metrô. Também abre no jogo (`linha/disco/pecas/Maquina.tsx`). **FICA**
- `app/fliperama/invasores.tsx` (157) — invasores (outdoors do Núcleo). Também no jogo. **FICA**
- `app/fliperama/quebra.tsx` (134) — quebra-tijolos (QUEBRA-NEON). Também no jogo. **FICA**
- `app/fliperama/atravessa.tsx` (122) — o sapo atravessando a avenida. Também no jogo. **FICA**
- `app/fliperama/pingue.tsx` (120) — pong de dois DJs. Também no jogo. **FICA**
- `app/fliperama/predio.tsx` (110) — blocos que caem (o prédio). Também no jogo. **FICA**
- `app/fliperama/cobra.tsx` (107) — a Kombi cobrinha. Também no jogo. **FICA**
- `app/fliperama/oito.ts` (56) — o som 8 bits (usa a mesa de som do jogo, `lib/mesa`). **FICA**
- `app/fliperama/controle.ts` (37) — deslizar o dedo / setas. **FICA**
- `app/fliperama/fliperama.css` (20) — visual. **FICA**

##### app/ginasio — basquete, pingue-pongue, cama elástica
- `app/ginasio/page.tsx` (72) — o menu do ginásio (paga Água$). Porta do mundo (paginas.ts e abertos.ts). O comentário do topo ("ainda não está ligado à cidade") está velho. **FICA**
- `app/ginasio/basquete.tsx` (263) — basquete 3D (força, tabela, bola de fogo). Também carregado direto pelo jogo (`linha/page.tsx`, a quadra). **FICA**
- `app/ginasio/pingpong.tsx` (264) — pingue-pongue 3D. Também no jogo. **FICA**
- `app/ginasio/cama.tsx` (235) — cama elástica 3D. Também no jogo. **FICA**
- `app/ginasio/alohan.tsx` (20) — o Alohan em pé do lado do jogo (usa o boneco do jogo, `linha/interior/comum`). **FICA**
- `app/ginasio/sons.ts` (47) — sons sintetizados (bola, rede, torcida). **FICA**
- `app/ginasio/ginasio.css` (38) — visual. **FICA**

##### app/galeria — a galeria (andar entre quadros, mercado, pintar)
- `app/galeria/page.tsx` (32) — porta da galeria (carrega o 3D só quando entra). Porta do mundo. **FICA**
- `app/galeria/GaleriaScene.tsx` (389) — a galeria 3D: andar, quadros, as suas obras à venda, botão "pintar". **FICA**
- `app/galeria/Mercado.tsx` (104) — visitantes que andam, olham e fazem oferta. **FICA**
- `app/galeria/obras.ts` (29) — as obras que você pinta (localStorage `cn-galeria-obras`). Também usado pela casa da Ella no jogo (`linha/interior/salas/GaleriaElla.tsx`). **FICA**
- `app/galeria/pintar/page.tsx` (254) — pintar e expor; a tela toca música. Só a galeria (botão) e o /teste levam até ela. **FICA** (mas ver Problemas: a casa da Ella já faz a mesma coisa dentro do jogo)
- `app/galeria/pintar/som.ts` (85) — o som da tela (cor = instrumento, altura = nota). Também usado pela casa da Ella. **FICA**
- `app/galeria/pintar/pintar.css` (42) — visual. **FICA**

##### app/casa-de-shows — o show da noite
- `app/casa-de-shows/page.tsx` (69) — escolhe quem toca hoje, o público pela popularidade, só toca faixa já lançada (T-21). Porta do mundo (paginas.ts; abertos.ts "o palco" e "o palco do deserto"). **FICA**
- `app/casa-de-shows/Show.tsx` (105) — o palco 3D, luzes, telão e a pista pulando. **FICA**
- `app/casa-de-shows/shows.css` (11) — visual. **FICA**

##### app/parque — protótipo do parque de diversões
- `app/parque/page.tsx` (131) — o parque a pé + montanha-russa (paga Água$). Só o /teste (fora da produção) e o /cidade (que também está solto) levam até ele. **VIRA OUTRA COISA**: protótipo; o parque de verdade do jogo é `linha/estrada/Parque.tsx`. Mover pra área de protótipos.
- `app/parque/Passeio.tsx` (406) — andar a pé no parque em 3ª pessoa (roda-gigante, carrossel, gente). **VIRA OUTRA COISA**: protótipo (o jogo não usa).
- `app/parque/montanha.tsx` (284) — montanha-russa em 1ª pessoa. **VIRA OUTRA COISA**: protótipo (o jogo faz a volta no mapa, em `linha/estrada/Parque.tsx`).
- `app/parque/lugares.ts` (13) — onde fica cada brinquedo. **VIRA OUTRA COISA**: vai junto do protótipo.
- `app/parque/trilho.ts` (83) — o traçado e a física da montanha-russa. Usado pelo jogo (`linha/estrada/Parque.tsx`). **VIRA OUTRA COISA**: mudar pra dentro do jogo.
- `app/parque/sons.ts` (65) — corrente, vento, sino. Usado pelo jogo. **VIRA OUTRA COISA**: mudar pra dentro do jogo.
- `app/parque/parque.css` (47) — visual do protótipo. **VIRA OUTRA COISA**: vai junto do protótipo.

##### app/nectar — NECTAR, a leitura (quiz "qual é o seu nectar")
- `app/nectar/page.tsx` (271) — a leitura: perguntas, aura, cerimônia, resultado (uma campanha das faixas). Aberta pelo celular (NECTAR) e pelo chat do jogo. **FICA** (néctar é a carro-chefe)
- `app/nectar/leitura.ts` (355) — as perguntas, os caminhos e a conta do resultado. **FICA**
- `app/nectar/formas.tsx` (310) — os jeitos de responder (tocar no quarto, régua, segurar, cores…). **FICA**
- `app/nectar/visuais.tsx` (177) — desenhos neon em SVG. **FICA**
- `app/nectar/originkit.tsx` (65) — animações de texto (sobe, rasga). **FICA**
- `app/nectar/som.ts` (107) — som próprio (AudioContext próprio, fora da mesa do jogo). **FICA** (ver Problemas)
- `app/nectar/layout.tsx` (9) — fontes da leitura. **FICA**
- `app/nectar/nectar.css` (241) — visual. **FICA**

##### app/cidade — a "cidade nova" (motor do mapa livre, etapa 2)
- `app/cidade/page.tsx` (14) — abre o motor. O próprio arquivo diz: "ainda solto do jogo: nada leva até aqui". **VIRA OUTRA COISA**: protótipo; mover pra área de protótipos com guarda de produção (hoje abre em lu2ca.art/cidade pra qualquer um). Candidato a descarte se o mapa "disco" já substituiu.
- `app/cidade/Jogo.tsx` (242) — a Kombi andando pela rede de ruas, mapa grande, destino, rádio. **VIRA OUTRA COISA**: mesmo caso.
- `app/cidade/Cena.tsx` (320) — o 3D: relevo, ruas, prédios, mar, Kombi. **VIRA OUTRA COISA**: mesmo caso.
- `app/cidade/mundo.ts` (209) — transforma a rede de ruas em chão em metros. **VIRA OUTRA COISA**: mesmo caso.
- `app/cidade/lugares.ts` (54) — onde fica cada lugar na cidade nova (com as rotas das salas). **VIRA OUTRA COISA**: mesmo caso.
- `app/cidade/radio.ts` (86) — a rádio da cidade nova (o próprio comentário diz que um dia "vira a mesma coisa que linha/radio.ts"). **VIRA OUTRA COISA**: é uma segunda rádio; usar a do jogo.
- `app/cidade/cidade.css` (31) — visual. **VIRA OUTRA COISA**: vai junto.

##### app/teste — a mesa de testes do dono (só fora da produção)
- `app/teste/page.tsx` (11) — a mesa de testes + atalhos; some na produção (`notFound`). **FICA**
- `app/teste/mesa.ts` (1.070) — a lista de cartões "pronto pra testar" (dados). Conferido pelo teste `tests/mesa.spec.ts`. **FICA**
- `app/teste/Cartoes.tsx` (147) — mostra os cartões por dia, com "✓ testei". **FICA**
- `app/teste/Painel.tsx` (103) — os atalhos e links das salas soltas. **FICA**
- `app/teste/atalhos.ts` (49) — saves prontos pra abrir o jogo num ponto. **VIRA OUTRA COISA**: o jogo importa este arquivo em 6 lugares (`linha/page.tsx`, `CenaFilme.tsx`, `parteTeste.ts`, `disco/FinalTela.tsx`, `estrada/Corrida.tsx`, `interior/salas/GaleriaElla.tsx`); deveria morar dentro do jogo.
- `app/teste/teste.css` (55) — visual. **FICA**
- `app/teste/carros/page.tsx` (8) + `app/teste/carros/Vitrine.tsx` (27) — os carros da cidade de perto. **FICA**
- `app/teste/flores/page.tsx` (8) + `app/teste/flores/Vitrine.tsx` (31) — as 7 flores dos canteiros. **FICA**
- `app/teste/jornal/page.tsx` (8) + `app/teste/jornal/Vitrine.tsx` (22) — o jornal (Suburbandas) solto; usado por `tests/jornal.spec.ts`. **FICA**
- `app/teste/mapa/page.tsx` (9) + `app/teste/mapa/Rede3D.tsx` (117) — a rede de ruas e a rota (etapa 1 do mapa). **FICA** (ou descarte se o mapa estiver fechado)
- `app/teste/tambor/page.tsx` (8) + `app/teste/tambor/Vitrine.tsx` (36) — os djembês soltos. **FICA**
- `app/teste/trincheiras/page.tsx` (10) — as trincheiras soltas; usada por 4 testes (`tests/trincheiras.spec.ts` etc.). **FICA**

##### app/vitrine — aprovação visual
- `app/vitrine/fachadas/page.tsx` (14) + `app/vitrine/fachadas/Vitrine.tsx` (39) — cada fachada da cidade pra o LU2CA aprovar. Ninguém linka; sem guarda de produção. **VIRA OUTRA COISA**: mover pra dentro de `/teste` (some na produção).

##### Apps antigos que ainda aparecem no celular do jogo
- `app/sintonizador/page.tsx` (424) — SINT0NIA: procurar a frequência pelo som. Visível no celular. Usa o sistema de rádio da v1 (`lib/radio-tiers`, `AudioBridge`, o funil antigo). **FICA** (ver Problemas)
- `app/spotify/auto-chuva/page.tsx` (111) — FR3Q_: galeria de recompensas das frequências. Visível no celular. Na primeira visita **pula sozinho pra `/n3xo/grupo`** (o chat antigo). **FICA** (ver Problemas)
- `app/spotify/page.tsx` (14) — só redireciona pra `/spotify/auto-chuva`. **FICA** (inofensivo; dá pra virar redirect no next.config)
- `app/tiktok/feed/page.tsx` (484) — //LOOP: vídeos curtos. Visível no celular e aberto pelo jogo com `?v=`. **FICA**
- `app/youtube/cidade-neon/page.tsx` (314) — STR34M: o clipe com comentários falsos. Visível no celular (página 2). **FICA**

##### Apps antigos escondidos (estão na lista do celular, mas em `ESCONDIDOS`)
- `app/museu/page.tsx` (254) — museu 3D "quem inspira" (pinturas e recortes). Escondido desde 06/10. **FICA** (decisão do dono, 30/11).
- `app/feel-good/page.tsx` (314) — FEEL.GOOD, ligar música a palavra (b-side), usa o funil antigo. Escondido; o outro link é o `app/page.tsx` morto. **DESCARTE** (a confirmar com o dono).
- `app/final/sala-branca/page.tsx` (190) — a sala branca do fim (link do álbum). Escondida; o outro link é `tiktok/final` (também morto). **DESCARTE** (a confirmar): o fim do jogo novo é `linha/disco/FinalTela.tsx`.

##### Do jogo velho (v1), sem porta no jogo de hoje
- `app/drive/page.tsx` (2.528) — o carro antigo: estrada em canvas, painel, rádio por frequência, missões, mapa, e o celular num iframe que aponta pra `/?screen=home`. **DESCARTE**: só `app/page.tsx` (morto), `app/hacker` (morto) e `app/dev/mobile-preview` levam até ele; e o iframe dele hoje carrega o `/linha` inteiro dentro do carro (porque `/` virou `/linha`).
- `app/drive-v2/page.tsx` (967) — a Kombi com física Rapier e cidade Cyberpunk. **DESCARTE**: nenhum link no repo (só aparece como texto em `os.tsx`, pra fechar a janela). Obs.: a skill `drive-v2-tracks` ainda fala dele.
- `app/drive-cockpit/page.tsx` (90) — demo do cockpit com toca-discos. **DESCARTE**: nenhum link.
- `app/hacker/page.tsx` (359) — a tela "hacker" com chuva de letras que leva pro `/drive`. **DESCARTE**: só `app/page.tsx` (morto) leva até ela.
- `app/ligacao/page.tsx` (362) — tela de ligação. **DESCARTE**: nenhum arquivo aponta pra `/ligacao`.
- `app/radio/page.tsx` (320) — rádio antiga com estações. **DESCARTE**: nenhum arquivo aponta pra `/radio`; o jogo tem `linha/radio.ts`.
- `app/tiktok/final/page.tsx` (382) — feed "final" que leva à sala branca. **DESCARTE**: só `app/page.tsx` (morto) leva até ele.
- `app/confirmacao/3-desbloqueio/page.tsx` (20) — só manda pro `/neon-tiles`. **DESCARTE**: só `app/page.tsx` (morto) e `components/ConfirmationOverlay.tsx` (que ninguém importa) apontam; as irmãs `1-arquetipos` e `2-colunas` nem existem.
- `app/n3xo/page.tsx` (137) — lista de conversas antiga (Alohan, Nizzy, D-Bee). **VIRA OUTRA COISA**: o jogo novo tem o próprio N3XO (`linha/os.tsx`, `N3xo`) e desliga o antigo; esta só é alcançada pelo pulo do FR3Q_. Descartar junto quando o FR3Q_ parar de pular.
- `app/n3xo/grupo/page.tsx` (251) — o grupo antigo (localStorage `cidade-neon-grupo-msgs`). **VIRA OUTRA COISA**: mesmo caso.
- `app/n3xo/privado/[member]/page.tsx` (501) — conversa privada antiga + os roteiros (`SCRIPTS`) e a fase (`phaseFor`), que `lib/hub-apps.ts` e `n3xo/page.tsx` importam **de dentro da página**. **VIRA OUTRA COISA**: mesmo caso; se algo ficar, tirar os roteiros da página.
- `app/loja-discos/page.tsx` (8) — só manda pro `/linha` (a loja mora no jogo). **FICA** como redirecionamento (links antigos); ou VIRA um redirect no next.config.

##### Ferramentas de desenvolvimento (editores e visualizadores; nenhuma tem guarda de produção)
- `app/kombi-editor/page.tsx` (697) — editor das peças da Kombi (posição, tamanho, cor) que gera o JSON pra `lib/kombi-layout.ts`. Esse layout **é usado pelo jogo de hoje** (`linha/estrada/Cabine.tsx`). **VIRA OUTRA COISA**: ferramenta viva; mover pra área de ferramentas e esconder na produção. Obs.: é cópia do cockpit-editor (a função principal ainda se chama `CockpitEditorPage`).
- `app/cockpit-editor/page.tsx` (519) — editor de blocos do cockpit que gera `lib/cockpit-layout.ts`. **DESCARTE**: esse layout só é lido por `app/drive`, `app/drive-cockpit` e `components/DriveCockpit/CockpitScene` (que só esses dois usam).
- `app/pistas-editor/page.tsx` (529) — editor das 3 pistas em spline; guarda em `pistas-editor-v1`, lido por `hooks/useEditedCircuits` → `CyberpunkCity` → só o `/drive-v2`. Diz exportar pra `lib/road-circuits.ts`, que ninguém importa. **DESCARTE** junto com o drive-v2.
- `app/van-preview/page.tsx` (149) — visualizador do modelo `public/models/van.glb` (wireframe, medidas). O modelo só é usado aqui e nos scripts do Blender. **VIRA OUTRA COISA**: ferramenta de arte; mover pra área de ferramentas.
- `app/dev/mobile-preview/page.tsx` (71) — mostra uma rota num tamanho de celular de verdade (iframe). Começa no `/drive`. **VIRA OUTRA COISA**: trocar o padrão pra `/linha` e mover pra área de ferramentas.

##### Painel interno
- `app/JRJblGyz9mEDxMLP/route.ts` (15) — entrega o painel "Central Cidade Neon" num endereço secreto (sem senha, só `noindex`). **VIRA OUTRA COISA**: não é jogo; ver Problemas.
- `app/JRJblGyz9mEDxMLP/content.ts` (1.127) — o HTML do painel, cópia de um arquivo fora do repo ("atualizar os dois em conjunto"). **VIRA OUTRA COISA**: mesmo caso.

#### Funções principais

Arquivos com mais de ~300 linhas. "Faz muita coisa" = um bloco só cuidando de vários sistemas ao mesmo tempo.

- `app/drive/page.tsx` (2.528) — **DESCARTE inteiro**
  - `DrivePage` (linhas 290–2148, ~1.860 linhas num componente só) — **faz muita coisa**: física do carro, estrada pseudo-3D em canvas, carros, troca de cenário por frequência, rádio, missões, ligação com o celular (iframe + AudioBridge), mapa, volante 3D, HUD.
  - `buildRoad`, `buildCars`, `scenarioForTier` — montam a estrada, os carros e os 3 cenários.
  - `drawSprite`, `drawPalmSilhouette`, `drawInteriorFrame`, `drawDashboard`, `drawInstrumentCluster`, `drawCenterConsole`, `drawVent` — desenham o painel e a paisagem.
- `app/drive-v2/page.tsx` (967) — **DESCARTE inteiro**
  - `DriveV2Page` (462–967) — **faz muita coisa**: física, câmeras, celular em iframe, notificações, rádio, porta-luvas, controles de toque.
  - `VanBody` (46–195) — o corpo da Kombi na física. `ThirdPersonCamera` / `CockpitFPCamera` — as duas câmeras.
- `app/neon-tiles/cena.ts` (1.150) — **VIRA OUTRA COISA** (motor de show compartilhado)
  - `desenharBraco` (461–708) — o braço com as notas em perspectiva. `desenharTomada` (901–1129) — as cutscenes. `desenharHud` (747–900) — placar e medidores. `desenharPalco` (73–187) — banda, galera, luz. `soltarFaiscas` / `andarParticulas` — faíscas.
- `app/teste/mesa.ts` (1.070) — só dados (os cartões). **FICA**
- `app/JRJblGyz9mEDxMLP/content.ts` (1.127) — só um texto HTML. **VIRA OUTRA COISA**
- `app/batida/lib/synths.ts` (736) — **FICA**
  - `triggerDrum`, `triggerBassNote`, `triggerGuitarChord`, `triggerPianoChord`, `triggerPadChord`, `triggerChordFor` — tocam cada instrumento. `triggerBassCidade` / `triggerGuitarCidade` / `triggerPianoCidade` — as versões "da cidade".
- `app/batida/estudio/Estudio.tsx` (705) — **FICA**
  - `Estudio` (38–577, ~540 linhas) — **faz muita coisa**: a música, tocar/gravar, arranjo, conversa com a missão do jogo (mensagens), migração dos slots antigos, mandar pra cidade, admin.
  - `transpor`, `redimensionar` — mudar tom e tamanho da seção. `MiniFaixa`, `Referencias`, `Comecar`, `Enviar` — pedaços da tela.
- `app/kombi-editor/page.tsx` (697) — **VIRA OUTRA COISA**
  - `CockpitEditorPage` (350–697) — o editor (nome errado: é o da Kombi). `CubeMesh`, `ObjectCard`, `OrbitCameraSnapshot`, `CockpitFPView` — **cópias** das do cockpit-editor.
- `app/neon-tiles/page.tsx` (587) — **FICA**
  - `GuitarDriver` (79–579, ~500 linhas) — **faz muita coisa**: troca de telas, laço do show, entrada (toque/teclado), som, save, dinheiro, editor.
- `app/neon-tiles/menus.tsx` (541) — **FICA**: `Titulo`, `Carreira`, `Setlist`, `Rapido`, `Desafios`, `Preparo`, `Loja`, `Opcoes`, `Calibrar`, `ResultadoTela` (uma função por tela; bem separado).
- `app/pistas-editor/page.tsx` (529) — **DESCARTE**: `PistasEditorPage` (116–529) faz tudo; `circuitFromNormalized`.
- `app/cockpit-editor/page.tsx` (519) — **DESCARTE**: `CockpitEditorPage` (219–519), `CubeMesh`, `ObjectCard`.
- `app/n3xo/privado/[member]/page.tsx` (501) — **VIRA OUTRA COISA**: `PrivadoPage` (329–501); `phaseFor` e os `SCRIPTS` (exportados de dentro da página e usados por `lib/hub-apps.ts`); `ChatBubble`, `RewardCard`, `Lu2caFinalCard`, `AppCTACard`.
- `app/tiktok/feed/page.tsx` (484) — **FICA**: `TikTokFeedPage` (369–484), `VideoSlide` (202–368), `VideoVisual` (94–201, os visuais desenhados de cada vídeo).
- `app/neon-tiles/instrumentos.ts` (466) — **FICA**: `svgInstrumento` (124–295, monta o SVG inteiro), `cabeca`, `captadores`, `ponte`, `controles`, `imagemInstrumento`.
- `app/sintonizador/page.tsx` (424) — **FICA**: `SintonizadorPage` (27–424, um componente só) — **faz muita coisa**: dial, chiado x música, medidor, conversa com o rádio do carro antigo, funil.
- `app/batida/estudio/Gaveta.tsx` (406) — **FICA**: `Gaveta` (31–175), `Grade` (176–296), `Som` (297–333), `PainelVoz` (334–406), `nomeNota`.
- `app/parque/Passeio.tsx` (406) — **VIRA OUTRA COISA**: `Passeio` (374), `Jogador` (324), `Visitantes` (289), `RodaGigante`, `Carrossel`, `MontanhaRussa`, `Barracas`, `Postes`, `Chao`, `Cidade`.
- `app/galeria/GaleriaScene.tsx` (389) — **FICA**: `GaleriaScene` (243–389; cena + interface + venda + saldo), `Painting`, `SuaObra`, `SuasObras`, `Room`, `WASDMovement`, `OlharComDedo`.
- `app/tiktok/final/page.tsx` (382) — **DESCARTE**: `TikTokFinalPage` (51–382).
- `app/ligacao/page.tsx` (362) — **DESCARTE**: `LigacaoPage` (um componente só).
- `app/hacker/page.tsx` (359) — **DESCARTE**: `MatrixPerspective` (a chuva de letras), `HackerPage`.
- `app/nectar/leitura.ts` (355) — **FICA**: quase tudo é dado (perguntas, campanhas); `ler` (323) faz a conta; `faixasAbertas` (62) aplica a regra do T-21.
- `app/batida/voz/page.tsx` (333) — **DESCARTE**: `VozPage` (30–324), `FxSlider`.
- `app/cidade/Cena.tsx` (320) — **VIRA OUTRA COISA**: `Cena` (308), `Motor` (113–213, anda a Kombi pela rede), `Ambiente`, `Cidade`, `Fachadas`, `Destino`.
- `app/radio/page.tsx` (320) — **DESCARTE**: `RadioPage` (um componente só).
- `app/feel-good/page.tsx` (314) / `app/youtube/cidade-neon/page.tsx` (314) — um componente só cada (`FeelGoodPage`, `YouTubeCidadeNeonPage`).
- `app/batida/components/GuitarFretboard.tsx` (311) — **DESCARTE** com a v1: `GuitarFretboard`, `computeBarreShape`.
- `app/nectar/formas.tsx` (310) — **FICA**: `Forma` escolhe entre `Texto`, `Cena`, `Som`, `Chat`, `Regua`, `Segurar`, `Imagens`, `Apagar`, `Cores` (bem separado).
- `app/batida/estudio/motor.ts` (307) — **FICA**: a classe `Motor` (104–307), `montarMesa`, `ajustarMesa`, `tocarPasso`.

#### Variáveis globais e estado compartilhado

##### Ganchos no `window` (pra teste)
- `window.__bq` / `window.__bqEstado` — `app/ginasio/basquete.tsx`: arremessar e ler o estado pelo teste; só fora da produção. **FICA**
- `window.__ppBot` — `app/ginasio/pingpong.tsx`: o pingue-pongue joga sozinho; só no desenvolvimento. **FICA**
- `window.__cdIr` / `window.__cdEstado` — `app/cidade/Jogo.tsx`: leva a Kombi pra um cruzamento. **VIRA OUTRA COISA** (vai com o protótipo)
- `window.__cdVista` — `app/cidade/Cena.tsx`: vista de cima. **VIRA OUTRA COISA** (vai com o protótipo)
- (`window.__cnQuebrar` só aparece aqui como texto em `app/teste/mesa.ts`; quem cria é `app/linha/page.tsx`.)

##### Guardado no aparelho (localStorage / sessionStorage / IndexedDB)
- `cn-guitar-driver` — `neon-tiles/dados.ts`: a carreira do GUITAR DRIVER. **FICA**
- `cn-gd-neon` — `neon-tiles/neon.ts`: saldo antigo do GUITAR DRIVER (lido como reserva). **VIRA OUTRA COISA**: sobra de antes da moeda única.
- o save do jogo (`chaveSave()`, de `linha/chaveSave.ts`) — **lido/escrito por fora do jogo** em `neon-tiles/neon.ts` (escreve o saldo quando a sala abre sozinha), lido em `casa-de-shows/page.tsx`, `cidade/Jogo.tsx`, `nectar/page.tsx`. **VIRA OUTRA COISA**: um só lugar deveria mexer no save (hoje a sala aberta sozinha mexe direto).
- `gd-chart-<faixa>` — `neon-tiles/editor.tsx` (escreve) e `neon-tiles/page.tsx` (lê): a versão de teste das notas. **FICA**
- `cn-fliperama` (fliperama/page.tsx), `cn-ginasio` (ginasio/page.tsx), `cn-parque` (parque/page.tsx) — recordes de cada sala. **FICA** (o do parque vai com o protótipo)
- `cn-galeria-obras` — `galeria/obras.ts`: as obras pintadas (lido também pela casa da Ella no jogo). **FICA**
- `cn-nectar-leitura` — `nectar/page.tsx`: o resultado da leitura. **FICA**
- `b4tida-admin` — `batida/biblioteca/page.tsx` e `Estudio.tsx`: liga o modo dono (só uma marca no aparelho, não é senha). **FICA**
- `b4tida-atraso-voz` — `batida/estudio/voz.ts`: o atraso medido do microfone. **FICA**
- `b4tida-active-slot` — `batida/lib/CurrentSongContext.tsx`: slot aberto da v1. **DESCARTE** com a v1.
- IndexedDB `b4tida-estudio` (armazem.ts) **FICA**; IndexedDB `b4tida-db` (lib/storage.ts, os 4 slots antigos) **FICA** só pra converter.
- `cidade-neon-grupo-msgs` — `n3xo/grupo/page.tsx`: mensagens do grupo antigo. **VIRA OUTRA COISA** (vai com o N3XO antigo)
- `cockpit-editor-objects-v1` (cockpit-editor) **DESCARTE**; `kombi-editor-objects-v1` (kombi-editor) **FICA**; `pistas-editor-v1` (pistas-editor **e** `hooks/useEditedCircuits.ts`, que muda as pistas do drive-v2) **DESCARTE**.
- `cn-mesa-testei` / `cn-mesa-so-novos` — `teste/Cartoes.tsx`: o que o dono já testou. **FICA**
- `cn-linha-cam` e as chaves de save de teste — `teste/Painel.tsx` (via `linha/chaveSave`). **FICA**
- sessionStorage `cn-cidade-pos` — `cidade/Jogo.tsx`: onde a Kombi estava. **VIRA OUTRA COISA** (protótipo)
- o funil antigo (`useGameFunnel`, chave `cidade-neon-funnel-v3`, mora em `app/providers`) — usado por `neon-tiles/page.tsx`, `nectar/page.tsx`, `sintonizador`, `spotify/auto-chuva`, `feel-good`, `youtube`, `final/sala-branca`, `tiktok/final`, `hacker`, `n3xo/*`, `drive`, `drive-v2`. O jogo novo lê dele pra contar os "minigames do legado" (`linha/os.tsx`, `LEGADO`). **VIRA OUTRA COISA**: ver Problemas.

##### Mensagens entre a sala (dentro da janela) e o jogo
- `cn-neon` / `cn-pop` (pedido) e `cn-neon-saldo` (resposta) — `neon-tiles/neon.ts`: a sala pede pro jogo somar/gastar Água$ e popularidade. **FICA** (mas mudar de pasta)
- `batida-missao` e `batida-missao-musica` — `batida/estudio/Estudio.tsx`: conta pro jogo o que a pessoa tocou e manda a música. **FICA**
- ouvintes de mensagem em `drive/page.tsx`, `drive-v2/page.tsx` (AudioBridge do celular antigo) **DESCARTE**; em `sintonizador/page.tsx` (estado do rádio do carro antigo) **VIRA OUTRA COISA**.
- `sendCarRadioMute` / `sendMinimizeConsole` (AudioBridge, em app/providers) — chamados por `batida/layout.tsx`, `neon-tiles/page.tsx`, `nectar/page.tsx`, `feel-good`, `tiktok/*`, `sintonizador`. Falam com o carro antigo. **VIRA OUTRA COISA**.

##### Coisas guardadas na memória do arquivo (valem pra página inteira)
- `nectar/som.ts`: `ctx` (um AudioContext próprio) e `drone`. **FICA** (ver Problemas)
- `batida/estudio/Gaveta.tsx`: `mic` (o microfone aberto). **FICA**
- `batida/estudio/sons.ts`: `indice`, `indiceP`, `sampleados` (o índice do pack e o que já baixou). **FICA**
- `neon-tiles/som.ts`: `chaveP` (a chave do áudio cifrado). **FICA**
- `neon-tiles/cena.ts`: `texMadeira` (textura). `neon-tiles/neon.ts`: `seq` (número do pedido). **FICA**
- `parque/sons.ts`: `estaloBuf`; `galeria/pintar/som.ts`: `ruido`; `ginasio/basquete.tsx` e `parque/Passeio.tsx`: `semente`. **FICA**
- `cidade/mundo.ts`: `cache` (o mundo montado). **VIRA OUTRA COISA** (protótipo)

#### Sistemas encontrados

- **Renderização 3D (three.js / react-three-fiber)**: galeria (`GaleriaScene`, `Mercado`), ginásio (`basquete`, `pingpong`, `cama`), casa de shows (`Show`), parque (`Passeio`, `montanha`), cidade (`Cena`), museu, drive-v2, drive-cockpit, editores (kombi, cockpit), van-preview, vitrines do /teste e fachadas. Várias pegam peças 3D do jogo (`linha/interior/comum`: `Npc`, `Multidao`, `Cidade`; `linha/estrada/KombiHerbal`, `Fachadas3D`, `carros`, `floresGeo`).
- **Renderização 2D (canvas)**: GUITAR DRIVER (`neon-tiles/cena.ts`, `cenarios.ts`), todas as máquinas do fliperama, a estrada do `drive`, o pintar da galeria, a chuva do `hacker`, o editor de pistas.
- **Câmera**: 1ª pessoa com trava do mouse na galeria e no museu (`PointerLockControls`) + "olhar com o dedo" (`OlharComDedo`); 3ª pessoa no `Passeio` do parque e no `drive-v2`; câmera atrás do jogador nos esportes; câmera orbital nos editores e vitrines.
- **Controles**: deslizar/setas no fliperama (`fliperama/controle.ts`); arrastar e soltar nos esportes; WASD + joystick no parque e galeria; teclado/toque das 4 trilhas no GUITAR DRIVER; volante e botões no `drive`.
- **Física / colisão**: física de verdade (Rapier) só no `drive-v2`; física feita à mão no basquete (gravidade, aro, tabela), pingue-pongue (quique, efeito), cama elástica (giro) e montanha-russa (`parque/trilho.ts`, energia); colisão simples em círculo no `Passeio`; a Kombi seguindo a rede de ruas na `cidade`.
- **Áudio / música**: a mesa de som única do jogo (`lib/mesa`) é usada por fliperama, ginásio, parque e GUITAR DRIVER. **Têm som próprio, fora da mesa**: B4TIDA (motor e AudioContext próprios, mais o da v1 no layout), NECTAR (`nectar/som.ts`), pintar (`new AudioContext()` na página), rádio da `cidade`, e `new Audio()` solto em casa de shows, feel-good, drive, radio. O GUITAR DRIVER toca as stems em camadas cifradas.
- **Interface**: celular antigo (moldura `PhoneShell` da B4TIDA), telas do GUITAR DRIVER (`menus.tsx`), cadeado das portas (`linha/Trancado`, usado por batida, fliperama, galeria, ginásio).
- **Minigames**: fliperama (7 máquinas), ginásio (3 esportes), GUITAR DRIVER (ritmo), pintar com música, montanha-russa, sintonizar rádio (SINT0NIA).
- **Puzzles / quiz**: NECTAR (a leitura, com várias formas de responder) e o dial do SINT0NIA.
- **Narrativa / diálogos**: N3XO antigo (`n3xo/*`, roteiros em `SCRIPTS`), `ligacao`, `hacker`, a sala branca, os textos das casas de shows ("quem toca hoje"). A narrativa nova mora em `app/linha`.
- **Estado / troca de cena**: entrar e sair das salas usa `linha/paginas.ts` (`marcarDaCidade`, `sairDaPagina`, que decide voltar pra `/linha?volta=cidade`, `/cidade?volta=1` ou `/?screen=home`); o dinheiro e a popularidade passam por `neon-tiles/neon.ts`; os apps antigos voltam pra `/?screen=home` e a janela do celular fecha quando vê `/`, `/linha`, `/cidade`, `/drive` ou `/drive-v2` (`linha/os.tsx`).

##### Como as salas se ligam ao jogo e entre si
- **O jogo importa das salas**: `neon-tiles` (cena, motor, som, dados, instrumentos → shows do jogo), `fliperama` (as 7 máquinas + som → `Maquina.tsx`), `ginasio` (3 esportes → `linha/page.tsx`; a página → Corrida), `galeria` (cena → Corrida; obras e som do pintar → casa da Ella), `casa-de-shows` (Show → Corrida), `parque` (trilho e sons → `linha/estrada/Parque.tsx`), `batida` (tipos e exportar → missão e beat do caminho), `teste` (atalhos → 6 arquivos do jogo).
- **As salas importam do jogo** (o laço de ida e volta): batida (`linha/disco/*`, `linha/estado`, `Trancado`, `paginas`), casa-de-shows (`linha/data`, `chaveSave`, `interior/comum`, `estrada/geo`), cidade (`linha/rede`, `ceu`, `clima`, `relogio`, `radio`, `KombiHerbal`), fliperama/galeria/ginásio (`paginas`, `Trancado`), ginásio (`interior/comum`, `estrada/Seguro`), parque (`interior/comum`), nectar e neon-tiles (`chaveSave`), teste e vitrine (várias peças do jogo).
- **Entre salas**: `neon-tiles/neon.ts` é usado por fliperama, ginásio, galeria, pintar e parque (todas dependem do GUITAR DRIVER pra mexer no dinheiro). `n3xo/privado/[member]/page.tsx` é importado por `n3xo/page.tsx` e por `lib/hub-apps.ts` (que o `drive` e o `drive-v2` usam). `spotify/auto-chuva` pula pro `n3xo/grupo`; `tiktok/final` leva pra `final/sala-branca`; `hacker` leva pro `drive`; `museu` linka a galeria; `dev/mobile-preview` abre o `drive`; `confirmacao` manda pro `neon-tiles`.

#### Problemas

1. **Quatro carros e três editores do carro antigo, nenhum no jogo**: `app/drive` (2.528 linhas), `app/drive-v2` (967), `app/drive-cockpit` (90) e `components/DriveCockpit` (fora desta área), mais `cockpit-editor`, `pistas-editor` e `dev/mobile-preview` que só servem a eles. A Kombi de hoje é `app/linha/estrada`. Só o `kombi-editor` ainda alimenta o jogo (`lib/kombi-layout.ts` → `linha/estrada/Cabine.tsx`).
2. **O `/drive` carrega o jogo novo dentro dele**: o iframe do celular aponta pra `/?screen=home`, que agora vira `/linha`.
3. **Rotas mortas que continuam no ar em lu2ca.art**: `/drive`, `/drive-v2`, `/drive-cockpit`, `/hacker`, `/ligacao`, `/radio`, `/tiktok/final`, `/confirmacao/3-desbloqueio`, as 10 telas v1 da B4TIDA, os editores, `/van-preview`, `/dev/mobile-preview`, `/cidade`, `/parque`, `/vitrine/fachadas`. Só `/teste/*` some na produção (`notFound`).
4. **Editores copiados**: `kombi-editor` é cópia do `cockpit-editor` (mesmas `CubeMesh`, `ObjectCard`, e a função principal com o nome errado `CockpitEditorPage`). O `pistas-editor` diz exportar pra `lib/road-circuits.ts`, que ninguém usa, e guarda numa chave (`pistas-editor-v1`) que muda as pistas do drive-v2 escondido.
5. **Dois estúdios na B4TIDA**: o v2 (`estudio/`) é a entrada, mas a v1 inteira (10 telas, 17 componentes, motor) continua no ar, e o `layout.tsx` liga o motor da v1 (um AudioContext a mais) em toda visita, inclusive dentro do jogo. Provável defeito: na biblioteca, "abrir no estúdio" uma música **antiga** coloca ela na memória da v1 e vai pro `/batida`, mas o estúdio v2 não lê essa memória (só lê os slots salvos uma vez, pra converter) — a música provavelmente não aparece. (Visto lendo o código, não testado.)
6. **O motor de show mora dentro de uma sala**: os shows do jogo (`linha/disco/Show*.tsx`) dependem de `app/neon-tiles` (cena 1.150 linhas, motor, som, dados). Mexer no GUITAR DRIVER pode quebrar os shows da história.
7. **A carteira mora no GUITAR DRIVER**: `neon-tiles/neon.ts` é o caminho do dinheiro de 6 salas. E, quando a sala abre sozinha (fora da janela do jogo), ela escreve direto no save do jogo — duas pessoas mexendo no mesmo cofre.
8. **Laços de ida e volta (sala ↔ jogo)**: batida, casa-de-shows, fliperama, galeria, ginásio, parque e teste importam de `app/linha`, e `app/linha` importa delas. O jogo depende até da pasta de teste (`teste/atalhos.ts` em 6 arquivos).
9. **Páginas usadas como biblioteca**: `lib/hub-apps.ts` e `n3xo/page.tsx` importam roteiros de dentro de `app/n3xo/privado/[member]/page.tsx`. `neon-tiles/menus.tsx` importa um tipo de `neon-tiles/page.tsx` (laço dentro da sala).
10. **O FR3Q_ (visível no celular) pula pro chat antigo**: na primeira visita, `spotify/auto-chuva` vai sozinho pra `/n3xo/grupo` — o N3XO antigo, que o jogo novo desligou (`APPS_VELHOS`). Dentro da janela, a pessoa cai numa conversa do jogo velho.
11. **Apps visíveis presos ao sistema antigo**: SINT0NIA, FR3Q_, //LOOP, STR34M, NECTAR e GUITAR DRIVER usam o funil antigo (`useGameFunnel`) e o AudioBridge (que conversava com o carro antigo). O jogo novo tem save, rádio e mesa de som próprios.
12. **Duas rádios e duas tabelas de BPM**: `cidade/radio.ts` repete `linha/radio.ts` (o próprio comentário admite). `casa-de-shows/page.tsx` tem uma tabela de BPM (copo 157, sexta 173, ontem 196) e `batida/estudio/climas.ts` outra pras mesmas faixas (copo 80, sexta 88, ontem 100) — uma é o dobro da outra.
13. **Som fora da mesa**: NECTAR, pintar, B4TIDA, rádio da cidade e vários `new Audio()` soltos não passam pelo volume/mudo/limitador do jogo (`lib/mesa`) — dentro da janela do jogo podem ficar mais altos ou não obedecer o mudo.
14. **Pintar duas vezes**: `galeria/pintar` e a casa da Ella (`linha/interior/salas/GaleriaElla.tsx`) fazem a mesma coisa (pintar com som e expor), com o som compartilhado.
15. **Parque duas vezes**: o protótipo (`app/parque`, a pé + 1ª pessoa) e o parque do jogo (`linha/estrada/Parque.tsx`, que já pega o trilho e o som do protótipo).
16. **Painel interno exposto por obscuridade**: `app/JRJblGyz9mEDxMLP` serve um painel de 1.127 linhas pra quem souber o endereço, sem senha, e precisa ser atualizado à mão junto com uma cópia fora do repo.
17. **Comentários velhos que confundem**: `fliperama/page.tsx` ("ainda solto da cidade") e `ginasio/page.tsx` ("ainda não está ligado à cidade") — os dois já são portas do jogo.
18. **Arquivos grandes**: `drive/page.tsx` (2.528, um componente de ~1.860 linhas), `neon-tiles/cena.ts` (1.150), `JRJ…/content.ts` (1.127), `teste/mesa.ts` (1.070, só dados — tudo bem), `batida/lib/synths.ts` (736), `batida/estudio/Estudio.tsx` (705), `kombi-editor` (697).

#### Proposta de reorganização (só desta área)

**O que é cena do jogo** (abre por dentro do `/linha` e deve continuar abrindo): ginásio, galeria (com o pintar), casa de shows, fliperama — e as peças que o jogo usa do parque.
**O que é ferramenta à parte**: B4TIDA (estúdio; também abre em janela dentro do jogo), editor de notas do GUITAR DRIVER, kombi-editor, van-preview, mobile-preview, mesa de testes, vitrine de fachadas, painel interno.
**O que é app do celular** (jogo velho que ainda aparece): GUITAR DRIVER, NECTAR, SINT0NIA, FR3Q_, //LOOP, STR34M.
**O que é legado** (sem porta): drive, drive-v2, drive-cockpit, cockpit-editor, pistas-editor, hacker, ligacao, radio, tiktok/final, confirmacao, a v1 da B4TIDA, n3xo antigo; e, se o dono confirmar, museu, feel-good, sala branca.

Passos concretos (um por branch, como manda o CLAUDE.md):
1. **O motor de show sai do GUITAR DRIVER**: `neon-tiles/cena.ts`, `cenarios.ts`, `motor.ts`, `som.ts`, `instrumentos.ts` e a parte de faixas de `dados.ts` saem de `app/neon-tiles/` e vão para uma pasta compartilhada (ex.: `lib/show/` ou `app/linha/show/`). O GUITAR DRIVER e os shows do jogo passam a importar de lá.
2. **A carteira sai do GUITAR DRIVER**: `neon-tiles/neon.ts` sai de `app/neon-tiles/` e vai para `lib/` (ex.: `lib/carteira.ts`), ao lado da `lib/mesa`. Fliperama, ginásio, galeria, pintar, parque e GUITAR DRIVER importam de lá.
3. **As peças que o jogo usa entram no jogo**: `parque/trilho.ts` e `parque/sons.ts` saem de `app/parque/` e vão para `app/linha/estrada/parque/`. `teste/atalhos.ts` sai de `app/teste/` e vai para `app/linha/` (o `/teste` passa a importar do jogo, não o contrário).
4. **Um lugar só pras ferramentas, escondido na produção**: `kombi-editor`, `van-preview`, `dev/mobile-preview` (com o padrão trocado pra `/linha`) e `vitrine/fachadas` saem da raiz e vão para baixo de `app/teste/` (ex.: `app/teste/kombi`, `app/teste/van`, `app/teste/celular`, `app/teste/fachadas`), herdando o `notFound()` da produção.
5. **Protótipos juntos**: `app/cidade` e o resto de `app/parque` (page, Passeio, montanha, lugares, css) vão para `app/teste/prototipos/` (escondidos na produção) — ou saem de vez, se o dono disser que o mapa "disco" e o `Parque.tsx` do jogo já bastam. `cidade/radio.ts` não sobrevive à mudança: quem precisar usa `linha/radio.ts`.
6. **Limpar a B4TIDA**: saem as 10 telas v1 (`bateria`, `baixo`, `guitarra`(+pro), `piano`(+pro), `pad`(+pro), `voz`, `mixagem`), os componentes que só elas usam (todos de `components/` menos `PhoneShell`), e `lib/engine.ts`, `format.ts`, `patterns.ts`, `useNoteTray.ts`, `InstrumentIcon.tsx`. A biblioteca passa a abrir música antiga convertendo pelo `estudio/armazem.ts` (resolve o provável defeito do item 5); aí sai `CurrentSongContext.tsx` e o `layout.tsx` fica só com o "pausa a música / cala o rádio". Ficam `estudio/`, `biblioteca/` e os `lib/` de som e teoria (`synths`, `theory`, `mixgraph`, `dsp`, `amostras`, `timbres-faixas`, `climas`, `types`, `storage`, `render`, `biblioteca`).
7. **Tirar o carro antigo**: saem `app/drive`, `app/drive-v2`, `app/drive-cockpit`, `app/cockpit-editor`, `app/pistas-editor` (e, fora desta área, o que só eles usam: `lib/cockpit-layout.ts`, `lib/road-circuits.ts`, `hooks/useEditedCircuits.ts`, `lib/hub-apps.ts`, boa parte de `components/DriveCockpit`, `DriveHUD`, `DriveMap`, `SteeringWheel3D` — conferir com quem mapeia essas pastas). Atualizar a skill `drive-v2-tracks`, que fala do drive-v2.
8. **Tirar as páginas do celular velho sem porta**: `app/hacker`, `app/ligacao`, `app/radio`, `app/tiktok/final`, `app/confirmacao`. Antes, tirar o pulo do FR3Q_ pro `/n3xo/grupo`; depois disso saem também `app/n3xo/*`. `loja-discos` e `spotify/page.tsx` viram redirecionamentos no `next.config.mjs`.
9. **Decisão do dono (vai pra "Aguardando o dono")**: museu, feel-good e sala branca — estão escondidos desde outubro; apagar ou trazer de volta pro jogo novo? E: SINT0NIA, FR3Q_, //LOOP e STR34M continuam no celular? Se sim, devem passar a usar o save, a rádio e a mesa de som do jogo novo em vez do funil e do AudioBridge antigos.
10. **Painel interno sai do site**: `app/JRJblGyz9mEDxMLP` deixa de ser rota pública (vira artefato/documento privado, que é onde a cópia original já mora), ou ganha senha de verdade.
11. **Arrumações pequenas**: unificar a tabela de BPM (casa de shows × B4TIDA) num lugar só; ligar NECTAR, pintar e B4TIDA na mesa de som (`lib/mesa`) ou pelo menos no mudo dela; corrigir os comentários velhos do fliperama e do ginásio; renomear `CockpitEditorPage` do kombi-editor.

### Anexo E: components, lib, hooks, provedores, raiz de app/



Como ler: **FICA** = continua onde está. **VIRA OUTRA COISA** = continua existindo, mas muda de lugar ou de forma. **DESCARTE** = pode sair, ninguém usa (com a prova).

Fato que muda tudo nesta área: o endereço `/` **sempre** manda pra `/linha` (`next.config.mjs`, `redirects()`). Então `app/page.tsx` (o celular da v1) **nunca é mostrado** pra ninguém. Até o carro antigo (`/drive`, `/drive-v2`), que abria o celular num iframe em `/?screen=home`, hoje recebe a `/linha` dentro dele.

Salas antigas que a `/linha` ainda abre numa "janela" (iframe, `app/linha/os.tsx`): `/nectar`, `/batida`, `/neon-tiles`, `/sintonizador`, `/spotify/auto-chuva`, `/tiktok/feed`, `/youtube/cidade-neon`, `/feel-good`, `/final/sala-branca`. As salas de carro antigas (`/drive`, `/drive-v2`, `/drive-cockpit`) **não têm nenhum link vindo da /linha**. Só dá pra chegar nelas digitando o endereço, por `/hacker` (que manda pra `/drive`) ou pelo `/dev/mobile-preview`.

Como conferi quem usa cada arquivo: procurei todos os `import`, os `import()` dinâmicos e os `require` nos 690 arquivos de código do repo (`git ls-files`), mais os caminhos escritos como texto em `scripts/`, `tests/`, `.github/` e nos `.json`. O `docs/ARQUITETURA.md` (de 17/11) bate com o que encontrei.

#### Arquivos

##### app/ (arquivos-raiz)
- `app/layout.tsx` (63 linhas) — a "moldura" de todas as páginas: fontes, título, e os provedores em volta de tudo: PostHog, depois GameFunnel, depois AudioPlayer, mais o banner de consentimento, o Vercel Analytics e o Sentry. **VIRA OUTRA COISA**: GameFunnel e AudioPlayer saem da moldura geral e vão só pro grupo das salas antigas (ver Proposta), porque a /linha não usa nenhum dos dois.
- `app/page.tsx` (2024 linhas) — o celular da v1 (ligação, hacker, Spotify, grupo do WhatsApp, NECTAR, home de apps, painel dev). **DESCARTE**: `/` sempre redireciona pra `/linha` (`next.config.mjs`), então esta página nunca renderiza. Os iframes de `/drive` (linha 1840) e `/drive-v2` (linha 901) que apontam pra `/?screen=home` também caem na /linha.
- `app/error.tsx` (53 linhas) — a tela "deu erro" de qualquer página. Manda o erro pro PostHog. **FICA**
- `app/global-error.tsx` (57 linhas) — a tela de erro pra quando a própria moldura quebra (simples de propósito, sem depender de nada). **FICA**
- `app/not-found.tsx` (24 linhas) — a página "esse lugar não existe na cidade". O botão vai pra `/`, que leva pra `/linha`. **FICA**
- `app/globals.css` (193 linhas) — o CSS geral: as cores-base do shadcn (claro e escuro), as animações das telas antigas (`dash-marquee`, `radio-blink`, `phone-buzz`, `phone-notif-in`, `pulse-glow` só em `/drive` e `/tiktok/feed`; `cta-pulse` só no N3XO) e o "reduzir movimento". **VIRA OUTRA COISA**: as animações das salas antigas vão junto com elas. `dirigir-pulse` não é usada por ninguém e pode sair.

##### app/providers/
- `app/providers/GameFunnelProvider.tsx` (523 linhas) — o "funil" da v1: o progresso das 3 confirmações, missões, rádio, notificações. Salva em `cidade-neon-funnel-v3`. Usado por 20 arquivos, todos de salas antigas. **VIRA OUTRA COISA**: sai da moldura geral e vai pra uma pasta das salas antigas. A /linha só lê a chave salva direto do armazenamento do navegador (`app/linha/os.tsx:135`, `legadoFeito()`).
- `app/providers/AudioPlayerProvider.tsx` (474 linhas) — o player do álbum da v1 (lista de 22s das faixas, volume, eventos de música pro PostHog). Usado por `app/batida/layout.tsx`, `/drive`, `/drive-v2`, `/feel-good`, `/sintonizador`, `/tiktok/feed`, `/tiktok/final` e `app/page.tsx`. **VIRA OUTRA COISA**: igual ao funil, sai da moldura geral e vai só pras salas antigas. A /linha tem o som dela (`app/linha/som.ts` + `lib/mesa.ts`).
- `app/providers/AudioBridge.ts` (133 linhas) — os "recados" entre o celular dentro do iframe e o carro antigo (`/drive`): tocar, pausar, notificação, silenciar o rádio. **VIRA OUTRA COISA**: vai junto com as salas antigas. Dentro da janela da /linha esses recados vão pro "pai" (a /linha), que não escuta nenhum deles.

##### app/api/ (o servidor)
- `app/api/album/senha/route.ts` (42 linhas) — confere no servidor a senha dos outros álbuns e devolve o convite do untitled. Chamado pela `/linha` (`disco/Freq.tsx`) e testado em `tests/album-senha.spec.ts`. **FICA**
- `app/api/batida/route.ts` (162 linhas) — a biblioteca das músicas que as pessoas fazem na B4TIDA (Vercel Blob, curadoria do LU2CA). Chamado por `app/batida/`. **FICA**
- `app/api/caderno/route.ts` (109 linhas) — o caderno do dono: as notas que o LU2CA escreve jogando (Blob + PostHog + arquivo local). Chamado pela `/linha` (`Caderno.tsx`) e testado. **FICA**
- `app/api/gd/chave/route.ts` (29 linhas) — entrega a chave que abre o áudio cifrado do GUITAR DRIVER, só pra páginas do próprio site. Chamado por `app/neon-tiles/som.ts`. **FICA**

##### components/ (soltos)
- `components/AppIcon.tsx` (28 linhas) — os desenhos dos ícones dos apps do celular antigo. Usado por `/drive`, `/drive-v2` e `CarPanelDisplay`. **VIRA OUTRA COISA**: vai pras salas antigas de carro. Os mesmos desenhos estão copiados em `app/page.tsx` (`getIconSvg`).
- `components/ConfirmationOverlay.tsx` (129 linhas) — um aviso por cima da tela sobre as confirmações do funil. **DESCARTE**: 0 importadores (só o próprio arquivo cita o nome).
- `components/ConsentBanner.tsx` (27 linhas) — a faixa "aceita analytics? tudo ou só o essencial" (LGPD). Está na moldura. **FICA**
- `components/PostHogProvider.tsx` (270 linhas) — liga o PostHog só depois do consentimento, cria o id da sessão, detecta aparelho e navegador, `?dev=1` desliga os eventos, e manda entrada e saída de cada página. **FICA** (vale pra /linha também).
- `components/Sentry.tsx` (36 linhas) — liga o Sentry (os erros do aparelho de quem joga) depois que a página abre, só em produção. **FICA**
- `components/DriveMap.tsx` (161 linhas) — o mapinha de rota no painel do carro 2D. Só `/drive` usa. **VIRA OUTRA COISA**: vai com a sala `/drive` (ou sai junto se o `/drive` for aposentado).
- `components/SteeringWheel3D.tsx` (165 linhas) — o volante 3D por cima do carro 2D. Só `/drive` usa. **VIRA OUTRA COISA**: vai com a sala `/drive`.
- `components/theme-provider.tsx` (11 linhas) — o tema claro/escuro do shadcn (next-themes). **DESCARTE**: 0 importadores, e o jogo é sempre escuro (`bg-black` na moldura).

##### components/DriveCockpit/ (o 3D dos carros antigos e a Kombi)
- `components/DriveCockpit/Kombi.tsx` (593 linhas) — a Kombi hippie inteira (dentro e fora) montada com as peças do `/kombi-editor`. **VIRA OUTRA COISA**: é a única peça daqui que a /linha usa (`app/linha/estrada/Cabine.tsx`). Sai de `components/DriveCockpit` e vai pra um lugar do jogo novo (ver Proposta).
- `components/DriveCockpit/CockpitScene.tsx` (1215 linhas) — a cabine 3D antiga (painel, volante, rádio, toca-discos, decoração hippie) com a cidade passando atrás. Usada por `/drive` e `/drive-cockpit`. **VIRA OUTRA COISA**: vai com as salas antigas. Repete peças que a `Kombi.tsx` também tem.
- `components/DriveCockpit/CyberpunkCity.tsx` (1373 linhas) — a cidade 3D do `/drive-v2`: pistas em curva (Monaco, Suzuka, Interlagos), rampas, pontes, prédios e colisão. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `components/DriveCockpit/CarPanelDisplay.tsx` (351 linhas) — a telinha do painel da Kombi no `/drive-v2` (rádio, apps, mapa). Lê o funil. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `components/DriveCockpit/CidadeNeonSplash.tsx` (154 linhas) — a tela de "carregando CIDADE NEON" do `/drive-v2`. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `components/DriveCockpit/CockpitFreeLook.tsx` (75 linhas) — olhar e andar dentro da cabine com mouse e WASD. Só `/drive-cockpit` (demo) usa. **VIRA OUTRA COISA**: vai com `/drive-cockpit`.
- `components/DriveCockpit/NeonDesert.tsx` (383 linhas) — o deserto neon (pirâmides, esfinges) em volta da cidade do `/drive-v2`. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `components/DriveCockpit/SportsCar.tsx` (203 linhas) — um carro esportivo synthwave feito de caixinhas. **DESCARTE**: 0 importadores.
- `components/DriveCockpit/VoxelCity.tsx` (232 linhas) — uma cidade de blocos com o pack Monogon. **DESCARTE**: 0 importadores (ele é que importa `CyberpunkCity`, ninguém importa ele).

##### components/DriveHUD/ (a tela por cima do /drive-v2)
- `components/DriveHUD/MobileControls.tsx` (208 linhas) — os botões de toque (acelerar, frear, volante) no celular. Só `/drive-v2`. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `components/DriveHUD/PortaLuvasModal.tsx` (144 linhas) — o porta-luvas (inventário de discos e objetos). Só `/drive-v2`. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `components/DriveHUD/RadioMusicalPanel.tsx` (217 linhas) — a barra do rádio embaixo da tela (dial, play, volume). Só `/drive-v2`. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `components/DriveHUD/Speedometer.tsx` (29 linhas) — o velocímetro. Só `/drive-v2`. **VIRA OUTRA COISA**: vai com `/drive-v2`.

##### components/ui/ (as peças prontas do shadcn: 56 arquivos)
Só **uma** peça é usada de verdade no jogo: o `button`, pelo `ConsentBanner`. As outras 55 (cerca de 6.000 linhas) não têm nenhum uso fora da própria pasta. Algumas se usam entre si, mas a corrente nunca chega numa página.
- `components/ui/button.tsx` (60 linhas) — o botão padrão. Usado pelo `ConsentBanner`. **FICA**
- `components/ui/accordion.tsx` (66 linhas) — lista que abre e fecha. **DESCARTE**: 0 importadores.
- `components/ui/alert-dialog.tsx` (157 linhas) — janela de "tem certeza?". **DESCARTE**: 0 importadores.
- `components/ui/alert.tsx` (66 linhas) — caixa de aviso. **DESCARTE**: 0 importadores.
- `components/ui/aspect-ratio.tsx` (11 linhas) — caixa de proporção fixa. **DESCARTE**: 0 importadores.
- `components/ui/avatar.tsx` (53 linhas) — foto redonda de perfil. **DESCARTE**: 0 importadores.
- `components/ui/badge.tsx` (46 linhas) — etiqueta pequena. **DESCARTE**: 0 importadores.
- `components/ui/breadcrumb.tsx` (109 linhas) — trilha "início > pasta > página". **DESCARTE**: 0 importadores.
- `components/ui/button-group.tsx` (83 linhas) — grupo de botões. **DESCARTE**: 0 importadores.
- `components/ui/calendar.tsx` (213 linhas) — calendário (react-day-picker). **DESCARTE**: 0 importadores.
- `components/ui/card.tsx` (92 linhas) — cartão. **DESCARTE**: 0 importadores.
- `components/ui/carousel.tsx` (241 linhas) — carrossel (embla). **DESCARTE**: 0 importadores.
- `components/ui/checkbox.tsx` (32 linhas) — caixinha de marcar. **DESCARTE**: 0 importadores.
- `components/ui/collapsible.tsx` (33 linhas) — bloco que recolhe. **DESCARTE**: 0 importadores.
- `components/ui/command.tsx` (184 linhas) — paleta de comandos (cmdk). **DESCARTE**: 0 importadores.
- `components/ui/context-menu.tsx` (252 linhas) — menu do botão direito. **DESCARTE**: 0 importadores.
- `components/ui/dialog.tsx` (143 linhas) — janela por cima. **DESCARTE**: só o `command.tsx` (também sem uso) importa.
- `components/ui/drawer.tsx` (135 linhas) — gaveta que sobe (vaul). **DESCARTE**: 0 importadores.
- `components/ui/dropdown-menu.tsx` (257 linhas) — menu suspenso. **DESCARTE**: 0 importadores.
- `components/ui/empty.tsx` (104 linhas) — tela de "vazio". **DESCARTE**: 0 importadores.
- `components/ui/field.tsx` (244 linhas) — campo de formulário. **DESCARTE**: 0 importadores.
- `components/ui/form.tsx` (167 linhas) — formulário (react-hook-form). **DESCARTE**: 0 importadores.
- `components/ui/hover-card.tsx` (44 linhas) — cartão ao passar o mouse. **DESCARTE**: 0 importadores.
- `components/ui/input-group.tsx` (169 linhas) — campo com ícone ou botão. **DESCARTE**: 0 importadores.
- `components/ui/input-otp.tsx` (77 linhas) — campo de código de 6 dígitos. **DESCARTE**: 0 importadores.
- `components/ui/input.tsx` (21 linhas) — campo de texto. **DESCARTE**: só `input-group` e `sidebar` (sem uso) importam.
- `components/ui/item.tsx` (193 linhas) — linha de lista. **DESCARTE**: 0 importadores.
- `components/ui/kbd.tsx` (28 linhas) — desenho de tecla. **DESCARTE**: 0 importadores.
- `components/ui/label.tsx` (24 linhas) — rótulo de campo. **DESCARTE**: só `field` e `form` (sem uso) importam.
- `components/ui/menubar.tsx` (276 linhas) — barra de menus. **DESCARTE**: 0 importadores.
- `components/ui/navigation-menu.tsx` (166 linhas) — menu de navegação. **DESCARTE**: 0 importadores.
- `components/ui/pagination.tsx` (127 linhas) — paginação. **DESCARTE**: 0 importadores.
- `components/ui/popover.tsx` (48 linhas) — balãozinho. **DESCARTE**: 0 importadores.
- `components/ui/progress.tsx` (31 linhas) — barra de progresso. **DESCARTE**: 0 importadores.
- `components/ui/radio-group.tsx` (45 linhas) — escolha única. **DESCARTE**: 0 importadores.
- `components/ui/resizable.tsx` (56 linhas) — painéis de tamanho ajustável. **DESCARTE**: 0 importadores.
- `components/ui/scroll-area.tsx` (58 linhas) — área com rolagem. **DESCARTE**: 0 importadores.
- `components/ui/select.tsx` (185 linhas) — caixa de seleção. **DESCARTE**: 0 importadores.
- `components/ui/separator.tsx` (28 linhas) — linha divisória. **DESCARTE**: só peças sem uso (`button-group`, `field`, `item`, `sidebar`) importam.
- `components/ui/sheet.tsx` (139 linhas) — painel lateral. **DESCARTE**: só `sidebar` (sem uso) importa.
- `components/ui/sidebar.tsx` (725 linhas) — barra lateral completa. **DESCARTE**: 0 importadores.
- `components/ui/skeleton.tsx` (13 linhas) — "esqueleto" de carregamento. **DESCARTE**: só `sidebar` (sem uso) importa.
- `components/ui/slider.tsx` (63 linhas) — controle deslizante. **DESCARTE**: 0 importadores.
- `components/ui/sonner.tsx` (25 linhas) — avisos flutuantes (sonner). **DESCARTE**: 0 importadores.
- `components/ui/spinner.tsx` (16 linhas) — rodinha de carregando. **DESCARTE**: 0 importadores.
- `components/ui/switch.tsx` (31 linhas) — chave liga/desliga. **DESCARTE**: 0 importadores.
- `components/ui/table.tsx` (116 linhas) — tabela. **DESCARTE**: 0 importadores.
- `components/ui/tabs.tsx` (66 linhas) — abas. **DESCARTE**: 0 importadores.
- `components/ui/textarea.tsx` (18 linhas) — caixa de texto grande. **DESCARTE**: só `input-group` (sem uso) importa.
- `components/ui/toast.tsx` (129 linhas) — aviso flutuante (Radix). **DESCARTE**: só `toaster` e os dois `use-toast` (sem uso) importam.
- `components/ui/toaster.tsx` (35 linhas) — onde os avisos aparecem. **DESCARTE**: 0 importadores.
- `components/ui/toggle-group.tsx` (73 linhas) — grupo de botões liga/desliga. **DESCARTE**: 0 importadores.
- `components/ui/toggle.tsx` (47 linhas) — botão liga/desliga. **DESCARTE**: só `toggle-group` (sem uso) importa.
- `components/ui/tooltip.tsx` (61 linhas) — dica ao passar o mouse. **DESCARTE**: só `sidebar` (sem uso) importa.
- `components/ui/use-mobile.tsx` (19 linhas) — "é celular?". **DESCARTE**: 0 importadores, e é cópia idêntica de `hooks/use-mobile.ts` (`diff` sem diferença).
- `components/ui/use-toast.ts` (191 linhas) — controle dos avisos. **DESCARTE**: 0 importadores, e é cópia idêntica de `hooks/use-toast.ts`.

##### lib/ (ferramentas compartilhadas)
- `lib/analytics.ts` (139 linhas) — a única porta pra mandar eventos pro PostHog (lista de todos os eventos e o que cada um leva). Usado por 11 arquivos da /linha e pelas salas antigas. **FICA**
- `lib/mesa.ts` (158 linhas) — a mesa de som do jogo inteiro: um só motor de áudio, 4 canais (música, ambiente, efeitos, vozes), mudo, limitador. Usado pela /linha e pelos minijogos (fliperama, ginásio, parque, neon-tiles). **FICA**
- `lib/radio-tiers.ts` (82 linhas) — as 4 frequências da rádio (subúrbio, crypto, live, full), as cores e os links de recompensa. Usado pela /linha (`linha/radio.ts`, `linha/disco/xenom.ts`) e pelas salas antigas. **FICA**
- `lib/utils.ts` (6 linhas) — `cn()`, que junta classes do Tailwind. Só as peças do `components/ui` usam. **FICA** (o `button` precisa dele).
- `lib/haptics.ts` (20 linhas) — faz o celular vibrar (toque, desbloqueio, recompensa). Usado só pelo `app/page.tsx` e pelo funil. **VIRA OUTRA COISA**: vai com o funil pras salas antigas (a /linha não usa).
- `lib/missions.ts` (41 linhas) — as 3 missões da v1 (NECTAR, B4TIDA, GUITAR DRIVER) e as medidas da estrada do `/drive`. Usado por `/drive` e pelo funil. **VIRA OUTRA COISA**: vai com o funil. O nome confunde com `app/linha/missoes.ts`.
- `lib/hub-apps.ts` (55 linhas) — a lista de apps do painel do carro antigo. Usado por `/drive`, `/drive-v2` e `CarPanelDisplay`. **VIRA OUTRA COISA**: vai com as salas de carro. Detalhe: ele puxa um tipo de dentro de uma página (`app/n3xo/privado/[member]/page`).
- `lib/radio-stations.ts` (92 linhas) — as faixas de cada estação da rádio do carro antigo. Usado por `/drive`, `useCarRadio`, `CarPanelDisplay` e `RadioMusicalPanel`. **VIRA OUTRA COISA**: vai com as salas de carro (a /linha tem a própria `app/linha/radio.ts`).
- `lib/inventory-items.ts` (92 linhas) — os itens do porta-luvas. Só `/drive-v2` e `PortaLuvasModal`. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `lib/cockpit-layout.ts` (155 linhas) — as posições das peças da cabine antiga, vindas do `/cockpit-editor`. Usado por `/drive`, `/drive-cockpit` e `CockpitScene`. **VIRA OUTRA COISA**: vai com as salas de carro.
- `lib/kombi-layout.ts` (259 linhas) — as posições das peças da Kombi, vindas do `/kombi-editor`. Usado pela /linha (`estrada/Cabine.tsx`), por `Kombi.tsx`, `/drive-v2` e `CarPanelDisplay`. **VIRA OUTRA COISA**: vai junto com a `Kombi.tsx` pro lado do jogo novo.
- `lib/audio-analysis.ts` (188 linhas) — lia a música e criava as notas do GUITAR DRIVER sozinho. **DESCARTE**: 0 importadores (`analyzeAudioForTiles` não é chamado em lugar nenhum).
- `lib/road-circuits.ts` (80 linhas) — as 3 pistas (magenta, ciano, amarela) em pontos. **DESCARTE**: 0 importadores. Só aparece como texto num comentário do `/pistas-editor`. A `CyberpunkCity` tem as pistas dela por dentro.

##### hooks/
- `hooks/useCarRadio.ts` (231 linhas) — o rádio do carro do `/drive-v2` (liga, sintoniza, toca as faixas). Lê o funil. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `hooks/useEditedCircuits.ts` (211 linhas) — lê as pistas desenhadas no `/pistas-editor` (chave `pistas-editor-v1`) e arruma os pontos. Só a `CyberpunkCity` usa. **VIRA OUTRA COISA**: vai com `/drive-v2`.
- `hooks/use-mobile.ts` (19 linhas) — "é celular?" do shadcn. **DESCARTE**: só `components/ui/sidebar` (sem uso) importa.
- `hooks/use-toast.ts` (191 linhas) — controle dos avisos do shadcn. **DESCARTE**: só `components/ui/toaster` (sem uso) importa.
- (Observação: **não existe** um arquivo `hooks/useGameFunnel`. O `useGameFunnel` mora dentro do `app/providers/GameFunnelProvider.tsx`.)

##### styles/
- `styles/globals.css` (125 linhas) — uma cópia antiga do começo do `app/globals.css` (só as cores do shadcn). **DESCARTE**: ninguém importa. O `components.json` aponta pro `app/globals.css`, e a busca por `styles/globals` não acha nada.

#### Funções principais

##### `app/page.tsx` (2024 linhas): DESCARTE inteiro (nunca renderiza)
- `classifyExternalDestination` / `withUtm` — classificam e marcam links externos (Spotify, untitled…) com UTM. Só existem aqui. **DESCARTE** (se algum dia precisar, o lugar é `lib/analytics.ts`).
- `HACKER_LINES`, `TRACKS`, `participants`, `NECTAR_QUESTIONS`, `NECTAR_RESULTS` — os textos e dados da v1. **DESCARTE**
- `MatrixRain` — a chuva de letras da cena do hacker. **DESCARTE**
- `HackerLine` — uma linha de texto "embaralhando" na cena do hacker. **DESCARTE**
- `CidadeNeonWrapper` (export default) — só envolve a experiência num `Suspense`. **DESCARTE**
- `CidadeNeonExperience` — **faz coisa demais**: um único componente de cerca de 1.750 linhas com 40 `useState` e 25 `useEffect`. Controla 10 "fases" (start, incoming-call, active-call, hacker, spotify, phone-home, whatsapp-group, post-confirm-group, nectar-splash, nectar-login), a ligação com áudio, o chat do grupo (`addBotMessages`, `handleGroupSend`), as missões (`getMissions`, `getCompletedConfirmations`, `handleMissionClick`), os ícones (`getIconSvg` e `renderAppIcon`, cópia do `components/AppIcon.tsx`), o deslizar da tela (`handleSwipeStart/End`) e a senha do painel dev (`submitDevPassword`). Também guarda as chaves `cn-completed-missions`, `cn-collected-rewards` e `cn-dev-panel-unlocked`. **DESCARTE**

##### `components/DriveCockpit/CyberpunkCity.tsx` (1373 linhas): vai com `/drive-v2`
- `makeMonaco`, `makeSuzuka`, `makeInterlagos`, `makeAutobahn`, `makeRampBetweenNearest` — desenham o traçado de cada pista. **VIRA OUTRA COISA** (com /drive-v2)
- `turnAnglesXZ`, `removeDegenerateReversals`, `chaikinOpenCorners`, `segmentIntersection`, `findSelfCrossings`, `applyCrossingBumps`, `enforceMinSpacing`, `smoothAndBridgeTrack`, `bankAngleAt`, `smoothedBankAngles` — a matemática das curvas: suavizar, achar cruzamentos, fazer ponte, inclinar a pista. **VIRA OUTRA COISA** (seria um arquivo só de "geometria de pista").
- `RoadSegment`, `CurveArrow` — um pedaço de pista e a seta de curva. **VIRA OUTRA COISA**
- `Circuit` (cerca de 285 linhas) — **faz coisa demais**: monta a curva, as lajes, a faixa do meio, as grades, o brilho de baixo, as setas e a colisão de um circuito inteiro numa função só. **VIRA OUTRA COISA**
- `makeRand`, `bairroDe` — sorteio com semente e "em que bairro cai este ponto". **VIRA OUTRA COISA** (o `makeRand` está repetido em 3 arquivos)
- `computeAllRoadPoints` (export) — devolve todos os pontos das pistas. Só a `VoxelCity` (sem uso) chama. **DESCARTE** junto com a VoxelCity.
- `CyberpunkCity` (export) — a cena: lê as pistas do editor, junta com as rampas, espalha os prédios. **VIRA OUTRA COISA** (com /drive-v2)
- `BuildingChunks` — desenha os prédios em blocos (leve pro computador). **VIRA OUTRA COISA**
- `tangentYawAt`, `magentaSpawn`, `nearestTrackSpawn` (exports) — onde o carro nasce e renasce na pista. **VIRA OUTRA COISA**

##### `components/DriveCockpit/CockpitScene.tsx` (1215 linhas): vai com `/drive` e `/drive-cockpit`
- `seededRandom`, `CityBackdrop` — a cidade que passa atrás do vidro. **VIRA OUTRA COISA**
- 25 pecinhas da cabine (`Parabrisa`, `CarroceriaInterna`, `Painel`, `Volante`, `Retrovisor`, `RadioHub`, `VelocRPM`, `TocaDiscos`, `PadsMPC`, `Cambio`, `Piso`, `Porta`, `TetoPanoramico`, `Janela`, `Banco`, `ExtensoesPainel`, `ConsoleCentral`, `ColunasA`, `PainelPorta`, `CabineFechadaTuatara`, `GuirlandaLED`, `CortinaFranjada`, `AdesivosHippie`, `PlantinhaConsole`, `FitasCassete`). **VIRA OUTRA COISA**. `Volante`, `Retrovisor`, `TocaDiscos`, `PadsMPC` e `Cambio` existem **de novo**, com o mesmo nome, dentro da `Kombi.tsx`.
- `KombiHippieDecor` (export) — a decoração hippie junta. Usada só aqui dentro (linha 1169); o "export" sobra. **VIRA OUTRA COISA**
- `CockpitLighting` (export) — as luzes da cabine. **VIRA OUTRA COISA**
- `CockpitScene` (export) — monta tudo, com 8 chaves de "esconder isto". **VIRA OUTRA COISA**

##### `components/DriveCockpit/Kombi.tsx` (593 linhas): vai pro jogo novo
- `PartMesh`, `PartGlow`, `PartGlass`, `KombiCanopy`, `Wheel`, `Volante`, `TocaDiscos`, `PadsMPC`, `Retrovisor`, `Cambio`, `RadioSintonizador` — as peças da Kombi. **FICA** (mudando de pasta)
- `Kombi` (export) — monta a Kombi (dentro, fora ou os dois). É usada pela `/linha` (`estrada/Cabine.tsx`). **FICA** (mudando de pasta)

##### `app/providers/GameFunnelProvider.tsx` (523 linhas)
- `loadState` / `saveState` — leem e gravam `cidade-neon-funnel-v3` no navegador. **VIRA OUTRA COISA** (com as salas antigas)
- `GameFunnelProvider` — **faz coisa demais e atrasa a /linha**: guarda o estado, sincroniza entre abas e iframes (evento `storage`), salva com atraso de 200ms, manda eventos de missão pro PostHog, faz vibrar, apaga tudo no reset… e, **enquanto não termina de ler o armazenamento, mostra só uma rodinha no lugar de qualquer página, inclusive da `/linha`** (linhas 476–496). **VIRA OUTRA COISA**
- Ações: `setState`, `updateCinematicStep`, `completeConfirmation`, `updateCallState`, `updateHackerState`, `updateSpotifyState`, `updateWhatsAppState`, `updateTikTokState`, `addPrivateNotification`, `markNotificationRead`, `markRewardViewed`, `startFlow`, `resetAll`, `resetExperience`, `markMissionStarted`, `getNextConfirmation`. Várias delas (call, hacker, whatsapp, tiktok, `startFlow`) só serviam o `app/page.tsx`. **VIRA OUTRA COISA**, e as que só o `app/page.tsx` usava podem sair junto com ele.
- `useGameFunnel` — o "gancho" pra ler o funil. Usado por 20 arquivos de salas antigas. **VIRA OUTRA COISA**

##### `app/providers/AudioPlayerProvider.tsx` (474 linhas)
- `ALBUM_TRACKS` / `CIDADE_NEON_TRACKS` — a lista das faixas de 22s. **VIRA OUTRA COISA**
- `getStoredVolume`, `fadeVolumeIn`, `getAudioEl` — volume salvo, entrada suave do som e um `<audio>` único pro site todo. **VIRA OUTRA COISA**
- `AudioPlayerProvider` — o player: tocar, pausar, avançar, contar os 25/50/75/100% e o abandono pro PostHog. **VIRA OUTRA COISA** (só nas salas antigas). Esse `<audio>` toca direto na caixa, fora da `lib/mesa.ts`, então o mudo e os volumes da /linha não valem pra ele.
- `useAudioPlayer` — o gancho. **VIRA OUTRA COISA**

##### `components/PostHogProvider.tsx` (270 linhas)
- `readStoredConsent`, `getOrCreateSessionId`, `getOrCreateSessionStartedAt`, `bumpSessionsTotal`, `detectDeviceType/Browser/OS`, `isDevMode`, `initPostHog` — preparam a sessão e ligam o PostHog. **FICA**
- `PostHogProvider` — também manda `game_opened`, `session_started`, `device_detected`, `place_entered/exited` e `abandonment` a cada troca de página. **FICA**
- `useAnalyticsConsent` — usado pelo `ConsentBanner`. **FICA**

#### Variáveis globais e estado compartilhado

| Nome | Onde mora | Quem lê / escreve | Classificação |
|---|---|---|---|
| Contexto **GameFunnel** (`state` com: `version`, `currentRoute`, `lastVisitedAt`, `cinematicStep`, `confirmationCount`, `confirmations` c1/c2/c3, `identityValidated`, `unlocked` {deviceUnlocked, easterEggsEnabled, finalCompleted}, `perAppState` {call, hacker, spotifyAuto, whatsapp, tiktok}, `privateNotifications`, `rewardsViewed`, `flowStarted`, `shouldOpenNectarDirectly`, `appsUnlocked` {nectar, feelGood, guitarDriver}, `radioAccepted` e `radioListenedMs` {suburbio, crypto, live, full}), mais as 16 ações | `app/providers/GameFunnelProvider.tsx` | Moldura geral (`app/layout.tsx`); lido e escrito por `/drive`, `/drive-v2`, `/feel-good`, `/final/sala-branca`, `/hacker`, `/n3xo` (3 páginas), `/nectar`, `/neon-tiles`, `/sintonizador`, `/spotify/auto-chuva`, `/tiktok/final`, `/youtube/cidade-neon`, `app/page.tsx`, `ConfirmationOverlay`, `CarPanelDisplay`, `RadioMusicalPanel`, `useCarRadio` | VIRA OUTRA COISA |
| A /linha e o funil | — | **A /linha não usa o contexto do funil** (nenhum `useGameFunnel` em `app/linha`). Mas ela fica **dentro** dele pela moldura, e por isso espera a rodinha de carregamento dele. Ela só **lê** a chave `cidade-neon-funnel-v3` direto do navegador (`app/linha/os.tsx` `legadoFeito()`) pra dar luz e sinal pelos minijogos antigos. As salas antigas que a /linha abre na janela (nectar, neon-tiles, sintonizador, auto-chuva, youtube, feel-good, sala-branca) usam o funil. | VIRA OUTRA COISA |
| `cidade-neon-funnel-v3` (navegador) | GameFunnelProvider | grava: o funil; lê: o funil e `app/linha/os.tsx` | VIRA OUTRA COISA |
| `cidade-neon-funnel-v2` | — | só é **apagada** no `resetExperience` (é a versão velha) | DESCARTE (a linha que apaga pode ficar mais um tempo) |
| `cn-completed-missions`, `cn-collected-rewards` | `app/page.tsx` (lê e grava) | apagadas no `resetExperience` | DESCARTE (com o `app/page.tsx`) |
| `cn-dev-panel-unlocked` | `app/page.tsx` | só ele | DESCARTE |
| `cidade-neon-grupo-msgs` | apagada no `resetExperience` | (escrita pelas páginas do N3XO, fora desta área) | VIRA OUTRA COISA |
| `cidade-neon-volume` | `AudioPlayerProvider` | o player antigo | VIRA OUTRA COISA |
| `cn-volumes` | `lib/mesa.ts` | a mesa de som (/linha e minijogos) | FICA |
| `pistas-editor-v1` | `hooks/useEditedCircuits.ts` (lê) | escrita pelo `/pistas-editor`; quem jogou no editor muda as pistas do próprio `/drive-v2` | VIRA OUTRA COISA |
| `cidade-neon-analytics-consent`, `cidade-neon-dev-mode`, `cidade-neon-sessions-total` (navegador) e `cidade-neon-session-id`, `cidade-neon-session-started-at`, `cidade-neon-session-events-fired`, `cidade-neon-last-place` (só na aba) | `components/PostHogProvider.tsx` | o próprio PostHogProvider | FICA |
| `ready` (variável solta do arquivo) + o `posthog` único | `lib/analytics.ts` | `setAnalyticsReady` é ligado pelo PostHogProvider depois do consentimento; `track()` não faz nada antes disso | FICA |
| Contexto de consentimento (`consent`, `setConsent`) | `components/PostHogProvider.tsx` | `ConsentBanner` | FICA |
| Contexto **AudioPlayer** (`currentTrack`, `trackIdx`, `playing`, `elapsed`, `volume` e os comandos) | `app/providers/AudioPlayerProvider.tsx` | Moldura geral; usado por batida/layout, drive, drive-v2, feel-good, sintonizador, tiktok feed/final, app/page.tsx. **A /linha não usa.** | VIRA OUTRA COISA |
| `_audioEl`, `_trackIdx` (variáveis soltas: um `<audio>` pro site todo) | `AudioPlayerProvider.tsx` | o player antigo | VIRA OUTRA COISA |
| `ctx`, `geral`, `mudoG`, `limitador`, `estaMudoAgora`, `falando`, `VOLUMES` (variáveis soltas) | `lib/mesa.ts` | toda a /linha e os minijogos | FICA |
| `missionStartedAtRef` (memória) | GameFunnelProvider | o próprio funil (tempo de missão pro PostHog) | VIRA OUTRA COISA |
| `tentativas` (Map na memória do servidor) | `app/api/album/senha` | limite de 5 tentativas por minuto | FICA |
| `envios` (Map na memória do servidor) | `app/api/caderno` | limite de 120 notas por minuto | FICA |
| `window.__*` | — | **nenhum** nesta área (busca por `window.__` e `(window as any)` sem resultado) | — |
| Recados entre janelas (`postMessage`: PLAY, PAUSE, PHONE_NOTIFICATION, CAR_RADIO_MUTE, SELECT_RADIO_TIER, CAR_RADIO_STATE…) | `app/providers/AudioBridge.ts` | o celular dentro do iframe manda, o `/drive` antigo escuta | VIRA OUTRA COISA |

#### Sistemas encontrados

- **Interface (peças de tela):** shadcn em `components/ui`, mas na prática só o `button` (no banner de consentimento). A /linha e as salas fazem a interface delas sem shadcn.
- **Analytics (medir o público):** `lib/analytics.ts` + `components/PostHogProvider.tsx` + `ConsentBanner` (LGPD) + Vercel Analytics na moldura. Usado pela **/linha** (11 arquivos), pelas salas antigas, pelo funil e pelo player. Vale pro site todo.
- **Erros:** `components/Sentry.tsx`, `app/error.tsx` (manda pro PostHog) e `app/global-error.tsx`. Valem pro site todo.
- **Som do jogo novo:** `lib/mesa.ts` (a mesa de mixagem). Usado pela **/linha** e pelos minijogos (fliperama, ginásio, parque, neon-tiles).
- **Som da v1:** `AudioPlayerProvider` (o `<audio>` do álbum) + `AudioBridge` (recados com o carro antigo) + `hooks/useCarRadio` + `lib/radio-stations`. Usado só pelas salas antigas.
- **Rádio (as frequências):** `lib/radio-tiers.ts`, compartilhado entre a **/linha** e as salas antigas.
- **Estado do jogo v1 (o funil):** `GameFunnelProvider` + `lib/missions` + `lib/haptics`. Usado só pelas salas antigas. A /linha tem o seu próprio save (`app/linha/estado.ts`) e só espia o funil pra contar os minijogos antigos.
- **3D dos carros:** `components/DriveCockpit/*` + `components/DriveHUD/*` + `lib/cockpit-layout`, `lib/kombi-layout`, `lib/inventory-items`, `lib/hub-apps` + `hooks/useEditedCircuits`. Usado por `/drive`, `/drive-v2` e `/drive-cockpit`. **Exceção:** `Kombi.tsx` + `kombi-layout.ts` são usados pela **/linha** (`estrada/Cabine.tsx`).
- **Servidor (api):** senha dos álbuns e caderno (/linha), biblioteca da B4TIDA (`/batida`), chave do GUITAR DRIVER (`/neon-tiles`).

#### Problemas

1. **O celular v1 continua no código e vai junto em cada publicação.** `app/page.tsx` (2024 linhas) nunca aparece, porque `/` sempre manda pra `/linha`, mas ainda é compilado e conferido.
2. **A /linha espera o funil antigo pra abrir.** O `GameFunnelProvider` está na moldura de todas as páginas e esconde **qualquer** página atrás de uma rodinha até ler o armazenamento (`GameFunnelProvider.tsx` 476–496). A /linha não usa nada dele. O `AudioPlayerProvider` também está na moldura e a /linha também não usa.
3. **55 das 56 peças do shadcn não são usadas** (cerca de 6.000 linhas). Elas ainda prendem 9 pacotes que só essas peças pedem: `next-themes`, `sonner`, `vaul`, `cmdk`, `embla-carousel-react`, `react-day-picker`, `input-otp`, `react-resizable-panels` e `react-hook-form`. Mais estes, que não aparecem em código nenhum: `@hookform/resolvers`, `date-fns` e `zod`. E quase todos os `@radix-ui/*`.
4. **Arquivos repetidos:** `hooks/use-toast.ts` = `components/ui/use-toast.ts`, e `hooks/use-mobile.ts` = `components/ui/use-mobile.tsx` (cópias idênticas). `styles/globals.css` é uma cópia velha de `app/globals.css`.
5. **Código órfão confirmado** (0 importadores, também nenhum `import()` dinâmico ou caminho em texto): `ConfirmationOverlay.tsx`, `SportsCar.tsx`, `VoxelCity.tsx` (e com ele `computeAllRoadPoints`), `theme-provider.tsx`, `lib/audio-analysis.ts`, `lib/road-circuits.ts`, `styles/globals.css`, a animação `dirigir-pulse`.
6. **Peças 3D repetidas:** `Volante`, `Retrovisor`, `TocaDiscos`, `PadsMPC` e `Cambio` existem em `CockpitScene.tsx` e de novo em `Kombi.tsx`. O sorteio com semente (`makeRand` / `seededRandom`) está copiado em 4 arquivos (CyberpunkCity, NeonDesert, VoxelCity, CockpitScene).
7. **Ícones repetidos:** os desenhos de `components/AppIcon.tsx` também estão em `app/page.tsx` (`getIconSvg` e `renderAppIcon`).
8. **A peça que o jogo novo usa mora na pasta do carro velho:** a `/linha` importa `components/DriveCockpit/Kombi.tsx`. Quem apagar a pasta "do carro antigo" quebra a Kombi da Linha.
9. **Arquivos gigantes que fazem muita coisa:** `CidadeNeonExperience` (cerca de 1.750 linhas, 40 estados), `CyberpunkCity.tsx` (1373 linhas: matemática de pista + desenho + prédios num arquivo só, e a função `Circuit` com cerca de 285 linhas).
10. **Nomes que confundem:** `lib/missions.ts` (missões v1) e `app/linha/missoes.ts` (missões da Linha). `hooks/` mistura coisa do shadcn com coisa do carro.
11. **`lib` dependendo de página:** `lib/hub-apps.ts` puxa um tipo de `app/n3xo/privado/[member]/page`. É o contrário do normal: a ferramenta compartilhada depende de uma sala.
12. **Recados soltos:** dentro da janela da /linha, as salas antigas continuam mandando `postMessage` (AudioBridge) pro "pai", que agora é a /linha e não escuta. Não quebra, mas é barulho. O player antigo (`<audio>` único) toca fora da `lib/mesa.ts`, então o mudo e os volumes da /linha não valem nas salas que usam ele (feel-good, sintonizador, tiktok/feed, batida).
13. **A 404 manda pra "/"**, que redireciona pra `/linha`. Funciona, mas é uma volta a mais (poderia apontar direto pra `/linha`).

#### Proposta de reorganização (só desta área)

1. **Apagar o que é órfão** (sem mudar nada que aparece pro público): `app/page.tsx`; `components/ConfirmationOverlay.tsx`, `components/theme-provider.tsx`, `components/DriveCockpit/SportsCar.tsx`, `components/DriveCockpit/VoxelCity.tsx` (e o export `computeAllRoadPoints` da `CyberpunkCity`); `lib/audio-analysis.ts`, `lib/road-circuits.ts`; `styles/` inteira; `hooks/use-mobile.ts`, `hooks/use-toast.ts`; as 55 peças de `components/ui` menos o `button.tsx`; a animação `dirigir-pulse` do `app/globals.css`. Depois, tirar do `package.json` os pacotes que só essas peças usavam (rodar `bun run deps:doc`).
2. **A Kombi sai da pasta do carro velho e vai pro jogo novo:** `components/DriveCockpit/Kombi.tsx` vai pra `app/linha/estrada/Kombi.tsx` (ou `components/3d/Kombi.tsx`, se outras salas forem usar), e `lib/kombi-layout.ts` vai junto (`app/linha/estrada/kombi-layout.ts`). O `/drive-v2` e o `CarPanelDisplay` passam a importar dali.
3. **O funil e o player antigo saem da moldura geral:** `GameFunnelProvider` e `AudioPlayerProvider` saem de `app/layout.tsx` e vão pra um layout de grupo das salas antigas (ex.: `app/(v1)/layout.tsx`, com `drive`, `drive-v2`, `drive-cockpit`, `nectar`, `neon-tiles`, `sintonizador`, `spotify`, `tiktok`, `youtube`, `feel-good`, `final`, `n3xo`, `hacker`, `batida`). As pastas entre parênteses não mudam o endereço. A `app/layout.tsx` fica só com PostHog, ConsentBanner, Analytics e Sentry. Assim a `/linha` para de esperar a rodinha do funil.
4. **Tudo que é só da v1 vai pra uma pasta de legado:** `app/providers/GameFunnelProvider.tsx`, `AudioPlayerProvider.tsx` e `AudioBridge.ts`, mais `lib/missions.ts`, `lib/haptics.ts`, `lib/hub-apps.ts`, `lib/radio-stations.ts`, `lib/inventory-items.ts`, `lib/cockpit-layout.ts`, `hooks/useCarRadio.ts`, `hooks/useEditedCircuits.ts`, `components/AppIcon.tsx`, `components/DriveMap.tsx`, `components/SteeringWheel3D.tsx`, `components/DriveCockpit/*` (menos a Kombi) e `components/DriveHUD/*` vão pra `legado/` (ou `app/(v1)/_compartilhado/`). Fica claro o que é jogo novo e o que é v1. Se o dono aposentar `/drive`, `/drive-v2` e `/drive-cockpit`, essa pasta inteira (menos o funil, se as salas da janela continuarem) pode ir embora de uma vez.
5. **O que é do site todo fica onde está:** `lib/analytics.ts`, `lib/mesa.ts`, `lib/radio-tiers.ts`, `lib/utils.ts`, `components/PostHogProvider.tsx`, `components/ConsentBanner.tsx`, `components/Sentry.tsx`, `components/ui/button.tsx`, `app/api/*`, `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`. (Opcional: `components/` passa a ter só isso, e o link da 404 vai direto pra `/linha`.)
6. **Quebrar a `CyberpunkCity.tsx`** (se o `/drive-v2` ficar): a matemática de pista (`smoothAndBridgeTrack`, `applyCrossingBumps`, `smoothedBankAngles`…) sai pra `pista-geometria.ts`, os traçados (`makeMonaco`, `makeSuzuka`…) pra `pista-tracados.ts`, e `Circuit` e `BuildingChunks` ficam cada um no seu arquivo. O `makeRand` repetido vai pra um único `aleatorio.ts`.
7. **`lib/hub-apps.ts` para de depender da página do N3XO:** o tipo `MemberKey` sai de `app/n3xo/privado/[member]/page.tsx` e vai pra um arquivo de dados do N3XO (ex.: `app/n3xo/membros.ts`), e os dois importam dali.

### Anexo F: assets (public/), raiz, docs, blender, scripts, testes, CI



Levantamento de 27/11/2026, branch `reorganizacao`, só lendo (nada foi mudado). "Citado" quer dizer: o caminho, o nome do arquivo ou um molde de caminho (tipo `/gd2/${faixa}.json`) aparece em `app/`, `components/`, `lib/`, `hooks/` ou `styles/`. Tamanhos são o que cada arquivo ocupa no disco.

Legenda: **FICA** = está em uso. **VIRA OUTRA COISA** = serve, mas muda de lugar ou de forma. **DESCARTE** = pode sair (candidato; o dono decide).

#### Arquivos da raiz

- `README.md` (1 KB) — o texto padrão que veio do v0 (manda usar `npm`/`pnpm`, o contrário do CLAUDE.md, que manda usar `bun`). **VIRA OUTRA COISA**: reescrever com o essencial (o que é o jogo, `bun install`, `bun run dev`) ou apontar pro CLAUDE.md
- `AGENTS.md` (1 KB) — aviso automático do Next 16 ("este não é o Next que você conhece"), escrito pelo `next dev`. **FICA**
- `CLAUDE.md` (8 KB) — as regras do repo pra quem programa (branches, deploy, empresa-ia). **FICA**
- `BACKLOG.md` (7 KB) — a fila de tarefas da "empresa" (diretor), última mudança 15/11; o dashboard lê ele via `scripts/empresa/status.mjs`. **FICA** (mas o `RELATORIOS/status.json` está parado em 22/10: o dashboard mostra um retrato velho)
- `STATE_AUDIT_REPORT.md` (4 KB) — auditoria de 30/03/2026 do estado da home antiga (`app/page.tsx`), que hoje nunca abre. **DESCARTE**: fala de uma página aposentada
- `disco.png` (2,8 MB) — print solto que entrou por engano no commit "T57" (28/10); nenhum código nem teste cita. **DESCARTE**
- `disco.cpuprofile` (41 bytes) — perfil de CPU vazio (`{"nodes":[],...}`), sobra de uma medição (o `scripts/desempenho/medir.mjs` grava arquivos assim em outra pasta); entrou no mesmo commit "T57". **DESCARTE**
- `disco-links.json` (113 KB) — despejo de depuração dos shaders (programas de desenho) de uma medição; mesmo commit "T57"; nenhum código cita. **DESCARTE**
- `untitled-list.png` (450 KB) e `untitled-now.png` (343 KB) — prints da página da Untitled de 26/06 (commit do player de onda); nenhum código cita. **DESCARTE** (ou **VIRA OUTRA COISA**: ir pra pasta de referências fora do repo)
- `tsconfig.tsbuildinfo` — existe na pasta mas **não está no git** (o `.gitignore` já ignora, linha 14). Nada a fazer
- `.env.example` (1 KB) — lista as variáveis secretas sem valores (PostHog, Blob, senha da curadoria do B4TIDA, senha dos álbuns). **FICA**
- `.gitignore` — **FICA**
- `.vscode/settings.json` — vazio (`{}`). **DESCARTE** (não faz nada)
- `bun.lock` — trava das versões dos pacotes. **FICA**
- `package.json` — pacotes e atalhos (`dev`, `build`, `lint`, `typecheck`, `test`, `deps:doc`, `deps:check`, `mapa`, `modelos`). **FICA**
- `components.json` — configuração do shadcn/ui (aponta pro `app/globals.css`). **FICA**
- `eslint.config.mjs` — regras do lint (ignora `blender/` e `public/`). **FICA**
- `postcss.config.mjs` — liga o Tailwind 4. **FICA**
- `playwright.config.ts` — configuração dos testes (porta 3100, tela de celular 400×844, sobe `bun run start`). **FICA**
- `tsconfig.json` — configuração do TypeScript. **FICA**
- `next-env.d.ts` — arquivo automático do Next. **FICA**
- `next.config.mjs` — segurança (CSP), proxy do PostHog e o **redirecionamento de `/` pra `/linha`** (por isso a home antiga nunca abre). **FICA**
- `vercel.json` — liga/desliga deploy de prévia por branch; ainda cita `feature/game/mapa-disco` e `feature/game/integra-0911`. **FICA** (revisar a lista de branches quando elas morrerem)
- `styles/globals.css` — CSS que veio do v0; nada cita (o usado é `app/globals.css`, que o `components.json` aponta). **DESCARTE**

#### Assets (public/)

Total no git: **286 arquivos, 192,7 MB**. Tudo em `public/` vai pro ar em lu2ca.art (qualquer um baixa pelo endereço), mesmo o que o jogo não usa.

Por pasta: `audio` 79 MB (pistas 62 MB, tracks 12 MB, previews 3 MB) · `loja-discos` 44 MB (dp 30 MB) · `radio-222` 29 MB · `models` 11 MB · `videos` 7,7 MB · `vinis` 7 MB · `museu` 6,8 MB · `batida` 3,5 MB · `mapa-ilustrado` 1 MB · `galeria` 1 MB · `gd2` 0,8 MB · `images` 0,6 MB.

##### `public/audio`

- `public/audio/dbee-call.mp3` (488 KB) — som de ligação da home antiga; só `app/page.tsx` cita, e essa página (a home antiga) nunca abre: o `next.config.mjs` manda `/` pra `/linha`. **DESCARTE**: junto com a home antiga (`app/page.tsx`), que ninguém mais vê
- `public/audio/iphone-ringtone.mp3` (864 KB) — toque do celular nas ligações do jogo (`app/linha/ligacao.tsx`). **FICA**
- `public/audio/phone-disconnect.mp3` (500 KB) — som de ligação da home antiga; só `app/page.tsx` cita, e essa página (a home antiga) nunca abre: o `next.config.mjs` manda `/` pra `/linha`. **DESCARTE**: junto com a home antiga (`app/page.tsx`), que ninguém mais vê

##### `public/audio/pistas`

- `public/audio/pistas/chuva-inst.mp3` (4.3 MB) — instrumental da faixa chuva que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/chuva.mp3` (4.3 MB) — versão com voz da faixa chuva (versão "subúrbio" liberada; `app/linha/estrada/pistas.ts` monta `"/audio/pistas/" + nome`). **FICA**
- `public/audio/pistas/copo-inst.mp3` (4.0 MB) — instrumental da faixa copo que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/copo.mp3` (4.0 MB) — versão com voz da faixa copo (versão "subúrbio" liberada; `app/linha/estrada/pistas.ts` monta `"/audio/pistas/" + nome`). **FICA**
- `public/audio/pistas/dopamina-inst.mp3` (3.5 MB) — instrumental da faixa dopamina que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/dopamina.mp3` (3.5 MB) — versão com voz da faixa dopamina (versão "subúrbio" liberada; `app/linha/estrada/pistas.ts` monta `"/audio/pistas/" + nome`). **FICA**
- `public/audio/pistas/nectar-inst.mp3` (3.6 MB) — instrumental da faixa nectar que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/nectar.mp3` (3.6 MB) — versão com voz da faixa nectar (versão "subúrbio" liberada; `app/linha/estrada/pistas.ts` monta `"/audio/pistas/" + nome`). **FICA**
- `public/audio/pistas/ojala-inst.mp3` (4.0 MB) — instrumental da faixa ojala que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/ontem-inst.mp3` (3.6 MB) — instrumental da faixa ontem que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/ontem.mp3` (3.6 MB) — versão com voz da faixa ontem (versão "subúrbio" liberada; `app/linha/estrada/pistas.ts` monta `"/audio/pistas/" + nome`). **FICA**
- `public/audio/pistas/rollercoaster-inst.mp3` (6.8 MB) — instrumental da faixa rollercoaster que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/sexta-inst.mp3` (4.6 MB) — instrumental da faixa sexta que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**
- `public/audio/pistas/sexta.mp3` (4.6 MB) — versão com voz da faixa sexta (versão "subúrbio" liberada; `app/linha/estrada/pistas.ts` monta `"/audio/pistas/" + nome`). **FICA**
- `public/audio/pistas/swav-inst.mp3` (4.3 MB) — instrumental da faixa swav que toca na estrada quando a missão começa (`app/linha/disco/sons.ts`). **FICA**

##### `public/audio/previews`

- `public/audio/previews/chuva.mp3` (348 KB) — prévia curta da faixa chuva, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/copo.mp3` (348 KB) — prévia curta da faixa copo, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/dopamina.mp3` (348 KB) — prévia curta da faixa dopamina, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/nectar.mp3` (348 KB) — prévia curta da faixa nectar, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/ojala.mp3` (348 KB) — prévia curta da faixa ojala, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/ontem.mp3` (348 KB) — prévia curta da faixa ontem, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/rollercoaster.mp3` (348 KB) — prévia curta da faixa rollercoaster, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/sexta.mp3` (348 KB) — prévia curta da faixa sexta, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**
- `public/audio/previews/swav.mp3` (348 KB) — prévia curta da faixa swav, antes da missão liberar (`app/linha/disco/pistasLiberadas.ts` monta `/audio/previews/${id}.mp3`). **FICA**

##### `public/audio/tracks`

- `public/audio/tracks/10de10.mp3` (440 KB) — corte da faixa do Subúrbio Xenom (shows Xenom, `app/linha/disco/xenom.ts`) e da rádio — `app/linha/disco/xenom.ts`, `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/222-chuva.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/222-copo-americano.mp3` (428 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/provas.tsx`, `app/linha/tons.ts`. **FICA**
- `public/audio/tracks/astronauta.mp3` (424 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `app/providers/AudioPlayerProvider.tsx`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/boom-boom-k.mp3` (424 KB) — corte da faixa do Subúrbio Xenom (shows Xenom, `app/linha/disco/xenom.ts`) e da rádio — `app/linha/disco/xenom.ts`, `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/cliche.mp3` (456 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `app/providers/AudioPlayerProvider.tsx`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/dopamina.mp3` (452 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/gata-mia.mp3` (424 KB) — corte da faixa do Subúrbio Xenom (shows Xenom, `app/linha/disco/xenom.ts`) e da rádio — `app/linha/disco/xenom.ts`, `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/hollywood.mp3` (428 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `app/providers/AudioPlayerProvider.tsx`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/inst-chuva.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/inst-dopamina.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/inst-nectar.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`, `lib/radio-tiers.ts`. **FICA**
- `public/audio/tracks/inst-ojala.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/inst-sabe-ontem.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/live-chuva.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/live-dopamina.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/live-nectar.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`, `lib/radio-tiers.ts`. **FICA**
- `public/audio/tracks/live-ojala.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/live-sabe-ontem.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/nectar.mp3` (428 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/oasis.mp3` (432 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `app/providers/AudioPlayerProvider.tsx`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/ojala.mp3` (460 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/qm-e-vc.mp3` (424 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `app/providers/AudioPlayerProvider.tsx`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/rollercoaster.mp3` (464 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/sabe-ontem.mp3` (440 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/sextafeira.mp3` (424 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/stylist.mp3` (436 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/tons.ts`, `app/providers/AudioPlayerProvider.tsx`, `lib/radio-stations.ts`. **FICA**
- `public/audio/tracks/swav.mp3` (440 KB) — corte curto da faixa para a rádio, os tons e as salas antigas — `app/linha/data.ts`, `app/linha/tons.ts`, `app/nectar/leitura.ts`. **FICA**
- `public/audio/tracks/tedio.mp3` (436 KB) — corte da faixa do Subúrbio Xenom (shows Xenom, `app/linha/disco/xenom.ts`) e da rádio — `app/linha/disco/xenom.ts`, `app/linha/tons.ts`, `lib/radio-stations.ts`. **FICA**

##### `public/batida/packs`

- `public/batida/packs/chuva-aberto.wav` (32 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/chuva-baixo.wav` (140 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/chuva-bumbo.wav` (16 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/chuva-caixa.wav` (36 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/chuva-chimbal.wav` (20 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/chuva-palma.wav` (20 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/chuva-perc.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/chuva-tom.wav` (20 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/copo-aberto.wav` (100 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/copo-baixo.wav` (140 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/copo-bumbo.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/copo-caixa.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/copo-chimbal.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/copo-tom.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/dopamina-aberto.wav` (84 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/dopamina-baixo.wav` (140 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/dopamina-bumbo.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/dopamina-caixa.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/dopamina-chimbal.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/dopamina-perc.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/kits.json` (4 KB) — índice dos kits do Pack Cidade Neon do B4TIDA (`app/batida/estudio/sons.ts`). **FICA**
- `public/batida/packs/nectar-aberto.wav` (36 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/nectar-baixo.wav` (140 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/nectar-bumbo.wav` (16 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/nectar-caixa.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/nectar-chimbal.wav` (36 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/nectar-palma.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/nectar-perc.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/nectar-tom.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-aberto.wav` (44 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-baixo.wav` (140 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-bumbo.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-caixa.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-chimbal.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-palma.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-perc.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-prato.wav` (116 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/ontem-tom.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-aberto.wav` (76 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-baixo.wav` (140 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-bumbo.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-caixa.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-chimbal.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-palma.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-perc.wav` (40 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**
- `public/batida/packs/sexta-tom.wav` (52 KB) — som do Pack Cidade Neon do B4TIDA; nenhum código cita o nome inteiro, mas `app/batida/estudio/sons.ts` monta `/batida/packs/${pack}-${pad}.wav` (gerado por `tools/batida/packs.py`). **FICA**

##### `public/batida/timbres/chuva`

- `public/batida/timbres/chuva/baixo.wav` (64 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/chuva/hat.wav` (16 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/chuva/kick.wav` (32 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/chuva/perc.wav` (24 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/chuva/snare.wav` (28 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/chuva/synth.wav` (120 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**

##### `public/batida/timbres/copo`

- `public/batida/timbres/copo/kick.wav` (36 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/copo/perc.wav` (24 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/copo/snare.wav` (28 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/copo/synth.wav` (76 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**

##### `public/batida/timbres/dopamina`

- `public/batida/timbres/dopamina/hat.wav` (16 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/dopamina/kick.wav` (40 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/dopamina/perc.wav` (24 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/dopamina/snare.wav` (24 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/dopamina/synth.wav` (52 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**

##### `public/batida/timbres/ontem`

- `public/batida/timbres/ontem/baixo.wav` (80 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/ontem/hat.wav` (16 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/ontem/kick.wav` (28 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/ontem/perc.wav` (24 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/ontem/snare.wav` (28 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**

##### `public/batida/timbres/sexta`

- `public/batida/timbres/sexta/baixo.wav` (80 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/sexta/hat.wav` (16 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/sexta/kick.wav` (40 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/sexta/perc.wav` (24 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/sexta/snare.wav` (28 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**
- `public/batida/timbres/sexta/synth.wav` (36 KB) — timbre do B4TIDA tirado da faixa (`app/batida/lib/amostras.ts` monta `/batida/timbres/${pasta}/${arq}`; lista em `app/batida/lib/timbres-faixas.ts`; gerado por `scripts/batida-timbres.py`). **FICA**

##### `public/capas/untitled`

- `public/capas/untitled/cidade-neon-vol1.jpg` (8 KB) — capa de álbum na Untitled mostrada no holo e na frequência — `app/linha/disco/Freq.tsx`, `app/linha/disco/Visor.tsx`, `app/linha/estrada/Holo.tsx`. **FICA**
- `public/capas/untitled/cidade-neon-vol2.jpg` (12 KB) — capa de álbum na Untitled mostrada no holo e na frequência — `app/linha/disco/Freq.tsx`, `app/linha/estrada/Holo.tsx`. **FICA**
- `public/capas/untitled/cidade-neon.jpg` (8 KB) — capa de álbum na Untitled mostrada no holo e na frequência — `app/linha/disco/Freq.tsx`, `app/linha/disco/Visor.tsx`, `app/linha/estrada/Holo.tsx`. **FICA**
- `public/capas/untitled/cidadeneon-crypto.jpg` (16 KB) — capa de álbum na Untitled mostrada no holo e na frequência — `app/linha/disco/Freq.tsx`, `app/linha/estrada/Holo.tsx`. **FICA**
- `public/capas/untitled/cidadeneon-live.jpg` (16 KB) — capa de álbum na Untitled mostrada no holo e na frequência — `app/linha/disco/Freq.tsx`, `app/linha/estrada/Holo.tsx`. **FICA**
- `public/capas/untitled/suburbio-xenom.jpg` (20 KB) — capa de álbum na Untitled mostrada no holo e na frequência — `app/linha/disco/Freq.tsx`, `app/linha/estrada/Holo.tsx`. **FICA**

##### `public/(raiz)`

- `public/creditos-dominio-publico.txt` (8 KB) — créditos das obras em domínio público (discos e quadros), citado nos comentários de `app/linha/discos.ts` e `app/linha/disco/ella.ts`; fica no ar por obrigação de crédito. **FICA**

##### `public/fonts`

- `public/fonts/facade.woff` (8 KB) — fonte — `app/linha/linha.css`. **FICA**
- `public/fonts/geist.ttf` (124 KB) — fonte — `app/cockpit-editor/page.tsx`, `app/galeria/GaleriaScene.tsx`, `app/galeria/Mercado.tsx`. **FICA**
- `public/fonts/outward.woff2` (28 KB) — fonte — `app/linha/linha.css`, `app/nectar/nectar.css`. **FICA**

##### `public/galeria/ella`

- `public/galeria/ella/branco.webp` (16 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/brasil.webp` (16 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/chuva.webp` (32 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/cidade.webp` (28 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/flor.webp` (56 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/furacao.webp` (28 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/janela.webp` (60 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/kombi.webp` (76 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/luar.webp` (20 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/maracuja.webp` (24 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/paisagem.webp` (20 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/rio.webp` (32 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/vasoetrusco.webp` (48 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**
- `public/galeria/ella/vasorosa.webp` (32 KB) — quadro da Ella (galeria dela, missão da Ella): `app/linha/disco/ella.ts` monta `/galeria/ella/${nome}.webp`. **FICA**

##### `public/galeria`

- `public/galeria/great-wave.jpg` (76 KB) — quadro clássico (domínio público) na sala antiga `/galeria` e no `/museu` — `app/galeria/GaleriaScene.tsx`, `app/museu/page.tsx`. **FICA**
- `public/galeria/mona-lisa.jpg` (112 KB) — quadro clássico (domínio público) na sala antiga `/galeria` e no `/museu` — `app/galeria/GaleriaScene.tsx`, `app/museu/page.tsx`. **FICA**
- `public/galeria/starry-night.jpg` (100 KB) — quadro clássico (domínio público) na sala antiga `/galeria` e no `/museu` — `app/galeria/GaleriaScene.tsx`, `app/museu/page.tsx`. **FICA**
- `public/galeria/the-kiss.jpg` (112 KB) — quadro clássico (domínio público) na sala antiga `/galeria` e no `/museu` — `app/galeria/GaleriaScene.tsx`, `app/museu/page.tsx`. **FICA**
- `public/galeria/the-scream.jpg` (100 KB) — quadro clássico (domínio público) na sala antiga `/galeria` e no `/museu` — `app/galeria/GaleriaScene.tsx`, `app/museu/page.tsx`. **FICA**

##### `public/gd`

- `public/gd/chuva.json` (20 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/copo.json` (36 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/dopamina.json` (32 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/nectar.json` (36 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/ojala.json` (44 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/ontem.json` (28 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/rollercoaster.json` (36 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/sexta.json` (72 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)
- `public/gd/swav.json` (56 KB) — as notas do Guitar Driver antigo (`/neon-tiles`, aberto pelo holo em `app/linha/os.tsx`): `app/neon-tiles/*` carrega `/gd/${id}.json` (gerado por `tools/gd/gd_notas.py`). **FICA** enquanto o `/neon-tiles` existir (o show novo usa `gd2/`)

##### `public/gd2`

- `public/gd2/chuva.json` (60 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa chuva: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/copo.json` (64 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa copo: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/dopamina.json` (64 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa dopamina: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/nectar.json` (68 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa nectar: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/ojala.json` (76 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa ojala: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/ontem.json` (68 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa ontem: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/rollercoaster.json` (132 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa rollercoaster: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/sexta.json` (88 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa sexta: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/swav.json` (92 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa swav: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (gerado por `scripts/gd2/charter.py`). **FICA**
- `public/gd2/xenom-boom.json` (16 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa xenom-boom: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (faixa Xenom; gerado por `scripts/gd2/xenom.ts`). **FICA**
- `public/gd2/xenom-dez.json` (16 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa xenom-dez: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (faixa Xenom; gerado por `scripts/gd2/xenom.ts`). **FICA**
- `public/gd2/xenom-gata.json` (16 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa xenom-gata: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (faixa Xenom; gerado por `scripts/gd2/xenom.ts`). **FICA**
- `public/gd2/xenom-tedio.json` (16 KB) — as notas do show (Guitar Driver dentro do jogo) da faixa xenom-tedio: `app/linha/disco/Show.tsx` carrega `/gd2/${faixa}.json` (faixa Xenom; gerado por `scripts/gd2/xenom.ts`). **FICA**

##### `public/(raiz)`

- `public/icon.svg` (4 KB) — ícone do site (aba do navegador), `app/layout.tsx`. **FICA**

##### `public/images`

- `public/images/album-cover.jpg` (436 KB) — imagem das páginas antigas — `app/final/sala-branca/page.tsx`, `app/page.tsx`, `app/teste/jornal/Vitrine.tsx`. **FICA** (as páginas antigas ainda abrem pelo holo)
- `public/images/avatar-dbee.jpg` (128 KB) — imagem das páginas antigas — `app/page.tsx`, `app/tiktok/final/page.tsx`, `app/youtube/cidade-neon/page.tsx`. **FICA** (as páginas antigas ainda abrem pelo holo)

##### `public/linha`

- `public/linha/capa-1800.jpg` (84 KB) — capa do jogo (tela de entrada e imagem de compartilhar) — `app/linha/layout.tsx`, `app/linha/linha.css`. **FICA**
- `public/linha/capa-retrato.jpg` (80 KB) — capa do jogo (tela de entrada e imagem de compartilhar) — `app/linha/linha.css`, `app/linha/provas.tsx`. **FICA**

##### `public/loja-discos`

- `public/loja-discos/disco-01.mp3` (4 KB) — disco da loja antiga (`lib/inventory-items.ts`, usada no porta-luvas do `/drive-v2`). **Por dentro é um arquivo MIDI com nome .mp3**: o navegador não toca. **VIRA OUTRA COISA**: converter para mp3 de verdade ou tirar da lista
- `public/loja-discos/disco-02.mp3` (3.1 MB) — disco da loja antiga (`lib/inventory-items.ts`) e vinil da Kombi no jogo (`app/linha/vinis.json`). **FICA**
- `public/loja-discos/disco-03.mp3` (2.4 MB) — disco da loja antiga (`lib/inventory-items.ts`) e vinil da Kombi no jogo (`app/linha/vinis.json`). **FICA**
- `public/loja-discos/disco-04.mp3` (2.3 MB) — disco da loja antiga (`lib/inventory-items.ts`) e vinil da Kombi no jogo (`app/linha/vinis.json`). **FICA**
- `public/loja-discos/disco-05.mp3` (2.5 MB) — disco da loja antiga (`lib/inventory-items.ts`) e vinil da Kombi no jogo (`app/linha/vinis.json`). **FICA**
- `public/loja-discos/disco-09.mp3` (3.5 MB) — disco da loja antiga (`lib/inventory-items.ts`). **FICA**
- `public/loja-discos/disco-10.mp3` (12 KB) — disco da loja antiga (`lib/inventory-items.ts`, usada no porta-luvas do `/drive-v2`). **Por dentro é um arquivo MIDI com nome .mp3**: o navegador não toca. **VIRA OUTRA COISA**: converter para mp3 de verdade ou tirar da lista
- `public/loja-discos/disco-11.mp3` (24 KB) — disco da loja antiga (`lib/inventory-items.ts`, usada no porta-luvas do `/drive-v2`). **Por dentro é um arquivo MIDI com nome .mp3**: o navegador não toca. **VIRA OUTRA COISA**: converter para mp3 de verdade ou tirar da lista
- `public/loja-discos/disco-12.mp3` (28 KB) — disco da loja antiga (`lib/inventory-items.ts`, usada no porta-luvas do `/drive-v2`). **Por dentro é um arquivo MIDI com nome .mp3**: o navegador não toca. **VIRA OUTRA COISA**: converter para mp3 de verdade ou tirar da lista

##### `public/loja-discos/dp`

- `public/loja-discos/dp/borodin-notturno.mp3` (4.2 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/chopin-noturno-1.mp3` (2.6 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/chopin-noturno-5.mp3` (1.6 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/chopin-noturno-8.mp3` (2.9 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/gardel-pobre-madrecita.mp3` (924 KB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/grieg-manha.mp3` (1.8 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/mendelssohn-escocesa.mp3` (4.4 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/mendelssohn-hebridas.mp3` (5.2 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/pinafore-fair-moon.mp3` (1.1 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**
- `public/loja-discos/dp/smetana-moldava.mp3` (5.9 MB) — disco em domínio público da rádio dos discos do jogo (`app/linha/discos.json`). **FICA**

##### `public/loja-discos`

- `public/loja-discos/manifest.json` (4 KB) — lista dos discos da loja antiga com tamanhos; nenhum código cita (a mesma lista mora em `lib/inventory-items.ts`). **DESCARTE**: nenhum código cita

##### `public/mapa-ilustrado`

- `public/mapa-ilustrado/OrbitControls.js` (28 KB) — biblioteca 3D carregada pelo `public/mapa-ilustrado/index.html` (`<script src>`); nenhum código do app cita, mas o mapa precisa dela. **FICA** (é uma segunda cópia do three.js, separada da do jogo)
- `public/mapa-ilustrado/index.html` (376 KB) — o mapa novo em 3D (a cartografia do disco), aberto em tela cheia pelo `app/linha/disco/MapaNovo.tsx`. **FICA**
- `public/mapa-ilustrado/three.min.js` (592 KB) — biblioteca 3D carregada pelo `public/mapa-ilustrado/index.html` (`<script src>`); nenhum código do app cita, mas o mapa precisa dela. **FICA** (é uma segunda cópia do three.js, separada da do jogo)

##### `public/models`

- `public/models/balada.glb` (184 KB) — modelo 3D do jogo — `app/linha/interior/salas/Balada.tsx`. **FICA**
- `public/models/bar.glb` (276 KB) — modelo 3D do jogo — `app/linha/interior/salas/Bar.tsx`. **FICA**
- `public/models/beco.glb` (112 KB) — modelo 3D do jogo — `app/linha/interior/salas/Beco.tsx`. **FICA**
- `public/models/elevadores.glb` (100 KB) — modelo 3D do jogo — `app/linha/disco/Elevadores3D.tsx`. **FICA**
- `public/models/escondido.glb` (88 KB) — modelo 3D do jogo — `app/linha/interior/salas/Escondido.tsx`. **FICA**
- `public/models/galeria-ella.glb` (340 KB) — modelo 3D do jogo — `app/linha/interior/salas/GaleriaElla.tsx`. **FICA**
- `public/models/instrumentos.glb` (244 KB) — modelo 3D do jogo — `app/linha/disco/InstrumentosCasa.tsx`, `app/linha/interior/salas/Djembe.tsx`. **FICA**
- `public/models/kombi-herbal.glb` (852 KB) — modelo 3D do jogo — `app/linha/estrada/KombiHerbal.tsx`. **FICA**
- `public/models/kombi-interior.glb` (304 KB) — modelo 3D do jogo — `app/linha/estrada/InteriorModelado.tsx`. **FICA**
- `public/models/lugares-chao.glb` (388 KB) — modelo 3D do jogo — `app/linha/disco/LugaresChao.tsx`. **FICA**
- `public/models/lugares-cidade.glb` (400 KB) — modelo 3D do jogo — `app/linha/estrada/Fachadas3D.tsx`, `app/linha/estrada/Lugares.tsx`. **FICA**
- `public/models/metro.glb` (300 KB) — modelo 3D do jogo — `app/linha/estrada/MetroModelo.tsx`, `app/linha/metro/cena.ts`. **FICA**
- `public/models/moto.glb` (124 KB) — modelo 3D do jogo — `app/linha/trincheiras/Pilotos.tsx`. **FICA**
- `public/models/mundo-depois.glb` (52 KB) — modelo 3D do jogo — `app/linha/disco/final.ts`, `app/linha/estrada/MundoDepois.tsx`. **FICA**
- `public/models/parque.glb` (148 KB) — modelo 3D do jogo — `app/linha/estrada/ParqueModelo.tsx`. **FICA**
- `public/models/pessoa-danca.glb` (56 KB) — modelo 3D do jogo — `app/linha/interior/comum.tsx`. **FICA**
- `public/models/pessoa-leve.glb` (20 KB) — modelo 3D do jogo — `app/linha/interior/comum.tsx`, `app/linha/interior/salas/Elevador.tsx`. **FICA**
- `public/models/pessoa-sentada.glb` (56 KB) — modelo 3D do jogo — `app/linha/interior/comum.tsx`. **FICA**
- `public/models/pessoa.glb` (56 KB) — modelo 3D do jogo — `app/linha/estrada/Corrida.tsx`, `app/linha/estrada/Lugares.tsx`, `app/linha/interior/comum.tsx`. **FICA**
- `public/models/planta-ella.glb` (52 KB) — modelo 3D do jogo — `app/linha/interior/salas/GaleriaElla.tsx`. **FICA**
- `public/models/posto-loja.glb` (60 KB) — modelo 3D do jogo — `app/linha/interior/salas/Posto.tsx`. **FICA**
- `public/models/posto.glb` (40 KB) — modelo 3D do jogo — `app/linha/estrada/Bombas.tsx`. **FICA**
- `public/models/quarto.glb` (104 KB) — modelo 3D do jogo — `app/linha/interior/salas/Quarto.tsx`. **FICA**
- `public/models/rodas.glb` (112 KB) — modelo 3D do jogo — `app/linha/estrada/Patins.tsx`, `app/linha/estrada/pecas.ts`, `app/linha/trincheiras/Pilotos.tsx`. **FICA**
- `public/models/shows.glb` (192 KB) — modelo 3D do jogo — `app/linha/interior/salas/Shows.tsx`. **FICA**
- `public/models/suburbio-ruinas.glb` (288 KB) — modelo 3D do jogo — `app/linha/estrada/RuinasSuburbio.tsx`, `app/linha/estrada/ruinas.ts`, `app/linha/estrada/ruinasDados.ts`. **FICA**
- `public/models/suburbio.glb` (1.2 MB) — modelo 3D do jogo — `app/linha/estrada/Suburbio.tsx`. **FICA**
- `public/models/terror.glb` (132 KB) — modelo 3D do jogo — `app/linha/interior/salas/Elevador.tsx`, `app/linha/trincheiras/PocoTerror.tsx`. **FICA**
- `public/models/topo.glb` (160 KB) — modelo 3D do jogo — `app/linha/interior/salas/Topo.tsx`. **FICA**
- `public/models/van.glb` (368 KB) — a van, só usada pela página `/van-preview`, que nenhum lugar do jogo abre. **DESCARTE**: junto com a `/van-preview` (ninguém chega nela)

##### `public/models/voxel-city`

- `public/models/voxel-city/Advertising_5.glb` (436 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/Advertising_6.glb` (444 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/Advertising_7.glb` (448 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/BuildingBlock_1.glb` (336 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/BuildingBlock_18.glb` (340 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/BuildingBlock_19.glb` (352 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/BuildingBlock_2.glb` (336 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/BuildingBlock_24.glb` (336 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/Building_3.glb` (420 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/Road_Chunk_5.glb` (116 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/SateliteDish.glb` (448 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/Sidewalk_Chunk_2.glb` (116 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir
- `public/models/voxel-city/Sidewalk_Tile_1.glb` (116 KB) — peça da cidade voxel do `/drive-v2` (`components/DriveCockpit/VoxelCity.tsx`, via `CyberpunkCity.tsx`). **FICA** enquanto o `/drive-v2` existir

##### `public/museu`

- `public/museu/recorte-1.jpg` (28 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-10.jpg` (76 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-11.jpg` (60 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-12.jpg` (28 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-13.jpg` (24 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-2.jpg` (80 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-3.jpg` (24 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-4.jpg` (40 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-5.jpg` (16 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-6.jpg` (24 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-7.jpg` (32 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-8.jpg` (44 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/recorte-9.jpg` (28 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/satelite-1.jpg` (3.8 MB) — planeta grande do `/museu` (`app/museu/page.tsx`) — **3,8 MB**, carregado cru como textura. **VIRA OUTRA COISA**: reduzir (ex.: 2048 px webp, ~300 KB)
- `public/museu/satelite-2.jpg` (772 KB) — foto de satélite do museu; o `app/museu/page.tsx` só usa os satélites 1, 3 e 4. **DESCARTE**: nenhum código cita
- `public/museu/satelite-3.jpg` (712 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/satelite-4.jpg` (564 KB) — imagem do `/museu` (`app/museu/page.tsx`). **FICA**
- `public/museu/satelite-5.jpg` (528 KB) — foto de satélite do museu; o `app/museu/page.tsx` só usa os satélites 1, 3 e 4. **DESCARTE**: nenhum código cita

##### `public/(raiz)`

- `public/placeholder-logo.svg` (4 KB) — desenho de exemplo que veio com o v0. **DESCARTE**: nenhum código cita
- `public/placeholder.svg` (4 KB) — desenho de exemplo que veio com o v0. **DESCARTE**: nenhum código cita

##### `public/radio-222`

- `public/radio-222/programa-06.mp3` (8.7 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito
- `public/radio-222/programa-07.mp3` (6.2 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito
- `public/radio-222/programa-08.mp3` (7.1 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito
- `public/radio-222/programa-13.mp3` (7.1 MB) — programa de rádio antigo (entrou no commit do drive-cockpit); nenhum código cita. **DESCARTE**: nenhum código cita e pesa muito

##### `public/tambor`

- `public/tambor/grave-1.mp3` (20 KB) — amostra do tambor (djembe) da casa (`app/linha/disco/tamborSom.ts`). **FICA**
- `public/tambor/grave-2.mp3` (20 KB) — amostra do tambor (djembe) da casa (`app/linha/disco/tamborSom.ts`). **FICA**
- `public/tambor/tapa-1.mp3` (12 KB) — amostra do tambor (djembe) da casa (`app/linha/disco/tamborSom.ts`). **FICA**
- `public/tambor/tapa-2.mp3` (12 KB) — amostra do tambor (djembe) da casa (`app/linha/disco/tamborSom.ts`). **FICA**
- `public/tambor/tom-1.mp3` (12 KB) — amostra do tambor (djembe) da casa (`app/linha/disco/tamborSom.ts`). **FICA**
- `public/tambor/tom-2.mp3` (12 KB) — amostra do tambor (djembe) da casa (`app/linha/disco/tamborSom.ts`). **FICA**

##### `public/videos/loop`

- `public/videos/loop/chuva-studio.mp4` (3.3 MB) — vídeo do feed do app TikTok de mentira (`app/tiktok/feed/page.tsx`). **FICA** (o app abre pelo holo)
- `public/videos/loop/passaros.mp4` (2.9 MB) — vídeo do feed do app TikTok de mentira (`app/tiktok/feed/page.tsx`). **FICA** (o app abre pelo holo)
- `public/videos/loop/teaser-2.mp4` (536 KB) — vídeo do feed do app TikTok de mentira (`app/tiktok/feed/page.tsx`). **FICA** (o app abre pelo holo)
- `public/videos/loop/video4.mp4` (1.0 MB) — vídeo do feed do app TikTok de mentira (`app/tiktok/feed/page.tsx`). **FICA** (o app abre pelo holo)

##### `public/vinis`

- `public/vinis/james-scott-ragtime-climax-rag-1914-by-james-scott.mp3` (2.7 MB) — vinil em domínio público da Kombi (`app/linha/vinis.json`). **FICA**
- `public/vinis/king-oliver-dippermouth-blues-king-oliver-s-jazz-band.mp3` (4.3 MB) — vinil em domínio público da Kombi (`app/linha/vinis.json`). **FICA**

#### Documentação (docs/)

106 arquivos, 47,7 MB — quase tudo (47,2 MB) são os 40 retratos PNG em `docs/blender/`. Os textos são de 3 tipos: **gerados** (refeitos por script), **notas de desenho** (como uma parte do jogo funciona, com a palavra do dono) e **diários de revisão** (o que se achou numa noite; envelhecem rápido).

##### Gerados por script
- `docs/ARQUITETURA.md` (8 KB, 17/11) — mapa das salas e de quem importa quem; refeito por `bun run mapa` e pelo vigia semanal. **FICA**
- `docs/DEPENDENCIAS.md` (8 KB, 17/11) — lista dos pacotes e pra que serve cada um; refeito por `bun run deps:doc`; o CI confere. **FICA**

##### Notas de desenho (como o jogo funciona)
- `docs/FUNIL-TRIPO.md` (17/10) — o caminho de um modelo 3D até o jogo e o orçamento de peso; o CLAUDE.md aponta pra ele. **FICA**
- `docs/episodios.md` (14/11) — os 9 episódios e onde a ordem mora (`app/linha/disco/episodios.ts`). **FICA**
- `docs/roteiro-espinha.md` (19/11) — a espinha do roteiro, o que cada lugar revela. **FICA** (a mais nova)
- `docs/final.md` (16/11) — o final (a revolta popular). **FICA**
- `docs/entrega-incubadoras.md` (16/11) — a entrega e as incubadoras, marcado RASCUNHO. **FICA**
- `docs/missoes-ciclo.md` (09/11) — o ciclo das missões (aceitar, mapa, começar). **FICA**
- `docs/instrumentos.md` (09/11) — os instrumentos ancestrais como recompensa. **FICA**
- `docs/corrida-suburbio.md` (09/11) — a corrida de rua do subúrbio. **FICA**
- `docs/dbee-sugere.md` (09/11) — a D-Bee como guia do que dá pra fazer. **FICA**
- `docs/elevadores.md` (09/11) — os 3 elevadores do túnel. **FICA**
- `docs/mundo-depois.md` (09/11) — como o mundo muda depois do final. **FICA**
- `docs/suburbio-lugares.md` (09/11) — os lugares do chão do subúrbio. **FICA**
- `docs/sem-em-breve.md` (09/11) — levantamento dos "em breve" que sobraram. **VIRA OUTRA COISA**: é uma lista de tarefas de 06/11; arquivar se já foi zerada
- `docs/trilha-pedras.md` (09/11) — o tutorial em "trilha de pedras". **FICA**
- `docs/musica-continua.md` (08/11) — a música na cidade (a regra mudou em 08/11, está no topo). **FICA**
- `docs/trilha-sonora.md` (08/11) — onde a rádio liga e desliga. **FICA** (sobrepõe parte do `musica-continua.md`; dá pra juntar)
- `docs/outdoors.md` (08/11) — os outdoors do Núcleo. **FICA**
- `docs/t64.md` (08/11) — as páginas de teste que entraram no jogo. **VIRA OUTRA COISA**: arquivo (tarefa fechada)
- `docs/t41.md` (06/11) — o Nexo (notch do holo) só informa. **FICA**
- `docs/t47-terror.md` (06/11) — o elevador de terror, RASCUNHO esperando o vídeo do dono. **FICA**
- `docs/moto.md` (06/11) — a moto. **FICA**
- `docs/rodas.md` (06/11) — patins, skate e BMX no Blender. **FICA**
- `docs/radios.md` (05/11) — as duas rádios. **FICA**
- `docs/piloto.md` (05/11) — o mapa como copiloto (piloto automático). **FICA**
- `docs/tuneis.md` (05/11) — os túneis (trincheiras). **FICA**
- `docs/tv-holo.md` (05/11) — a TV do holo com YouTube. **FICA**
- `docs/vida-suburbio.md` (05/11) — a vida nas ruínas do subúrbio. **FICA**
- `docs/ruas-faixa.md` (05/11) — cada rua do tamanho de uma faixa. **FICA** (mas o mapa mudou em 18/11 pro "mapa ilustrado"; conferir se ainda vale)
- `docs/ruas-manifesto.md` (05/11, 28 KB) — as ruas como manifesto (crítica nas interações). **FICA**
- `docs/vitrine.md` (02/11) — o modo vitrine (tudo visitável, trancado com aviso). **FICA**
- `docs/guitar-driver-estudo.md` (21/10) — estudo de como o Guitar Hero fazia as notas. **FICA** (referência)
- `docs/linha-222/ARQUITETURA-CENAS.md` (05/10) — plano "cada lugar é um ambiente separado". **VIRA OUTRA COISA**: arquivo (plano de outubro)
- `docs/linha-222/ESTADO.md` (05/10) — bookmark antigo da Linha 222 ("leia primeiro"), parado em 05/10; o bookmark de verdade hoje é o `state.md` fora do repo. **VIRA OUTRA COISA**: arquivo (engana quem lê "leia primeiro")

##### Diários de uma noite (envelhecem)
- `docs/revisao-noite-0511.md` (05/11) — revisão de integração da noite de 05/11 no `mapa-disco`. **VIRA OUTRA COISA**: pasta `docs/arquivo/`
- `docs/revisao2-0511.md` (05/11) — revisão 2: desempenho e integração. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/revisao3-0511.md` (05/11) — revisão 3: as frentes do fim do dia. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/revisao4-0611.md` (06/11) — revisão 4: T49, T64, Ojalá. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/revisao5-0611.md` (06/11) — revisão 5: T41, T46, mundo depois. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/revisao6-0611.md` (06/11) — revisão 6: ganchos D-Bee/Xenom, elevadores. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/revisao7-0611.md` (06/11) — revisão 7: os 6 .glb novos. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/revisao8-0611.md` (06/11) — revisão 8: modelos do Blender. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/revisao9-0611.md` (06/11) — revisão 9: interiores do Blender. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/ci-0511.md` (05/11) — por que o CI falhou em 05/11. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/comeco-novo.md` (05/11) — passeio pelo código do começo de um save novo. **VIRA OUTRA COISA**: `docs/arquivo/` (o começo mudou depois)
- `docs/comeco-novo2.md` (06/11) — o mesmo passeio, refeito em 06/11. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/leveza-cidade-grande.md` (05/11) — riscos de peso com a cidade maior. **VIRA OUTRA COISA**: `docs/arquivo/` (o mapa mudou em 18/11)
- `docs/leveza-0611.md` (06/11) — custo por quadro na cidade e no subúrbio, só lendo código. **VIRA OUTRA COISA**: `docs/arquivo/`
- `docs/blender/noite-0511.md` (05/11, 20 KB) — como o subúrbio e o interior da Kombi entraram no orçamento. **FICA** (é a receita dos scripts do subúrbio)

##### Testes antigos guardados em docs (`docs/linha-222/testes/`, 05–06/10)
Scripts Playwright de outubro com o caminho do Chrome escrito à mão e porta 3222; nada os roda (nem `package.json` nem CI). Os testes de hoje moram em `tests/`.
- `docs/linha-222/testes/bar2.mjs`, `beco.mjs`, `carona.mjs`, `chegada.mjs`, `ep2.mjs`, `ep3.mjs`, `fase1.mjs`, `loja.mjs`, `missoes.mjs`, `orcamento-uma.mjs`, `orcamento.mjs`, `passa.mjs`, `plataformas.mjs`, `sala.mjs`, `tutorial.mjs`, `tutorial2.mjs` (4–8 KB cada) — testes de ponta a ponta da Linha 222 de outubro (bar, beco, carona, chegada, episódios 2 e 3, fase 1, loja, missões, orçamento por sala, plataformas, tutorial). **DESCARTE** (ou `docs/arquivo/` se quiser o histórico)

##### Retratos dos modelos (`docs/blender/*.png`, 40 arquivos, 47,2 MB)
Fotos de conferência que os scripts `*_foto.py` do Blender tiram de cada modelo (prova de que o modelo ficou bom). Nenhum código cita. Pesam ~1–2 MB cada e moram no git pra sempre.
- `docs/blender/balada.png` (1,1 MB), `bar.png` (1 MB), `bar-fachada.png` (1,6 MB), `beco.png` (1 MB), `casa-ella-fora.png` (1,2 MB), `elevadores.png` (0,9 MB), `escondido.png` (0,8 MB), `galeria-ella.png` (1,1 MB), `galeria-ella-planta.png` (1 MB), `instrumentos.png` (1,1 MB), `lugares-chao.png` (0,7 MB), `lugares-cidade.png` (1,3 MB), `metro.png` (1 MB), `metro-interior.png` (1,2 MB), `moto.png` (1,5 MB), `mundo-depois.png` (1,1 MB), `parque.png` (1,2 MB), `planta-ella.png` (1,2 MB), `posto.png` (1,2 MB), `posto-loja.png` (1 MB), `quarto.png` (1 MB), `rodas.png` (1,4 MB), `shows.png` (0,9 MB), `terror.png` (1 MB), `topo.png` (1 MB), `ruinas-kit.png` (1,1 MB) — retrato de cada modelo. **VIRA OUTRA COISA**: converter pra JPG/WebP (cai pra ~10%) ou mover pra fora do git
- `docs/blender/kombi-herbal-antes.png` / `-depois.png`, `kombi-interior-antes.png` / `-depois.png`, `ruinas-bairro-antes.png` / `-depois.png`, `ruinas-rua-antes.png` / `-depois.png`, `suburbio-antes.png` / `-depois.png`, `suburbio-perto-antes.png` / `-depois.png`, `van-antes.png` / `-depois.png` (0,7–1,9 MB cada) — antes/depois da dieta de peso de 05/11 (citados em `docs/blender/noite-0511.md`). **VIRA OUTRA COISA**: mesmo caminho (JPG ou fora do git); os da van podem sair junto com a `/van-preview`

#### Blender, scripts, testes, ferramentas, CI, agentes

##### `blender/scripts/` (62 arquivos, 1 MB no git)
Receitas que constroem os modelos 3D no Blender (rodam à mão, fora do jogo: nada do `package.json` nem do CI chama). Padrão: `<modelo>.py` monta o modelo e exporta o `.glb` pra `public/models/`; `<modelo>_foto.py` tira o retrato que vai pra `docs/blender/`. A pasta `blender/` no disco tem 45 MB, mas o resto (as cenas de trabalho, `blender/cenas/`) está fora do git, certo.
- `balada.py`, `balada_foto.py`, `balada_kit.py` — a balada da Sexta-Feira (`public/models/balada.glb`); o kit é compartilhado com `shows.py`. **FICA**
- `bar.py`, `bar_foto.py`, `bar_fachada_foto.py` — o bar (`bar.glb`) e a fachada. **FICA**
- `beco.py`, `beco_foto.py` — o beco (`beco.glb`). **FICA**
- `casa_ella_foto.py` — retrato da casa da Ella por fora. **FICA**
- `elevadores.py`, `elevadores_foto.py` — os elevadores do túnel (`elevadores.glb`). **FICA**
- `escondido.py`, `escondido_foto.py` — o escondido (`escondido.glb`). **FICA**
- `galeria_ella.py`, `galeria_ella_foto.py` — a galeria da Ella (`galeria-ella.glb`). **FICA**
- `planta_ella.py`, `planta_ella_foto.py`, `planta_ella_kit.py` — a planta da Ella (`planta-ella.glb`). **FICA**
- `gente.py` (05/10) — as pessoas das salas (`pessoa.glb`, `pessoa-sentada.glb`, `pessoa-danca.glb`). **FICA**
- `instrumentos.py`, `instrumentos_bake.py`, `instrumentos_foto.py` — os 11 instrumentos (`instrumentos.glb`). **FICA**
- `kombi_interior.py`, `kombi_interior_bake.py`, `render_kombi.py` — o interior da Kombi (`kombi-interior.glb`) e o retrato dele. **FICA**
- `lugares_chao.py`, `lugares_chao_foto.py` — os lugares do chão do subúrbio (`lugares-chao.glb`). **FICA**
- `lugares_cidade.py`, `lugares_cidade_foto.py` — as fachadas da cidade (`lugares-cidade.glb`). **FICA**
- `metro.py`, `metro_foto.py` — o metrô (`metro.glb`). **FICA**
- `moto.py`, `moto_foto.py` — a moto (`moto.glb`). **FICA**
- `mundo_depois.py`, `mundo_depois_foto.py` — o mundo depois do final (`mundo-depois.glb`). **FICA**
- `parque.py`, `parque_foto.py` — o parque (`parque.glb`). **FICA**
- `posto.py`, `posto_foto.py`, `posto_loja.py`, `posto_loja_foto.py` — o posto e a loja do posto (`posto.glb`, `posto-loja.glb`). **FICA**
- `quarto.py`, `quarto_foto.py` — o quarto (`quarto.glb`). **FICA**
- `rodas.py`, `rodas_foto.py` — patins, skate e BMX (`rodas.glb`). **FICA**
- `shows.py`, `shows_foto.py` — a casa de shows (`shows.glb`). **FICA**
- `terror.py`, `terror_foto.py` — o elevador de terror (`terror.glb`). **FICA**
- `topo.py`, `topo_foto.py` — o topo (`topo.glb`). **FICA**
- `sala_kit.py` — peças comuns das salas (usado por `topo.py` e `quarto.py`). **FICA**
- `suburbio_ruinas.py`, `suburbio_reduzir.py`, `suburbio_final.py`, `suburbio_tudo.sh`, `render_perto.py`, `ruinas_conferir.py` — a receita do subúrbio e das ruínas (enxugar pro orçamento, retratos antes/depois, conferir que nenhum lugar ficou dentro de uma ruína). **FICA**
- `glb_abrir.mjs`, `glb_simplificar.mjs` — abrir um `.glb` comprimido pro Blender e simplificar malhas. **FICA**
- `van_orcamento.mjs` — dieta da van (só a `/van-preview` usa a van). **DESCARTE** junto com a `/van-preview`
- `export_mapa_disco_completo.mjs` (28/10) — manda o mundo do mapa-disco pro Blender por uma conexão local; tem a pasta `/Users/lu2ca/cidade-neon-exp-disco` escrita à mão (outro checkout). **VIRA OUTRA COISA**: arquivo (o mapa mudou pro mapa ilustrado em 18/11)

##### `scripts/` (37 arquivos)
- `scripts/gerar-dependencias.mjs` — escreve `docs/DEPENDENCIAS.md`; `bun run deps:doc` / `deps:check`, CI e vigia usam. **FICA**
- `scripts/gerar-mapa.mjs` — escreve `docs/ARQUITETURA.md`; `bun run mapa` e o vigia usam. **FICA**
- `scripts/verificar-modelos.mjs` + `scripts/orcamento-modelos.json` — confere o peso dos `.glb` contra o orçamento; `bun run modelos` e o CI usam. **FICA**
- `scripts/empresa/status.mjs` — lê o BACKLOG e escreve `RELATORIOS/status.json` pro dashboard; o CLAUDE.md manda rodar à mão. **FICA**
- `scripts/desempenho/README.md`, `medir.mjs`, `save.mjs`, `campo.mjs`, `exp-drone.mjs`, `liso.mjs`, `loaf-up.mjs`, `mipmap.mjs`, `picos.mjs`, `show.mjs`, `trincheiras.mjs` — a régua oficial de desempenho (Chrome com GPU, DPR 2); o CLAUDE.md diz que performance só se mede com eles. Rodam à mão, não no CI. **FICA**
- `scripts/gd2/charter.py` — tira as notas do show das stems (gera `public/gd2/*.json`). **FICA**
- `scripts/gd2/xenom.ts` — notas dos 4 shows Xenom (gera `public/gd2/xenom-*.json`). **FICA**
- `scripts/batida-timbres.py` (29/09) — tira os timbres do B4TIDA das faixas (gera `public/batida/timbres/`). **FICA**
- `scripts/linha-tons.py` (29/09) — acha o tom de cada faixa pra as notas da interface tocarem afinadas (alimenta `app/linha/tons.ts`). **FICA**
- `scripts/vinis/baixar.mjs` (02/10) — baixa os discos de domínio público do Wikimedia (os `public/vinis/` e `loja-discos/dp/`). **FICA**
- `scripts/vinil-extrai.js` (19/11) — tira as 9 voltas de vinil e as 3 torres do mapa ilustrado pro jogo (`app/linha/estrada/vinil.json`); precisa colar um trecho num `scripts/D.js` à mão. **FICA**
- `scripts/medir-ruas.ts` (05/11) — mede cada rua do disco contra a duração da faixa. **FICA** (conferir depois do mapa novo)
- `scripts/contar-quadras.ts` (05/11) — conta o que uma vista típica desenha, por quadra. **FICA**
- `scripts/corrida-rua-conferir.ts` (05/11) — confere o traçado da corrida de rua do subúrbio. **FICA**
- `scripts/sim-corrida.ts`, `scripts/sim-motos.ts`, `scripts/sim-manobras.ts` (30/10) — simulam corrida, motos e manobras dos túneis sem tela. **FICA** (bons candidatos a virar teste no CI)
- `scripts/linha-testes/LEIA-ME.md`, `carro.mjs`, `direcao.mjs`, `fluxo.mjs`, `garfo.mjs`, `grupo.mjs`, `nucleo.mjs`, `radio.mjs`, `sobre.mjs` (30/09–02/10) — testes de navegador da primeira Linha 222 (chegada, quiz, estações, bifurcação), contra porta 3222. Nada os roda; o fluxo que testam (quiz, estações) não é mais o jogo. **DESCARTE** (ou arquivo)

##### `tests/` (33 arquivos)
O CI roda só **7**: `fumaca`, `partes`, `portas`, `caderno`, `oficina`, `rotatoria`, `mesa`. Os outros rodam à mão (vários precisam do Chrome com placa de vídeo do Mac). Quase todos abrem `/linha?mapa=disco&parte=...`.
- `tests/fumaca.spec.ts` — teste de fumaça: `/`, `/?screen=home` e `/linha` abrem sem erro de JavaScript (os dois primeiros caem no `/linha` pelo redirecionamento). **FICA** (CI)
- `tests/partes.spec.ts` — cada `?parte=` abre o jogo no ponto certo, sem erro. **FICA** (CI)
- `tests/portas.spec.ts` — o modelo das 13 missões (arte → jogo → porta → recompensa), sem navegador. **FICA** (CI)
- `tests/caderno.spec.ts` — o caderno do dono (`?caderno`) e o envio da nota. **FICA** (CI)
- `tests/oficina.spec.ts` — a oficina no subúrbio e a missão dela. **FICA** (CI)
- `tests/rotatoria.spec.ts` — a rotatória de cima (um anel por torre). **FICA** (CI) — conferir se ainda vale com o mapa novo de 18/11
- `tests/mesa.spec.ts` — a mesa de testes `/teste` mostra um cartão por item. **FICA** (CI)
- `tests/saveDoJogo.ts` — ajudante: o save de teste separado do save de verdade. **FICA**
- `tests/fumaca-disco.spec.ts` — fumaça do mapa-disco jogado. **FICA** (à mão)
- `tests/album-senha.spec.ts` — a senha dos álbuns. **FICA** (à mão; precisa da senha no ambiente)
- `tests/campo.spec.ts` — a Kombi bate no prédio e desliza. **FICA** (à mão)
- `tests/chegada.spec.ts` — do buraco de minhoca até a casinha. **FICA** (à mão, Mac)
- `tests/corrida-tuneis.spec.ts`, `tests/motos-tuneis.spec.ts`, `tests/trincheiras.spec.ts`, `tests/tuneis.spec.ts` — os túneis: corrida, motos, patinador e a boca do túnel (`/teste/trincheiras`). **FICA** (à mão)
- `tests/economia.spec.ts` — ganhar e gastar, save antigo migrado. **FICA** (à mão; roda sem placa, bom candidato ao CI)
- `tests/galeria-ella.spec.ts` — a missão da Ella inteira. **FICA** (à mão)
- `tests/gps.spec.ts` — o GPS e o mapa. **FICA** (à mão) — conferir com o mapa novo
- `tests/jornal.spec.ts` — o jornal Suburbandas (`/teste/jornal`). **FICA** (à mão)
- `tests/kombi-interior.spec.ts` — a Kombi por dentro. **FICA** (à mão)
- `tests/missoes-pessoas.spec.ts` — as missões das pessoas até a porta abrir. **FICA** (à mão)
- `tests/nexo-notch.spec.ts` — o Nexo com um notch só. **FICA** (à mão)
- `tests/palcos.spec.ts` — os palcos como Guitar Hero. **FICA** (à mão)
- `tests/perseguicao.spec.ts` — a perseguição da Kombi. **FICA** (à mão)
- `tests/quadra.spec.ts` — a missão do Alohan na quadra. **FICA** (à mão)
- `tests/quebra.spec.ts` — a Kombi quebra e volta. **FICA** (à mão)
- `tests/rachas.spec.ts` — os rachas com os carros do mecânico. **FICA** (à mão)
- `tests/recompensas.spec.ts` — a recompensa da porta num lugar só. **FICA** (à mão)
- `tests/show.spec.ts` — o show do LU2CA (letra, instrumento, afinação). **FICA** (à mão)
- `tests/trilha.spec.ts` — o som de cada missão, sem navegador. **FICA** (à mão; roda sem placa, bom candidato ao CI)
- `tests/tutorial-holo.spec.ts` — o tutorial do drift e do holo. **FICA** (à mão)
- `tests/xenom.spec.ts` — os 4 shows Xenom. **FICA** (à mão)

##### `tools/`
- `tools/batida/packs.py` — monta o Pack Cidade Neon do B4TIDA a partir das stems (gera `public/batida/packs/`). **FICA**
- `tools/gd/gd_notas.py` — notas do Guitar Driver antigo a partir das stems (gera `public/gd/`). **FICA** enquanto o `/neon-tiles` existir

##### CI (`.github/`)
- `.github/workflows/ci.yml` — a cada push/PR: instala com bun, confere tipos, confere dependências, `bun audit`, confere modelos, lint (só relatório), build e os 7 testes. **FICA**
- `.github/workflows/vigia.yml` — toda segunda: audit, refaz `docs/ARQUITETURA.md` e `docs/DEPENDENCIAS.md` e abre PR; se o audit falhar, abre issue. **FICA**
- `.github/dependabot.yml` — PRs semanais de atualização dos pacotes (bun) e mensais das ações. **FICA**

##### Agentes e regras da empresa (`.claude/`, `RELATORIOS/`)
- `.claude/agents/diretor.md`, `performance.md`, `arte-3d.md`, `audio.md`, `narrativa.md`, `qa.md` — os cartões dos 6 agentes da empresa-ia. **FICA**
- `.claude/commands/triagem.md` — o `/triagem` (chama o diretor). **FICA**
- `.claude/skills/auditoria-de-fluxo/SKILL.md`, `game-design/SKILL.md`, `world-design/SKILL.md` — ofícios da equipe. **FICA**
- `.claude/skills/drive-v2-tracks/SKILL.md` — como mexer nas pistas do `/drive-v2` (sala antiga). **FICA** enquanto o `/drive-v2` existir
- `.claude/settings.json` + `.claude/hooks/session-start.sh` — ao abrir uma sessão na nuvem, instala os pacotes **com `pnpm install`**, o que o CLAUDE.md proíbe (o certo é `bun install`). **VIRA OUTRA COISA**: trocar pra `bun install`
- `RELATORIOS/.gitkeep` — segura a pasta. **FICA**
- `RELATORIOS/2026-10-21-audio.md`, `RELATORIOS/2026-10-21-gameplay.md` — os dois únicos relatórios (21/10). **FICA**
- `RELATORIOS/prints/2026-10-22/tambor-390x844.png` (180 KB) — prova do tambor. **FICA**
- `RELATORIOS/status.json` — o arquivo do dashboard; **gerado em 22/10**, enquanto o BACKLOG mudou em 15/11 (o dashboard está desatualizado). **FICA** (rodar `scripts/empresa/status.mjs` de novo)

#### Problemas

##### Peso (o que vai pro ar e pesa)
- `public/` tem **192,7 MB** no git e tudo fica baixável em lu2ca.art. O que mais pesa:
  - `public/audio/pistas/` — **62 MB** em 15 mp3 de 3,5–6,8 MB (faixa inteira, com e sem voz). É o que o jogo toca na estrada; só baixa quando toca, mas cada faixa é um download grande no celular. Sugestão pra equipe de áudio/performance: mp3 a 128 kbps ou ogg/opus cortaria pela metade.
  - `public/loja-discos/dp/` — **30 MB** em 10 discos clássicos (até 5,9 MB cada).
  - `public/radio-222/` — **29 MB** em 4 programas que **nenhum código cita**.
  - `public/museu/satelite-1.jpg` — **3,8 MB** numa imagem só, carregada crua como textura no `/museu` (o próprio `next.config.mjs` reclama dela num comentário).
  - `public/mapa-ilustrado/three.min.js` (592 KB) — uma segunda cópia da biblioteca 3D só pro mapa novo; o jogo já tem a sua. Carrega duas vezes quando o mapa abre.
  - `public/models/suburbio.glb` (1,2 MB) é o maior modelo; a pasta `voxel-city/` (13 modelos, 4,1 MB) só serve o `/drive-v2`.
- Fora de `public/`: os 40 retratos `docs/blender/*.png` somam **47,2 MB** no git (deixam o repo pesado pra baixar, não o jogo).

##### Assets que nenhum código cita (DESCARTE)
- `public/radio-222/programa-06.mp3` (8,7 MB), `programa-07.mp3` (6,2 MB), `programa-08.mp3` (7,1 MB), `programa-13.mp3` (7,1 MB)
- `public/museu/satelite-2.jpg` (772 KB), `public/museu/satelite-5.jpg` (528 KB)
- `public/placeholder.svg`, `public/placeholder-logo.svg` (4 KB cada, sobra do v0)
- `public/loja-discos/manifest.json` (4 KB; a lista de verdade mora em `lib/inventory-items.ts`)
- Soma: **≈ 30,3 MB**.

##### Assets citados só por páginas que ninguém abre (DESCARTE junto com a página)
- `public/audio/dbee-call.mp3` (488 KB) e `public/audio/phone-disconnect.mp3` (500 KB): só a home antiga `app/page.tsx` cita, e `/` redireciona pra `/linha`.
- `public/models/van.glb` (368 KB): só a `/van-preview`, que nenhum lugar do jogo linka (e `blender/scripts/van_orcamento.mjs` + `docs/blender/van-*.png` junto).
- Soma: **≈ 1,3 MB**. Com a lista de cima: **≈ 31,6 MB** de DESCARTE em `public/`.

##### Assets que parecem um arquivo e são outro
- `public/loja-discos/disco-01.mp3`, `disco-10.mp3`, `disco-11.mp3`, `disco-12.mp3` (4–28 KB): **são arquivos MIDI com nome de .mp3**. O navegador não toca. Estão na lista da loja antiga (`lib/inventory-items.ts`, porta-luvas do `/drive-v2`); quem escolher esses discos ouve silêncio.

##### Carregados por molde (parecem soltos, mas são usados)
- `public/batida/packs/*.wav` (45 sons): `/batida/packs/${pack}-${pad}.wav` em `app/batida/estudio/sons.ts`.
- `public/batida/timbres/*/*.wav`: `/batida/timbres/${pasta}/${arq}` em `app/batida/lib/amostras.ts`.
- `public/gd2/*.json` (incluindo os 4 `xenom-*.json`): `/gd2/${faixa}.json` em `app/linha/disco/Show.tsx`.
- `public/gd/*.json`: `/gd/${id}.json` no `/neon-tiles`.
- `public/audio/previews/*.mp3`: `/audio/previews/${id}.mp3` em `app/linha/disco/pistasLiberadas.ts`.
- `public/galeria/ella/*.webp`: `/galeria/ella/${nome}.webp` em `app/linha/disco/ella.ts`.
- `public/mapa-ilustrado/three.min.js` e `OrbitControls.js`: carregados pelo `index.html` da mesma pasta.

##### Duplicados
- **Nenhum arquivo idêntico** (conferido com md5 em `public/`, `blender/` e nos PNG da raiz).
- Mesmo nome em lugares diferentes, com conteúdo diferente (de propósito): cada faixa existe em até 4 versões — `audio/pistas/<faixa>.mp3` (com voz), `audio/pistas/<faixa>-inst.mp3`, `audio/previews/<faixa>.mp3` (prévia) e `audio/tracks/<faixa>.mp3` (corte curto) — mais `audio/tracks/inst-*` e `live-*`. E `gd/<faixa>.json` (Guitar Driver antigo) × `gd2/<faixa>.json` (show novo): dois formatos de notas pras mesmas 9 faixas; `gd/` só vive enquanto o `/neon-tiles` viver.
- Os quadros `public/galeria/*.jpg` servem duas salas antigas (`/galeria` e `/museu`) — não é cópia, é o mesmo arquivo.

##### Lixo na raiz
- `disco.png` (2,8 MB), `disco.cpuprofile` (vazio), `disco-links.json` (113 KB): entraram por engano no commit "T57" de 28/10; nenhum código cita.
- `untitled-list.png`, `untitled-now.png` (~800 KB): prints de junho; nenhum código cita.
- `STATE_AUDIT_REPORT.md`: auditoria de março de uma página aposentada.
- `styles/globals.css` e `.vscode/settings.json` (vazio): ninguém usa.
- `tsconfig.tsbuildinfo` está na pasta mas **não** no git (já ignorado) — ok.

##### Coisas desencontradas
- `.claude/hooks/session-start.sh` roda `pnpm install`; o CLAUDE.md proíbe (`bun`).
- `README.md` ainda manda usar `npm`/`pnpm`.
- `RELATORIOS/status.json` é de 22/10; o BACKLOG mudou depois (15/11) — o dashboard mostra coisa velha.
- Dois conjuntos de testes antigos que nada roda: `docs/linha-222/testes/` (16 arquivos) e `scripts/linha-testes/` (9 arquivos).
- `docs/linha-222/ESTADO.md` diz "leia este arquivo primeiro", mas parou em 05/10.
- O CI roda só 7 dos 32 testes; `economia.spec.ts` e `trilha.spec.ts` não precisam de placa de vídeo e poderiam entrar.

