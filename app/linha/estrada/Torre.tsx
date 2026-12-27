"use client"

// AS TORRES do mapa-disco: a central (de onde saem todas as pistas) e as das
// pontas. Um prédio de vidro escuro com janelas e, em volta, no alto, a
// ROTATÓRIA DE CIMA (T61, LU2CA 29/10: "sem espiral: só a torre e a rotatória
// de cima"). O anel (a pista) é desenhado com as outras vias; aqui ficam o
// prédio, os pilares que seguram o anel, uma faixa de neon no prédio na altura
// do anel com a cor de cada linha virada pro lado onde ela sai, e a coroa.
// (desempenho) poucas malhas por torre: os pilares numa malha só, as faixas
// das linhas numa malha só (cor por vértice)

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import type { CentralDisco } from "./mundoDisco"
import { LuzPonto } from "./luzes"
import { chaoEm } from "./chao"
import { Estatico } from "./estatico"

const CHAO = -12
const N_PILARES = 12 // pilares por anel (T61b: a central ficou mais larga)

function comCor(g: THREE.BufferGeometry, cor: THREE.Color) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { c[i * 3] = cor.r; c[i * 3 + 1] = cor.g; c[i * 3 + 2] = cor.b }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3))
  g.deleteAttribute("normal"); g.deleteAttribute("uv")
  return g
}

export function TorreCentral({ c, janelas }: { c: CentralDisco; janelas: THREE.Texture }) {
  const yAnel = c.topo
  const topo = yAnel + 22
  const alto = topo - CHAO
  const coroa = useRef<THREE.MeshBasicMaterial>(null)
  const tex = useMemo(() => {
    const t = janelas.clone()
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(10, alto / 12)
    t.needsUpdate = true
    return t
  }, [janelas, alto])
  const geo = useMemo(() => {
    // as faixas das linhas: um arco de neon no prédio, na altura do anel, virado
    // pra saída de cada linha (o ângulo do Q; no three, θ = π/2 − ang)
    const arco = 0.34
    // (19/11) a torre central do vinil não tem alças (sem andares): sem faixas, uma malha vazia (o merge de nada quebrava o jogo)
    const faixas = !c.andares.length ? new THREE.BufferGeometry() : mergeGeometries(c.andares.map((a) => comCor(new THREE.CylinderGeometry(c.nucleo + 0.6, c.nucleo + 0.6, 2.2, 10, 1, true, Math.PI / 2 - a.ang - arco / 2, arco).translate(0, yAnel + 1.2, 0), new THREE.Color(a.cor))), false)
    // os pilares do anel (do deserto até embaixo do asfalto)
    // (21/12) no lago seco, do chão do lago (a central: lá do fundo, 400 m de pilar)
    const pils: THREE.BufferGeometry[] = []
    for (let k = 0; k < N_PILARES; k++) {
      const th = (k / N_PILARES) * Math.PI * 2
      const px = c.raio * Math.cos(th), pz = c.raio * Math.sin(th)
      const y0 = Math.min(CHAO, chaoEm(c.x + px, c.z + pz) - 2)
      const h = yAnel - 1.2 - y0
      const g = new THREE.CylinderGeometry(1.6, h > 120 ? 4.5 : 2.2, h, 8, 1, false).translate(px, y0 + h / 2, pz)
      g.deleteAttribute("uv")
      pils.push(g)
    }
    // (21/12, o dono: "a torre do meio passa a nascer lá no fundo do lago: um pilar até a
    // rotatória dela, a central de sucção principal") embaixo do chão de antes, o pilar de
    // concreto (mais largo embaixo) com os anéis de neon da água subindo
    const fundo = Math.min(CHAO, chaoEm(c.x, c.z) - 3)
    let pilar: { geo: THREE.BufferGeometry; aneis: THREE.BufferGeometry; h: number } | null = null
    if (fundo < CHAO - 20) {
      const h = CHAO - fundo
      const corpo = new THREE.CylinderGeometry(c.nucleo * 1.02, c.nucleo * 1.45, h, 32, 1, false).translate(0, fundo + h / 2, 0)
      corpo.deleteAttribute("uv")
      // o pé (a casa das bombas): um anel largo no fundo
      const pe = new THREE.CylinderGeometry(c.nucleo * 1.7, c.nucleo * 1.9, 14, 32, 1, false).translate(0, fundo + 7, 0)
      pe.deleteAttribute("uv")
      const an: THREE.BufferGeometry[] = []
      for (let y = fundo + 30; y < CHAO - 8; y += 38) {
        const f = (y - fundo) / h, r = c.nucleo * (1.45 - 0.43 * f) + 0.5
        const g = new THREE.CylinderGeometry(r, r, 1.6, 32, 1, true).translate(0, y, 0)
        g.deleteAttribute("uv"); g.deleteAttribute("normal")
        an.push(g)
      }
      pilar = { geo: mergeGeometries([corpo, pe], false)!, aneis: mergeGeometries(an, false)!, h }
      corpo.dispose(); pe.dispose(); an.forEach((g) => g.dispose())
    }
    return { faixas, pilares: mergeGeometries(pils, false), pilar }
  }, [c, yAnel])
  useEffect(() => () => { geo.faixas.dispose(); geo.pilares.dispose(); geo.pilar?.geo.dispose(); geo.pilar?.aneis.dispose() }, [geo])
  useEffect(() => () => tex.dispose(), [tex])
  useFrame(({ clock }) => {
    if (coroa.current) coroa.current.opacity = 0.65 + Math.sin(clock.elapsedTime * 1.4) * 0.25
  })
  return (
    <Estatico>
    <group position={[c.x, 0, c.z]}>
      {/* o prédio */}
      <mesh position={[0, CHAO + alto / 2, 0]}>
        <cylinderGeometry args={[c.nucleo, c.nucleo * 1.08, alto, 48, 1, false]} />
        <meshStandardMaterial color="#0b0a16" emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.55} roughness={0.25} metalness={0.6} />
      </mesh>
      {/* as faixas das linhas, na altura da rotatória */}
      <mesh geometry={geo.faixas}>
        <meshBasicMaterial vertexColors toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* (21/12) o pilar da central de sucção, lá do fundo do lago seco */}
      {geo.pilar && (
        <>
          <mesh geometry={geo.pilar.geo}>
            <meshStandardMaterial color="#2a2630" roughness={0.85} emissive="#120e18" emissiveIntensity={0.6} />
          </mesh>
          <mesh geometry={geo.pilar.aneis}>
            <meshBasicMaterial color="#4fc3ff" toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
      {/* os pilares que seguram o anel */}
      <mesh geometry={geo.pilares}>
        <meshStandardMaterial color="#14122a" roughness={0.6} />
      </mesh>
      {/* a coroa */}
      <mesh position={[0, topo + 1, 0]}>
        <torusGeometry args={[c.nucleo * 0.75, 1.1, 10, 64]} />
        <meshBasicMaterial ref={coroa} color="#ff6a35" toneMapped={false} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, topo + 14, 0]}>
        <cylinderGeometry args={[0.6, 1.4, 26, 8]} />
        <meshStandardMaterial color="#1a1830" emissive="#ff6a35" emissiveIntensity={0.6} />
      </mesh>
      <LuzPonto position={[0, topo + 6, 0]} color="#ff6a35" intensity={80} distance={260} />
    </group>
    </Estatico>
  )
}
