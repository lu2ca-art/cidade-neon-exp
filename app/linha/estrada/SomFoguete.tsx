"use client"

// O SOM QUE LEVITA (24/12). A ideia do dono: um sistema de som absurdo que faz a
// Kombi levitar (ondas sonoras, uma foguetada).
//
// Segunda volta (24/12, o dono: "essa animação dos feixes de som e das caixas tá
// muito feio"; "tem que ser bem sutil os anéis de ar"): saíram as ondas, os feixes,
// o cone de pressão e as caixas procedurais. Ficou um placeholder discreto, tudo
// aditivo, com entrada e saída suaves e nada alocado por quadro:
//   1. o PULSO do grave: um brilho quente e macio embaixo da Kombi, que respira no
//      ritmo do grave (quase não se vê de cima, aparece na borda);
//   2. os ANÉIS DE AR no chão: dois, bem fracos, só perto do chão (< 15 m), que
//      abrem e somem (a poeira levantando);
//   3. o ESTRONDO (a barreira do som): um anel macio, de pé, que abre e apaga.
// As caixas de som vêm depois como modelo 3D (ficha em projetos/cidade-neon/fichas-3d/):
// o lugar delas é ANCORA_PAREDAO, na traseira, dentro do grupo da Kombi.
// O Corrida.tsx escreve em SOM a cada quadro (o mesmo jeito do BRISA); aqui só desenha.

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"

/**
 * Onde o paredão (o modelo 3D da ficha) encosta na Kombi, no espaço dela: a Kombi
 * tem 4,5 m, o centro na origem, a frente pro −Z, a traseira em z = +2,25 e o chão
 * em y = 0 (KombiHerbal.tsx). O modelo entra com a base no ponto, a cara pro +Z.
 */
export const ANCORA_PAREDAO = {
  pos: [0, 0.62, 2.22] as const, // m: em cima do para-choque, colado na tampa traseira
  rotX: 0.22, // rad (~13°): a cara olhando pra trás e um pouco pra baixo
  larguraMax: 1.75, // m: o modelo não passa da largura da Kombi
  alturaMax: 1.1, // m
}

export const SOM_CFG = {
  cor: "#ff4fd8", // o magenta da cidade
  corQuente: "#ffb27a", // o miolo do pulso (calor)
  // o pulso embaixo
  pulsoRaio: 2.4, // m
  pulsoAlfa: 0.22, // a opacidade cheia (bem baixa)
  ritmo: 2.1, // batidas por segundo (o grave)
  // os anéis de ar no chão
  aneis: 2,
  anelAlt: 15, // m: acima disso não tem anel (o som não chega no chão)
  anelDe: 1.8, // m: o raio quando nasce
  anelAte: 9, // m: o raio quando some
  anelVida: 1.3, // s
  anelAlfa: 0.09, // a opacidade máxima (o dono: "bem sutil")
  anelLargura: 0.18, // a espessura do anel (fração do raio): borda macia
  liga: 4, // 1/s: o quanto liga/desliga (sem estalo)
  // o estrondo
  boomDura: 1.1, // s
  boomRaio: 22, // m
  boomAlfa: 0.3,
}

/** escrito pelo Corrida.tsx a cada quadro */
export const SOM = {
  x: 0, y: 0, z: 0, chao: -Infinity, ativo: false, forca: 1,
  /** é a Kombi (nos patins o pulso é menor) */
  paredao: true,
  /** com o voo livre instalado (o paredão faz parte da Kombi) */
  instalado: false,
  /** a rotação da Kombi */
  q: new THREE.Quaternion(),
  /** o rumo do voo (o anel do estrondo fica de frente pra ele) */
  rumo: 0,
  /** performance.now() do último estrondo (barreira do som); 0 = nenhum */
  boom: 0,
}

/**
 * A âncora do paredão, dentro do grupo da Kombi (corpoK): gira com ela e some junto.
 * Vazia por enquanto; o modelo da ficha entra como filho dela.
 */
export function AncoraParedao({ children }: { children?: React.ReactNode }) {
  const A = ANCORA_PAREDAO
  return (
    <group name="ancora-paredao" position={[A.pos[0], A.pos[1], A.pos[2]]} rotation-x={A.rotX}>
      {children}
    </group>
  )
}

// um disco macio (pulso, uR = 0) ou um anel de borda macia (uR = o raio, uW = a
// espessura), num quadrado deitado de raio 1
const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const FRAG = /* glsl */ `
uniform vec3 uCor; uniform vec3 uMiolo; uniform float uA; uniform float uR; uniform float uW;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float a;
  vec3 c = uCor;
  if (uR <= 0.0) {
    a = pow(max(0.0, 1.0 - r), 2.2);
    c = mix(uCor, uMiolo, a);
  } else {
    float d = abs(r - uR) / max(uW, 1e-3);
    a = exp(-d * d * 3.0) * smoothstep(1.0, 0.92, r);
  }
  gl_FragColor = vec4(c * a * uA, 1.0);
}
`

