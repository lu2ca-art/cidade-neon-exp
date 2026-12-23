"use client"

// O PAREDÃO DE SOM (24/12, o dono: "ao invés de campos magnéticos embaixo do carro,
// vamos colocar um sistema de som absurdo embaixo que vai fazer o carro levitar
// infinitamente. ondas sonoras ... não pode ser um levitar leve, tem que ser uma
// foguetada"). Substitui o impulso eletromagnético (os anéis azuis).
//
// Três malhas, nada alocado por quadro:
//   1. o PAREDÃO: 6 subwoofers embaixo do chassi da Kombi (caixa escura + cone que
//      bombeia no grave). Uma malha instanciada, 12 instâncias, segue a Kombi
//      (posição e rotação). Abre quando ela levita, recolhe quando pousa.
//   2. as ONDAS: anéis grossos que descem rápido no ritmo do grave, batem no chão e
//      espalham (a onda de chão). Mais o anel do ESTRONDO (a barreira do som,
//      SOM.boom), de pé, virado pra frente do voo. Uma malha instanciada, aditiva.
//   3. o CONE de pressão: um cone aberto, aditivo, que pulsa embaixo do paredão.
// O Corrida.tsx escreve em SOM a cada quadro (o mesmo jeito do BRISA); aqui só desenha.

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"

export const SOM_CFG = {
  // o paredão (m, no espaço da Kombi; y negativo = embaixo do chassi)
  caixas: [
    [-0.55, -1.35], [0.55, -1.35],
    [-0.55, 0], [0.55, 0],
    [-0.55, 1.35], [0.55, 1.35],
  ] as const,
  raioCaixa: 0.5,
  altCaixa: 0.42,
  yCaixa: -0.2, // o topo da caixa encosta no chassi
  corCaixa: "#15121c",
  corCone: "#ff2bd6",
  bombeia: 0.12, // m: o quanto o cone empurra pra fora no grave
  // as ondas
  ondas: 10,
  corOnda: "#ff4fe0",
  raio: 1.6, // m: a onda que sai do paredão
  abre: 2.2, // quanto ela abre descendo (× o raio)
  desceMax: 40, // m: o quanto a onda desce no máximo (mais alto que isso não chega no chão)
  fracDesce: 0.3, // da vida da onda: descendo (o resto é a onda de chão)
  espalha: 9, // a onda de chão abre até isso × (raio × abre)
  ritmo: 4.2, // ondas por segundo (o grave)
  brilho: 2.2,
  liga: 8, // 1/s: o quanto o paredão abre/recolhe
  // o cone de pressão
  corCone2: "#c44dff",
  coneRaio: 2.4,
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
  /** a rotação da Kombi (o paredão gira com ela) */
  q: new THREE.Quaternion(),
  /** o rumo do voo (o anel do estrondo fica de frente pra ele) */
  rumo: 0,
  /** performance.now() do último estrondo (barreira do som); 0 = nenhum */
  boom: 0,
}

const NC = SOM_CFG.caixas.length

