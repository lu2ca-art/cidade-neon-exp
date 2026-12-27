"use client"
// A CÚPULA DE VIDRO da central (23/12, o dono, a referência: a cúpula de vidro em treliça
// triangular com a cachoeira caindo do furo do topo). Envolve a torre central (que fica no
// meio, de pé) e a rotatória; a chuva tóxica cai do óculo (ChuvaToxica.tsx).
// Os números moram em chuva/cupula.ts.
// Barato de propósito, montado uma vez, nada por quadro:
//   - a TRELIÇA: uma malha só (as barras são prismas de 3 lados, sem luz: MeshBasic aceso),
//     com o aro do óculo, o aro da base e o meio-fio do lago tóxico juntos;
//   - o VIDRO: uma malha só, um shader de 6 linhas (sem transmission nem refração): quase
//     invisível de frente, aparece rasante (a borda da cúpula), sem escrever profundidade.
// 2 draw calls a mais no total.

import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { CUPULA, esferaDaCupula } from "./cupula"
import { TORRE_CHUVA } from "./chuva"
import { chaoEm } from "../estrada/chao"
import { Estatico } from "../estrada/estatico"

type V3 = [number, number, number]

// uma barra de p a q: um prisma de 3 lados (6 triângulos, sem tampa), já no lugar
function barra(out: number[], p: V3, q: V3, r: number) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  if (d.lengthSq() < 1e-6) return
  d.normalize()
  const a = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)
  const u = new THREE.Vector3().crossVectors(d, a).normalize(), w = new THREE.Vector3().crossVectors(d, u)
  const o: THREE.Vector3[] = []
  for (let k = 0; k < 3; k++) { const t = (k / 3) * Math.PI * 2; o.push(u.clone().multiplyScalar(Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r)) }
  for (let k = 0; k < 3; k++) {
    const A = o[k], B = o[(k + 1) % 3]
    const p0 = [p[0] + A.x, p[1] + A.y, p[2] + A.z], p1 = [p[0] + B.x, p[1] + B.y, p[2] + B.z]
    const q0 = [q[0] + A.x, q[1] + A.y, q[2] + A.z], q1 = [q[0] + B.x, q[1] + B.y, q[2] + B.z]
    out.push(...p0, ...q0, ...p1, ...p1, ...q0, ...q1)
  }
}

