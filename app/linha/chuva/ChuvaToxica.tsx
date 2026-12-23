"use client"
// A PAREDE DA CHUVA TÓXICA, vista de fora (21/12, o dono: a chuva "que a torre
// central lança de tempos em tempos"). Dá pra ver a cortina vindo de longe pra
// entender pra onde fugir. A zona são duas bolas (chuva.ts): a frente (da torre)
// e o refúgio (da missão). Aqui são dois cilindros abertos, um pra cada borda:
//   - o da frente só aparece fora do refúgio;
//   - o do refúgio só aparece onde a frente já chegou.
// Um shader só (a névoa química furta-cor: película de óleo, faixas de aurora e
// as faíscas das reações), sem luz, sem sombra, sem a névoa da cena (a parede
// aparece lá no horizonte). No aviso, uma coluna
// sobe do fundo do lago, na torre.

import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { CHUVA_ESTADO, TORRE_CHUVA } from "./chuva"

export const CHUVA_PAREDE = {
  baixo: -170, // m: começa no fundo do lago seco (LAGO.fundo 140, mais o chão a -12)
  alto: 760, // m: bem acima das pistas
  coluna: 70, // m: o raio da coluna que sobe na torre durante o aviso
  opacidade: 0.86,
  fundo: "#120a24", // o escuro por trás do furta-cor (roxo-petróleo)
  filme: 1.0, // a força do furta-cor (o óleo na água)
  aurora: 0.9, // a força das faixas de aurora (as cortinas de luz subindo)
  reacoes: 1.0, // a força das faíscas das reações químicas
  lento: 0.05, // a velocidade das cores escorrendo (bem devagar)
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
// (21/12, o dono: "não é marrom, ela é furta-cor, aurora boreal. Mas bem
// química, várias reações acontecendo na atmosfera")
//   - o filme: a cor de uma película fina (óleo, bolha de sabão): o matiz anda
//     com a "espessura" (um ruído barato de senos) e com o ângulo de quem olha;
//   - a aurora: faixas verticais largas que ondulam devagar, mais fortes no pé;
//   - as reações: uma grade de células, cada uma acende de vez em quando um
//     clarão pequeno de uma cor química, que sobe e apaga.
const FRAG = /* glsl */ `
uniform vec2 outro;      // o centro da outra bola
uniform float outroR;    // o raio dela
uniform float dentroDela; // 1: só desenha DENTRO da outra (o refúgio); 0: só FORA (a frente)
uniform float f;
uniform float tempo;
uniform vec3 fundo;
uniform float opac;
uniform float filme;
uniform float aurora;
uniform float reacoes;
uniform float lento;
uniform float volta; // m: o comprimento da volta do cilindro
varying vec3 vMundo;
varying vec2 vUv;
float h1(float n) { return fract(sin(n) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// a película fina: um matiz por espessura (paleta de cossenos, furta-cor)
vec3 pelicula(float e) { return 0.5 + 0.5 * cos(6.28318 * (e + vec3(0.0, 0.33, 0.67))); }
void main() {
  float d = distance(vMundo.xz, outro);
  if (dentroDela > 0.5 ? d > outroR : d < outroR) discard;
  float t = tempo * lento;
  float x = vUv.x * volta; // m ao longo da parede
  float y = vMundo.y;
  // o filme: a espessura ondula em senos cruzados, e muda com o ângulo de quem olha
  vec3 olho = normalize(cameraPosition - vMundo);
  float ang = 1.0 - abs(olho.y);
  float e = sin(x * 0.011 + y * 0.004 + t * 3.0) * 0.5
          + sin(x * 0.027 - y * 0.009 - t * 2.1) * 0.3
          + sin(y * 0.017 + t * 1.3 + sin(x * 0.006) * 2.0) * 0.2;
  vec3 cFilme = pelicula(e * 0.8 + ang * 0.6 + t * 0.7);
  // a aurora: faixas verticais largas, ondulando devagar, mais fortes embaixo
  float onda = x * 0.004 + sin(y * 0.003 + t * 4.0) * 0.8;
  float faixa = pow(0.5 + 0.5 * sin(onda * 6.28318 + t * 2.0), 3.0) * (0.6 + 0.4 * sin(x * 0.05 + t * 9.0));
  float alturaU = clamp(vUv.y, 0.0, 1.0);
  vec3 cAurora = mix(vec3(0.15, 1.0, 0.6), vec3(0.85, 0.25, 1.0), smoothstep(0.25, 0.85, alturaU + 0.15 * sin(onda * 3.0)));
  // as reações: células de ~24 m; cada uma acende de vez em quando e o clarão sobe
  vec2 cel = vec2(x / 24.0, (y - tempo * 2.5) / 24.0);
  vec2 ci = floor(cel);
  vec2 cf = fract(cel) - 0.5;
  float r = h2(ci);
  float fase = fract(tempo * (0.12 + r * 0.25) + r * 17.0);
  float acende = smoothstep(0.0, 0.05, fase) * (1.0 - smoothstep(0.05, 0.3, fase)) * step(0.72, h1(r * 91.0));
  vec2 off = vec2(h1(r * 13.0), h1(r * 29.0)) - 0.5;
  float clarao = acende * exp(-dot(cf - off * 0.6, cf - off * 0.6) * 60.0);
  vec3 cReacao = pelicula(r * 3.0 + t);
  // junta: o fundo escuro, o óleo por cima, a aurora e as faíscas somando luz
  vec3 c = fundo + cFilme * 0.45 * filme;
  c += cAurora * faixa * 0.55 * aurora;
  c += cReacao * clarao * 1.6 * reacoes;
  // some em cima (o céu) e no pé fica mais fechada
  float a = opac * f * (1.0 - smoothstep(0.75, 1.0, vUv.y)) * (0.75 + 0.25 * (1.0 - vUv.y));
  a = min(1.0, a + clarao * 0.3 * f);
  gl_FragColor = vec4(c, a);
}`

function material() {
  const P = CHUVA_PAREDE
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { outro: { value: new THREE.Vector2() }, outroR: { value: 0 }, dentroDela: { value: 0 }, f: { value: 0 }, tempo: { value: 0 }, fundo: { value: new THREE.Color(P.fundo) }, opac: { value: P.opacidade }, filme: { value: P.filme }, aurora: { value: P.aurora }, reacoes: { value: P.reacoes }, lento: { value: P.lento }, volta: { value: 1 } },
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
