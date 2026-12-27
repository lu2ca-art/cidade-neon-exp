// A COR DA CIDADE (27/12, desempenho): o balanço psicodélico da cor (hue, saturação,
// contraste) era um `filter` de CSS no canvas: o navegador passava a tela inteira por
// mais um filtro a cada quadro. Com a lente ligada (Cinema.tsx) a mesma conta entra no
// passe final que ela já faz, sem passada nova. Sem lente (nível leve), segue no CSS.
//
// A conta é a do CSS (W3C Filter Effects: hue-rotate, saturate, contrast, em sRGB,
// cortando em 0–1 depois de cada um), na mesma ordem.
//
// Quem escreve: Corrida.tsx, uma vez por quadro. Quem lê: EfeitoCor, no update do passe.

import { BlendFunction, Effect } from "postprocessing"
import * as THREE from "three"

export const COR_CIDADE = { graus: 0, satura: 1.06, contraste: 1, naLente: false }

const FRAG = /* glsl */ `
uniform vec2 giro; // cos, sen
uniform float satura;
uniform float contraste;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = clamp(inputColor.rgb, 0.0, 1.0);
  const vec3 L = vec3(0.213, 0.715, 0.072);
  float luz = dot(c, L);
  vec3 s = vec3(dot(c, vec3(-0.213, -0.715, 0.928)), dot(c, vec3(0.143, 0.140, -0.283)), dot(c, vec3(-0.787, 0.715, 0.072)));
  c = clamp(vec3(luz) + (c - vec3(luz)) * giro.x + s * giro.y, 0.0, 1.0);
  luz = dot(c, L);
  c = clamp(mix(vec3(luz), c, satura), 0.0, 1.0);
  c = clamp((c - 0.5) * contraste + 0.5, 0.0, 1.0);
  outputColor = vec4(c, inputColor.a);
}`

export class EfeitoCor extends Effect {
  constructor() {
    super("CorCidade", FRAG, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, THREE.Uniform>([
        ["giro", new THREE.Uniform(new THREE.Vector2(1, 0))],
        ["satura", new THREE.Uniform(1)],
        ["contraste", new THREE.Uniform(1)],
      ]),
    })
    this.inputColorSpace = THREE.SRGBColorSpace
  }
  update() {
    const r = (COR_CIDADE.graus * Math.PI) / 180
    ;(this.uniforms.get("giro")!.value as THREE.Vector2).set(Math.cos(r), Math.sin(r))
    this.uniforms.get("satura")!.value = COR_CIDADE.satura
    this.uniforms.get("contraste")!.value = COR_CIDADE.contraste
  }
}
