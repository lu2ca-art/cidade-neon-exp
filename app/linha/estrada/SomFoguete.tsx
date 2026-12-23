"use client"

// O PAREDÃO DE SOM (24/12, o dono: "ao invés de campos magnéticos embaixo do carro,
// vamos colocar um sistema de som absurdo embaixo que vai fazer o carro levitar
// infinitamente. ondas sonoras ... não pode ser um levitar leve, tem que ser uma
// foguetada"). Substitui o impulso eletromagnético (os anéis azuis).
//
// Nada alocado por quadro:
//   1. o PAREDÃO (ParedaoKombi; 24/12, o dono: "grudadas no porta malas, parecendo
//      caixas de som mesmo de sound system"): uma pilha 3×2 de caixas de madeira
//      preta na traseira, cada uma com woofer + tweeter, presa num suporte. Vai
//      dentro do grupo da Kombi (gira com o rumo e o bico). Os cones bombeiam no grave.
//   2. as ONDAS: anéis grossos que saem da boca do paredão pra trás e pra baixo, no
//      ritmo do grave, batem no chão e espalham (a onda de chão). Mais o anel do
//      ESTRONDO (a barreira do som, SOM.boom), de pé, virado pra frente do voo.
//   3. o CONE de pressão: um cone aberto, aditivo, das caixas pro chão.
// O Corrida.tsx escreve em SOM a cada quadro (o mesmo jeito do BRISA); aqui só desenha.

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"

export const SOM_CFG = {
  // (24/12, o dono: "as caixas de som tem que estar grudadas no porta malas, parecendo
  // caixas de som mesmo de sound system") o paredão sai de baixo do chassi e vira uma
  // pilha de caixas na traseira da Kombi (a Kombi: 4,5 m, o centro na origem, a frente
  // pro −Z; a traseira em z = +2,25, o chão em y = 0; KombiHerbal.tsx)
  colunas: 3,
  linhas: 2,
  caixaL: 0.56, // m: largura de uma caixa (3 × 0,56 ≈ a largura da Kombi)
  caixaA: 0.5, // m: altura
  caixaP: 0.42, // m: fundo (a caixa sai da traseira)
  folga: 0.02, // m: entre as caixas
  yBase: 0.62, // m: a base da pilha (logo acima do para-choque, na tampa do motor/porta-malas)
  zTraseira: 2.2, // m: onde a caixa encosta na Kombi
  inclina: 0.22, // rad (~13°): a pilha olha pra trás e um pouco pra baixo
  woofer: 0.36, // × caixaL: o raio do cone grande
  tweeter: 0.09, // × caixaL: o raio do agudo (no canto de cima)
  corCaixa: "#141016", // madeira preta (o compensado pintado)
  corTela: "#2a2530", // a borracha em volta do cone
  corCone: "#ff2bd6",
  bombeia: 0.07, // m: o quanto o cone empurra pra fora no grave
  // as ondas (saem das caixas, pra trás e pra baixo, batem no chão e espalham)
  ondas: 10,
  corOnda: "#ff4fe0",
  raio: 1.1, // m: a onda na boca das caixas
  abre: 3, // quanto ela abre até o chão (× o raio)
  desceMax: 40, // m: o caminho máximo até o chão (mais alto que isso não chega)
  recua: 0.35, // da altura: o quanto o ponto do chão fica pra trás da Kombi
  fracDesce: 0.3, // da vida da onda: indo pro chão (o resto é a onda de chão)
  espalha: 8, // a onda de chão abre até isso × (raio × abre)
  ritmo: 4.2, // ondas por segundo (o grave)
  brilho: 2.2,
  liga: 8, // 1/s: o quanto o som liga/desliga
  // o cone de pressão (das caixas pro chão)
  corCone2: "#c44dff",
  coneRaio: 2.2,
  coneAlt: 14,
  // o estrondo (barreira do som)
  boomDura: 0.9, // s
  boomRaio: 26, // m: até onde o anel abre
  corBoom: "#ffffff",
}

/** escrito pelo Corrida.tsx a cada quadro */
export const SOM = {
  x: 0, y: 0, z: 0, chao: -Infinity, ativo: false, forca: 1,
  /** desenha o paredão (só a Kombi; nos patins só as ondas) */
  paredao: true,
  /** com o voo livre instalado, as caixas ficam sempre na traseira (fazem parte da Kombi) */
  instalado: false,
  /** a rotação da Kombi (as ondas saem da traseira dela) */
  q: new THREE.Quaternion(),
  /** o rumo do voo (o anel do estrondo fica de frente pra ele) */
  rumo: 0,
  /** performance.now() do último estrondo (barreira do som); 0 = nenhum */
  boom: 0,
}

