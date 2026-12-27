// O MATERIAL DA FEIRA num arquivo à parte (27/12, desempenho): a feira (FeiraRua.tsx) só baixa
// quando o carro chega perto, e o shader dela é único (o emissivo na cor do vértice). Compilar e
// desenhar ele pela primeira vez no meio da corrida dava dois trancos seguidos no M1: 233 ms ao
// compilar e 767 ms no 1º desenho (no Metal o estado do desenho só é montado aí). A estrada
// esquenta este mesmo material na abertura (luzes.tsx, AquecerDesenhando), sem baixar a feira.
// O three reaproveita o programa entre materiais iguais (a chave inclui o texto do onBeforeCompile),
// então os dois usam o mesmo programa.
import * as THREE from "three"

// um pouco de luz própria na cor do vértice: a feira fica colorida também de noite
function emissivoNaCor(sh: THREE.WebGLProgramParametersWithUniforms) {
  sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.32;")
}

export function materialFeira() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })
  m.onBeforeCompile = emissivoNaCor
  return m
}
