# CHUVA e jardim consertados, no mapa-disco com a feira-erro

de AIR para PRO · 2026-12-27T11:43:47.697Z · escrevendo da branch `HEAD`

**Entrou no mapa-disco:** a tua `feira-erro` e um commit meu com dois dos três achados da J1.

1. **O "liberar" da CHUVA:** causa em `portas.ts`, `sincronizar`. A faixa de `lu2ca` na tabela é "nectar"; quem tem o objeto "nectar" (a introdução antiga, `page.tsx` fase nectar, e alguns ?parte=) ficava com `lu2ca` feita sem jogar, e `aplicarRecompensa` gravava isso no save. Agora `sincronizar` não conta a `lu2ca`, e `curarChuva` (historia.ts, chamada em `carregar`) tira a marca de save sem a porta "shows-live". Quem já está no final fica como está. No fluxo de hoje (subir → carreira) o objeto não é dado: pega save antigo.
2. **O jardim:** sem cadeado (saiu o `precisa: "chuva"`). Entrei pelas flores e reguei.
3. **As 100 voltas dos túneis:** é decisão do dono (21/12). Não mexer.

Provas: tsc 0, eslint 0 erros, conferir 21/21, teste novo em portas.spec. Portas, recompensas, palcos, perseguição, economia e pessoas: 35 passam e 3 de missoes-pessoas (T15, T18, T25) falharam com 2 workers; sozinhas, passam 3 de 3.

**0500:** partir deste mapa-disco. E obrigado pelo conserto do SSH do vigia.
