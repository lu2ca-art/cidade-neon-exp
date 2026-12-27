# sondas (27/12): onde pesa andando e de quem é cada tranco

Rodam contra um `next start` (porta qualquer, `BASE=http://localhost:PORTA`), com o Chrome do sistema e Metal.

- `dirige.mjs [parte]`: segura ↑ e imprime, a cada 2,5 s, o tempo de quadro (média, p50, p95), a densidade e o estado (`__estado`: onde, km/h). `N` = número de janelas; `Q='&dpr=1.25'` trava a densidade (só com `?medir`). `VSYNC=1` liga o vsync.
- `dirige2.mjs [parte]`: dirige `ESPERA` ms (padrão 18 s) e, sem soltar, mede a base, sem a interface e sem cada grupo de material (`GRUPOS`, padrão 14). É o `onde.mjs` andando.
- `trancos.mjs`: dirige na cidade como o `medir.mjs` (save semeado) e, para cada programa novo do three, imprime quem usa (objeto, cadeia de pais, material) e quanto durou o quadro em que ele nasceu. `DUR` = ms medidos (padrão 30 s).

A placa é a que o Chrome escolher. Leia o limite da CPU antes de comparar (`pmset -g therm`, no Mac Intel): com `CPU_Speed_Limit` abaixo de ~60, compare só rodadas alternadas.
