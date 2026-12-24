"use client"
// O HYPERLAPSE DENTRO DO TÚNEL (23/12, o dono: "o fundo do hyperlapse tem que
// vir pra trás junto com a pista, e tem que parecer que a gente continua DENTRO
// do túnel, não num portal imaginário. A gente vai tão rápido que as raízes de
// neon fazem a gente correr em hyperlapse e elas mesmas formam esse efeito
// luminoso"). Substitui o reino quântico (brisa/TunelCosmico) nos túneis:
// - o túnel de verdade continua na tela, só escurece (a névoa fecha um pouco e
//   vai pro quase preto; nada sai da câmera);
// - uma CASCA de luz rente às paredes e ao vidro do teto, montada ao longo da
//   volta (como a fita da rota), presa no MUNDO (cada vértice tem o seu metro da
//   volta): as raízes, os neons das bordas e as lâmpadas da parede viram riscos
//   de luz esticados pra trás pela velocidade (o rastro cresce com ela), então
//   tudo passa pra trás exatamente junto com a pista.
// - (23/12, o dono: "quero ver mandalas nas paredes vindo pra trás") mandalas
//   de luz pintadas na parede em pé (no mesmo desenho da casca, sem textura),
//   presas no mundo e esticadas pela velocidade.
// Um desenho só (uma malha de HT.n × perfil refeita na CPU a cada quadro, ~2.500
// vértices, sem luz nova). A brisa (BRISA.a) passa aqui: 0 = o túnel normal.
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { BRISA, ESCURO, SONHO, apagou, passoBrisa, suave } from "../brisa/brisa"
import { L_VOLTA, naVolta, type Pose } from "./corrida"
import { naFluxo } from "./fluxo"
import { CURVA } from "./mapa"
import { LAMPADA_Y } from "./geo"
import { HALFPIPE } from "./halfpipe"

export const HT = {
  n: 96, // trechos ao longo da volta
  atras: 30, // m atrás do piloto
  frente: 370, // m à frente (a câmera vê até ~400)
  folga: 0.45, // m pra dentro da parede/vidro (a casca não briga com o concreto)
  nevoaPerto: 6, nevoaLonge: 230, // a névoa do túnel no hyperlapse (o túnel aparece escuro)
  escurece: 0.82, // o quanto a cor da névoa/fundo vai pro preto
  mandalaCada: 64, // m da volta entre uma mandala possível e a próxima
  mandalaRaio: 6.2, // m (a parede em pé tem 15 m de altura)
  // (23/12, o dono: "o efeito do hyperlapse tem que ser bem mais forte") os ganhos
  rastro: 2.2, // × o comprimento dos riscos (o puxão pra trás)
  densidade: 1.6, // × quantas faixas de raiz/cristal acendem
  cristais: 0.28, // (23/12, o dono: "menos cristais") a fração das trilhas de cristal do leito (era ~0,95)
  brilhoCristal: 1.9, // e cada risco de cristal, mais aceso
  brilho: 1.9, // × o brilho de tudo
  mandalaEstica: 0.009, // o quanto as mandalas esticam por m/s
} as const

// o perfil do túnel (de uma borda do leito, pela parede curva, a parede em pé e
// o vidro, até a outra): pontos (lado, altura) e S = metros ao longo do perfil,
// 0 no meio do teto (negativo à esquerda)
// (23/12, o half-pipe) a parede em pé vira o vidro por uma curva de cima (HALFPIPE.raioTeto)
// (23/12, o dono: "o túnel tem que ser cilíndrico") o perfil é o círculo do tubo:
// da borda esquerda da faixa do chão, subindo pela esquerda, por cima, descendo pela
// direita até a borda direita da faixa (o fim do "tubo" do shader) e, rente ao chão,
// a faixa do chão de volta (os cristais e as plantas nas bordas)
const MARCA = { quina: 0, curva: 0 } // os índices: o começo do vidro (à direita) e o meio da parede (à direita)
const AB = HALFPIPE.leitoAng
const PERFIL: { l: number; y: number; s: number }[] = (() => {
  const R = CURVA - HT.folga, pts: { l: number; y: number }[] = []
  const em = (a: number, r = R) => pts.push({ l: r * Math.sin(a), y: CURVA - r * Math.cos(a) })
  const nLado = 24
  for (let i = 0; i <= nLado; i++) em(-AB - (Math.PI - AB) * (i / nLado)) // a esquerda, do chão até o alto
  let melhorQ = 9, melhorC = 9
  for (let i = 1; i <= nLado; i++) {
    const a = Math.PI - (Math.PI - AB) * (i / nLado); em(a)
    if (Math.abs(a - (2 * Math.PI) / 3) < melhorQ) { melhorQ = Math.abs(a - (2 * Math.PI) / 3); MARCA.quina = pts.length - 1 }
    if (Math.abs(a - Math.PI / 2) < melhorC) { melhorC = Math.abs(a - Math.PI / 2); MARCA.curva = pts.length - 1 }
  }
  const nTubo = pts.length
  for (let i = 1; i <= 12; i++) em(AB - 2 * AB * (i / 12), CURVA - 0.06)
  let acc = 0
  const r = pts.map((p, i) => { if (i) acc += Math.hypot(p.l - pts[i - 1].l, p.y - pts[i - 1].y); return { ...p, s: acc } })
  const meio = r[nTubo - 1].s / 2
  return r.map((p) => ({ ...p, s: p.s - meio }))
})()
const S_FIM = PERFIL[PERFIL.length - 1].s // a borda esquerda, pela faixa do chão
const S_MAX = PERFIL[PERFIL.length - 13].s // a borda direita da faixa do chão (o fim do tubo)
const S_QUINA = PERFIL[MARCA.quina].s // onde o vidro começa
const S_CURVA = PERFIL[MARCA.curva].s // o meio da parede (a linha neon)
const S_LAMPADA = S_CURVA - (CURVA - HT.folga) * Math.asin(Math.min(1, (LAMPADA_Y - CURVA) / CURVA)) // as lâmpadas (geo.ts: LAMPADA_Y)

