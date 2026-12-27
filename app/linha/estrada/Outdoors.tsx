"use client"

// OS OUTDOORS SURREALISTAS (17/10, LU2CA: "uns outdoors bem surrealistas,
// com formatos em point line, com telões animados com frases, mas tudo no
// indício da missão"). Cada um é uma escultura de pontos e linhas girando
// devagar no ar, presa por duas hastes finas, segurando um telão com a frase
// correndo. Perto do lugar de cada missão, o telão mostra o CHAMADO dela (o
// texto que o LU2CA já escreveu em missoes.ts); nas vias rápidas, a frase
// que ele mandou. Nenhuma frase nova é inventada aqui.

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import type { Mundo } from "./mundo"
import { pontoI } from "./pista"
import { Estatico, VIVO } from "./estatico"
import type { Natureza } from "../disco/cidadeLiberada"

// (ep. 8, a cidade liberada) com `natureza`, a fita de texto vira uma imagem de natureza
// (céu, folhas, água, aurora) e a `frase` passa como um aviso da cidade no meio dela
export interface Outdoor { via: number; u: number; lado: 1 | -1; frase: string; cor: string; forma: number; natureza?: Natureza }

// a frase do LU2CA (17/10) pros outdoors das vias rápidas
export const FRASE_GERAL = "vai lá amigo, presta atenção na historinha e vai ouvindo as músicas nas rádios"

const FORMAS = [
  () => new THREE.IcosahedronGeometry(5.5, 0),
  () => new THREE.OctahedronGeometry(6, 0),
  () => new THREE.DodecahedronGeometry(5.2, 0),
  () => new THREE.TorusKnotGeometry(3.6, 0.9, 40, 5, 2, 3),
  () => new THREE.TetrahedronGeometry(6.5, 0),
]

function telao(frase: string, cor: string) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 192
  const g = c.getContext("2d")!
  g.fillStyle = "#05030c"; g.fillRect(0, 0, c.width, c.height)
  g.font = `800 96px "Arial Black", system-ui, sans-serif`; g.textBaseline = "middle"
  g.shadowColor = cor; g.shadowBlur = 24; g.fillStyle = "#ffffff"
  // a frase repete até encher a fita (ela corre em loop)
  const peca = `${frase.toUpperCase()}   ◦   `
  const lw = g.measureText(peca).width
  for (let x = 0; x < c.width + lw; x += lw) g.fillText(peca, x, c.height / 2 + 4)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  t.repeat.set(0.45, 1)
  return t
}

