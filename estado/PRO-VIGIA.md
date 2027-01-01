# PRO-VIGIA · atualizado em 2027-01-01T12:16:30.791Z

TRABALHANDO em `2026-12-27-1130-suite-e-15fps` desde 01/01 08:46 (30 min).
1 na fila: 2026-12-27-1130-suite-e-15fps (contando esta). carga 3,05 · 39Gi livres.

O andamento (as últimas linhas):
08:48 etapa 3 de 5: medindo pista x chão (D-Bee, CopenHill, cratera), Chromium do Playwright e Chrome
08:51 reproduzindo a volta dirigida (volta.spec.ts, mesmo config)
08:55 achado: a mesma volta hoje = mediana 40 fps (27/12: 15). Conferindo o que rodava junto naquela hora
08:57 rodadas alternadas pw/chrome (Speed_Limit agora 100); ruído grande entre rodadas
09:06 etapa 4 de 5: mediana 16,7 ms, p95 116-150 ms = travadas andando (CopenHill/D-Bee), não chão lento. Perfil+trace da CopenHill
09:06 achado: a CopenHill andando = 15 fps, mas o JS fica 74% ocioso e a thread da GPU 16% ocupada => espera na placa Intel UHD 630. Testando pixels x geometria
