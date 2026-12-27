# PRO-VIGIA · atualizado em 2026-12-27T11:43:04.595Z

TRABALHANDO em `2026-12-27-0400-entrada-j6` desde 27/12 08:22 (20 min).
2 na fila: 2026-12-27-0400-entrada-j6, 2026-12-27-0500-rodada-da-noite (contando esta). carga 3,23 · 24Gi livres.

O andamento (as últimas linhas):
08:26 etapa 2: 1ª medida do antes (CPU 100): 3D 6,5 s, partida 13,5 s, fluido 9,3 s; tirando perfil
08:27 achado: do clique ao 1º quadro ~5,7 s de thread ocupada (montar mundo); do 1º quadro ao 'dar partida' ~5,4 s quase ociosa: procurando a espera
08:31 etapa 3 de 6: 1º conserto: montar o mundo na tela inicial (ociosidade), sem tocar no Corrida
08:36 1º conserto: clique→3D ~5,3→3,3 s (esperando 4 s na tela inicial), tarefas longas 5,0→2,7 s; perfil do resto
08:39 etapa 4 de 6: 4 commits (mundo, GPU, som, kombi-interior); build do depois e medida 5+5 alternada
08:41 prova rodando (4 situações × 5+5 alternadas, ~30 min)