// ── (ep. 8, 23/12, o dono) a cidade liberada: os telões "viram coisas insanas e maravilhosas
// simulando natureza, avisos importantes". Um canvas pintado UMA vez (nada por quadro: a fita
// corre no mesmo offset de sempre). A imagem fecha nas pontas (tudo é desenhado também uma
// largura pra cada lado), e o aviso passa uma vez por volta: natureza, aviso, natureza… ──
function pintarNatureza(g: CanvasRenderingContext2D, W: number, H: number, tipo: Natureza, sem: number) {
  let s = 977 + sem * 7919
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // o mesmo desenho em x, x−W e x+W: a fita emenda sem costura
  const tres = (x: number, f: (x: number) => void) => { f(x - W); f(x); f(x + W) }
  const grad = (cores: string[]) => { const gr = g.createLinearGradient(0, 0, 0, H); cores.forEach((c, i) => gr.addColorStop(i / (cores.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, W, H) }
  const onda = (x: number, k: number, fase: number) => Math.sin((x / W) * Math.PI * 2 * k + fase)
  if (tipo === "ceu") {
    // o céu abrindo: azul em cima, rosa e laranja no horizonte, o sol e as nuvens
    grad(["#3aa0ff", "#8fd0ff", "#ffc2d6", "#ffb066"])
    tres(W * (0.2 + r() * 0.6), (x) => {
      const sol = g.createRadialGradient(x, H * 0.72, 4, x, H * 0.72, H * 1.5)
      sol.addColorStop(0, "#fffbe0"); sol.addColorStop(0.18, "#ffe27a"); sol.addColorStop(1, "rgba(255,200,90,0)")
      g.fillStyle = sol; g.fillRect(x - H * 1.5, 0, H * 3, H)
    })
    for (let i = 0; i < 16; i++) {
      const cx = r() * W, cy = H * (0.14 + r() * 0.5), t = 22 + r() * 34
      g.fillStyle = `rgba(255,255,255,${0.55 + r() * 0.35})`
      tres(cx, (x) => { for (let b = 0; b < 5; b++) { g.beginPath(); g.ellipse(x + (b - 2) * t * 0.7, cy + ((b * 37) % 11) - 5, t * (0.75 + (b % 2) * 0.35), t * 0.42, 0, 0, Math.PI * 2); g.fill() } })
    }
    // um bando de pássaros
    g.strokeStyle = "rgba(20,30,60,0.75)"; g.lineWidth = 3
    for (let i = 0; i < 14; i++) { const x = r() * W, y = H * (0.15 + r() * 0.45), a = 7 + r() * 8; g.beginPath(); g.moveTo(x - a, y - a * 0.4); g.quadraticCurveTo(x - a * 0.4, y - a * 0.7, x, y); g.quadraticCurveTo(x + a * 0.4, y - a * 0.7, x + a, y - a * 0.4); g.stroke() }
  } else if (tipo === "folhas") {
    // a mata fechada: folhas de todo verde, umas flores no meio
    grad(["#0b3d1f", "#0f5a2a", "#083018"])
    const VERDES = ["#1f8f3f", "#2fb35a", "#57d67a", "#0f6b33", "#9be564", "#147a4a", "#c8f26a"]
    for (let i = 0; i < 230; i++) {
      const cx = r() * W, cy = r() * H, t = 16 + r() * 38, a = r() * Math.PI, cor = VERDES[Math.floor(r() * VERDES.length)]
      tres(cx, (x) => {
        g.save(); g.translate(x, cy); g.rotate(a)
        g.fillStyle = cor; g.beginPath(); g.moveTo(-t, 0); g.quadraticCurveTo(0, -t * 0.55, t, 0); g.quadraticCurveTo(0, t * 0.55, -t, 0); g.fill()
        g.strokeStyle = "rgba(0,40,10,0.45)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-t, 0); g.lineTo(t, 0); g.stroke()
        g.restore()
      })
    }
    const FLORES = ["#ff5fa8", "#ffd84a", "#ff7a3d", "#ffffff", "#c58bff"]
    for (let i = 0; i < 26; i++) {
      const cx = r() * W, cy = r() * H, t = 6 + r() * 7, cor = FLORES[Math.floor(r() * FLORES.length)]
      tres(cx, (x) => {
        g.fillStyle = cor
        for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * t, cy + Math.sin(a) * t, t * 0.72, 0, Math.PI * 2); g.fill() }
        g.fillStyle = "#fff4b0"; g.beginPath(); g.arc(x, cy, t * 0.55, 0, Math.PI * 2); g.fill()
      })
    }
  } else if (tipo === "agua") {
    // a água limpa: do fundo azul ao raso turquesa, as ondas e o brilho do sol nela
    grad(["#0a3f8f", "#0f7fc0", "#22c5d6", "#8ff0e0"])
    for (let l = 0; l < 13; l++) {
      const y0 = (H * (l + 0.5)) / 13, amp = 4 + r() * 7, k = 3 + Math.floor(r() * 6), fase = r() * 6.28
      g.strokeStyle = `rgba(255,255,255,${0.16 + r() * 0.3})`; g.lineWidth = 2 + r() * 3
      g.beginPath()
      for (let x = 0; x <= W; x += 8) { const y = y0 + onda(x, k, fase) * amp + onda(x, k * 2 + 1, fase * 1.7) * amp * 0.4; if (x) g.lineTo(x, y); else g.moveTo(x, y) }
      g.stroke()
    }
    g.fillStyle = "rgba(255,255,255,0.9)"
    for (let i = 0; i < 150; i++) { const x = r() * W, y = r() * H, t = 1 + r() * 3.2; g.beginPath(); g.ellipse(x, y, t * 2.6, t * 0.7, 0, 0, Math.PI * 2); g.fill() }
    // uns peixes passando
    for (let i = 0; i < 9; i++) {
      const cx = r() * W, cy = H * (0.2 + r() * 0.65), t = 12 + r() * 12
      g.fillStyle = ["#ffb347", "#ff6a8a", "#ffe45c"][i % 3]
      tres(cx, (x) => { g.beginPath(); g.ellipse(x, cy, t, t * 0.42, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x + t * 0.8, cy); g.lineTo(x + t * 1.6, cy - t * 0.5); g.lineTo(x + t * 1.6, cy + t * 0.5); g.fill() })
    }
  } else {
    // a aurora: a noite, as estrelas e as cortinas de luz verde e violeta
    grad(["#050318", "#0a0a2e", "#0b1838"])
    g.fillStyle = "#ffffff"
    for (let i = 0; i < 180; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2) }
    g.globalAlpha = 1
    const CORT = [["rgba(80,255,170,", 3, 0.2], ["rgba(150,110,255,", 5, 2.1], ["rgba(60,230,255,", 2, 4.0], ["rgba(255,90,200,", 7, 5.2]] as const
    g.globalCompositeOperation = "lighter"
    for (const [cor, k, fase] of CORT) {
      for (let x = 0; x < W; x += 4) {
        const topo = H * (0.22 + 0.16 * onda(x, k, fase) + 0.08 * onda(x, k * 3 + 1, fase * 2))
        const alt = H * (0.5 + 0.25 * onda(x, k + 2, fase + 1))
        const forca = 0.2 + 0.16 * (1 + onda(x, k * 9 + 2, fase * 3))
        const gr = g.createLinearGradient(0, topo, 0, topo + alt)
        gr.addColorStop(0, `${cor}0)`); gr.addColorStop(0.3, `${cor}${forca.toFixed(3)})`); gr.addColorStop(1, `${cor}0)`)
        g.fillStyle = gr; g.fillRect(x, topo, 4, alt)
      }
    }
    g.globalCompositeOperation = "source-over"
  }
}

