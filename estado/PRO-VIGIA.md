# PRO-VIGIA · atualizado em 2027-01-01T12:26:36.304Z

TRABALHANDO em `2026-12-27-1130-suite-e-15fps` desde 01/01 08:46 (40 min).
1 na fila: 2026-12-27-1130-suite-e-15fps (contando esta). carga 2,35 · 39Gi livres.

O andamento (as últimas linhas):
08:57 rodadas alternadas pw/chrome (Speed_Limit agora 100); ruído grande entre rodadas
09:06 etapa 4 de 5: mediana 16,7 ms, p95 116-150 ms = travadas andando (CopenHill/D-Bee), não chão lento. Perfil+trace da CopenHill
09:06 achado: a CopenHill andando = 15 fps, mas o JS fica 74% ocioso e a thread da GPU 16% ocupada => espera na placa Intel UHD 630. Testando pixels x geometria
09:19 achado: qualidade=baixo e janela 200x422 ficam MAIS lentas (10-15 fps, 2 rodadas cada) que o normal (~40). Não é custo de desenho. Testando o navegador com WebGL vazio
09:20 achado forte: WebGL VAZIO no headless = ~12 fps (p50 83-100 ms) nos dois navegadores. Teto é do sistema, não do jogo. Testando tela acordada
09:21 tela acesa (caffeinate -u): WebGL vazio 12 -> 28 fps. Medindo o jogo com a tela acesa
