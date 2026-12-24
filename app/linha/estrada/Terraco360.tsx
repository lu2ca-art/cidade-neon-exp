"use client"

// (24/12) O PRIMEIRO TESTE DA CÂMERA 360: O TERRAÇO (?parte=terraco.360). PROTÓTIPO.
// O ponto fixo é o meio do terraço que JÁ EXISTE no mundo (a torre do lugar "topo",
// public/models/lugares-cidade.glb, nó "terraco": a laje a 9,9 m da pista, os sofás, a
// mesa de fogo, o guarda-corpo de vidro). Nada de modelo novo: só a máquina do fliperama
// (5 caixas) e o brilho das 3 coisas clicáveis (3 sprites, uma textura de 64 px).
// O giro mora em disco/camera360.ts e anda no passo fixo da Corrida; aqui o único
// trabalho por quadro é escrever 3 opacidades (o brilho), e só enquanto o teste está aberto.

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { CAM_360, CFG_360, COISAS_360, abrir360, ouvir360, yawPara } from "../disco/camera360"
import { CRATERA } from "../disco/historia"
import { LUGARES } from "../lugares"
import { poseLugar } from "./Lugares"
import type { Mundo } from "./mundo"

// as medidas do terraço no modelo (blender/scripts/lugares_cidade.py, terraco()), em metros,
// a partir do meio da planta: x pros lados, z pra frente (a pista), y a partir da pista
const PISO = 9.9
const LOCAL = {
  /** o ponto da câmera: o meio do terraço (um passo à frente da mesa de fogo) */
  camera: [0, PISO + CFG_360.olho, 0.4] as const,
  /** a máquina: encostada no guarda-corpo da esquerda, entre o sofá e a beira */
  fliperama: [-7.0, PISO, -2.3] as const,
  /** o sofá da direita (onde o Notti senta: rascunho) */
  notti: [3.0, PISO + 0.75, -2.85] as const,
  /** o meio de cada guarda-corpo (frente, esquerda, direita): a beirada é o que olha pra cidade */
  beiras: [[0, PISO + 0.9, 4.9], [-7.9, PISO + 0.9, 0], [7.9, PISO + 0.9, 0]] as const,
}
const COR = "#ffc857" // a cor do brilho (a da missão do fliperama, portas.ts)

function texBrilho() {
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")!
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, "rgba(255,255,255,0.9)"); r.addColorStop(0.35, "rgba(255,255,255,0.35)"); r.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** só monta quando o link de teste pediu (pedir360): fora dele, nada entra na cena */
export function Terraco360SePedido({ M }: { M: Mundo }) {
  const [sim, setSim] = useState(CAM_360.pedido)
  useEffect(() => { setSim(CAM_360.pedido); return ouvir360(() => setSim(CAM_360.pedido)) }, [])
  return sim ? <Terraco360 M={M} /> : null
}