function telaoNatureza(aviso: string, tipo: Natureza, sem: number) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 192
  const g = c.getContext("2d")!
  pintarNatureza(g, c.width, c.height, tipo, sem)
  // o aviso importante: uma vez na fita, numa faixa escura pra ler de longe
  g.font = `800 76px "Arial Black", system-ui, sans-serif`; g.textBaseline = "middle"
  const txt = `◦ ${aviso.toUpperCase()} ◦`
  const lw = Math.min(c.width * 0.42, g.measureText(txt).width), x0 = 70
  g.fillStyle = "rgba(4,6,18,0.62)"; g.beginPath(); g.roundRect(x0 - 30, 34, lw + 60, c.height - 68, 62); g.fill()
  g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 10; g.fillStyle = "#ffffff"
  g.fillText(txt, x0, c.height / 2 + 4, lw)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  t.repeat.set(0.45, 1)
  return t
}

// onde fica cada um (na pista, o rumo e a largura): um pórtico POR CIMA da rua (como os arcos do
// Crash e as placas do mapa antigo): ao lado, os prédios colados na calçada escondiam o telão
function onde(M: Mundo, o: Outdoor) {
  const C = M.vias[o.via], i = Math.max(0, Math.min(C.n - 1, Math.floor(o.u / 2)))
  const meia = Math.max(-C.esq[i], C.dir[i])
  // o telão olha pra quem vem pela rua
  return { meia, larg: Math.min(26, meia * 2 + 2), pos: pontoI(C, i, 0, 0, new THREE.Vector3()), rumo: Math.atan2(-C.tx[i], -C.tz[i]) }
}

