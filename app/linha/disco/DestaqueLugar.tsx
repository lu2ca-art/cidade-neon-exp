// (23/12, o dono) o destaque do lugar e a porta de luz (disco/chegadaLugar.ts, ANIM_CHEGADA).
// 4 malhas criadas uma vez, todas aditivas (sem luz nova): o feixe que sobe e pulsa, o
// anel que corre no chão, o brilho na lanterna do píer e a porta que acende e abre.
// Fora da chegada ficam invisíveis (0 draw call); acesas, ficam no lugar onde a Kombi
// está chegando (nada longe do jogador). Por quadro: só números (sem alocar).
"use client"

import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { ANIM_CHEGADA, DESTAQUE, PORTA, agora, kDestaque, kPorta } from "./chegadaLugar"
import { pieresDoMundo } from "../estrada/pier"
import { PIER } from "../estrada/mapaCratera"
import type { MundoDisco } from "../estrada/mundoDisco"

/** a lanterna na ponta do píer do lugar (a mesma conta de estrada/pier.ts, geoPieres); sem píer, null */
export function lanternaDoLugar(M: MundoDisco, id: string): { x: number; y: number; z: number } | null {
  const P = pieresDoMundo(M).find((p) => p.id === id)
  if (!P) return null
  const u = PIER.comprimento + PIER.recuo - 0.6, l = PIER.largura / 2 - 0.25
  return { x: P.x + P.dx * u + P.dz * l, y: P.y + PIER.lanterna.altura + 0.2, z: P.z + P.dz * u - P.dx * l }
}

// um degradê de 64 px (de baixo pra cima: forte → some), uma vez
function texDegrade(radial: boolean) {
  const n = 64, d = new Uint8Array(n * (radial ? n : 1) * 4)
  for (let j = 0; j < (radial ? n : 1); j++) for (let i = 0; i < n; i++) {
    const k = radial ? Math.max(0, 1 - Math.hypot(i - n / 2 + 0.5, j - n / 2 + 0.5) / (n / 2)) : 1 - i / (n - 1)
    const a = Math.round(255 * (radial ? k * k : Math.pow(k, 1.6)))
    d.set([a, a, a, 255], (j * n + i) * 4)
  }
  const t = new THREE.DataTexture(d, radial ? n : 1, n)
  t.needsUpdate = true
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter
  return t
}

export function DestaqueLugar() {
  const r = useMemo(() => {
    const comum = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false } as const
    const vertical = texDegrade(false), redondo = texDegrade(true)
    // o feixe: um tubo aberto (16 lados), o degradê de baixo pra cima
    const gFeixe = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0)
    const mFeixe = new THREE.MeshBasicMaterial({ ...comum, alphaMap: vertical, side: THREE.DoubleSide })
    // o anel no chão (32 lados)
    const gAnel = new THREE.RingGeometry(1 - ANIM_CHEGADA.destaque.anel.largura, 1, 32).rotateX(-Math.PI / 2)
    const mAnel = new THREE.MeshBasicMaterial({ ...comum, side: THREE.DoubleSide })
    // o brilho da lanterna (um sprite redondo)
    const mLanterna = new THREE.SpriteMaterial({ ...comum, map: redondo })
    // a porta: um retângulo de luz (o degradê de baixo pra cima, um pouco)
    const gPorta = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
    const mPorta = new THREE.MeshBasicMaterial({ ...comum, side: THREE.DoubleSide })
    return { vertical, redondo, gFeixe, mFeixe, gAnel, mAnel, mLanterna, gPorta, mPorta }
  }, [])
  useEffect(() => () => { for (const v of Object.values(r)) (v as { dispose?: () => void }).dispose?.() }, [r])
  const feixe = useRef<THREE.Mesh>(null), anel = useRef<THREE.Mesh>(null), lanterna = useRef<THREE.Sprite>(null), porta = useRef<THREE.Mesh>(null)
  const seq = useRef(-1), corPorta = useRef("")
  useFrame(() => {
    const fx = feixe.current, an = anel.current, la = lanterna.current, po = porta.current
    if (!fx || !an || !la || !po) return
    const t = agora(), D = ANIM_CHEGADA.destaque
    // ── o destaque ──
    const k = kDestaque(t)
    const ligado = k > 0
    fx.visible = an.visible = ligado
    la.visible = ligado && DESTAQUE.temLanterna
    if (ligado) {
      if (seq.current !== DESTAQUE.seq) {
        seq.current = DESTAQUE.seq
        r.mFeixe.color.set(DESTAQUE.cor); r.mAnel.color.set(DESTAQUE.cor); r.mLanterna.color.set(DESTAQUE.cor)
        fx.position.set(DESTAQUE.x, DESTAQUE.y, DESTAQUE.z); an.position.set(DESTAQUE.x, DESTAQUE.y + 0.3, DESTAQUE.z)
        la.position.set(DESTAQUE.lx, DESTAQUE.ly, DESTAQUE.lz)
      }
      const forte = DESTAQUE.forte, s = (t - DESTAQUE.t0)
      // acende rápido, segura, apaga no último terço
      const env = Math.min(1, s / 0.25) * (k > 0.66 ? 1 - (k - 0.66) / 0.34 : 1)
      const pulso = PORTA.reduz || !D.pulso ? 1 : 0.75 + 0.25 * Math.sin(s * D.pulso * Math.PI * 2)
      const rf = forte ? D.feixe.raioForte : D.feixe.raio, sobe = PORTA.reduz ? 1 : Math.min(1, s / D.sobe)
      fx.scale.set(rf, D.feixe.altura * (0.05 + 0.95 * sobe), rf)
      r.mFeixe.opacity = (forte ? D.feixe.brilhoForte : D.feixe.brilho) * env * pulso
      // o anel corre do pé do feixe pra fora (duas vezes no forte) e some
      const voltas = forte ? 2 : 1, ka = (k * voltas) % 1, ate = forte ? D.anel.ateForte : D.anel.ate
      const ra = D.anel.de + (ate - D.anel.de) * (1 - (1 - ka) * (1 - ka))
      an.scale.set(ra, 1, ra)
      r.mAnel.opacity = D.anel.brilho * (1 - ka) * env
      const tl = forte ? D.lanterna.tamanhoForte : D.lanterna.tamanho
      la.scale.set(tl * pulso, tl * pulso, 1)
      r.mLanterna.opacity = D.lanterna.brilho * env
    }
    // ── a porta de luz ──
    const kp = kPorta(t)
    po.visible = kp > 0.001
    if (po.visible) {
      const P = ANIM_CHEGADA.porta
      if (corPorta.current !== PORTA.cor) { corPorta.current = PORTA.cor; r.mPorta.color.set(PORTA.cor) }
      po.position.set(PORTA.x, PORTA.y, PORTA.z)
      po.rotation.set(0, Math.atan2(PORTA.ax, PORTA.az), 0)
      // abre de lado (a largura cresce) e acende junto
      po.scale.set(P.largura * (0.08 + 0.92 * kp), P.alturaPorta, 1)
      r.mPorta.opacity = P.brilho * kp
    }
  })
  return (
    <>
      <mesh ref={feixe} geometry={r.gFeixe} material={r.mFeixe} visible={false} frustumCulled={false} renderOrder={5} />
      <mesh ref={anel} geometry={r.gAnel} material={r.mAnel} visible={false} frustumCulled={false} renderOrder={5} />
      <sprite ref={lanterna} material={r.mLanterna} visible={false} renderOrder={6} />
      <mesh ref={porta} geometry={r.gPorta} material={r.mPorta} visible={false} frustumCulled={false} renderOrder={6} />
    </>
  )
}