const VERT = /* glsl */ `
attribute vec3 aHT; // x: metro da volta (preso no mundo), y: S no perfil, z: metro em relação ao piloto
varying vec3 vHT;
void main() { vHT = aHT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const FRAG = /* glsl */ `
uniform float uA; uniform float uT; uniform float uV;
varying vec3 vHT;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 pal(float t) { return 0.55 + 0.45 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67))); }
// um risco de luz: a cabeça (o ponto de verdade) atrás, o rastro pra frente
// (de onde ele veio), do tamanho que a velocidade pede
float risco(float D, float off, float P, float Ls) {
  float u = mod(D + off, P);
  return pow(max(0.0, 1.0 - u / Ls), 1.6);
}
void main() {
  float D = vHT.x, S = vHT.y, rel = vHT.z, aS = abs(S);
  float Ls = (2.5 + min(uV, 900.0) * 0.075) * RASTRO; // m: o rastro (× HT.rastro: a 300 m/s, ~55 m)
  float vel = clamp(uV / 500.0, 0.25, 1.6);
  vec3 c = vec3(0.0);
  // AS RAÍZES: faixas finas ao longo da volta, mais no vidro do teto (de onde
  // elas pendem), cada uma riscando pra trás
  float teto = smoothstep(S_CURVA, S_QUINA * 0.4, aS);
  float larg = 0.9, faixa = floor(S / larg), fs = fract(S / larg) - 0.5;
  float hf = h(vec2(faixa, 7.0));
  float chao = step(S_MAX + 0.01, S);
  if (chao < 0.5 && hf < mix(0.12, 0.6, teto) * DENS) {
    float P = 22.0 + Ls * 1.7 + hf * 30.0, off = h(vec2(faixa, 3.0)) * P;
    float cel = floor((D + off) / P);
    float liga = step(h(vec2(faixa, cel)), 0.75);
    float w = exp(-fs * fs * 70.0);
    vec3 cor = h(vec2(faixa, cel + 0.5)) < 0.55 ? vec3(0.42, 0.95, 0.82) : pal(hf * 3.0 + cel * 0.17);
    c += cor * risco(D, off, P, Ls) * w * liga * (0.55 + teto * 0.9);
  }
  // (23/12) OS CRISTAIS DO LEITO: grãos furta-cor em trilhas finas, cada um um
  // risco que corre pra trás (acendem tanto quanto as raízes)
  if (chao > 0.5) {
    float lat = S - S_MAX, lg = 0.3, fl = floor(lat / lg), fx = fract(lat / lg) - 0.5;
    float hc = h(vec2(fl, 13.0));
    if (hc < CRIST_Q) {
      float P = 7.0 + Ls * 0.8 + hc * 14.0, off = h(vec2(fl, 17.0)) * P;
      float cel = floor((D + off) / P);
      float liga = step(h(vec2(fl, cel + 2.0)), 0.8);
      float w = exp(-fx * fx * 90.0);
      c += pal(hc * 5.0 + cel * 0.21 + uT * 0.05) * risco(D, off, P, Ls * 0.8) * w * liga * CRIST_B;
    }
  }
  // (23/12) AS PLANTAS DAS BORDAS: um facho contínuo de cada lado do leito
  float planta = exp(-pow((aS - S_MAX) * 1.6, 2.0)) + exp(-pow((S - S_FIM) * 1.6, 2.0));
  c += mix(vec3(0.3, 1.0, 0.75), vec3(0.3, 0.85, 1.0), 0.5 + 0.5 * sin(D * 0.04 - uT * 2.0)) * planta * (1.1 + 0.3 * sin(D * 0.3 - uT * 6.0));
  // OS NEONS DAS BORDAS: a linha onde a parede fica em pé e a quina do vidro,
  // em traços que correm pra trás (esticam com a velocidade)
  float traco = smoothstep(0.0, 0.25, fract(D / (6.0 + Ls * 0.6))) * 0.7 + 0.3;
  float linha = exp(-pow((aS - S_CURVA) * 3.0, 2.0)) + 0.6 * exp(-pow((aS - S_QUINA) * 3.0, 2.0));
  c += mix(vec3(1.0, 0.2, 0.7), vec3(0.2, 0.9, 1.0), step(0.0, S)) * linha * traco * 0.8;
  // AS LÂMPADAS da parede em pé (a cada 16 m, alternando os lados): riscos quentes
  float lado = step(0.0, S);
  float lamp = exp(-pow((aS - S_LAMPADA) * 2.2, 2.0)) * risco(D + lado * 8.0, 0.0, 16.0, max(2.4, Ls * 0.5));
  c += vec3(1.0, 0.8, 0.54) * lamp * 1.4;
  // AS MANDALAS pintadas na parede em pé (a cada MAND_P m, alternando os
  // lados, algumas faltam): presas no mundo, vêm pra trás e esticam ao longo
  // da volta com a velocidade; giram devagar; algumas variantes (pétalas, anéis, raios)
  {
    float P = MAND_P, cel = floor(D / P), hm = h(vec2(cel, 11.0));
    float ladoM = h(vec2(cel, 5.0)) < 0.5 ? -1.0 : 1.0;
    if (hm < 0.75 && S * ladoM > 0.0) {
      float st = 1.0 + min(uV, 900.0) * MEST;
      float R = MAND_R * (0.8 + 0.3 * h(vec2(cel, 2.0)));
      vec2 q = vec2((D - (cel + 0.5) * P) / st, aS - MAND_S) / R;
      float r = length(q);
      if (r < 1.1) {
        float gira = (h(vec2(cel, 9.0)) - 0.5) * uT * 0.6;
        float th = atan(q.y, q.x) + gira;
        float n = 6.0 + 2.0 * floor(h(vec2(cel, 4.0)) * 4.0); // 6, 8, 10 ou 12 pétalas
        float pet = abs(cos(th * n * 0.5));
        float var = h(vec2(cel, 8.0));
        float aneis = exp(-pow((r - 0.32) * 28.0, 2.0)) + exp(-pow((r - 0.98) * 26.0, 2.0)) + step(0.5, var) * exp(-pow((r - 0.66) * 30.0, 2.0));
        float petala = smoothstep(0.045, 0.0, abs(r - (0.4 + 0.5 * pow(pet, 1.0 + var * 3.0))));
        float raio = smoothstep(0.06, 0.0, abs(fract(th * n / 6.2831853) - 0.5) - 0.44) * step(r, 0.32) * step(0.08, r);
        float pontos = smoothstep(0.05, 0.0, length(vec2(fract(th * n / 6.2831853) - 0.5, (r - 0.82) * 3.0))) ;
        float centro = exp(-r * r * 60.0);
        float mm = (aneis * 0.8 + petala + raio * 0.6 + pontos * 0.9 + centro) * smoothstep(1.1, 1.0, r);
        vec3 cm = pal(hm * 4.0 + r * 0.55 + uT * 0.02);
        c += cm * mm * (0.9 + 0.3 * sin(uT * 2.0 + cel));
      }
    }
  }
  // longe some no escuro; perto do piloto e atrás, também
  float fade = smoothstep(-25.0, 5.0, rel) * smoothstep(${HT.frente.toFixed(1)}, 140.0, rel);
  gl_FragColor = vec4(c * uA * fade * vel * BRILHO, 1.0);
}
`
  .replace(/RASTRO/g, HT.rastro.toFixed(2)).replace(/DENS/g, HT.densidade.toFixed(2)).replace(/BRILHO/g, HT.brilho.toFixed(2)).replace(/MEST/g, HT.mandalaEstica.toFixed(4))
  .replace(/MAND_P/g, HT.mandalaCada.toFixed(1)).replace(/MAND_R/g, HT.mandalaRaio.toFixed(2)).replace(/MAND_S/g, ((S_QUINA + S_CURVA) / 2).toFixed(3))
  .replace(/CRIST_Q/g, HT.cristais.toFixed(3)).replace(/CRIST_B/g, HT.brilhoCristal.toFixed(2)).replace(/S_MAX/g, S_MAX.toFixed(3)).replace(/S_FIM/g, S_FIM.toFixed(3)).replace(/S_CURVA/g, S_CURVA.toFixed(3)).replace(/S_QUINA/g, S_QUINA.toFixed(3)).replace(/S_LAMPADA/g, S_LAMPADA.toFixed(3))

/** distancia: o metro da volta do piloto; velocidade: m/s */
export function HyperTunel({ distancia, velocidade, fluxo }: { distancia: () => number; velocidade: () => number; fluxo: () => boolean }) {
  const { camera, scene } = useThree()
  const malha = useRef<THREE.Mesh>(null)
  const t = useRef(0)
  const M = PERFIL.length
  const { geo, pos, ht } = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = HT.n + 1
    const pos = new Float32Array(n * M * 3), ht = new Float32Array(n * M * 3), idx: number[] = []
    for (let i = 0; i < HT.n; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; idx.push(a, b, a + 1, a + 1, b, b + 1) }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute("aHT", new THREE.BufferAttribute(ht, 3).setUsage(THREE.DynamicDrawUsage))
    g.setIndex(idx)
    return { geo: g, pos, ht }
  }, [M])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uA: { value: 0 }, uT: { value: 0 }, uV: { value: 0 } },
  }), [])
  useEffect(() => () => { geo.dispose(); mat.dispose() }, [geo, mat])
  const P = useMemo<Pose>(() => ({ x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 }), [])
  // a névoa e o fundo de antes (o hyperlapse escurece e volta igualzinho)
  const base = useRef<{ fog: THREE.Fog; cor: THREE.Color; near: number; far: number; bg: THREE.Color | null } | null>(null)
  const escuro = useMemo(() => new THREE.Color(ESCURO), [])

  useFrame((_, dt) => {
    const a = passoBrisa(Math.min(dt, 0.1))
    const ativo = BRISA.ativo && a > 0.002
    camera.layers.enable(SONHO) // a fita da rota e os portais moram nessa camada; o mundo (0) fica
    const fog = scene.fog instanceof THREE.Fog ? scene.fog : null
    if (!ativo || !fog) {
      if (base.current) {
        const b = base.current
        b.fog.color.copy(b.cor); b.fog.near = b.near; b.fog.far = b.far
        if (scene.background instanceof THREE.Color && b.bg) scene.background.copy(b.bg)
        base.current = null
      }
    } else {
      if (!base.current || base.current.fog !== fog) base.current = { fog, cor: fog.color.clone(), near: fog.near, far: fog.far, bg: scene.background instanceof THREE.Color ? scene.background.clone() : null }
      const b = base.current, e = apagou(a)
      fog.color.copy(b.cor).lerp(escuro, e * HT.escurece)
      fog.near = b.near + (HT.nevoaPerto - b.near) * e; fog.far = b.far + (HT.nevoaLonge - b.far) * e
      if (scene.background instanceof THREE.Color && b.bg) scene.background.copy(b.bg).lerp(escuro, e * HT.escurece)
    }
    const m = malha.current; if (!m) return
    m.visible = ativo
    if (!ativo) return
    t.current += dt
    const v = velocidade()
    mat.uniforms.uA.value = suave(a); mat.uniforms.uT.value = t.current; mat.uniforms.uV.value = v
    // os vértices presos no mundo: o metro de cada fileira é múltiplo do passo
    // (23/12) rápido demais o piloto desenhado fica até um passo atrás da física: a casca começa mais atrás
    const atras = HT.atras + Math.min(300, v * 0.06)
    const d = distancia(), passo = (HT.frente + atras) / HT.n
    const d0 = Math.floor((d - atras) / passo) * passo
    const fl = fluxo() // (24/12) no hyperlapse a casca é o túnel do fluxo (fluxo.ts)
    for (let i = 0; i <= HT.n; i++) {
      const di = d0 + i * passo
      if (fl) naFluxo(di, P); else naVolta(di, 0, P)
      const dm = ((di % L_VOLTA) + L_VOLTA) % L_VOLTA
      for (let j = 0; j < M; j++) {
        const q = PERFIL[j], k = (i * M + j) * 3
        pos[k] = P.x + P.nx * q.l; pos[k + 1] = P.y + q.y; pos[k + 2] = P.z + P.nz * q.l
        ht[k] = dm; ht[k + 1] = q.s; ht[k + 2] = di - d
      }
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.aHT.needsUpdate = true
  })
  const camada = useMemo(() => { const l = new THREE.Layers(); l.set(SONHO); l.enable(0); return l }, [])
  return <mesh ref={malha} geometry={geo} material={mat} frustumCulled={false} visible={false} renderOrder={40} layers={camada} />
}

export const HT_PERFIL = { S_MAX, S_QUINA, S_CURVA, S_LAMPADA }