export function SomFoguete() {
  const rig = useRef<THREE.InstancedMesh>(null)
  const ondas = useRef<THREE.InstancedMesh>(null)
  const cone = useRef<THREE.Mesh>(null)
  const st = useRef({ fase: 0, a: 0, bate: 0 })
  const r = useMemo(() => {
    const gCx = new THREE.CylinderGeometry(1, 1, 1, 14, 1)
    const mCx = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })
    const gOn = new THREE.RingGeometry(0.55, 1, 36, 1)
    gOn.rotateX(-Math.PI / 2)
    const mOn = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    // o cone: a ponta no paredão, a boca no chão (altura 1, escala depois)
    const gCo = new THREE.ConeGeometry(1, 1, 20, 1, true)
    gCo.rotateX(Math.PI)
    gCo.translate(0, -0.5, 0)
    const mCo = new THREE.MeshBasicMaterial({ color: SOM_CFG.corCone2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    return {
      gCx, mCx, gOn, mOn, gCo, mCo,
      d: new THREE.Object3D(), base: new THREE.Matrix4(), m: new THREE.Matrix4(), um: new THREE.Vector3(1, 1, 1), p: new THREE.Vector3(),
      cCaixa: new THREE.Color(SOM_CFG.corCaixa), cCone: new THREE.Color(SOM_CFG.corCone), cOnda: new THREE.Color(SOM_CFG.corOnda), cBoom: new THREE.Color(SOM_CFG.corBoom),
      tmp: new THREE.Color(),
    }
  }, [])
  useFrame((_, dtq) => {
    const mr = rig.current, mo = ondas.current, mc = cone.current
    if (!mr || !mo || !mc) return
    const dt = Math.min(dtq, 0.05), s = st.current, C = SOM_CFG, d = r.d
    s.a += ((SOM.ativo ? 1 : 0) - s.a) * Math.min(1, dt * C.liga)
    const tBoom = SOM.boom ? (performance.now() - SOM.boom) / 1000 : Infinity
    const temBoom = tBoom < C.boomDura
    if (s.a < 0.01 && !temBoom) {
      if (mr.visible || mo.visible || mc.visible) { mr.visible = false; mo.visible = false; mc.visible = false }
      return
    }
    s.fase = (s.fase + dt * C.ritmo / C.ondas) % 1
    // o grave: um soco por onda, que cai rápido (exp)
    s.bate = (s.bate + dt * C.ritmo) % 1
    const grave = Math.exp(-s.bate * 7)
    const f = s.a * SOM.forca

    // 1. o paredão
    mr.visible = SOM.paredao && s.a > 0.01
    if (mr.visible) {
      r.base.compose(r.p.set(SOM.x, SOM.y, SOM.z), SOM.q, r.um)
      const abre = s.a // as caixas descem do chassi
      for (let i = 0; i < NC; i++) {
        const [cx, cz] = C.caixas[i]
        // a caixa
        d.position.set(cx, C.yCaixa - C.altCaixa * 0.5 * abre, cz)
        d.scale.set(C.raioCaixa, C.altCaixa * abre + 0.001, C.raioCaixa)
        d.updateMatrix()
        mr.setMatrixAt(i * 2, r.m.multiplyMatrices(r.base, d.matrix))
        mr.setColorAt(i * 2, r.cCaixa)
        // o cone, que bombeia no grave
        d.position.set(cx, C.yCaixa - C.altCaixa * abre - 0.03 - C.bombeia * grave * f, cz)
        const rc = C.raioCaixa * (0.78 + 0.08 * grave * f)
        d.scale.set(rc, 0.06, rc)
        d.updateMatrix()
        mr.setMatrixAt(i * 2 + 1, r.m.multiplyMatrices(r.base, d.matrix))
        mr.setColorAt(i * 2 + 1, r.tmp.copy(r.cCone).multiplyScalar(0.35 + 1.6 * grave * f))
      }
      mr.instanceMatrix.needsUpdate = true
      if (mr.instanceColor) mr.instanceColor.needsUpdate = true
    }

    // 2. as ondas (descem, batem e espalham no chão) + o estrondo
    mo.visible = true
    const y0 = SOM.y - 0.5
    const alto = y0 - SOM.chao
    const desce = Math.max(1, Math.min(C.desceMax, alto))
    const chega = alto <= C.desceMax // longe demais do chão: não tem onda de chão
    for (let i = 0; i < C.ondas; i++) {
      const t = (s.fase + i / C.ondas) % 1
      let k: number
      d.rotation.set(0, 0, 0)
      if (t < C.fracDesce) {
        const u = t / C.fracDesce
        d.position.set(SOM.x, y0 - u * desce, SOM.z)
        const rr = C.raio * (1 + u * (C.abre - 1))
        d.scale.set(rr, 1, rr)
        k = Math.min(1, u * 10) * (1 - u * 0.3)
      } else {
        const u = (t - C.fracDesce) / (1 - C.fracDesce)
        d.position.set(SOM.x, (chega ? SOM.chao : y0 - desce) + 0.15, SOM.z)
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
    } else {
      mo.setColorAt(C.ondas, r.tmp.setRGB(0, 0, 0))
    }
    d.rotation.set(0, 0, 0)
    mo.instanceMatrix.needsUpdate = true
    if (mo.instanceColor) mo.instanceColor.needsUpdate = true

    // 3. o cone de pressão
    mc.visible = s.a > 0.01
    if (mc.visible) {
      mc.position.set(SOM.x, y0, SOM.z)
      const h = Math.min(C.coneAlt, desce)
      const rr = C.coneRaio * (0.85 + 0.3 * grave)
      mc.scale.set(rr, h, rr)
      r.mCo.opacity = (0.12 + 0.35 * grave) * f
    }
  })
  return (
    <>
      <instancedMesh ref={rig} args={[r.gCx, r.mCx, NC * 2]} frustumCulled={false} visible={false} />
      <instancedMesh ref={ondas} args={[r.gOn, r.mOn, SOM_CFG.ondas + 1]} frustumCulled={false} visible={false} renderOrder={5} />
      <mesh ref={cone} geometry={r.gCo} material={r.mCo} frustumCulled={false} visible={false} renderOrder={5} />
    </>
  )
}
