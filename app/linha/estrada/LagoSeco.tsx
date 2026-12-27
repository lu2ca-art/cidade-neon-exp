"use client"

// O LAGO SECO por cima do chão (21/12, o dono): o chão e a física são do lago.ts; aqui o
// que fica em cima dele, montado uma vez e juntado por material (poucas malhas, sem luz
// nova, sem sombra):
//   - (23/12) as bocas mergulham no chão (LAGO.bocas.mergulho) e cada uma tem A GRANDE TORNEIRA
//     em cima (aberta/fechada: TORNEIRAS, abaixo; +2 draw calls pras 3)
//   - AS BOCAS DOS TÚNEIS (as pétalas): os canos gigantes saindo da parede, no patamar
//     (LAGO.bocas). Dentro, o escuro e a luz lá no fim. Chegar na frente leva pros túneis
//     (chao.ts, naBoca → a página desce pras trincheiras, como a boca velha fazia)
//   - AS CENTRAIS DE SUCÇÃO na beira, nos rumos das torres, com os canos descendo a
//     parede até o fundo e saindo pra fora, pra cidade (LAGO.centrais)

import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { CRATERA, LAGO, beiraLago } from "../disco/historia"
import { chaoEm } from "./chao"
import { bocasDoLago, yDaBoca } from "./lago"
import { Estatico } from "./estatico"

const COR_TUNEL = "#9b8cff"
const COR_AGUA = "#4fc3ff"

// (23/12, o dono) AS GRANDES TORNEIRAS das bocas: abertas o jogo inteiro (a água corre do
// bico pro lago, o volante verde-água); no final do jogo alguém fecha (o volante fica
// vermelho e a água para). Ainda SEM ligação com o final: quem quiser fechar chama
// definirTorneiras(false). O desenho lê a mudança uma vez (nada por quadro além de comparar)
export const TORNEIRAS = { aberta: true }
export function definirTorneiras(aberta: boolean) { TORNEIRAS.aberta = aberta }
const COR_VOLANTE = { aberta: "#3dffa8", fechada: "#ff3d4f" }

// uma peça posta no mundo (a geometria já vai pro lugar: tudo junta numa malha só)
function por(g: THREE.BufferGeometry, m: THREE.Matrix4) {
  g.applyMatrix4(m)
  if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n }
  g.deleteAttribute("uv")
  if (!g.attributes.normal) g.computeVertexNormals()
  return g
}
function unir(gs: THREE.BufferGeometry[]) {
  const r = gs.length ? mergeGeometries(gs, false) : new THREE.BufferGeometry()
  gs.forEach((g) => g.dispose())
  return r ?? new THREE.BufferGeometry()
}

