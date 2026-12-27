// (23/12, o dono) os píeres das localidades na beira da cratera (pier.ts; medidas em
// mapaCratera.ts, PIER). 2 draw calls pro mapa todo, sempre montado (é leve e é o que
// se vê do outro lado da cratera): a madeira de todos numa malha só e as lanternas
// (pontos do mesmo tamanho na tela, sem névoa: de longe, a lanterna diz onde a
// localidade fica — a versão simplificada vista do outro lado).
"use client"

import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { geoPieres, pieresDoMundo } from "./pier"
import { PIER } from "./mapaCratera"
import type { MundoDisco } from "./mundoDisco"
import { Estatico } from "./estatico"

export function Pieres({ M }: { M: MundoDisco }) {
  const g = useMemo(() => geoPieres(M, pieresDoMundo(M)), [M])
  const mats = useMemo(() => ({
    madeira: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
    luz: new THREE.PointsMaterial({ size: PIER.lanterna.ponto, sizeAttenuation: false, vertexColors: true, fog: false, toneMapped: false, transparent: true, depthWrite: false }),
  }), [])
  useEffect(() => () => { g.madeira.dispose(); g.lanternas.dispose() }, [g])
  useEffect(() => () => { mats.madeira.dispose(); mats.luz.dispose() }, [mats])
  return (
    <Estatico>
      <mesh geometry={g.madeira} material={mats.madeira} receiveShadow />
      <points geometry={g.lanternas} material={mats.luz} frustumCulled={false} />
    </Estatico>
  )
}
