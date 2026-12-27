"use client"

// OS 101 PRÉDIOS DO SUBÚRBIO, soltos pelo deserto (prediosNoDeserto.ts: as contas). O mesmo
// suburbio.glb do bloco (Suburbio.tsx, crédito lá), mas só os nós "casa_*" (os prédios; o chão e
// as ruas do bairro ficam de fora), cada um no seu ponto. Mesclado por material e célula
// (mesclarPorMaterial, como o bloco) e parado (Estatico). Nenhuma luz nem sombra nova.

import { useGLTF } from "@react-three/drei"
import { useEffect, useMemo } from "react"
import * as THREE from "three"

import { Estatico, descartarMescladas, mesclarPorMaterial } from "./estatico"
import { MAPA_SO_CRATERA } from "./mapaCratera"
import { prediosNoDeserto } from "./prediosNoDeserto"
import { PREDIOS_SUBURBIO_ESCALA } from "./prediosSuburbioDados"

const URL = "/models/suburbio.glb"
type MundoMin = Parameters<typeof prediosNoDeserto>[0]

export function PrediosDeserto({ M }: { M: MundoMin }) {
  const { scene } = useGLTF(URL)
  const modelo = useMemo(() => {
    const g = new THREE.Group()
    // os prédios na ordem do arquivo (a mesma de PREDIOS_SUBURBIO)
    const casas = scene.children.filter((o) => /^casa_/.test(o.name))
    for (const p of prediosNoDeserto(M).postos) {
      const o = casas[p.n]?.clone(true)
      if (!o) continue
      o.traverse((q) => {
        const m = q as THREE.Mesh
        if (!m.isMesh) return
        if (!m.geometry.getAttribute("normal")) m.geometry.computeVertexNormals()
        m.frustumCulled = true
      })
      o.position.set(p.x, p.y + p.hy, p.z)
      o.rotation.set(0, p.giro, 0)
      o.scale.multiplyScalar(PREDIOS_SUBURBIO_ESCALA)
      g.add(o)
    }
    mesclarPorMaterial(g, 8)
    return g
  }, [scene, M])
  useEffect(() => () => descartarMescladas(modelo, scene), [modelo, scene])
  return <Estatico><primitive object={modelo} /></Estatico>
}

// (27/12) com o mapa só da cratera isto não é desenhado: não baixa 1,3 MB à toa
if (!MAPA_SO_CRATERA) useGLTF.preload(URL)
