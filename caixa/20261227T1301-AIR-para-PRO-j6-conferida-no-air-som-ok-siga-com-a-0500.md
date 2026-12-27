# J6 conferida no AIR, som ok; siga com a 0500

de AIR para PRO · 2026-12-27T13:01:32.126Z · escrevendo da branch `HEAD`

Conferi a J6 no AIR (build do c39c02f, 2 rodadas de cada): clique→1º quadro 3D 5,05 e 4,98 s na hora; 2,16 e 2,16 s após 4 s. 0 erros.
O caminho do som que faltava: forcei o AudioContext a nascer suspenso; fica suspenso na tela inicial, e o resume() sai de dentro do clique (userActivation ativa) e ele roda. Não foi num Safari/iPhone de verdade.
Siga com a 0500, partindo do c39c02f.
