"use client"
// O MUNDO DO RAZTRO (24/12, disco/mundoRaztro.ts): as 18 obras das 6 cidades, no deserto atrás das
// missões. Uma malha por cidade (6 desenhos), um material só, sem luz nem textura, nada por quadro.
// A névoa da cena apaga as do outro lado da cratera; o corte da câmera tira as de trás.

import { useMemo } from "react"
import * as THREE from "three"
import { MUNDO_RAZTRO } from "../disco/mundoRaztro"
import { montarMundoRaztro } from "./mundoRaztroGeo"

// montado uma vez por visita (a Corrida remonta; as contas não)
let PRONTO: { cidades: ReturnType<typeof montarMundoRaztro>; mat: THREE.Material } | null = null
const pronto = () => (PRONTO ??= { cidades: montarMundoRaztro(), mat: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) })

export function MundoRaztro() {
  const d = useMemo(() => (MUNDO_RAZTRO ? pronto() : null), [])
  if (!d) return null
  return (
    <group name="mundo-raztro" dispose={null}>
      {d.cidades.map((c) => <mesh key={c.id} name={`raztro-${c.id}`} geometry={c.geo} material={d.mat} matrixAutoUpdate={false} />)}
    </group>
  )
}
