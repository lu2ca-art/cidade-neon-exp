"use client"
// A FITA DA ROTA no hyperlapse (23/12, o dono: "a câmera tem que apontar pra
// frente, na rota, mostrando a pista"): no reino quântico o túnel some, então a
// pista vira uma fita de luz que segue a linha do meio da volta, do piloto até
// FITA.metros à frente, sumindo no escuro. Um desenho só (uma tira de
// FITA.n trechos refeita a cada quadro na CPU, ~130 vértices), na camada do sonho.
// O desenho anda num relógio lento (não na velocidade: a 1000 m/s piscaria).
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { BRISA, SONHO, acendeu } from "../brisa/brisa"
import { naVolta, type Pose } from "./corrida"

export const FITA = {
  n: 64, // trechos
  metros: 900, // até onde vai (m à frente)
  atras: 12, // começa um pouco atrás do piloto (passa por baixo dele)
  largura: 2.2, // m (afina lá na frente)
  alto: 0.06, // m acima do chão
} as const

const VERT = /* glsl */ `
attribute vec2 aFita;
varying vec2 vF;
void main() { vF = aFita; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const FRAG = /* glsl */ `
uniform float uA; uniform float uT;
varying vec2 vF;
vec3 luz(float t) { return 0.55 + 0.45 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67))); }
void main() {
  float lado = abs(vF.x), d = vF.y; // d: 0 (o piloto) → 1 (lá na frente)
  float miolo = exp(-lado * lado * 18.0), borda = exp(-pow((lado - 0.85) * 9.0, 2.0)) * 0.7;
  // pulsos de luz descendo a fita, devagar
  float pulso = 0.6 + 0.4 * pow(0.5 + 0.5 * sin(d * 60.0 - uT * 2.2), 6.0);
  vec3 c = mix(vec3(0.75, 1.0, 1.0), luz(d * 1.4 + uT * 0.03), 0.55);
  float a = (miolo * pulso + borda) * smoothstep(1.0, 0.35, d) * smoothstep(0.0, 0.02, d) * uA;
  gl_FragColor = vec4(c * a * 1.6, 1.0);
}
`

export function FitaRota({ distancia }: { distancia: () => number }) {
  const malha = useRef<THREE.Mesh>(null)
  const t = useRef(0)
  const { geo, pos } = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = FITA.n + 1
    const pos = new Float32Array(n * 2 * 3), fita = new Float32Array(n * 2 * 2), idx: number[] = []
    for (let i = 0; i < n; i++) {
      fita[i * 4] = -1; fita[i * 4 + 1] = i / FITA.n; fita[i * 4 + 2] = 1; fita[i * 4 + 3] = i / FITA.n
      if (i < FITA.n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute("aFita", new THREE.BufferAttribute(fita, 2))
    g.setIndex(idx)
    return { geo: g, pos }
  }, [])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uA: { value: 0 }, uT: { value: 0 } },
  }), [])
  useEffect(() => () => { geo.dispose(); mat.dispose() }, [geo, mat])
  const camada = useMemo(() => { const l = new THREE.Layers(); l.set(SONHO); return l }, [])
  const P = useMemo<Pose[]>(() => Array.from({ length: FITA.n + 1 }, () => ({ x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 })), [])

  useFrame((_, dt) => {
    const m = malha.current; if (!m) return
    const ac = acendeu(BRISA.a)
    m.visible = BRISA.ativo && ac > 0.01
    if (!m.visible) return
    t.current += dt * 0.35
    mat.uniforms.uA.value = ac; mat.uniforms.uT.value = t.current
    const d0 = distancia() - FITA.atras, passo = (FITA.metros + FITA.atras) / FITA.n
    for (let i = 0; i <= FITA.n; i++) naVolta(d0 + i * passo, 0, P[i])
    for (let i = 0; i <= FITA.n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(FITA.n, i + 1)]
      let tx = b.x - a.x, tz = b.z - a.z
      const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l
      const w = FITA.largura * (1 - 0.6 * (i / FITA.n)) / 2, p = P[i], y = p.y + FITA.alto
      pos[i * 6] = p.x + tz * w; pos[i * 6 + 1] = y; pos[i * 6 + 2] = p.z - tx * w
      pos[i * 6 + 3] = p.x - tz * w; pos[i * 6 + 4] = y; pos[i * 6 + 5] = p.z + tx * w
    }
    geo.attributes.position.needsUpdate = true
  })
  return <mesh ref={malha} geometry={geo} material={mat} frustumCulled={false} visible={false} renderOrder={55} layers={camada} />
}
