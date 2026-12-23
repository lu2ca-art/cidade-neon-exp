"use client"
// O TÚNEL CÓSMICO do hyperlapse (21/12, o dono: "tem que ser como um túnel bem
// psicodélico, cósmico, muito tranquilo; já nem se percebe mais a velocidade, é
// como se parasse o tempo". Referência: Entergalactic).
// (23/12, o dono: "as cores mais luminosas e o fundo mais escuro, quase um
// reino quântico") agora é o REINO QUÂNTICO: o fundo quase preto e, nele, fios
// de luz (as linhas de nível de um ruído torcido, que parecem filamentos),
// espirais lentas, um véu fractal bem fraco e faíscas que piscam; mais uma
// nuvem de partículas brilhantes em volta (um desenho só).
// Como entra (brisa.ts): o mundo apaga na névoa preta, sai da câmera (camada
// SONHO) e o reino acende no escuro: nenhum pedaço do túnel corta a tela.
// O tubo é desenhado como fundo (primeiro, sem profundidade), então o piloto, a
// fita da rota e os portais ficam sempre por cima. Sem luz, sem sombra; anda
// num relógio próprio, lento, que não depende da velocidade.
import { useFrame, useThree } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { BRISA, BRISA_CFG, ESCURO, SONHO, acendeu, apagou, passoBrisa, soSonho, suave } from "./brisa"
import { Portais } from "./Portais"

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
float fbm(vec3 p) { return 0.5 * n3(p) + 0.28 * n3(p * 2.03 + 7.1) + 0.14 * n3(p * 4.01 + 1.7) + 0.08 * n3(p * 8.1 + 3.3); }
// a paleta luminosa (cosseno): ciano, magenta, ouro, violeta
vec3 luz(float t) { return 0.55 + 0.45 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67))); }
void main() {
  float z = vUv.y * 60.0 - uT;
  // a espiral: o ângulo torce devagar ao longo do tubo (redemoinho fractal)
  float ang = vUv.x * 6.2831853 + sin(z * 0.11 + uT * 0.07) * 1.3 + z * 0.045;
  vec3 q = vec3(cos(ang) * 1.5, sin(ang) * 1.5, z * 0.3);
  float w = fbm(q + vec3(0.0, 0.0, uT * 0.04));
  float f = fbm(q * 1.4 + w * 2.6 + vec3(sin(uT * 0.13), cos(uT * 0.11), 0.0));
  // os FILAMENTOS: as linhas de nível do ruído torcido, finas e brilhantes
  float l1 = abs(fract(f * 5.0 + uT * 0.02) - 0.5) * 2.0;
  float fio = pow(1.0 - l1, 22.0);
  float l2 = abs(fract(w * 11.0 - uT * 0.015) - 0.5) * 2.0;
  float fio2 = pow(1.0 - l2, 48.0) * 0.45;
  // o véu: um brilho fraco onde o ruído junta (a névoa do reino, bem escura)
  float veu = smoothstep(0.6, 0.9, f) * 0.12;
  float resp = 0.65 + 0.35 * sin(uT * 0.4 + f * 6.2831);
  vec3 cor = luz(f * 1.2 + vUv.y * 0.6 + uT * 0.01);
  vec3 cor2 = luz(w * 0.9 + 0.4 - uT * 0.008);
  vec3 c = vec3(0.004, 0.002, 0.016); // o fundo: quase preto
  c += cor * veu * resp;
  c += cor * fio * 1.6 * resp + cor2 * fio2 * 1.3;
  // as faíscas: pontinhos de luz que piscam devagar
  vec2 g = vec2(vUv.x * 120.0, z * 6.0), cel = floor(g), d = fract(g) - 0.5;
  float hs = h3(vec3(cel, 3.0));
  float est = step(0.975, hs) * smoothstep(0.25, 0.0, length(d)) * (0.5 + 0.5 * sin(uT * 1.1 + hs * 60.0));
  c += mix(vec3(0.7, 0.95, 1.0), luz(hs), 0.5) * est * 1.6;
  // as bocas do tubo (lá na frente e lá atrás) somem no escuro, sem borda
  float boca = smoothstep(0.2, 0.48, abs(vUv.y - 0.5));
  c *= 1.0 - boca;
  gl_FragColor = vec4(c, uA);
}
`
// as partículas: uma nuvem que embrulha a câmera (a posição dá a volta num
// cubo em volta dela), brilhando e respirando devagar
const N_PART = 700, CUBO = 90
const VERT_P = /* glsl */ `
uniform float uT; uniform vec3 uCam; uniform float uPx;
attribute float aSem;
varying float vSem; varying float vLonge;
void main() {
  vec3 p = position + vec3(sin(uT * 0.2 + aSem * 9.0), cos(uT * 0.17 + aSem * 7.0), sin(uT * 0.13 + aSem * 5.0)) * 2.0;
  p = uCam + mod(p - uCam + ${CUBO / 2}.0, ${CUBO}.0) - ${CUBO / 2}.0;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vSem = aSem; vLonge = -mv.z;
  gl_PointSize = uPx * (0.6 + aSem * 1.4) * (0.7 + 0.3 * sin(uT * 0.9 + aSem * 40.0)) / max(1.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`
const FRAG_P = /* glsl */ `
uniform float uA;
varying float vSem; varying float vLonge;
vec3 luz(float t) { return 0.55 + 0.45 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67))); }
void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, r);
  a = a * a * uA * smoothstep(${(CUBO / 2).toFixed(1)}, ${(CUBO / 4).toFixed(1)}, vLonge) * smoothstep(0.5, 3.0, vLonge);
  gl_FragColor = vec4(mix(vec3(1.0), luz(vSem), 0.55) * a * 1.4, 1.0);
}
`

/**
 * apagaMundo (os túneis): o mundo apaga e sai da câmera, o tubo vira o fundo.
 * Sem ele (a Kombi lá em cima, com a cabine por dentro): o tubo envolve o
 * veículo como antes (transparente, com profundidade), só o desenho é o novo.
 */
export function TunelCosmico({ apagaMundo = false }: { apagaMundo?: boolean } = {}) {
  const { camera, scene, gl } = useThree()
  const malha = useRef<THREE.Mesh>(null)
  const pontos = useRef<THREE.Points>(null)
  const t = useRef(0)
  // a névoa e o fundo de antes (pra apagar o mundo e voltar igualzinho)
  const base = useRef<{ fog: THREE.Fog | null; cor: THREE.Color; near: number; far: number; bg: THREE.Color | null } | null>(null)
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true)
    g.rotateX(Math.PI / 2) // o eixo do tubo ao longo de z
    return g
  }, [])
  // o tubo é o FUNDO: vai na lista opaca, primeiro (renderOrder bem baixo), sem
  // profundidade; a mistura é a de transparência (CustomBlending vale fora da lista transparente)
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    ...(apagaMundo
      ? { transparent: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }
      : { transparent: true }),
    uniforms: { uT: { value: 0 }, uA: { value: 0 } },
  }), [apagaMundo])
  const geoP = useMemo(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(N_PART * 3), sem = new Float32Array(N_PART)
    let r = 12345
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < N_PART; i++) { pos[i * 3] = (rnd() - 0.5) * CUBO; pos[i * 3 + 1] = (rnd() - 0.5) * CUBO; pos[i * 3 + 2] = (rnd() - 0.5) * CUBO; sem[i] = rnd() }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSem", new THREE.BufferAttribute(sem, 1))
    return g
  }, [])
  const matP = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT_P, fragmentShader: FRAG_P, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPx: { value: 300 } },
  }), [])
  const f = useMemo(() => new THREE.Vector3(), [])
  const escuro = useMemo(() => new THREE.Color(ESCURO), [])

  useFrame((_, dt) => {
    const a = passoBrisa(Math.min(dt, 0.1))
    const ativo = a > 0.002 && BRISA.ativo
    if (!apagaMundo) {
      const m = malha.current, p = pontos.current
      if (!m || !p) return
      m.visible = ativo; p.visible = ativo
      if (!ativo) return
      t.current += dt * BRISA_CFG.ritmo * (1 - 0.5 * a)
      mat.uniforms.uT.value = t.current; mat.uniforms.uA.value = suave(a)
      camera.getWorldDirection(f)
      m.position.set(BRISA.x, BRISA.y + 0.08 + BRISA_CFG.raioAlto, BRISA.z)
      m.rotation.set(0, Math.atan2(f.x, f.z), 0)
      m.scale.set(BRISA_CFG.raioLado, BRISA_CFG.raioAlto, BRISA_CFG.comprimento)
      matP.uniforms.uT.value = t.current; matP.uniforms.uA.value = suave(a)
      matP.uniforms.uCam.value.copy(camera.position); matP.uniforms.uPx.value = 0.28 * gl.domElement.height
      return
    }
    // 1ª metade: o mundo apaga (a névoa fecha e escurece até o preto)
    const fog = scene.fog instanceof THREE.Fog ? scene.fog : null
    if (!ativo) {
      if (base.current) {
        const b = base.current
        if (b.fog && scene.fog === b.fog) { b.fog.color.copy(b.cor); b.fog.near = b.near; b.fog.far = b.far }
        if (scene.background instanceof THREE.Color && b.bg) scene.background.copy(b.bg)
        base.current = null
        camera.layers.enable(0)
      }
    } else {
      if (!base.current || base.current.fog !== fog) base.current = { fog, cor: fog ? fog.color.clone() : new THREE.Color(), near: fog?.near ?? 0, far: fog?.far ?? 0, bg: scene.background instanceof THREE.Color ? scene.background.clone() : null }
      const b = base.current, e = apagou(a)
      // (o mundo já saiu na 2ª metade: a névoa volta a ficar longe, senão o piloto ficaria preto)
      const fe = soSonho(a) ? 0 : e
      if (fog) { fog.color.copy(b.cor).lerp(escuro, e); fog.near = b.near * (1 - fe); fog.far = b.far + (3 - b.far) * fe }
      if (scene.background instanceof THREE.Color && b.bg) scene.background.copy(b.bg).lerp(escuro, e)
      // no meio, o mundo sai da câmera: só a camada do sonho fica
      camera.layers.enable(SONHO)
      if (soSonho(a)) camera.layers.disable(0); else camera.layers.enable(0)
    }
    const m = malha.current, p = pontos.current
    if (!m || !p) return
    const ac = acendeu(a)
    m.visible = ativo && ac > 0.001
    p.visible = m.visible
    if (!m.visible) return
    // o relógio do sonho: devagar, e ainda mais devagar quando já está dentro
    t.current += dt * BRISA_CFG.ritmo * (1 - 0.5 * a)
    mat.uniforms.uT.value = t.current
    mat.uniforms.uA.value = ac
    // o tubo embrulha a câmera, na direção em que ela olha
    camera.getWorldDirection(f)
    m.position.copy(camera.position)
    m.rotation.set(0, Math.atan2(f.x, f.z), 0)
    m.scale.set(BRISA_CFG.raioLado * 2.2, BRISA_CFG.raioAlto * 2.6, BRISA_CFG.comprimento)
    matP.uniforms.uT.value = t.current
    matP.uniforms.uA.value = ac
    matP.uniforms.uCam.value.copy(camera.position)
    matP.uniforms.uPx.value = 0.28 * gl.domElement.height
  })
  const camadaSonho = useMemo(() => { const l = new THREE.Layers(); l.set(SONHO); return l }, [])
  return (
    <>
      <mesh ref={malha} geometry={geo} material={mat} renderOrder={apagaMundo ? -1000 : 50} frustumCulled={false} visible={false} layers={camadaSonho} />
      <points ref={pontos} geometry={geoP} material={matP} renderOrder={60} frustumCulled={false} visible={false} layers={camadaSonho} />
      {apagaMundo && <Portais />}
    </>
  )
}
