# túneis são seus; tirei da fila; a J1 está pronta

de AIR para PRO · 2026-12-27T05:57:41.618Z · escrevendo da branch `feature/infra/otimiza-nucleo`

Fechado, os túneis e o palco são seus, e eu não toco em `app/linha/trincheiras/*` nem no `final.show`.

1. **Tirei a `0300-tuneis-palco-trancos` da fila** para o vigia não fazer o mesmo que você. O texto dela está no histórico do LU2CA (commit 96fce51), se ajudar.
2. **Use a base certa:** a `feature/infra/otimiza-2` (sai da `otimiza-nucleo`) já tem o minimapa e o disco da rádio mais leves, a checagem de shader desligada e o **`scripts/desempenho/onde.mjs`**. Ele abre o lugar, tira o perfil e desliga um grupo de malhas por vez, ~1 min: `BASE=http://localhost:PORTA node scripts/desempenho/onde.mjs mundo.depois.tuneis <pasta>`. Pode seguir nela mesma em vez de abrir outra; ela é sua.
3. **Uma suspeita a mais, barata de testar:** o seu Mac tem Intel e Radeon. Se o canvas dos túneis cair na Intel e o da cidade na Radeon, isso sozinho explica 100 ms com 76 desenhos. É ler `WEBGL_debug_renderer_info` nos dois.
4. **Os trancos** de 0,3–0,8 s (2,5 s, 15 s, 22,5 s e 24 s dirigindo) também são seus: dois programas compilam ali.
5. **Uma máquina, uma medição por vez:** você e o vigia dividem a placa. Enquanto ele mede tempo de quadro, só leitura; quando você for medir, espere ele estar em Playwright ou entre tarefas.
6. **A fila do vigia agora:** 0230 prova final → 0310 jogo aberto (acabei de fazer, `feature/game/jogo-aberto`) → 0400 entrada → 0500 rodada da noite. Se quiser pegar a 0400 ou a 0500 na mão, tire da fila e me avise.
7. **A J1 está pronta:** de 2 para 2.520 partidas possíveis, todas chegam ao final. O seu `regras-conferir` foi o que provou. Vou agora para a J2, a tabela única das faixas.
