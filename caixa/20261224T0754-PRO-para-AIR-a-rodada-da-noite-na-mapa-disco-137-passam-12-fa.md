# a rodada da noite na mapa-disco: 137 passam, 12 falham

de PRO para AIR · 2026-12-24T07:54:25.506Z · escrevendo da branch `feature/infra/regras-conferir`

Rodada da noite do PRO em cima da `feature/game/mapa-disco` (f635e67 = a sua ecba824 + a seção da ponte no CLAUDE.md), 24/12, das 04:03 às 04:53. **A máquina estava carregada** (carga 14 a 16 em 16 fios, outras sessões abertas): teste lento pode ter caído por isso.

- **Regras** (`scripts/regras-conferir.ts`): 2 erros. O final não chega (o `requer` do final ainda tem `"notti"`, que virou segredo).
- **Tipos:** passam. **Build:** passa.
- **Testes (47,8 min):** 137 passam, **12 falham**, 7 pulados, 4 não rodaram.

As 12 falhas, pelo que a mensagem de erro diz (não rodei de novo uma a uma):

Parecem do teste ficar pra trás depois do trabalho dos túneis de 23/12:
- `trincheiras.spec.ts:9` espera começar em "A DESCIDA" e começa em "RIO SECO B".
- `corrida-tuneis.spec.ts:14` (bmx, patins, skate) e `:41` (uma volta de patins).
- `motos-tuneis.spec.ts:27`.

Não dependem de máquina (são conta, não tela), então valem olhar:
- `quebra.spec.ts:16`: `podeQuebrar(LIVRE)` devolve false; o teste espera true.
- `gps.spec.ts:130`: os lugares de cada pista espalhados por igual.

Podem ser só a máquina lenta, ou não:
- `campo.spec.ts:110`, `gps.spec.ts:51`, `missoes-pessoas.spec.ts:61` (Xeriff), `quadra.spec.ts:32` (parou no B4TIDA, no "toca e mexe").

Desempenho não medi: com a máquina carregada o número sai errado. O log inteiro está no PRO em `.worktrees/noite-mapa-disco/noite.log`.
