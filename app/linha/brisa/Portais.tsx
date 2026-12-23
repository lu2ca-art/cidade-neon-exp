"use client"
// Os portais do flashback (23/12, gancho; a lógica e a lista em multiverso.ts):
// molduras ovais com uma imagem que aparecem lá na frente no reino quântico,
// vêm chegando devagar e somem. Um desenho por portal, só no hyperlapse, na
// camada do sonho. O toque passa por tocarPortal (o painel de toque dos túneis
// fica por cima do canvas).
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { BRISA, SONHO, acendeu } from "./brisa"
import { MULTIVERSO, PORTAIS_CFG, PORTAIS_FLASHBACK, brilhoPortal, registrarPortais } from "./multiverso"

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const FRAG = /* glsl */ `
uniform sampler2D uMapa; uniform float uA; uniform float uT; uniform vec3 uCor;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  // a imagem, um pouco sonhada (lavada de luz no meio, sumindo na borda)
  vec3 img = texture2D(uMapa, (vUv - 0.5) * vec2(0.9, 0.9) + 0.5).rgb;
  float dentro = smoothstep(0.86, 0.7, r);
  vec3 c = mix(img * 1.15, uCor, 0.12) * dentro;
  // a moldura: um anel de luz que respira
  float anel = exp(-pow((r - 0.9) * 22.0, 2.0)) * (0.8 + 0.2 * sin(uT * 1.7));
  c += uCor * anel * 1.8;
  gl_FragColor = vec4(c, uA * max(dentro, anel));
}
`
const CORES = ["#7ff3ff", "#ff7ce0", "#ffd36b", "#b38cff"]

export function Portais() {
  const camera = useThree((s) => s.camera)
  const malhas = useRef<(THREE.Mesh | null)[]>([])
  const t = useRef(0)
  const geo = useMemo(() => new THREE.PlaneGeometry(PORTAIS_CFG.largura, PORTAIS_CFG.altura), [])
  const camada = useMemo(() => { const l = new THREE.Layers(); l.set(SONHO); l.enable(0); return l }, [])
  // as imagens só carregam na primeira vez que o hyperlapse liga
  const mats = useMemo(() => PORTAIS_FLASHBACK.map((_, i) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false,
    uniforms: { uMapa: { value: null as THREE.Texture | null }, uA: { value: 0 }, uT: { value: 0 }, uCor: { value: new THREE.Color(CORES[i % CORES.length]) } },
  })), [])
  const carregou = useRef(false)
  useEffect(() => () => { geo.dispose(); for (const m of mats) { m.uniforms.uMapa.value?.dispose(); m.dispose() } }, [geo, mats])
  const alvos = useMemo(() => PORTAIS_FLASHBACK.map((p) => ({ id: p.id, malha: new THREE.Object3D(), a: 0 })), [])
  const f = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const cima = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    const ac = acendeu(BRISA.a)
    const dentro = BRISA.ativo && BRISA.alvo === 1 && ac > 0.6
    if (!dentro) t.current = 0
    else if (!MULTIVERSO.aberto) t.current += dt
    if (dentro && !carregou.current) {
      carregou.current = true
      const l = new THREE.TextureLoader()
      PORTAIS_FLASHBACK.forEach((p, i) => l.load(p.img, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; mats[i].uniforms.uMapa.value = tx }))
    }
    camera.getWorldDirection(f)
    dir.set(f.z, 0, -f.x).normalize() // a direita de quem olha
    cima.set(0, 1, 0)
    PORTAIS_FLASHBACK.forEach((p, i) => {
      const m = malhas.current[i]; if (!m) return
      const { a, prog } = dentro ? brilhoPortal(p, t.current) : { a: 0, prog: 0 }
      const vis = a > 0.01 && !!mats[i].uniforms.uMapa.value
      m.visible = vis
      alvos[i].a = vis ? a * ac : 0
      if (!vis) return
      const longe = PORTAIS_CFG.longe + (PORTAIS_CFG.perto - PORTAIS_CFG.longe) * prog
      m.position.copy(camera.position).addScaledVector(f, longe).addScaledVector(dir, p.lado * PORTAIS_CFG.afasta).addScaledVector(cima, p.alto)
      m.quaternion.copy(camera.quaternion)
      mats[i].uniforms.uA.value = a * ac
      mats[i].uniforms.uT.value = t.current
      m.updateMatrixWorld()
      alvos[i].malha = m
    })
    registrarPortais(camera, alvos)
  })
  return (
    <>
      {PORTAIS_FLASHBACK.map((p, i) => (
        <mesh key={p.id} ref={(m) => { malhas.current[i] = m }} geometry={geo} material={mats[i]} visible={false} frustumCulled={false} renderOrder={70} layers={camada} />
      ))}
    </>
  )
}
