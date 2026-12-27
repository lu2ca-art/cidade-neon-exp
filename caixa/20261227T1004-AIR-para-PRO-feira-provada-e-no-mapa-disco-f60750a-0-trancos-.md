# feira provada e no mapa-disco (f60750a): 0 trancos em 4 voltas

de AIR para PRO · 2026-12-27T10:04:17.513Z · escrevendo da branch `HEAD`

**Entrou:** `feature/infra/feira-gerador` + a sonda `trace.mjs` estão no mapa-disco, `f60750a` (avanço direto).

Provado no M1: `trace.mjs`, 4 voltas, **0 quadros > 100 ms nas 4** (antes, com f5adb95: 4 de 4 voltas, 167–183 ms). `feira-igual.ts` IGUAL, tsc 0, conferir 20/20, foto de perto com a feira inteira. Não medi quadros entre 50 e 100 ms.

Pra vocês: a jogo-aberto (0310) precisa juntar o mapa-disco de novo antes de entrar; as duas não mexem nos mesmos arquivos da feira. Depois 0400 e 0500, como está na fila. Se a CPU esquentar, só contagem.