type Mat = THREE.ShaderMaterial & { uniforms: { uA: { value: number } } }
function mat(cor: string, miolo: string, r: number, w: number): Mat {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uCor: { value: new THREE.Color(cor) }, uMiolo: { value: new THREE.Color(miolo) }, uA: { value: 0 }, uR: { value: r }, uW: { value: w } },
  }) as Mat
}

/** o pulso, os anéis de ar e o estrondo, no mundo */
export function SomFoguete() {
  const C = SOM_CFG
  const pulso = useRef<THREE.Mesh>(null)
  const anel0 = useRef<THREE.Mesh>(null)
  const anel1 = useRef<THREE.Mesh>(null)
  const boom = useRef<THREE.Mesh>(null)
  const st = useRef({ a: 0, t: 0 })
  const r = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2)
    g.rotateX(-Math.PI / 2) // deitado
    return {
      g,
      mP: mat(C.cor, C.corQuente, 0, 1),
      mA: [mat(C.cor, C.cor, 0.7, C.anelLargura), mat(C.cor, C.cor, 0.7, C.anelLargura)],
      mB: mat("#ffffff", "#ffffff", 0.75, 0.12),
    }
  }, [C])
  useFrame((_, dtq) => {
    const dt = Math.min(dtq, 0.05), s = st.current
    s.a += ((SOM.ativo ? 1 : 0) - s.a) * Math.min(1, dt * C.liga)
    s.t += dt
    const f = s.a * (0.55 + 0.45 * SOM.forca)
    const tBoom = SOM.boom ? (performance.now() - SOM.boom) / 1000 : Infinity
    // 1. o pulso: embaixo do chassi, respira no grave (o soco sobe rápido e cai macio)
    const mp = pulso.current
    if (mp) {
      const vis = f > 0.005
      if (mp.visible !== vis) mp.visible = vis
      if (vis) {
        const fase = (s.t * C.ritmo) % 1, grave = Math.exp(-fase * 5)
        mp.position.set(SOM.x, SOM.y - 0.25, SOM.z)
        mp.scale.setScalar(C.pulsoRaio * (SOM.paredao ? 1 : 0.55) * (0.92 + 0.12 * grave))
        r.mP.uniforms.uA.value = C.pulsoAlfa * f * (0.6 + 0.4 * grave)
      }
    }
    // 2. os anéis de ar no chão: só perto do chão, mais fracos quanto mais alto
    const alto = SOM.y - SOM.chao
    const kAlt = alto < C.anelAlt ? (1 - Math.max(0, alto) / C.anelAlt) ** 2 : 0
    const ma = [anel0.current, anel1.current]
    for (let i = 0; i < ma.length; i++) {
      const m = ma[i]
      if (!m) continue
      const vis = f * kAlt > 0.005
      if (m.visible !== vis) m.visible = vis
      if (!vis) continue
      const u = (s.t / C.anelVida + i / C.aneis) % 1
      m.position.set(SOM.x, SOM.chao + 0.06, SOM.z)
      m.scale.setScalar(C.anelDe + (C.anelAte - C.anelDe) * (1 - (1 - u) * (1 - u))) // abre rápido e desacelera
      // nasce suave e some suave (seno), nunca acende de estalo
      r.mA[i].uniforms.uA.value = C.anelAlfa * f * kAlt * Math.sin(Math.PI * u)
    }
    // 3. o estrondo: um anel macio de pé, de frente pro voo
    const mb = boom.current
    if (mb) {
      const vis = tBoom < C.boomDura
      if (mb.visible !== vis) mb.visible = vis
      if (vis) {
        const u = tBoom / C.boomDura
        mb.position.set(SOM.x, SOM.y + 1, SOM.z)
        mb.rotation.set(Math.PI / 2, SOM.rumo, 0, "YXZ")
        mb.scale.setScalar(2 + C.boomRaio * (1 - (1 - u) * (1 - u)))
        r.mB.uniforms.uA.value = C.boomAlfa * (1 - u) * (1 - u)
      }
    }
  })
  return (
    <>
      <mesh ref={pulso} geometry={r.g} material={r.mP} frustumCulled={false} visible={false} renderOrder={5} />
      <mesh ref={anel0} geometry={r.g} material={r.mA[0]} frustumCulled={false} visible={false} renderOrder={5} />
      <mesh ref={anel1} geometry={r.g} material={r.mA[1]} frustumCulled={false} visible={false} renderOrder={5} />
      <mesh ref={boom} geometry={r.g} material={r.mB} frustumCulled={false} visible={false} renderOrder={5} />
    </>
  )
}
