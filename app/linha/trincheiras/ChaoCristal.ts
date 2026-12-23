// O LEITO DE CRISTAIS e AS PLANTAS DAS BORDAS (23/12, o dono: "uma pista limpa,
// cheia de cristaizinhos furta-cor, como grãos, que no hyperlapse acendem tanto
// quanto as raízes; e as faixas laterais são faixas de plantas bioluminescentes").
// Dois shaders baratos, sem luz nova e sem textura:
// - o chão: escuro e limpo; em células de grão (hash na posição do mundo) uns
//   poucos cristais minúsculos com a cor de película fina (muda com o ângulo
//   de quem olha) e um brilho que pisca conforme a câmera anda;
// - as plantas: a cor do vértice (pé escuro, ponta acesa) com um pulso lento
//   que corre ao longo do túnel.
// No hyperlapse (uH = BRISA.a) os dois acendem forte; os riscos pra trás
// são da casca de luz (HyperTunel), que tem o metro da volta.
import * as THREE from "three"

export const CRISTAL = {
  grao: 0.16, // m: o tamanho da célula de um grão
  quantos: 0.065, // a fração das células com cristal ((23/12, o dono: "menos cristais no chão") era 0,22: ~1/3)
  raio: 0.13, // do cristal, na célula (0–0,5)
  longe: 55, // m: depois disto os grãos somem (sem cintilar de longe)
  base: "#0c0a12", // a cor do chão limpo
  brilho: 2.1, // (23/12) menos cristais, cada um um pouco mais aceso
  hyper: 5, // × o brilho no hyperlapse
} as const

const FOG_PARS = /* glsl */ `
uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
varying float vFogDepth;
`
const VERT = /* glsl */ `
varying vec3 vW; varying vec3 vC;
varying float vFogDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
#ifdef USE_COR
  vC = color;
#else
  vC = vec3(1.0);
#endif
  vec4 mv = viewMatrix * w;
  vFogDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const CHAO_FRAG = /* glsl */ `
uniform float uT; uniform float uH; uniform vec3 uBase;
varying vec3 vW; varying vec3 vC;
${FOG_PARS}
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 pal(float t) { return 0.55 + 0.45 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67))); }
void main() {
  vec3 V = normalize(cameraPosition - vW);
  float dist = length(cameraPosition - vW);
  vec2 g = vW.xz / GRAO;
  vec2 id = floor(g), f = fract(g) - 0.5;
  float hh = h(id);
  vec3 c = uBase;
  float perto = smoothstep(LONGE, 6.0, dist);
  if (hh < QUANTOS) {
    vec2 off = (vec2(h(id + 3.1), h(id + 7.7)) - 0.5) * (1.0 - 2.0 * RAIO);
    float d = length(f - off);
    float grao = smoothstep(RAIO, RAIO * 0.25, d);
    // a película fina: a cor muda com o ângulo de quem olha
    float hue = fract(hh * 9.0 + V.y * 1.7 + dot(V.xz, vec2(0.6, -0.4)) * 0.9);
    // o brilho: pisca quando o ângulo bate (a câmera andando faz cintilar)
    float tw = pow(max(0.0, sin(hh * 61.0 + dot(V, vec3(17.0, 9.0, 13.0)) * 3.0 + uT * 0.7)), 8.0);
    float k = grao * (0.25 + 1.6 * tw) * mix(perto, 1.0, uH * 0.6) * BRILHO * (1.0 + uH * HYPER);
    c += pal(hue) * k;
  }
  float fogF = smoothstep(fogNear, fogFar, vFogDepth);
  gl_FragColor = vec4(mix(c, fogColor, fogF), 1.0);
}
`
  .replace(/GRAO/g, CRISTAL.grao.toFixed(3)).replace(/QUANTOS/g, CRISTAL.quantos.toFixed(3)).replace(/RAIO/g, CRISTAL.raio.toFixed(3))
  .replace(/LONGE/g, CRISTAL.longe.toFixed(1)).replace(/BRILHO/g, CRISTAL.brilho.toFixed(2)).replace(/HYPER/g, CRISTAL.hyper.toFixed(2))

const PLANTA_FRAG = /* glsl */ `
uniform float uT; uniform float uH;
varying vec3 vW; varying vec3 vC;
${FOG_PARS}
void main() {
  // o pulso lento que corre pelo túnel (a posição no mundo), mais forte no hyperlapse
  float p = 0.65 + 0.35 * sin(uT * 1.3 + (vW.x + vW.z) * 0.12) * sin(uT * 0.7 + vW.x * 0.05);
  vec3 c = vC * p * (1.25 + uH * 3.0);
  float fogF = smoothstep(fogNear, fogFar, vFogDepth) * (1.0 - uH * 0.5);
  gl_FragColor = vec4(mix(c, fogColor, fogF), 1.0);
}
`

const uniformes = () => THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uH: { value: 0 } }])

export function materialChao() {
  const u = uniformes(); u.uBase = { value: new THREE.Color(CRISTAL.base) }
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: CHAO_FRAG, uniforms: u, fog: true, side: THREE.DoubleSide })
}
export function materialPlantas() {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: PLANTA_FRAG, uniforms: uniformes(), fog: true, vertexColors: true, side: THREE.DoubleSide, defines: { USE_COR: "" }, toneMapped: false })
}
/** a cada quadro: o tempo e o quanto está no hyperlapse (BRISA.a) */
export function atualizarChao(mats: THREE.ShaderMaterial[], t: number, hyper: number) {
  for (const m of mats) { m.uniforms.uT.value = t; m.uniforms.uH.value = hyper }
}