export function montarLagoSeco() {
  const concreto: THREE.BufferGeometry[] = [], neon: THREE.BufferGeometry[] = [], escuro: THREE.BufferGeometry[] = [], fim: THREE.BufferGeometry[] = []
  const agua: THREE.BufferGeometry[] = [], volante: THREE.BufferGeometry[] = [], jorro: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), um = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3()
  const R = LAGO.bocas.diametro / 2, L = LAGO.bocas.entra
  const mergulho = (LAGO.bocas.mergulho * Math.PI) / 180, T = LAGO.bocas.torneira
  // ── as bocas: o cano deitado, o eixo pra dentro da parede (local +z) ──
  for (const b of bocasDoLago()) {
    const y = yDaBoca(b.n), giro = Math.atan2(b.ax, b.az)
    // (23/12) o cano mergulha pra dentro do chão (o pé da boca é o pivô; o chão desce junto: lago.ts, rampaBoca)
    const base = new THREE.Matrix4().compose(p.set(b.x, y, b.z), q.setFromEuler(e.set(mergulho, giro, 0, "YXZ")), um)
    // A TORNEIRA: em pé no chão, em cima do cano (sem o mergulho), o bico virado pro lago
    const reta = new THREE.Matrix4().compose(p.set(b.x, y, b.z), q.setFromEuler(e.set(0, giro, 0)), um)
    const zT = 4, topo = 2 * R + T.altura // o pé na testa do cano, o topo acima dele
    const pe = 2 * R * Math.cos(mergulho) - zT * Math.sin(mergulho) - 2 // o pé: em cima do cano (não passa pela boca)
    concreto.push(por(new THREE.CylinderGeometry(3.2, 4.2, topo - pe, 14).translate(0, (topo + pe) / 2, zT), m.copy(reta))) // o cano que sobe
    concreto.push(por(new THREE.CylinderGeometry(4.6, 4.6, 5, 14).translate(0, topo - 2.5, zT), m.copy(reta))) // a caixa do registro
    concreto.push(por(new THREE.CylinderGeometry(2.6, 2.6, T.bico, 12).rotateX(Math.PI / 2).translate(0, topo - 4, zT - T.bico / 2), m.copy(reta))) // o bico, pro lago
    concreto.push(por(new THREE.CylinderGeometry(2.6, 3.2, 6, 12).translate(0, topo - 7, zT - T.bico), m.copy(reta))) // a ponta, virada pra baixo
    // o volante (em cima do registro): o aro e 4 raios
    volante.push(por(new THREE.TorusGeometry(T.volante, 0.9, 6, 32).rotateX(Math.PI / 2).translate(0, topo + 2.5, zT), m.copy(reta)))
    for (let k = 0; k < 2; k++) volante.push(por(new THREE.BoxGeometry(T.volante * 2, 0.9, 0.9).rotateY((k * Math.PI) / 2).translate(0, topo + 2.5, zT), m.copy(reta)))
    volante.push(por(new THREE.CylinderGeometry(0.8, 0.8, 3, 8).translate(0, topo + 1, zT), m.copy(reta)))
    // a água caindo do bico até o chão (aberta)
    const queda = topo - 10
    jorro.push(por(new THREE.CylinderGeometry(1.8, 3.4, queda, 12, 1, true).translate(0, queda / 2, zT - T.bico), m.copy(reta)))
    const cano = (r: number, z0: number, z1: number, aberto = true) => new THREE.CylinderGeometry(r, r, z1 - z0, 40, 1, aberto).rotateX(Math.PI / 2).translate(0, R, (z0 + z1) / 2)
    // a casca de concreto (por fora: entra na parede bem além do fundo escuro)
    concreto.push(por(cano(R + 1.6, -6, L + 40), m.copy(base)))
    // a borda da boca: um anel grosso (a testa do cano)
    concreto.push(por(new THREE.TorusGeometry(R + 1.2, 1.8, 10, 48).translate(0, R, -6), m.copy(base)))
    // o neon da boca e os anéis lá dentro
    neon.push(por(new THREE.TorusGeometry(R - 0.6, 0.25, 6, 64).translate(0, R, -6.6), m.copy(base)))
    for (const z of [6, 16, 26]) neon.push(por(new THREE.TorusGeometry(R - 0.4, 0.14, 5, 48).translate(0, R, z), m.copy(base)))
    // dentro: o escuro (só as faces de dentro) e a luz no fim
    const dentro = new THREE.CylinderGeometry(R, R, L + 5, 40, 1, true).rotateX(Math.PI / 2).translate(0, R, (L - 5) / 2)
    dentro.scale(-1, 1, 1) // vira as faces pra dentro
    escuro.push(por(dentro, m.copy(base)))
    escuro.push(por(new THREE.CircleGeometry(R, 40).rotateY(Math.PI).translate(0, R, L), m.copy(base)))
    fim.push(por(new THREE.CircleGeometry(R * 0.55, 32).rotateY(Math.PI).translate(0, R, L - 0.4), m.copy(base)))
  }
  // ── as centrais de sucção: na beira, nos rumos das torres; o cano desce a parede até o
  // fundo (seguindo o chão, um pouco acima) e sai pra fora, pra cidade ──
  const rc = LAGO.centrais.cano
  for (const g of LAGO.centrais.rumos) {
    const a = (g * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), B = beiraLago(a)
    const ponto = (d: number) => { const x = CRATERA.x + ca * d, z = CRATERA.z + sa * d; return new THREE.Vector3(x, chaoEm(x, z) + rc * 0.8, z) }
    // o cano: do fundo plano até a beira e mais 260 m pra fora (o chão de fora)
    const pts: THREE.Vector3[] = []
    for (let d = LAGO.fundoPlano * 0.85; d < B + 260; d += 12) pts.push(ponto(d))
    // na beira o chão cai a pique: o cano passa por cima da quina
    const curva = new THREE.CatmullRomCurve3(pts)
    concreto.push(por(new THREE.TubeGeometry(curva, pts.length * 2, rc, 14, false), m.identity()))
    // os anéis de reforço (neon da água) a cada ~72 m
    for (let i = 2; i < pts.length - 1; i += 6) {
      const t = curva.getTangent(i / (pts.length - 1)), o = pts[i]
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)
      agua.push(por(new THREE.TorusGeometry(rc + 0.5, 0.35, 4, 16), m.compose(o, q, um)))
    }
    // a casa da central na beira: um bloco largo, virado pro lago, e a torre de sucção
    const xb = CRATERA.x + ca * (B + 28), zb = CRATERA.z + sa * (B + 28), yb = chaoEm(xb, zb)
    const giro = Math.atan2(ca, sa)
    const casa = new THREE.Matrix4().compose(p.set(xb, yb, zb), q.setFromEuler(e.set(0, giro, 0)), um)
    concreto.push(por(new THREE.BoxGeometry(70, 26, 38).translate(0, 13, 0), m.copy(casa)))
    concreto.push(por(new THREE.CylinderGeometry(9, 11, 64, 16).translate(-22, 32, 0), m.copy(casa)))
    concreto.push(por(new THREE.CylinderGeometry(9, 11, 52, 16).translate(22, 26, 0), m.copy(casa)))
    agua.push(por(new THREE.BoxGeometry(70.4, 1.2, 38.4).translate(0, 24, 0), m.copy(casa)))
    agua.push(por(new THREE.TorusGeometry(10, 0.6, 6, 24).rotateX(Math.PI / 2).translate(-22, 60, 0), m.copy(casa)))
    agua.push(por(new THREE.TorusGeometry(10, 0.6, 6, 24).rotateX(Math.PI / 2).translate(22, 48, 0), m.copy(casa)))
  }
  return { concreto: unir(concreto), neon: unir(neon), escuro: unir(escuro), fim: unir(fim), agua: unir(agua), volante: unir(volante), jorro: unir(jorro) }
}

