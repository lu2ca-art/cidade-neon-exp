"use client"
// Os portais do flashback (23/12; a lógica, a lista e a agenda em multiverso.ts):
// pedaços do quarto do LU2CA (a TV, o mural, o caderno, os ingressos, os
// livros, o tablet, os pôsteres, a guitarra) em molduras ovais que piscam no
// reino quântico e somem, como a TV velha do quarto pegando sinal. Um desenho
// por pedaço, só no hyperlapse, na camada do sonho; a textura só carrega na
// primeira vez que o hyperlapse liga. O toque passa por tocarPortal (o painel
// de toque dos túneis fica por cima do canvas).
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { BRISA, SONHO, acendeu } from "./brisa"
import { MULTIVERSO, PORTAIS_CFG, PORTAIS_FLASHBACK, brilhoPortal, registrarPortais } from "./multiverso"

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
// a imagem dentro do oval, com o jeito da TV do quarto (curvatura, linhas,
// chiado, a faixa que rola, as cores separando) na medida de uCrt
const FRAG = /* glsl */ `
uniform sampler2D uMapa; uniform float uA; uniform float uT; uniform vec3 uCor;
uniform vec4 uRect; uniform vec2 uEsc; uniform float uCrt; uniform float uPapel; uniform float uSem;
varying vec2 vUv;
float az(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec4 pega(vec2 u) { return texture2D(uMapa, uRect.xy + clamp(u, 0.0, 1.0) * uRect.zw); }
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  vec2 c = vUv - 0.5;
  vec2 u = 0.5 + c * (1.0 + 0.35 * uCrt * dot(c, c));
  float h = uT + uSem;
  float linha = floor(u.y * 110.0);
  float salto = step(0.97, az(vec2(linha * 0.37, floor(h * 12.0))));
  u.x += (az(vec2(linha, floor(h * 24.0))) - 0.5) * (0.003 + salto * 0.04) * uCrt;
  vec2 s = (u - 0.5) * uEsc + 0.5;
  float sep = 0.005 * uCrt;
  vec4 m = pega(s);
  vec3 img = vec3(pega(s + vec2(sep, 0.0)).r, m.g, pega(s - vec2(sep, 0.0)).b);
  img = mix(vec3(0.03, 0.015, 0.06), img, m.a);
  // o caderno: pauta azul e margem vermelha
  if (uPapel > 0.5) {
    float pauta = smoothstep(0.08, 0.0, abs(fract(s.y * 16.0) - 0.5) - 0.42);
    img = mix(img, vec3(0.32, 0.5, 0.85), pauta * 0.55 * step(0.1, s.y) * step(s.y, 0.92));
    img = mix(img, vec3(0.85, 0.25, 0.3), smoothstep(0.004, 0.0, abs(s.x - 0.17)) * 0.7);
  }
  float n = az(floor(vUv * vec2(160.0, 220.0)) + fract(h * 7.0) * 97.0);
  img = mix(img, vec3(n) * vec3(0.7, 0.9, 1.1), 0.05 + 0.2 * uCrt);
  img *= 1.0 - (0.08 + 0.14 * uCrt) * (0.5 - 0.5 * sin(u.y * 110.0 * 6.2831));
  img += vec3(0.05, 0.09, 0.13) * smoothstep(0.12, 0.0, abs(fract(u.y * 0.8 + h * 0.22) - 0.5)) * (0.3 + uCrt);
  float dentro = smoothstep(0.9, 0.7, r);
  vec3 cor = mix(img * 1.2, uCor, 0.1) * dentro;
  // a moldura: um anel de luz que treme com o brilho, mais um halo fraco
  float anel = exp(-pow((r - 0.91) * 24.0, 2.0)) * (0.85 + 0.15 * sin(uT * 9.0 + uSem));
  float halo = exp(-pow((r - 0.91) * 7.0, 2.0)) * 0.35;
  cor += uCor * (anel * 2.0 + halo);
  gl_FragColor = vec4(cor, uA * max(dentro, anel + halo));
}
`
const CORES = ["#7ff3ff", "#ff7ce0", "#ffd36b", "#b38cff", "#7dff9a"]
const ASPECTO = PORTAIS_CFG.largura / PORTAIS_CFG.altura

export function Portais() {
  const camera = useThree((s) => s.camera)
  const malhas = useRef<(THREE.Mesh | null)[]>([])
  const t = useRef(0)
  const geo = useMemo(() => new THREE.PlaneGeometry(PORTAIS_CFG.largura, PORTAIS_CFG.altura), [])
  const camada = useMemo(() => { const l = new THREE.Layers(); l.set(SONHO); l.enable(0); return l }, [])
  const mats = useMemo(() => PORTAIS_FLASHBACK.map((p, i) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uMapa: { value: null as THREE.Texture | null }, uA: { value: 0 }, uT: { value: 0 }, uCor: { value: new THREE.Color(CORES[i % CORES.length]) },
      uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uEsc: { value: new THREE.Vector2(1, 1) }, uCrt: { value: p.crt ?? 0 }, uPapel: { value: p.papel ? 1 : 0 }, uSem: { value: i * 7.31 },
    },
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
      PORTAIS_FLASHBACK.forEach((p, i) => l.load(p.img, (tx) => {
        tx.colorSpace = THREE.SRGBColorSpace
        tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter
        const im = tx.image as { width: number; height: number }
        // o recorte (px, de cima pra baixo) vira uv (de baixo pra cima)
        const [x, y, w, h] = p.rect ?? [0, 0, im.width, im.height]
        mats[i].uniforms.uRect.value.set(x / im.width, 1 - (y + h) / im.height, w / im.width, h / im.height)
        // cobre o oval sem esticar
        const ai = w / h
        mats[i].uniforms.uEsc.value.set(ai > ASPECTO ? ASPECTO / ai : 1, ai > ASPECTO ? 1 : ai / ASPECTO).multiplyScalar(0.92)
        mats[i].uniforms.uMapa.value = tx
      }))
    }
    camera.getWorldDirection(f)
    dir.set(-f.z, 0, f.x).normalize() // a direita de quem olha
    cima.set(0, 1, 0)
    PORTAIS_FLASHBACK.forEach((_, i) => {
      const m = malhas.current[i]; if (!m) return
      const { a, env, prog, ap } = dentro ? brilhoPortal(i, t.current) : { a: 0, env: 0, prog: 0, ap: null }
      const vis = !!ap && env > 0.001 && !!mats[i].uniforms.uMapa.value
      m.visible = vis
      alvos[i].a = vis ? env * ac : 0
      if (!vis || !ap) return
      const longe = PORTAIS_CFG.longe + (PORTAIS_CFG.perto - PORTAIS_CFG.longe) * prog
      m.position.copy(camera.position).addScaledVector(f, longe).addScaledVector(dir, ap.lado * ap.afasta).addScaledVector(cima, ap.alto)
      m.quaternion.copy(camera.quaternion)
      m.scale.setScalar(ap.escala)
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
