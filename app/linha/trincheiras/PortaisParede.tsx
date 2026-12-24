"use client"
// Os portais do flashback (23/12; a lista dos pedaços e o toque em multiverso.ts).
// (23/12, o dono: "os portais no hyperlapse têm que estar em perspectiva nas
// paredes do túnel, como adesivos nas paredes que esticam e desesticam, e fica
// a cargo de você clicar pra entrar") agora são ADESIVOS na parede em pé do
// túnel: ovais com os pedaços do quarto do LU2CA (a TV, o mural, o caderno, os
// ingressos...), colados em pontos da volta (presos no mundo: passam pra trás
// junto com a pista), esticando ao longo da corrida com a velocidade e
// respirando (estica e desestica). (23/12) Só no hyperlapse pleno, e deslizam
// pela parede mais devagar que o túnel (PORTAL_PAREDE.lento). Piscam ao chegar, como a TV velha pegando
// sinal. Poucas vagas (PORTAL_VAGAS malhas), só no hyperlapse; as texturas só
// carregam na primeira vez.
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { BRISA, SONHO, acendeu } from "../brisa/brisa"
import { MULTIVERSO, PORTAIS_FLASHBACK, registrarPortais } from "../brisa/multiverso"
import { naVolta, type Pose } from "./corrida"
import { naFluxo } from "./fluxo"
import { HT } from "./HyperTunel"
import { CURVA, MEIA, TETO } from "./mapa"