export function LagoSeco() {
  const d = useMemo(() => ({
    geo: montarLagoSeco(),
    mats: {
      concreto: new THREE.MeshStandardMaterial({ color: "#5a5560", roughness: 0.9, emissive: "#1a1622", emissiveIntensity: 0.6 }),
      neon: new THREE.MeshBasicMaterial({ color: COR_TUNEL, toneMapped: false }),
      escuro: new THREE.MeshBasicMaterial({ color: "#0b0812" }),
      fim: new THREE.MeshBasicMaterial({ color: "#ffb36b", transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      agua: new THREE.MeshBasicMaterial({ color: COR_AGUA, toneMapped: false }),
      volante: new THREE.MeshBasicMaterial({ color: TORNEIRAS.aberta ? COR_VOLANTE.aberta : COR_VOLANTE.fechada, toneMapped: false }),
      jorro: new THREE.MeshBasicMaterial({ color: COR_AGUA, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
    },
  }), [])
  // aberta/fechada: só quando muda (o volante troca de cor, a água some)
  const jorroRef = useRef<THREE.Mesh>(null)
  const visto = useRef(TORNEIRAS.aberta)
  useFrame(() => {
    if (visto.current === TORNEIRAS.aberta) return
    visto.current = TORNEIRAS.aberta
    d.mats.volante.color.set(TORNEIRAS.aberta ? COR_VOLANTE.aberta : COR_VOLANTE.fechada)
    if (jorroRef.current) jorroRef.current.visible = TORNEIRAS.aberta
  })
  useEffect(() => () => {
    Object.values(d.geo).forEach((g) => g.dispose())
    Object.values(d.mats).forEach((m) => m.dispose())
  }, [d])
  return (
    <Estatico>
      <mesh geometry={d.geo.concreto} material={d.mats.concreto} />
      <mesh geometry={d.geo.neon} material={d.mats.neon} />
      <mesh geometry={d.geo.escuro} material={d.mats.escuro} />
      <mesh geometry={d.geo.fim} material={d.mats.fim} />
      <mesh geometry={d.geo.agua} material={d.mats.agua} />
      <mesh geometry={d.geo.volante} material={d.mats.volante} />
      <mesh ref={jorroRef} geometry={d.geo.jorro} material={d.mats.jorro} visible={TORNEIRAS.aberta} />
    </Estatico>
  )
}