function Terraco360({ M }: { M: Mundo }) {
  const d = useMemo(() => {
    const p = poseLugar(M, LUGARES.topo)
    const giro = p.rumo + (p.lado > 0 ? Math.PI / 2 : -Math.PI / 2) // (o mesmo da torre, Lugares.tsx)
    const c = Math.cos(giro), s = Math.sin(giro)
    const noMundo = (l: readonly [number, number, number]): [number, number, number] => [p.centro.x + l[0] * c + l[2] * s, p.chao + l[1], p.centro.z - l[0] * s + l[2] * c]
    const cam = noMundo(LOCAL.camera)
    // a beirada: o guarda-corpo que mais olha pro meio da cidade (a cratera)
    const rx = CRATERA.x - cam[0], rz = CRATERA.z - cam[2], rn = Math.hypot(rx, rz) || 1
    let beira = noMundo(LOCAL.beiras[0]), melhor = -Infinity
    for (const b of LOCAL.beiras) {
      const w = noMundo(b), k = ((w[0] - cam[0]) * rx + (w[2] - cam[2]) * rz) / (rn * Math.hypot(w[0] - cam[0], w[2] - cam[2]))
      if (k > melhor) { melhor = k; beira = w }
    }
    const flip = noMundo(LOCAL.fliperama), notti = noMundo(LOCAL.notti)
    return { giro, cam, beira, flip, notti, yaw0: yawPara(cam[0], cam[2], beira[0], beira[2]) }
  }, [M])

  const mats = useMemo(() => {
    const tex = texBrilho()
    const brilho = () => new THREE.SpriteMaterial({ map: tex, color: COR, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    return {
      tex,
      corpo: new THREE.MeshStandardMaterial({ color: "#15131f", roughness: 0.7, metalness: 0.2 }),
      tela: new THREE.MeshBasicMaterial({ color: "#5dffa0", toneMapped: false }),
      letreiro: new THREE.MeshBasicMaterial({ color: COR, toneMapped: false }),
      caixa: new THREE.BoxGeometry(1, 1, 1),
      brilhos: [brilho(), brilho(), brilho()],
    }
  }, [])

  useEffect(() => {
    // as coisas clicáveis no mundo (a ordem é a do COISAS_360: fliperama, beirada, notti)
    const onde = [[d.flip[0], d.flip[1] + 1.1, d.flip[2]], d.beira, d.notti]
    onde.forEach((o, i) => { COISAS_360[i].x = o[0]; COISAS_360[i].y = o[1]; COISAS_360[i].z = o[2] })
    abrir360(d.cam[0], d.cam[1], d.cam[2], d.yaw0)
    return () => { CAM_360.ativo = false }
  }, [d])
  useEffect(() => () => { mats.tex.dispose(); mats.corpo.dispose(); mats.tela.dispose(); mats.letreiro.dispose(); mats.caixa.dispose(); mats.brilhos.forEach((b) => b.dispose()) }, [mats])

  // o brilho de leve: o pulso vem do passo fixo (camera360.ts); a coisa com o balão aberto acende mais
  const ult = useRef(-1)
  useFrame(() => {
    const q = Math.round(CAM_360.pulso * 20) + (CAM_360.foco + 1) * 100
    if (q === ult.current) return
    ult.current = q
    for (let i = 0; i < 3; i++) mats.brilhos[i].opacity = CAM_360.foco === i ? 0.6 : 0.12 + 0.16 * CAM_360.pulso
  })

  return (
    <group name="terraco-360">
      {/* a máquina do fliperama (o easter egg): de frente pro meio do terraço */}
      <group position={d.flip} rotation-y={d.giro + Math.PI / 2}>
        <mesh geometry={mats.caixa} material={mats.corpo} position={[0, 0.95, 0]} scale={[0.8, 1.9, 0.75]} />
        <mesh geometry={mats.caixa} material={mats.corpo} position={[0, 1.0, 0.42]} scale={[0.8, 0.14, 0.3]} rotation-x={0.25} />
        <mesh geometry={mats.caixa} material={mats.tela} position={[0, 1.38, 0.385]} scale={[0.58, 0.46, 0.02]} />
        <mesh geometry={mats.caixa} material={mats.letreiro} position={[0, 1.78, 0.39]} scale={[0.7, 0.16, 0.04]} />
        <mesh geometry={mats.caixa} material={mats.letreiro} position={[0, 1.03, 0.56]} scale={[0.5, 0.03, 0.03]} />
      </group>
      {COISAS_360.map((o, i) => {
        const p = i === 0 ? [d.flip[0], d.flip[1] + 1.1, d.flip[2]] as const : i === 1 ? d.beira : d.notti
        return <sprite key={o.id} material={mats.brilhos[i]} position={[p[0], p[1], p[2]]} scale={[o.raio * 2.1, o.raio * 2.1, 1]} />
      })}
    </group>
  )
}
