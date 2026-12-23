"use client"
// O CHAFARIZ TÓXICO, visto de fora (23/12, o dono: a chuva tóxica cai só em volta da
// torre central, parada, "como um espelho d'água, um chafariz tóxico"). A zona é fixa
// (chuva.ts): um círculo em volta do centro da cratera, menos as bolhas secas das bocas.
// Duas malhas, o mesmo shader da névoa química furta-cor de 21/12 (película de óleo,
// faixas de aurora, as faíscas das reações):
//   - a cortina: um cilindro aberto parado, na borda do chafariz (meio transparente: a
//     torre aparece através), recortado nas bocas dos túneis;
//   - o espelho d'água: um disco que segue o chão do lago, aditivo (só soma luz).
// Sem luz, sem sombra, sem a névoa da cena; nada por quadro além do relógio do shader.

import { useEffect, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { BOCAS_SECAS, CHAFARIZ, TORRE_CHUVA } from "./chuva"
import { chaoEm } from "../estrada/chao"

export const CHUVA_PAREDE = {
  baixo: -170, // m: começa no fundo do lago seco (LAGO.fundo 140, mais o chão a -12)
  alto: 320, // m: a coluna da chuva, acima das pistas
  opacidade: 0.5, // a cortina (0.86 na parede de antes: aqui a torre tem que aparecer)
  espelho: 0.75, // a força do espelho d'água no chão
  espelhoAcima: 0.6, // m acima do chão do lago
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
uniform vec3 bocas[3];   // as bocas dos túneis (x, z, o raio seco)
uniform float chao;      // 1: o espelho d'água no chão (vUv = o raio, 0 no meio, 1 na borda)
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
  // as bocas dos túneis ficam secas (chuva.ts, CHAFARIZ.secoBoca)
  for (int i = 0; i < 3; i++) if (distance(vMundo.xz, bocas[i].xy) < bocas[i].z) discard;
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
  float a;
  if (chao > 0.5) {
    // o espelho d'água: some na borda; a luz é somada (aditivo), o fundo escuro não pinta
    a = opac * f * (1.0 - smoothstep(0.8, 1.0, vUv.y));
    c -= fundo;
  } else {
    // a cortina: some em cima (o céu) e no pé fica mais fechada
    a = opac * f * (1.0 - smoothstep(0.75, 1.0, vUv.y)) * (0.75 + 0.25 * (1.0 - vUv.y));
  }
  a = min(1.0, a + clarao * 0.3 * f);
  gl_FragColor = vec4(c, a);
}`

function material(chao: boolean, raio: number) {
  const P = CHUVA_PAREDE
  const bocas = BOCAS_SECAS.map((b) => new THREE.Vector3(b.x, b.z, CHAFARIZ.secoBoca))
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    blending: chao ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { bocas: { value: bocas }, chao: { value: chao ? 1 : 0 }, f: { value: 1 }, tempo: TEMPO, fundo: { value: new THREE.Color(P.fundo) }, opac: { value: chao ? P.espelho : P.opacidade }, filme: { value: P.filme }, aurora: { value: P.aurora }, reacoes: { value: P.reacoes }, lento: { value: P.lento }, volta: { value: 2 * Math.PI * raio } },
  })
}
// o relógio do shader, um só pras duas malhas
const TEMPO = { value: 0 }

// o espelho: anéis do meio até a borda do chafariz, seguindo o chão do lago (uv.y = raio 0–1)
function geoEspelho(R: number) {
  const NA = 96, NK = 22, P = CHUVA_PAREDE
  const pos = new Float32Array((NK + 1) * NA * 3), uv = new Float32Array((NK + 1) * NA * 2), idx: number[] = []
  for (let k = 0; k <= NK; k++) for (let i = 0; i < NA; i++) {
    const a = (i / NA) * Math.PI * 2, r = (k / NK) * R, x = TORRE_CHUVA.x + Math.cos(a) * r, z = TORRE_CHUVA.z + Math.sin(a) * r, o = k * NA + i
    pos[o * 3] = x; pos[o * 3 + 1] = chaoEm(x, z) + P.espelhoAcima; pos[o * 3 + 2] = z
    uv[o * 2] = i / NA; uv[o * 2 + 1] = k / NK
  }
  for (let k = 0; k < NK; k++) for (let i = 0; i < NA; i++) {
    const i1 = (i + 1) % NA, a = k * NA + i, b = k * NA + i1, c = (k + 1) * NA + i, d = (k + 1) * NA + i1
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3))
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

export function ChuvaToxica() {
  const P = CHUVA_PAREDE
  const d = useMemo(() => {
    const R = CHAFARIZ.raio + CHAFARIZ.borda * 0.5
    const cortina = new THREE.CylinderGeometry(R, R, P.alto - P.baixo, 160, 1, true)
    cortina.translate(TORRE_CHUVA.x, (P.alto + P.baixo) / 2, TORRE_CHUVA.z)
    const espelho = geoEspelho(CHAFARIZ.raio + CHAFARIZ.borda)
    return { cortina, espelho, matCortina: material(false, R), matEspelho: material(true, R) }
  }, [P.alto, P.baixo])
  useEffect(() => () => { d.cortina.dispose(); d.espelho.dispose(); d.matCortina.dispose(); d.matEspelho.dispose() }, [d])
  useFrame((_, dt) => { TEMPO.value += dt })
  return (
    <>
      <mesh geometry={d.espelho} material={d.matEspelho} frustumCulled={false} renderOrder={4} />
      <mesh geometry={d.cortina} material={d.matCortina} frustumCulled={false} renderOrder={5} />
    </>
  )
}
