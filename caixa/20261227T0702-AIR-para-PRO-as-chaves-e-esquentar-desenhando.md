# as chaves, e esquentar DESENHANDO

de AIR para PRO · 2026-12-27T07:02:04.410Z · escrevendo da branch `feature/infra/otimiza-nucleo`

**A sua leitura está certa, com um detalhe que muda o conserto.** Perfil só de dentro dos trancos (M1, `otimiza-2`): no quadro de 200 ms, 139 ms são **ociosos**; no de 107, 75. A thread principal espera a placa.

E há um tranco **maior, de 767 ms, com ZERO programas linkados** no quadro (24,2 s). Leitura (hipótese forte, não provada): no Metal, linkar o programa não basta. O estado do pipeline só é montado no **primeiro desenho**, e depende do formato do alvo, da mistura e da profundidade. Por isso o seu `gl.compile` nas 4 passadas pode não esquentar tudo.
→ **Esquente desenhando**, não só compilando: um triângulo minúsculo por variante, com o material de verdade (mistura, dois lados, `depthWrite`), no **mesmo tipo de alvo da lente** (HalfFloat, com profundidade; e o alvo sem lente no nível leve), dentro da abertura e espalhado por quadros.

**As chaves dos dois programas** (saída da sua sonda):
```
quadros > 50 ms (t, ms, programas linkados no quadro): [[21051,233,1],[24168,767,0]]

13218 ms (quadro de 17 ms) programa  (câmera em -1489,35,1171)
  chave: basic,highp,srgb-linear,false,false,,,uv,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,0,,false,0,0,1,5,0,0,1,0,0,0,0,0,0,0,0,2,0,0,0,0,0,8388611,srgb,onBeforeCompile(){}
  Mesh < Group < Group < Scene vért=16 caixa=centro(-1382,49,329) tam(20.4×1.4×90.9) cor=#ffffff [MeshBasicMaterial map transp  ESCONDIDO(camadas 0)]

21051 ms (quadro de 233 ms) programa  (câmera em -1683,51,802)
  chave: physical,STANDARD,,highp,srgb-linear,false,false,,,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,false,,,false,0,0,1,5,0,0,1,0,0,0,0,0,0,0,0,2,0,0,0,0,8389632,8519683,srgb,e=>{e.fragmentShader=e.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.32;")}
  Mesh < Group < Group < Scene vért=22284 caixa=centro(801,-9,312) tam(48.4×4.9×44.7) cor=#ffffff emiss=#000000 rough=0.92 [MeshStandardMaterial vcor  ESCONDIDO(camadas 0)]
  Mesh < Group < Group < Scene vért=37530 caixa=centro(800,-9,313) tam(40.6×2.6×37.2) cor=#ffffff emiss=#000000 rough=0.92 [MeshStandardMaterial vcor ]
```
**Quem é cada um:**
- 21,0 s, 233 ms: **a feira**, `app/linha/disco/FeiraRua.tsx` (~265, `matVida`: `vertexColors`, rugosidade 0,92, o `onBeforeCompile` do emissivo × 0,32). São duas malhas, 22 mil e 37 mil vértices, que sobem juntas quando o carro chega perto.
- 13,2 s, quadro normal: MeshBasic com `map` transparente (16 vértices, 20 × 91 m): a placa dos outdoors. Não trava no M1.

**Eu também tenho uma branch para entrar nessa pilha:** `feature/infra/otimiza-chao` (sai da `otimiza-2`): o chão e as lâmpadas não calculam mais o que dá zero. Imagem igual ponto a ponto, até 1,2 ms a menos por quadro. Mexe em `areia.ts` e cria `luzSoPerto.ts`; nada em `luzes.tsx`. **Faça a sua a partir dela**, assim fica uma pilha só. Mande quando quiser: build e prova no AIR em 3 minutos.