/** o grave, escrito pelo SomFoguete e lido pelo paredão (os cones bombeiam junto com as ondas) */
const PULSO = { a: 0, grave: 0, f: 0 }

const C0 = SOM_CFG
const NCX = C0.colunas * C0.linhas
const ALT_PILHA = C0.linhas * (C0.caixaA + C0.folga)
/** a boca do paredão no espaço da Kombi (de onde saem as ondas) */
const BOCA = new THREE.Vector3(0, C0.yBase + ALT_PILHA * 0.45, C0.zTraseira + C0.caixaP)

/**
 * O PAREDÃO na traseira (24/12). Vai DENTRO do grupo da Kombi (Corrida.tsx, corpoK):
 * gira com ela (o rumo e o bico) sem atraso e some junto (patins, câmera de dentro).
 * Três malhas instanciadas: as caixas (+ o suporte), a borracha dos alto-falantes e
 * os cones (woofer + tweeter), que bombeiam no grave. Só os cones mudam por quadro.
 */
export function ParedaoKombi() {
  const g = useRef<THREE.Group>(null)
  const cones = useRef<THREE.InstancedMesh>(null)
  const C = SOM_CFG
  const r = useMemo(() => {
    const gBox = new THREE.BoxGeometry(1, 1, 1)
    const mBox = new THREE.MeshStandardMaterial({ color: C.corCaixa, roughness: 0.85, metalness: 0.05, emissive: new THREE.Color("#1a1020"), emissiveIntensity: 0.4 })
    const gAro = new THREE.CylinderGeometry(1, 1, 1, 24, 1)
    gAro.rotateX(Math.PI / 2) // o eixo pro +Z (a cara da caixa)
    const mAro = new THREE.MeshStandardMaterial({ color: C.corTela, roughness: 0.6, metalness: 0.3 })
    // o cone: a ponta pra dentro da caixa (−Z), a boca aberta pra trás (+Z)
    const gCone = new THREE.ConeGeometry(1, 1, 24, 1, true)
    gCone.rotateX(-Math.PI / 2)
    gCone.translate(0, 0, -0.5)
    const mCone = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide, toneMapped: false })
    // onde fica cada coisa (no espaço da pilha: a origem no meio da base, a cara em z = caixaP/2)
    const L = C.caixaL, A = C.caixaA, P = C.caixaP
    const larg = C.colunas * (L + C.folga)
    const caixas: THREE.Matrix4[] = [], aros: THREE.Matrix4[] = [], bocas: THREE.Vector3[] = [], raios: number[] = []
    const d = new THREE.Object3D()
    for (let li = 0; li < C.linhas; li++) for (let co = 0; co < C.colunas; co++) {
      const cx = -larg / 2 + (co + 0.5) * (L + C.folga), cy = (li + 0.5) * (A + C.folga)
      d.position.set(cx, cy, 0); d.scale.set(L, A, P); d.updateMatrix(); caixas.push(d.matrix.clone())
      // o woofer (um pouco abaixo do meio) e o tweeter (no canto de cima, pro lado de fora)
      const rw = L * C.woofer, rt = L * C.tweeter
      const wy = cy - A * 0.06, tx = cx + Math.sign(cx || 1) * L * 0.3, ty = cy + A * 0.32
      for (const [x, y, rr] of [[cx, wy, rw], [tx, ty, rt]] as const) {
        d.position.set(x, y, P / 2 + 0.008); d.scale.set(rr * 1.12, rr * 1.12, 0.016); d.updateMatrix(); aros.push(d.matrix.clone())
        bocas.push(new THREE.Vector3(x, y, P / 2 + 0.017)); raios.push(rr)
      }
    }
    // o suporte: a placa que prende a pilha na traseira da Kombi
    d.position.set(0, ALT_PILHA / 2, -P / 2 - 0.03); d.scale.set(larg + 0.04, ALT_PILHA + 0.04, 0.06); d.updateMatrix(); caixas.push(d.matrix.clone())
    return {
      gBox, mBox, gAro, mAro, gCone, mCone, caixas, aros, bocas, raios, d,
      cCone: new THREE.Color(C.corCone), tmp: new THREE.Color(),
    }
  }, [C])
  const iniciaCaixas = (m: THREE.InstancedMesh | null) => { if (m) { r.caixas.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true } }
  const iniciaAros = (m: THREE.InstancedMesh | null) => { if (m) { r.aros.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true } }
  useFrame(() => {
    const gr = g.current, mc = cones.current
    if (!gr || !mc) return
    // com o voo livre instalado, sempre na Kombi; sem ele, só quando o som liga (sai da traseira)
    const k = SOM.instalado ? 1 : PULSO.a
    const vis = SOM.paredao && k > 0.01
    if (gr.visible !== vis) gr.visible = vis
    if (!vis) return
    gr.scale.setScalar(SOM.instalado ? 1 : 0.2 + 0.8 * k)
    const pump = PULSO.grave * PULSO.f, d = r.d
    for (let i = 0; i < r.bocas.length; i++) {
      const b = r.bocas[i], rr = r.raios[i], tw = i % 2 === 1
      d.position.set(b.x, b.y, b.z + C.bombeia * pump * (tw ? 0.3 : 1))
      d.scale.set(rr, rr, rr * (tw ? 0.5 : 0.45))
      d.updateMatrix()
      mc.setMatrixAt(i, d.matrix)
      mc.setColorAt(i, r.tmp.copy(r.cCone).multiplyScalar((tw ? 0.5 : 0.22) + 1.5 * pump))
    }
    mc.instanceMatrix.needsUpdate = true
    if (mc.instanceColor) mc.instanceColor.needsUpdate = true
  })
  return (
    <group ref={g} position={[0, C.yBase, C.zTraseira + C.caixaP / 2]} rotation-x={C.inclina} visible={false}>
      <instancedMesh ref={iniciaCaixas} args={[r.gBox, r.mBox, NCX + 1]} frustumCulled={false} />
      <instancedMesh ref={iniciaAros} args={[r.gAro, r.mAro, NCX * 2]} frustumCulled={false} />
      <instancedMesh ref={cones} args={[r.gCone, r.mCone, NCX * 2]} frustumCulled={false} />
    </group>
  )
}

