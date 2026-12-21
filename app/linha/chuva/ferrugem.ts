// A FERRUGEM DA KOMBI (21/12, o dono: a névoa "enferruja a Kombi inteira, mas
// ela também passa"). O número mora no CHUVA_ESTADO.ferrugem (chuva.ts: sobe
// com a Kombi dentro da névoa, some depois); aqui só o shader que pinta.
//
// Um remendo no MeshStandardMaterial da lataria (onBeforeCompile): manchas de
// ferrugem num ruído no espaço do objeto (não escorregam com a Kombi andando)
// que crescem com a ferrugem até cobrir tudo em 1; onde tem ferrugem, a lataria
// fica áspera, sem metal e com o brilho próprio apagado. Sem textura nova, sem
// luz, sem passe extra: o mesmo draw call de antes. A uniform lê o estado
// direto (getter), ninguém precisa copiar o número por quadro.

import type * as THREE from "three"
import { CHUVA_ESTADO } from "./chuva"

// (o designer ajusta aqui)
export const FERRUGEM_VISUAL = {
  mancha: 1.4, // 1/m: o tamanho das manchas grandes (maior = manchas menores)
  grao: 9, // 1/m: o granulado dentro da mancha
  escura: [0.22, 0.08, 0.03] as const, // a ferrugem funda
  clara: [0.66, 0.29, 0.09] as const, // a ferrugem alaranjada
  tom: 0.25, // o quanto a Kombi inteira puxa pro marrom com a ferrugem cheia (fora das manchas)
}

const U_FERRUGEM = { get value() { return CHUVA_ESTADO.ferrugem } }

const v3 = (c: readonly number[]) => `vec3(${c.map((n) => n.toFixed(3)).join(", ")})`

/**
 * Põe a ferrugem num MeshStandardMaterial. `escala` = metros por unidade do
 * modelo (pra mancha ter o mesmo tamanho em qualquer mesh).
 */
export function enferrujar(m: THREE.MeshStandardMaterial, escala = 1) {
  const F = FERRUGEM_VISUAL
  const uEscala = { value: escala }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.ferrugem = U_FERRUGEM
    sh.uniforms.ferrEscala = uEscala
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float ferrEscala;\nvarying vec3 vFerrPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFerrPos = transformed * ferrEscala;")
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float ferrugem;
varying vec3 vFerrPos;
float ferrH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ferrN(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(ferrH(i), ferrH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(ferrH(i + vec3(0.0, 1.0, 0.0)), ferrH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(ferrH(i + vec3(0.0, 0.0, 1.0)), ferrH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(ferrH(i + vec3(0.0, 1.0, 1.0)), ferrH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float ferrM = 0.0;
vec3 ferrCor = vec3(0.0);
if (ferrugem > 0.001) {
  float n = ferrN(vFerrPos * ${F.mancha.toFixed(3)}) * 0.65 + ferrN(vFerrPos * ${(F.mancha * 3.1).toFixed(3)}) * 0.35;
  float g = ferrN(vFerrPos * ${F.grao.toFixed(3)});
  // as manchas nascem nos picos do ruído e crescem até cobrir tudo em ferrugem = 1
  float lim = 1.0 - ferrugem * 1.2;
  ferrM = smoothstep(lim, lim + 0.08, n + (g - 0.5) * 0.12);
  ferrCor = mix(${v3(F.escura)}, ${v3(F.clara)}, smoothstep(0.25, 0.85, g * 0.7 + n * 0.3));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.85, 0.62, 0.45), ferrugem * ${F.tom.toFixed(3)});
  diffuseColor.rgb = mix(diffuseColor.rgb, ferrCor, ferrM);
}`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, ferrM);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.0, ferrM);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, ferrCor * length(emissive) * 0.5, ferrM);")
  }
  m.needsUpdate = true
  return m
}
