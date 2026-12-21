"use client"
// A PAREDE DA CHUVA TÓXICA, vista de fora (21/12, o dono: a chuva "que a torre
// central lança de tempos em tempos"). Dá pra ver a cortina vindo de longe pra
// entender pra onde fugir. A zona são duas bolas (chuva.ts): a frente (da torre)
// e o refúgio (da missão). Aqui são dois cilindros abertos, um pra cada borda:
//   - o da frente só aparece fora do refúgio;
//   - o do refúgio só aparece onde a frente já chegou.
// Um shader só (riscos de chuva descendo, sujo, escuro), sem luz, sem sombra,
// sem a névoa da cena (a parede aparece lá no horizonte). No aviso, uma coluna
// sobe do fundo do lago, na torre.

import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { CHUVA_ESTADO, TORRE_CHUVA } from "./chuva"

export const CHUVA_PAREDE = {
  baixo: -460, // m: começa no fundo do lago seco (LAGO.fundo 420)
  alto: 760, // m: bem acima das pistas
  coluna: 70, // m: o raio da coluna que sobe na torre durante o aviso
  opacidade: 0.82,
  cor: "#3b3a1c", // o marrom-esverdeado sujo
  risco: "#8f9a46", // os riscos da chuva
}

const VERT = /* glsl */ `
varying vec3 vMundo;
varying vec2 vUv;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vMundo = w.xyz;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const FRAG = /* glsl */ `
uniform vec2 outro;      // o centro da outra bola
uniform float outroR;    // o raio dela
uniform float dentroDela; // 1: só desenha DENTRO da outra (o refúgio); 0: só FORA (a frente)
uniform float f;
uniform float tempo;
uniform vec3 cor;
uniform vec3 risco;
uniform float opac;
uniform float volta; // m: o comprimento da volta do cilindro (os riscos ficam a ~3 m um do outro)
varying vec3 vMundo;
varying vec2 vUv;
float h(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float d = distance(vMundo.xz, outro);
  if (dentroDela > 0.5 ? d > outroR : d < outroR) discard;
  // os riscos: colunas finas que descem rápido, cada uma no seu ritmo
  float col = floor(vUv.x * volta / 3.0);
  float r = h(col);
  float y = fract(vMundo.y / 45.0 + tempo * (0.9 + r * 0.8) + r * 7.0);
  float s = smoothstep(0.0, 0.25, y) * (1.0 - smoothstep(0.25, 0.32, y)) * step(0.55, r);
  vec3 c = mix(cor, risco, s * 0.7);
  // some em cima (o céu) e no pé fica mais fechada
  float a = opac * f * (1.0 - smoothstep(0.75, 1.0, vUv.y)) * (0.75 + 0.25 * (1.0 - vUv.y));
  gl_FragColor = vec4(c, a);
}`

function material() {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { outro: { value: new THREE.Vector2() }, outroR: { value: 0 }, dentroDela: { value: 0 }, f: { value: 0 }, tempo: { value: 0 }, cor: { value: new THREE.Color(CHUVA_PAREDE.cor) }, risco: { value: new THREE.Color(CHUVA_PAREDE.risco) }, opac: { value: CHUVA_PAREDE.opacidade }, volta: { value: 1 } },
  })
}

export function ChuvaToxica() {
  const P = CHUVA_PAREDE
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 160, 1, true)
    g.translate(0, 0.5, 0) // a base no y = 0 (a escala estica pra cima)
    return g
  }, [])
  const matFrente = useMemo(material, [])
  const matRefugio = useMemo(material, [])
  const frente = useRef<THREE.Mesh>(null)
  const refugio = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    const E = CHUVA_ESTADO, a = frente.current, b = refugio.current
    if (!a || !b) return
    const vivo = E.estado !== "calma" && E.f > 0.001
    a.visible = vivo
    b.visible = vivo && E.rc > 1
    if (!vivo) return
    const altura = P.alto - P.baixo
    // a frente (no aviso: a coluna subindo na torre)
    const rc = E.estado === "lancando" ? P.coluna : Math.max(E.rc, P.coluna)
    a.position.set(TORRE_CHUVA.x, P.baixo, TORRE_CHUVA.z)
    a.scale.set(rc, E.estado === "lancando" ? altura * E.f : altura, rc)
    matFrente.uniforms.outro.value.set(E.alvo.x, E.alvo.z)
    matFrente.uniforms.outroR.value = E.rs
    matFrente.uniforms.dentroDela.value = 0
    matFrente.uniforms.f.value = E.f
    matFrente.uniforms.tempo.value += dt
    matFrente.uniforms.volta.value = 2 * Math.PI * rc
    // o refúgio
    b.position.set(E.alvo.x, P.baixo, E.alvo.z)
    b.scale.set(E.rs, altura, E.rs)
    matRefugio.uniforms.outro.value.set(TORRE_CHUVA.x, TORRE_CHUVA.z)
    matRefugio.uniforms.outroR.value = rc
    matRefugio.uniforms.dentroDela.value = 1
    matRefugio.uniforms.f.value = E.f
    matRefugio.uniforms.tempo.value += dt
    matRefugio.uniforms.volta.value = 2 * Math.PI * E.rs
  })
  return (
    <>
      <mesh ref={frente} geometry={geo} material={matFrente} frustumCulled={false} visible={false} renderOrder={5} />
      <mesh ref={refugio} geometry={geo} material={matRefugio} frustumCulled={false} visible={false} renderOrder={5} />
    </>
  )
}
