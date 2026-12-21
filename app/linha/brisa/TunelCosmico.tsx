"use client"
// O TÚNEL CÓSMICO do hyperlapse (21/12, o dono: "tem que ser como um túnel bem
// psicodélico, cósmico, muito tranquilo; já nem se percebe mais a velocidade, é
// como se parasse o tempo". Referência: Entergalactic). Uma malha só (um tubo
// achatado em volta do veículo) e um shader: degradê saturado (roxo, rosa, azul,
// laranja suave) com textura de pintura, estrelas que piscam e manchas que
// respiram. Sem luz, sem sombra, sem névoa. Anda num relógio próprio, lento,
// que não depende da velocidade. A cabine e o piloto ficam dentro do tubo: a
// Kombi por dentro não muda, o túnel aparece pelas janelas.
import { useFrame, useThree } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { BRISA, BRISA_CFG, passoBrisa, suave } from "./brisa"

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const FRAG = /* glsl */ `
uniform float uT; uniform float uA;
varying vec2 vUv;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return 0.55 * n3(p) + 0.3 * n3(p * 2.03 + 7.1) + 0.15 * n3(p * 4.01 + 1.7); }
vec3 paleta(float t) {
  // roxo → rosa → laranja suave → azul → roxo
  vec3 roxo = vec3(0.40, 0.16, 0.78), rosa = vec3(1.0, 0.40, 0.72), lar = vec3(1.0, 0.64, 0.38), azul = vec3(0.18, 0.42, 1.0);
  t = fract(t) * 4.0;
  if (t < 1.0) return mix(roxo, rosa, t);
  if (t < 2.0) return mix(rosa, lar, t - 1.0);
  if (t < 3.0) return mix(lar, azul, t - 2.0);
  return mix(azul, roxo, t - 3.0);
}
void main() {
  float ang = vUv.x * 6.2831853, z = vUv.y * 60.0 - uT;
  vec3 q = vec3(cos(ang) * 1.6, sin(ang) * 1.6, z * 0.35);
  // as manchas orgânicas: o ruído torcido por ele mesmo, respirando devagar
  float w = fbm(q + vec3(0.0, 0.0, uT * 0.05));
  float f = fbm(q * 1.3 + w * 2.2 + vec3(sin(uT * 0.21), cos(uT * 0.17), 0.0));
  float resp = 0.5 + 0.5 * sin(uT * 0.5 + f * 6.2831);
  float t = f * 1.4 + vUv.y * 0.8 + uT * 0.015;
  // textura de pintura: faixas largas (pinceladas) misturadas no degradê
  float banda = floor(t * 9.0) / 9.0;
  vec3 c = paleta(mix(t, banda, 0.35));
  c *= 0.78 + 0.32 * resp;
  c += 0.06 * (n3(vec3(ang * 40.0, z * 6.0, 0.0)) - 0.5); // a trama do pincel
  // as estrelas: pontinhos que piscam devagar
  vec2 g = vec2(vUv.x * 90.0, z * 5.0), cel = floor(g), d = fract(g) - 0.5;
  float hs = h3(vec3(cel, 3.0));
  float est = step(0.965, hs) * smoothstep(0.22, 0.0, length(d)) * (0.6 + 0.4 * sin(uT * 1.3 + hs * 60.0));
  c += vec3(1.0, 0.92, 1.0) * est;
  // as duas bocas do tubo (lá na frente e lá atrás) viram um brilho lilás
  float boca = smoothstep(0.32, 0.5, abs(vUv.y - 0.5));
  c = mix(c, vec3(1.0, 0.86, 0.98), boca * 0.85);
  gl_FragColor = vec4(c, uA);
}
`

export function TunelCosmico() {
  const camera = useThree((s) => s.camera)
  const malha = useRef<THREE.Mesh>(null)
  const t = useRef(0)
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true)
    g.rotateX(Math.PI / 2) // o eixo do tubo ao longo de z
    return g
  }, [])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 } },
  }), [])
  const f = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const a = passoBrisa(Math.min(dt, 0.1))
    const m = malha.current
    if (!m) return
    m.visible = a > 0.002 && BRISA.ativo
    if (!m.visible) return
    // o relógio do sonho: devagar, e ainda mais devagar quando já está dentro
    t.current += dt * BRISA_CFG.ritmo * (1 - 0.5 * a)
    mat.uniforms.uT.value = t.current
    mat.uniforms.uA.value = suave(a)
    camera.getWorldDirection(f)
    m.position.set(BRISA.x, BRISA.y + 0.08 + BRISA_CFG.raioAlto, BRISA.z)
    m.rotation.set(0, Math.atan2(f.x, f.z), 0)
    m.scale.set(BRISA_CFG.raioLado, BRISA_CFG.raioAlto, BRISA_CFG.comprimento)
  })
  return <mesh ref={malha} geometry={geo} material={mat} renderOrder={50} frustumCulled={false} visible={false} />
}