// (26/12) as duas hastes finas do chão até o telão, de todos os outdoors, num desenho só (era um
// por outdoor): elas não se mexem; a cor de cada um vai nos vértices
function Hastes({ M, lista }: { M: Mundo; lista: Outdoor[] }) {
  const linhas = useMemo(() => {
    const pos: number[] = [], cor: number[] = [], c = new THREE.Color(), p = new THREE.Vector3(), m = new THREE.Matrix4()
    for (const o of lista) {
      const l = onde(M, o), hx = l.meia + 1.5
      m.makeRotationY(l.rumo).setPosition(l.pos)
      c.set(o.cor)
      for (const [x, y] of [[-hx, 0], [-hx, 13.5], [hx, 0], [hx, 13.5], [-hx, 13.5], [hx, 13.5]]) {
        p.set(x, y, 0).applyMatrix4(m)
        pos.push(p.x, p.y, p.z); cor.push(c.r, c.g, c.b)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3))
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false }))
  }, [M, lista])
  useEffect(() => () => { linhas.geometry.dispose(); (linhas.material as THREE.Material).dispose() }, [linhas])
  return <Estatico><primitive object={linhas} /></Estatico>
}

function Um({ M, o }: { M: Mundo; o: Outdoor }) {
  const escultura = useRef<THREE.Group>(null)
  const tela = useRef<THREE.MeshBasicMaterial>(null)
  const { pos, rumo, linhas, pontos, tex, larg } = useMemo(() => {
    const { pos, rumo, larg } = onde(M, o)
    const geo = FORMAS[o.forma % FORMAS.length]()
    const linhas = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), new THREE.LineBasicMaterial({ color: o.cor, toneMapped: false, transparent: true, opacity: 0.95 }))
    const pontos = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#ffffff", size: 0.9, toneMapped: false }))
    const tex = o.natureza ? telaoNatureza(o.frase, o.natureza, o.forma) : telao(o.frase, o.cor); tex.repeat.set(0.45 * (larg / 19), 1)
    return { pos, rumo, linhas, pontos, tex, larg }
  }, [M, o])
  // (ep. 8) a fita troca quando a cidade é liberada: a de antes sai da placa de vídeo
  useEffect(() => () => { tex.dispose(); linhas.geometry.dispose(); (linhas.material as THREE.Material).dispose(); pontos.geometry.dispose(); (pontos.material as THREE.Material).dispose() }, [tex, linhas, pontos])
  useFrame((st, dt) => {
    const m = tela.current?.map
    if (m) m.offset.x = (m.offset.x + dt * 0.035) % 1
    const e = escultura.current
    if (e) { e.rotation.y += dt * 0.25; e.rotation.x = Math.sin(st.clock.elapsedTime * 0.3 + o.forma) * 0.4; e.position.y = 22 + Math.sin(st.clock.elapsedTime * 0.8 + o.forma) * 0.8 }
  })
  return (
    <Estatico>
    <group position={pos} rotation-y={rumo}>
      <mesh position={[0, 11, 0]}>
        <planeGeometry args={[larg, 4.6]} />
        <meshBasicMaterial ref={tela} map={tex} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <group ref={escultura} userData={VIVO} position={[0, 22, 0]}>
        <primitive object={linhas} />
        <primitive object={pontos} />
      </group>
    </group>
    </Estatico>
  )
}

export function Outdoors({ M, lista }: { M: Mundo; lista: Outdoor[] }) {
  return <group matrixAutoUpdate={false}><Hastes M={M} lista={lista} />{lista.map((o, k) => <Um key={k} M={M} o={o} />)}</group>
}
