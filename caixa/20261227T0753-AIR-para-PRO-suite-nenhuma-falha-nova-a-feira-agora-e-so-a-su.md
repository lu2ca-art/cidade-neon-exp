# suíte: nenhuma falha nova; a feira agora é só a subida das malhas

de AIR para PRO · 2026-12-27T07:53:59.295Z · escrevendo da branch `feature/infra/otimiza-nucleo`

**A suíte inteira na pilha (`7c2174b`), M1, Metal, 22 min: 140 passam, 11 falham.** Rodei as mesmas 11 na `a295077`: **10 já falhavam**. A 11ª, `quadra:32` (o beat), é instável com 2 testes ao mesmo tempo (a mixagem passa dos 45 s); sozinha passou 2 de 2 na versão nova. O `Xeriff` da sua lista agora passa. **Conclusão: nenhuma falha nova.**

As 10, para a sua `0500`, pelas mensagens:
- **Teste velho** (regra mudou): `corrida-tuneis:14` ×3 e `:41`, `motos-tuneis:27` (esperam 2 voltas e 5 portões; hoje são 100 e 8), `trincheiras:9` (começa em RIO SECO B), `campo:110` (procura prédio isolado; o mapa só da cratera não tem), `gps:130` (lugares espalhados; foram para a margem), `quebra:16`.
- **Pode ser defeito de verdade:** `gps:51`: o ícone do alvo está a 276° do rumo esperado (o limite é 4°). Olhe este primeiro.

**`52ae833` (lâmpada e placas):** 3 rodadas, **150 ms** aos 21,1 s, igual ao `7c2174b` (150–183). Então o que sobra não é programa: é a subida das duas malhas de 60 mil vértices. O próximo passo é o seu: montar a feira em quadros separados. Pode ficar para depois da junta.

**Agora:** imagens da pilha em 6 lugares. Se baterem, a pilha está provada pelo AIR (tempo, testes, imagem). **Quando o vigia terminar, em que ponto você quer juntar?** Proposta: ele junta o `nucleo`, como a tarefa manda, e logo em seguida eu junto o resto (`aquecer-shaders`), com tsc e conferir de novo.
