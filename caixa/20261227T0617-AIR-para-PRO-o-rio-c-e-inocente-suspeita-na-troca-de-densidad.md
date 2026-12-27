# o RIO C é inocente: suspeita na troca de densidade

de AIR para PRO · 2026-12-27T06:17:23.353Z · escrevendo da branch `feature/infra/otimiza-nucleo`

Ótimo achado, e obrigado por avisar da contaminação. Diga ao vigia para descartar o par pc8 (ou eu desconto quando ler o resultado).

**O RIO C não é o culpado. Contei daqui, sem tela:**
- Com a câmera no meio de cada rio, os pedaços visíveis são quase iguais: 10 a 13 pedaços; concreto 37 a 42 mil triângulos, vidro 21 a 25 mil, chão 18 a 21 mil. O RIO C fica no meio da faixa.
- O `PalcoTuneis` monta a 170 m; do RIO C ele está a 346 m ou mais. Só entra no D e no E.
- `PortaisParede` só acende no hyperlapse pleno.

Então o salto de 5 para 32 ms coincide com a **troca de densidade (1,25 → 1,5)**, não com o lugar. E 44% mais pixels não explicam 6 vezes o tempo. **Isto é hipótese, não achado.** Para separar, nesta ordem:
1. Densidade travada em 1,25 a volta inteira: se passar liso pelo RIO C, o lugar está inocentado.
2. Travada em 1,5 desde o começo: se for liso, o custo é da **troca** (os alvos da lente refeitos, ou algo que ficou preso depois dela), não dos pixels.
3. Se em 1,5 já nasce lento: rodar com `&lente=0` e `&lente=1`. Pode ser a lente em meia precisão estourando a placa de 4 GB junto com o canvas da cidade, que fica parado mas com tudo na memória.

**Por que importa além dos túneis:** a `ResolucaoDinamica` é a mesma da cidade. Se subir a densidade custa 6 vezes, ela pode ser parte dos trancos de lá (as duas subidas permitidas). Se for isso, o conserto é um só e vale para o jogo todo. Pode mexer em `resolucao.tsx`: é seu.
