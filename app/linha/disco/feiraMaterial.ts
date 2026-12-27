// OS MATERIAIS DA FEIRA num arquivo à parte (27/12, desempenho): a feira (FeiraRua.tsx) só baixa
// quando o carro chega perto, e o shader dela é único (o emissivo na cor do vértice). Compilar e
// desenhar ele pela primeira vez no meio da corrida dava dois trancos seguidos no M1: 233 ms ao
// compilar e 767 ms no 1º desenho (no Metal o estado do desenho só é montado aí). A estrada
// esquenta estes mesmos materiais na abertura (luzes.tsx, AquecerDesenhando), sem baixar a feira.
// O three reaproveita o programa entre materiais com os mesmos parâmetros (a chave inclui o texto
// do onBeforeCompile), então a feira e o aquecimento dividem os programas. Por isso a feira usa
// estas receitas, e não cópias: qualquer parâmetro diferente seria outro programa.
import * as THREE from "three"

// um pouco de luz própria na cor do vértice: a feira fica colorida também de noite
function emissivoNaCor(sh: THREE.WebGLProgramParametersWithUniforms) {
  sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.32;")
}

/** o grande e as frutas: cor por vértice, iluminado */
export function materialFeira() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })
  m.onBeforeCompile = emissivoNaCor
  return m
}
/** as lâmpadas acesas */
export const materialFeiraLampada = () => new THREE.MeshBasicMaterial({ color: "#ffe6a3", toneMapped: false })
/** as placas de preço (o atlas de canvas, dos dois lados) */
export const materialFeiraPlacas = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, toneMapped: false, side: THREE.DoubleSide })

/** os mesmos programas, pra esquentar na abertura (a textura das placas é trocada por uma de 1×1: o programa é o mesmo) */
export function materiaisFeiraAquecer(): THREE.Material[] {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true
  return [materialFeira(), materialFeiraLampada(), materialFeiraPlacas(t)]
}