/**
 * As ondas, o cone de pressão e o estrondo, no mundo. Saem da boca do paredão
 * (BOCA, girada com a Kombi), vão pra trás e pra baixo até o chão e espalham.
 */
export function SomFoguete() {
  const ondas = useRef<THREE.InstancedMesh>(null)
  const cone = useRef<THREE.Mesh>(null)
  const st = useRef({ fase: 0, a: 0, bate: 0 })
  const r = useMemo(() => {
    const gOn = new THREE.RingGeometry(0.55, 1, 36, 1)
    gOn.rotateX(-Math.PI / 2)
    const mOn = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    // o cone: a ponta na boca, a abertura pro chão (altura 1 no −Y, girado depois)
    const gCo = new THREE.ConeGeometry(1, 1, 20, 1, true)
    gCo.rotateX(Math.PI)
    gCo.translate(0, -0.5, 0)
    const mCo = new THREE.MeshBasicMaterial({ color: SOM_CFG.corCone2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    return {
      gOn, mOn, gCo, mCo,
      d: new THREE.Object3D(), o: new THREE.Vector3(), tr: new THREE.Vector3(), ch: new THREE.Vector3(), dir: new THREE.Vector3(),
      y: new THREE.Vector3(0, 1, 0), my: new THREE.Vector3(0, -1, 0), qDir: new THREE.Quaternion(), qCone: new THREE.Quaternion(),
      cOnda: new THREE.Color(SOM_CFG.corOnda), cBoom: new THREE.Color(SOM_CFG.corBoom),
      tmp: new THREE.Color(),
    }
  }, [])
  useFrame((_, dtq) => {
    const mo = ondas.current, mc = cone.current
    if (!mo || !mc) return
    const dt = Math.min(dtq, 0.05), s = st.current, C = SOM_CFG, d = r.d
    s.a += ((SOM.ativo ? 1 : 0) - s.a) * Math.min(1, dt * C.liga)
    PULSO.a = s.a
    const tBoom = SOM.boom ? (performance.now() - SOM.boom) / 1000 : Infinity
    const temBoom = tBoom < C.boomDura
    if (s.a < 0.01 && !temBoom) {
      PULSO.grave = 0; PULSO.f = 0
      if (mo.visible || mc.visible) { mo.visible = false; mc.visible = false }
      return
    }
    s.fase = (s.fase + dt * C.ritmo / C.ondas) % 1
    // o grave: um soco por onda, que cai rápido (exp)
    s.bate = (s.bate + dt * C.ritmo) % 1
    const grave = Math.exp(-s.bate * 7)
    const f = s.a * SOM.forca
    PULSO.grave = grave; PULSO.f = f

    // de onde sai (a boca do paredão, ou embaixo de quem está de patins) e onde bate no chão
    if (SOM.paredao) r.o.copy(BOCA).applyQuaternion(SOM.q).add(r.tr.set(SOM.x, SOM.y, SOM.z))
    else r.o.set(SOM.x, SOM.y - 0.5, SOM.z)
    const alto = Math.max(0, r.o.y - SOM.chao)
    const chega = alto <= C.desceMax // longe demais do chão: não tem onda de chão
    const desce = Math.max(1, Math.min(C.desceMax, alto))
    // pra trás (a traseira, no plano) e pra baixo
    r.tr.set(0, 0, 1).applyQuaternion(SOM.q).setY(0)
    if (!SOM.paredao || r.tr.lengthSq() < 1e-6) r.tr.set(0, 0, 0); else r.tr.normalize()
    r.ch.copy(r.o).addScaledVector(r.tr, desce * C.recua).setY(r.o.y - desce)
    r.dir.subVectors(r.ch, r.o)
    const comp = r.dir.length()
    r.dir.divideScalar(comp || 1)
    r.qDir.setFromUnitVectors(r.y, r.dir) // o anel de frente pro caminho
    r.qCone.setFromUnitVectors(r.my, r.dir) // o cone abre pro chão

    // 2. as ondas (vão pro chão, batem e espalham) + o estrondo
    mo.visible = true
    for (let i = 0; i < C.ondas; i++) {
      const t = (s.fase + i / C.ondas) % 1
      let k: number
      if (t < C.fracDesce) {
        const u = t / C.fracDesce
        d.position.lerpVectors(r.o, r.ch, u)
        d.quaternion.copy(r.qDir)
        const rr = C.raio * (1 + u * (C.abre - 1))
        d.scale.set(rr, 1, rr)
        k = Math.min(1, u * 10) * (1 - u * 0.3)
      } else {
        const u = (t - C.fracDesce) / (1 - C.fracDesce)
        d.position.copy(r.ch)
        if (chega) d.position.y = SOM.chao + 0.15
        d.quaternion.identity()
        const rr = C.raio * C.abre * (1 + u * (C.espalha - 1))
        d.scale.set(rr, 1, rr)
        k = chega ? (1 - u) * (1 - u) : (1 - u) * 0.25
      }
      d.updateMatrix()
      mo.setMatrixAt(i, d.matrix)
      mo.setColorAt(i, r.tmp.copy(r.cOnda).multiplyScalar(k * f * C.brilho * (0.6 + 0.6 * grave)))
    }
    // o estrondo: o anel de pé, de frente pro voo, que abre rápido e apaga
    if (temBoom) {
      const u = tBoom / C.boomDura
      d.position.set(SOM.x, SOM.y + 1, SOM.z)
      d.rotation.set(Math.PI / 2, SOM.rumo, 0, "YXZ")
      const rr = 2 + C.boomRaio * Math.sqrt(u)
      d.scale.set(rr, 1, rr)
      d.updateMatrix()
      mo.setMatrixAt(C.ondas, d.matrix)
      mo.setColorAt(C.ondas, r.tmp.copy(r.cBoom).multiplyScalar(3 * (1 - u) * (1 - u)))
      d.rotation.set(0, 0, 0)
    } else {
      mo.setColorAt(C.ondas, r.tmp.setRGB(0, 0, 0))
    }
    mo.instanceMatrix.needsUpdate = true
    if (mo.instanceColor) mo.instanceColor.needsUpdate = true

    // 3. o cone de pressão (da boca pro chão)
    mc.visible = s.a > 0.01
    if (mc.visible) {
      mc.position.copy(r.o)
      mc.quaternion.copy(r.qCone)
      const h = Math.min(C.coneAlt, comp)
      const rr = C.coneRaio * (0.85 + 0.3 * grave)
      mc.scale.set(rr, h, rr)
      r.mCo.opacity = (0.12 + 0.35 * grave) * f
    }
  })
  return (
    <>
      <instancedMesh ref={ondas} args={[r.gOn, r.mOn, SOM_CFG.ondas + 1]} frustumCulled={false} visible={false} renderOrder={5} />
      <mesh ref={cone} geometry={r.gCo} material={r.mCo} frustumCulled={false} visible={false} renderOrder={5} />
    </>
  )
}