/** a cúpula montada: a treliça (só posição) e o vidro (posição e normal), no mundo */
export function montarCupula() {
  const C = CUPULA, { S, yc } = esferaDaCupula(), cx = TORRE_CHUVA.x, cz = TORRE_CHUVA.z
  const NA = C.gomos, NR = C.aneis
  // os anéis: do óculo (j = 0) até a base (j = NR), igualmente espaçados no ângulo da esfera
  const th0 = Math.asin(Math.min(1, C.oculo / S)), th1 = Math.acos(Math.max(-1, Math.min(1, (C.base - yc) / S)))
  const pts: V3[][] = []
  for (let j = 0; j <= NR; j++) {
    const th = th0 + ((th1 - th0) * j) / NR, r = S * Math.sin(th), linha: V3[] = []
    for (let i = 0; i < NA; i++) {
      // fileira sim, fileira não, meio passo pro lado: os triângulos (diagrid)
      const a = ((i + (j % 2) * 0.5) / NA) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r
      // a base desce até o chão de verdade (o lago não é plano lá)
      const y = j === NR ? chaoEm(x, z) - 0.5 : yc + S * Math.cos(th)
      linha.push([x, y, z])
    }
    pts.push(linha)
  }
  // a treliça
  const tr: number[] = []
  for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) {
    const aro = j === 0 || j === NR
    barra(tr, pts[j][i], pts[j][(i + 1) % NA], aro ? C.fioAro : C.fio)
    if (j === NR) continue
    // as diagonais pro anel de baixo (que está meio passo pra frente ou pra trás)
    const par = j % 2 === 0
    barra(tr, pts[j][i], pts[j + 1][i], C.fio)
    barra(tr, pts[j][i], pts[j + 1][(i + (par ? -1 : 1) + NA) % NA], C.fio)
  }
  // o meio-fio aceso na borda do lago tóxico (segue o chão)
  const NL = 96
  for (let i = 0; i < NL; i++) {
    const a0 = (i / NL) * Math.PI * 2, a1 = ((i + 1) / NL) * Math.PI * 2
    const p = (a: number): V3 => { const x = cx + Math.cos(a) * C.lago, z = cz + Math.sin(a) * C.lago; return [x, chaoEm(x, z) + C.aroLago * 0.5, z] }
    barra(tr, p(a0), p(a1), C.aroLago)
  }
  const trelica = new THREE.BufferGeometry()
  trelica.setAttribute("position", new THREE.Float32BufferAttribute(tr, 3))
  trelica.computeBoundingSphere()
  // o vidro: os mesmos triângulos (a normal é a da esfera: o vidro é liso)
  const vp: number[] = [], vn: number[] = []
  const tri = (...ps: V3[]) => {
    for (const p of ps) {
      vp.push(p[0], p[1], p[2])
      const nx = p[0] - cx, ny = p[1] - yc, nz = p[2] - cz, l = Math.hypot(nx, ny, nz) || 1
      vn.push(nx / l, ny / l, nz / l)
    }
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const i1 = (i + 1) % NA, im = (i - 1 + NA) % NA
    if (j % 2 === 0) { tri(pts[j][i], pts[j + 1][i], pts[j][i1]); tri(pts[j][i], pts[j + 1][im], pts[j + 1][i]) }
    else { tri(pts[j][i], pts[j + 1][i1], pts[j][i1]); tri(pts[j][i], pts[j + 1][i], pts[j + 1][i1]) }
  }
  const vidro = new THREE.BufferGeometry()
  vidro.setAttribute("position", new THREE.Float32BufferAttribute(vp, 3))
  vidro.setAttribute("normal", new THREE.Float32BufferAttribute(vn, 3))
  vidro.computeBoundingSphere()
  return { trelica, vidro }
}

const VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`
// o vidro barato: a cor fixa, a opacidade sobe quando o olhar fica rasante (Fresnel de pobre)
const FRAG = /* glsl */ `
uniform vec3 cor;
uniform float frente;
uniform float rasante;
varying vec3 vN;
varying vec3 vW;
void main() {
  float c = abs(dot(normalize(cameraPosition - vW), normalize(vN)));
  float a = mix(rasante, frente, smoothstep(0.0, 0.6, c));
  gl_FragColor = vec4(cor * (0.6 + 0.6 * (1.0 - c)), a);
}`

export function CupulaVidro() {
  const d = useMemo(() => {
    const g = montarCupula()
    const corT = new THREE.Color(CUPULA.corTrelica).multiplyScalar(CUPULA.forcaTrelica)
    return {
      ...g,
      matTrelica: new THREE.MeshBasicMaterial({ color: corT, toneMapped: false }),
      matVidro: new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
        uniforms: { cor: { value: new THREE.Color(CUPULA.corVidro) }, frente: { value: CUPULA.vidroFrente }, rasante: { value: CUPULA.vidroRasante } },
      }),
    }
  }, [])
  useEffect(() => () => { d.trelica.dispose(); d.vidro.dispose(); d.matTrelica.dispose(); d.matVidro.dispose() }, [d])
  return (
    <Estatico>
    <group name="cupula">
      <mesh geometry={d.trelica} material={d.matTrelica} />
      {/* o vidro por último (depois da chuva, renderOrder 5): de fora, a chuva aparece através */}
      <mesh geometry={d.vidro} material={d.matVidro} renderOrder={6} />
    </group>
    </Estatico>
  )
}
