"use client"

// O IMPULSO ELETROMAGNÉTICO (24/12, o dono: "tem que sair um impulso eletromagnético
// que demonstra a força que levita ela"): enquanto a Kombi (ou os patins) levita no
// propulsor, anéis de energia saem do chassi e descem até o chão, abrindo e
// apagando. Barato: uma malha instanciada (IMPULSO_CFG.aneis anéis), aditiva, sem
// alocar nada por quadro. O Corrida.tsx escreve onde está e se está levitando em
// IMPULSO (o mesmo jeito do BRISA); aqui só desenha.

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"

export const IMPULSO_CFG = {
  aneis: 7,
  cor: "#5fd8ff",
  raio: 1.3, // m: o anel que sai do chassi
  abre: 2.6, // quanto ele abre até o fim (× o raio)
  desceMax: 9, // m: o quanto desce no máximo (ou até o chão)
  ritmo: 1.6, // anéis por segundo (cada um vive 1/ritmo × aneis s)
  brilho: 1.4,
  liga: 6, // 1/s: o quanto acende/apaga quando começa/para de levitar
}

/** escrito pelo Corrida.tsx a cada quadro */
export const IMPULSO = { x: 0, y: 0, z: 0, chao: -Infinity, ativo: false, forca: 1 }

export function ImpulsoEM() {
  const malha = useRef<THREE.InstancedMesh>(null)
  const st = useRef({ fase: 0, a: 0 })
  const { geo, mat, cor, d } = useMemo(() => {
    const g = new THREE.RingGeometry(0.82, 1, 40, 1)
    g.rotateX(-Math.PI / 2)
    const m = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    return { geo: g, mat: m, cor: new THREE.Color(IMPULSO_CFG.cor), d: new THREE.Object3D() }
  }, [])
  const tmp = useMemo(() => new THREE.Color(), [])
  useFrame((_, dtq) => {
    const m = malha.current
    if (!m) return
    const dt = Math.min(dtq, 0.05), s = st.current, C = IMPULSO_CFG
    s.a += ((IMPULSO.ativo ? 1 : 0) - s.a) * Math.min(1, dt * C.liga)
    if (s.a < 0.01) { if (m.visible) m.visible = false; return }
    m.visible = true
    s.fase = (s.fase + dt * C.ritmo / C.aneis) % 1
    const desce = Math.max(1, Math.min(C.desceMax, IMPULSO.y - IMPULSO.chao))
    for (let i = 0; i < C.aneis; i++) {
      const t = (s.fase + i / C.aneis) % 1
      d.position.set(IMPULSO.x, IMPULSO.y - 0.2 - t * desce, IMPULSO.z)
      const r = C.raio * (1 + t * (C.abre - 1))
      d.scale.set(r, 1, r)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      // nasce forte no chassi e apaga descendo (o "fade" é a cor, por ser aditivo)
      const k = (1 - t) * Math.min(1, t * 8) * s.a * C.brilho * IMPULSO.forca
      m.setColorAt(i, tmp.copy(cor).multiplyScalar(k))
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={malha} args={[geo, mat, IMPULSO_CFG.aneis]} frustumCulled={false} visible={false} renderOrder={5} />
}