export const PORTAL_PAREDE = {
  espaco: 230, // m da volta entre um lugar possível e outro
  chance: 0.55, // de ter um adesivo nesse lugar
  comp: 8, // m ao longo da parede (parado)
  alto: 7.5, // m de altura
  estica: 0.011, // por m/s: o quanto estica com a velocidade
  respira: 0.45, // quanto do esticão vai e volta
  perto: 12, longe: 330, // m à frente: entre isto aparece
  pisca: 0.5, // s piscando ao chegar
  // (23/12, o dono: "os portais só no hyperlapse pleno, e passando mais devagar")
  // eles deslizam na parede: passam a esta fração da velocidade (ficam mais tempo)
  lento: 0.22,
} as const
const VAGAS = 4

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
// a imagem dentro do oval, com o jeito da TV do quarto (linhas, chiado, a faixa
// que rola, as cores separando) na medida de uCrt; a moldura acesa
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
  vec2 u = vUv;
  float h = uT + uSem;
  float linha = floor(u.y * 110.0);
  float salto = step(0.97, az(vec2(linha * 0.37, floor(h * 12.0))));
  u.x += (az(vec2(linha, floor(h * 24.0))) - 0.5) * (0.003 + salto * 0.04) * uCrt;
  vec2 s = (u - 0.5) * uEsc + 0.5;
  float sep = 0.005 * uCrt;
  vec4 m = pega(s);
  vec3 img = vec3(pega(s + vec2(sep, 0.0)).r, m.g, pega(s - vec2(sep, 0.0)).b);
  img = mix(vec3(0.03, 0.015, 0.06), img, m.a);
  if (uPapel > 0.5) {
    float pauta = smoothstep(0.08, 0.0, abs(fract(s.y * 16.0) - 0.5) - 0.42);
    img = mix(img, vec3(0.32, 0.5, 0.85), pauta * 0.55 * step(0.1, s.y) * step(s.y, 0.92));
    img = mix(img, vec3(0.85, 0.25, 0.3), smoothstep(0.004, 0.0, abs(s.x - 0.17)) * 0.7);
  }
  float n = az(floor(vUv * vec2(160.0, 220.0)) + fract(h * 7.0) * 97.0);
  img = mix(img, vec3(n) * vec3(0.7, 0.9, 1.1), 0.02 + 0.12 * uCrt);
  img *= 1.0 - (0.05 + 0.12 * uCrt) * (0.5 - 0.5 * sin(u.y * 110.0 * 6.2831));
  img += vec3(0.05, 0.09, 0.13) * smoothstep(0.12, 0.0, abs(fract(u.y * 0.8 + h * 0.22) - 0.5)) * uCrt;
  float dentro = smoothstep(0.9, 0.7, r);
  vec3 cor = mix(img * 1.3, uCor, 0.06) * dentro;
  float anel = exp(-pow((r - 0.91) * 24.0, 2.0)) * (0.85 + 0.15 * sin(uT * 9.0 + uSem));
  float halo = exp(-pow((r - 0.91) * 7.0, 2.0)) * 0.35;
  cor += uCor * (anel * 2.0 + halo);
  gl_FragColor = vec4(cor, uA * max(dentro, anel + halo));
}
`
const CORES = ["#7ff3ff", "#ff7ce0", "#ffd36b", "#b38cff", "#7dff9a"]
const ASPECTO = PORTAL_PAREDE.comp / PORTAL_PAREDE.alto
const hash = (x: number) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

type Info = { tex: THREE.Texture; rect: THREE.Vector4; esc: THREE.Vector2 }

/** distancia: o metro da volta do piloto; velocidade: m/s */
export function PortaisParede({ distancia, velocidade, fluxo }: { distancia: () => number; velocidade: () => number; fluxo: () => boolean }) {
  const malhas = useRef<(THREE.Mesh | null)[]>([])
  const t = useRef(0)
  const dp = useRef<number | null>(null)
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  const camada = useMemo(() => { const l = new THREE.Layers(); l.set(SONHO); l.enable(0); return l }, [])
  const mats = useMemo(() => Array.from({ length: VAGAS }, () => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    uniforms: {
      uMapa: { value: null as THREE.Texture | null }, uA: { value: 0 }, uT: { value: 0 }, uCor: { value: new THREE.Color() },
      uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uEsc: { value: new THREE.Vector2(1, 1) }, uCrt: { value: 0 }, uPapel: { value: 0 }, uSem: { value: 0 },
    },
  })), [])
  const infos = useRef<(Info | null)[]>(PORTAIS_FLASHBACK.map(() => null))
  const carregou = useRef(false)
  useEffect(() => () => { geo.dispose(); for (const m of mats) m.dispose(); for (const i of infos.current) i?.tex.dispose() }, [geo, mats])
  const alvos = useMemo(() => Array.from({ length: VAGAS }, () => ({ id: "", malha: new THREE.Object3D(), a: 0 })), [])
  const P = useMemo<Pose>(() => ({ x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 }), [])
  const tmp = useMemo(() => ({ x: new THREE.Vector3(), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(), m: new THREE.Matrix4() }), [])

  useFrame(({ camera }, dt) => {
    const ac = acendeu(BRISA.a)
    // só no hyperlapse pleno (não na subida)
    const dentro = BRISA.ativo && BRISA.alvo === 1 && BRISA.a >= 0.999
    if (!MULTIVERSO.aberto) t.current += dt
    if (dentro && !carregou.current) {
      carregou.current = true
      const l = new THREE.TextureLoader()
      PORTAIS_FLASHBACK.forEach((p, i) => l.load(p.img, (tx) => {
        tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter
        const im = tx.image as { width: number; height: number }
        const [x, y, w, h] = p.rect ?? [0, 0, im.width, im.height]
        const ai = w / h
        infos.current[i] = {
          tex: tx,
          rect: new THREE.Vector4(x / im.width, 1 - (y + h) / im.height, w / im.width, h / im.height),
          esc: new THREE.Vector2(ai > ASPECTO ? ASPECTO / ai : 1, ai > ASPECTO ? 1 : ai / ASPECTO).multiplyScalar(0.92),
        }
      }))
    }
    const C = PORTAL_PAREDE
    let vaga = 0
    if (dentro) {
      const d = distancia(), v = velocidade()
      // o relógio dos adesivos: anda a uma fração da velocidade (deslizam devagar na parede)
      if (dp.current === null) dp.current = d
      if (!MULTIVERSO.aberto) dp.current += v * C.lento * dt
      const db = dp.current
      const k0 = Math.floor((db + C.perto) / C.espaco), k1 = Math.floor((db + C.longe) / C.espaco)
      for (let k = k0; k <= k1 && vaga < VAGAS; k++) {
        if (hash(k * 0.731) > C.chance) continue
        const dc = (k + 0.2 + hash(k * 1.913) * 0.6) * C.espaco
        const rel = dc - db
        if (rel < C.perto || rel > C.longe) continue
        const qual = Math.floor(hash(k * 2.371) * PORTAIS_FLASHBACK.length) % PORTAIS_FLASHBACK.length
        const info = infos.current[qual]; if (!info) continue
        const m = malhas.current[vaga]; if (!m) continue
        const pf = PORTAIS_FLASHBACK[qual], mat = mats[vaga]
        // presos na parede em pé, de um lado ou do outro, numa altura sorteada
        const lado = hash(k * 3.17) < 0.5 ? -1 : 1
        const yc = CURVA + (hash(k * 4.41) - 0.5) * 4 // (23/12, o tubo) perto do meio da parede, onde ela fica em pé
        if (fluxo()) naFluxo(d + rel, P); else naVolta(d + rel, 0, P)
        const w = Math.sqrt(Math.max(0, MEIA * MEIA - (Math.abs(yc - CURVA) + 2) ** 2)) - HT.folga - 0.08
        m.position.set(P.x + P.nx * lado * w, P.y + yc, P.z + P.nz * lado * w)
        tmp.z.set(-P.nx * lado, 0, -P.nz * lado) // olha pra dentro do túnel
        tmp.x.crossVectors(tmp.y, tmp.z)
        tmp.m.makeBasis(tmp.x, tmp.y, tmp.z); m.quaternion.setFromRotationMatrix(tmp.m)
        // o adesivo estica com a velocidade e respira (estica, desestica)
        const resp = 1 - C.respira + C.respira * (0.5 + 0.5 * Math.sin(t.current * 1.9 + k * 2.3))
        m.scale.set(C.comp * (1 + v * C.estica * resp), C.alto, 1)
        m.updateMatrixWorld()
        // aparece lá na frente piscando (como a TV pegando sinal)
        const chega = Math.min(1, (C.longe - rel) / (v * C.lento * C.pisca + 1))
        const on = chega >= 1 || hash(Math.floor(t.current * 24) + k) < chega * 1.1
        const a = (on ? 0.6 + 0.4 * chega : 0.05) * ac
        mat.uniforms.uMapa.value = info.tex; mat.uniforms.uRect.value.copy(info.rect); mat.uniforms.uEsc.value.copy(info.esc)
        mat.uniforms.uCrt.value = pf.crt ?? 0; mat.uniforms.uPapel.value = pf.papel ? 1 : 0; mat.uniforms.uSem.value = k * 7.31
        mat.uniforms.uCor.value.set(CORES[qual % CORES.length]); mat.uniforms.uA.value = a; mat.uniforms.uT.value = t.current
        m.visible = true
        alvos[vaga].id = pf.id; alvos[vaga].malha = m; alvos[vaga].a = chega * ac
        vaga++
      }
    }
    if (!dentro) dp.current = null
    for (let i = vaga; i < VAGAS; i++) { const m = malhas.current[i]; if (m) { m.visible = false; alvos[i].malha = m }; alvos[i].a = 0 }
    registrarPortais(camera, alvos)
  })
  return (
    <>
      {mats.map((mat, i) => (
        <mesh key={i} ref={(m) => { malhas.current[i] = m }} geometry={geo} material={mat} visible={false} frustumCulled={false} renderOrder={45} layers={camada} />
      ))}
    </>
  )
}
