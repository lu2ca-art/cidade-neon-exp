"use client"
/* eslint-disable react-hooks/immutability -- three.js: o piloto, os rivais e a câmera mudam a cada passo */

// As trincheiras (T11 + T13): os túneis, as raízes da cidade-árvore. (05/11)
// Uma rede grande: 5 rios secos em pentágono, a galeria do atalho e a rampa da
// descida (a porta de entrada); nos encontros, os salões: 3 torres que sobem pra
// rua, o salão do metrô e o do grafite (docs/tuneis.md). As paredes são curvas:
// dá pra subir nelas e, rápido o bastante, voar da borda e voltar.
// T13: a corrida. Escolhe BMX, patins ou skate; larga na TORRE 1, passa pelos
// 5 rios (um portão em cada) e chega de volta, contra 3 rivais e o próprio
// fantasma (o recorde, salvo no aparelho).
// T63: moram DENTRO do jogo. O /linha monta este componente quando o jogador
// desce a boca do túnel no subúrbio (noJogo: a missão pegada e a subida de
// volta); /teste/trincheiras segue só fora da produção, pros testes e medições.
//
// Desempenho: a física anda em passos fixos de 1/120 s e a tela interpola
// (o relógio do jogo); o mapa sai em pedaços (trechos de ~200 m e os salões, até
// 6 desenhos cada, materiais divididos) e só os pedaços perto da câmera aparecem
// (o resto está na névoa); sem luz de ponto; a corrida soma 7 portões, o trilho
// e até 4 corredores (um desenho cada).
// ?medir expõe __gl/__cena/__cam/__estado; ?auto liga o piloto automático;
// ?livre (ou ?auto sozinho) = passeio sem corrida; ?veiculo=bmx|patins|skate
// larga direto; ?corrida com ?auto: mostra a escolha e o piloto corre.
// T14: a MOTO é o 4º cartão, trancado (as motos chegam depois); ?motos libera
// (e ?motos&veiculo=moto larga direto). ?parede: o piloto automático da moto
// anda nas paredes. 4 motos rivais, 2 voltas, tranco.

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import * as THREE from "three"
import { Cinema } from "@/app/linha/estrada/Cinema"
import { Patinador } from "@/app/linha/estrada/Patins"
import { QUALIDADE } from "@/app/linha/estrada/qualidade"
import { montarPatins, vib } from "@/app/linha/som-carro"
import { DPR, ResolucaoDinamica } from "@/app/linha/estrada/resolucao"
import {
  CHECKPOINTS, CHEGADA, CORRIDA, CUM, FISICA, INFO, LARGADA, VEICULOS,
  criarRivais, lerRecordes, naVolta, poseFantasma, relogio,
  type Pose, type Recorde, type Veiculo,
} from "./corrida"
import {
  CONTAGEM, PARADO, PASSO, corridaInicial, entradaControle, estadoInicial, passo, passoCorrida, piloto,
  type Corrida, type Entrada, type Estado, type Fase,
} from "./fisica"
import { montarPedacos, texturaAtlas } from "./geo"
import { geoCorredor, geoPortao, geoTrilho } from "./geoCorrida"
import { atualizarChao, materialChao, materialPlantas } from "./ChaoCristal"
import { HALFPIPE, anguloTruque } from "./halfpipe"
import { AVENIDAS, COR_TORRE, CURVA, LEITO, LIMITES, NOME_AVENIDA, NOME_SALAO, PORTAS, SALAO_LARGADA, SALOES, TETO, TORRES, VOLTA, ondeEsta, perfil } from "./mapa"
import type { MemToque } from "../estrada/controle"
import { Ciclista, Motoqueiro, Skatista, type Manobra } from "./Pilotos"
import "./trincheiras.css"
import { RioDepois } from "./RioDepois"
import { TremTuneis } from "./TremTuneis"
import { FINAL_VIVO } from "../disco/final"
import { Cadeado, Trancado } from "../Trancado"
import { TRANCA_MOTO, naMoto } from "../estrada/zonas"
import { SEGUNDOS_CABINE, lembrarVeiculoTunel, rotuloSubir, veiculoTunel } from "../disco/elevadores"
import { TERROR, marcarTerrorVisto, terrorVisto } from "../disco/terror"
import { PocoTerror } from "./PocoTerror"
import { EntradasElevador } from "../disco/Elevadores3D"
import { FOV_PAREDE, PAREDE_ABERTA } from "./atlasParedes"
import { ParedesPintadas } from "./ParedesPintadas"
import { PalcoTuneis } from "./PalcoTuneis"
import { BRISA, brisaEm, noSonho, suave } from "../brisa/brisa"
import { MULTIVERSO, ouvirMultiverso, tocarPortal } from "../brisa/multiverso"
import { SalaMultiverso } from "../brisa/SalaMultiverso"
import { HyperTunel } from "./HyperTunel"
import { naFluxo } from "./fluxo"
import { PortaisParede } from "./PortaisParede"
import { DRIFT } from "./drift"
import { atalhosLiberados } from "../../teste/atalhos"

const NEVOA = "#1a0f24"
const NEVOA_LONGE = 340 // a névoa fecha aqui
// (23/12) a câmera que olha a rota: mira o ponto da volta `frente` m adiante e
// olha `olha` m naquela direção; entra entre velMin e velMin + velFaixa (m/s)
const POSE_MAPA: Pose = { x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 } // (24/12) o ponto do mapa no fluxo
const CAM_ROTA = { frenteMin: 10, frenteVel: 0.6, frenteMax: 40, frenteHyper: 70, olha: 30, velMin: 14, velFaixa: 18 } as const
const VER = NEVOA_LONGE + 20 // os pedaços mais longe que isto da câmera não desenham

// (06/11) depois do final o rio corre: o "RIO SECO A" vira "RIO A"
// (23/12) o balanço do piloto (pêndulo, rad) e a câmera do hyperlapse (o dono: "o
// mundo corre; o piloto vai calmo, surfando a onda do espaço-tempo, balançando solto")
const BALANCO = { normal: 0.18, hyper: 0.95, mola: 16, amort: 1.4, agacha: 0.86, velHyper: 7 } as const
const CAM_HYPER = { segue: 2.2, olha: 3.5, rola: 0.12 } as const
const EIXO_Z = new THREE.Vector3(0, 0, 1)
// (23/12, o tubo) a câmera fica dentro do tubo (folga m da parede); no salão, como antes
function prenderNoTubo(v: THREE.Vector3, folga: number) {
  const oc = ondeEsta(v.x, v.z)
  if (oc.tipo === "praca") {
    if (oc.e > 1.5) { v.x -= oc.nx * (oc.e - 1.5); v.z -= oc.nz * (oc.e - 1.5) }
    v.y = Math.min(TETO - 1, Math.max(v.y, perfil(Math.min(oc.e, 1.5)).y + 1.4))
    return
  }
  const d = oc.e + LEITO, dy = v.y - CURVA, r = Math.hypot(d, dy), lim = CURVA - folga
  if (r <= lim) return
  const k = lim / r
  v.x -= oc.nx * (d - d * k); v.z -= oc.nz * (d - d * k); v.y = CURVA + dy * k
}
function nomeDe(o: Estado["onde"]) { return o.tipo === "praca" ? NOME_SALAO[o.i] : FINAL_VIVO.feito ? NOME_AVENIDA[o.i].replace("SECO ", "") : NOME_AVENIDA[o.i] }

const PORTOES = [LARGADA, ...CHECKPOINTS, CHEGADA]
type Painel = { recordeAntes: number | null; fantasma: boolean; resultado: Corrida["resultado"]; parciais: number[] }

function Mundo({ rodada, st, entrada, toque, auto, parede, veiculo, corrida, mudouFase }: {
  toque: React.MutableRefObject<boolean> // (23/12) o toque rápido (a manobra no ar, o impulso do loop): vale um passo
  rodada: number; st: React.MutableRefObject<Estado>; entrada: React.MutableRefObject<Entrada>; auto: boolean; parede: boolean; veiculo: Veiculo
  corrida: React.MutableRefObject<Corrida>; mudouFase: (f: Fase) => void
}) {
  const { scene, camera, gl } = useThree()
  // o mapa em pedaços (montado uma vez) e os materiais, um de cada pra todos os pedaços
  const pedacos = useMemo(() => montarPedacos(), [])
  const tex = useMemo(() => texturaAtlas(), [])
  const mats = useMemo(() => ({
    concreto: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }),
    atlas: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, toneMapped: false }),
    vidro: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    poeira: new THREE.PointsMaterial({ color: "#ffcf8a", size: 0.09, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
    raiz: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: "#0d3a30", emissiveIntensity: 0.6 }),
    // (23/12) o leito de cristais e as plantas das bordas (ChaoCristal.ts)
    chao: materialChao(), plantas: materialPlantas(),
  }), [tex])
  useEffect(() => () => {
    for (const p of pedacos) for (const g of [p.concreto, p.neon, p.vidro, p.atlas, p.raizes, p.poeira, p.chao, p.plantas]) g?.dispose()
    for (const m of Object.values(mats)) m.dispose()
    tex.dispose()
  }, [pedacos, mats, tex])
  const grupos = useRef<(THREE.Group | null)[]>([])
  const portoes = useMemo(() => PORTOES.map(geoPortao), [])
  const trilho = useMemo(() => geoTrilho(), [])
  const corpos = useMemo(() => criarRivais(veiculo).map((r) => geoCorredor(r.veiculo, r.cor)), [veiculo])
  const corpoFantasma = useMemo(() => geoCorredor(veiculo, "#bff6ff"), [veiculo])
  const corpo = useRef<THREE.Group>(null)
  const rivaisRef = useRef<(THREE.Mesh | null)[]>([])
  const fantasmaRef = useRef<THREE.Mesh>(null)
  const portaoMat = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const ultCp = useRef(-1)
  const acc = useRef(0)
  const cam = useRef({ p: new THREE.Vector3(), olhar: new THREE.Vector3(), ok: false, u: new THREE.Vector3(0, 1, 0) })
  const hyperAntes = useRef(false)
  const sonhoMarca = useRef(0)
  const balanco = useRef({ a: 0, v: 0 })
  const luzes = useRef<THREE.Group>(null)
  const tmp = useMemo(() => ({ q: new THREE.Quaternion(), qy: new THREE.Quaternion(), n: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), alvo: new THREE.Vector3(), olha: new THREE.Vector3(), pose: { x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 } as Pose, fp: { x: 0, z: 0, y: 0, yaw: 0 }, m: new THREE.Matrix4(), f: new THREE.Vector3(), w: new THREE.Vector3(), r: new THREE.Vector3() }), [])
  const V = FISICA[veiculo]
  const emCorrida = corrida.current.fase !== "livre"
  // (T62) de patins: o barulhinho das rodas de gel; no ar, o vento neon (o mesmo som do patins da rua)
  const somPatins = useRef<ReturnType<typeof montarPatins>>(null)
  useEffect(() => {
    if (veiculo !== "patins") return
    const som = montarPatins()
    somPatins.current = som
    return () => { som?.parar(); somPatins.current = null }
  }, [veiculo])

  useEffect(() => {
    scene.fog = new THREE.Fog(NEVOA, 40, NEVOA_LONGE)
    scene.background = new THREE.Color(NEVOA)
    const w = window as unknown as Record<string, unknown>
    if (/[?&]medir/.test(location.search)) { w.__cena = scene; w.__gl = gl; w.__cam = camera }
    return () => { scene.fog = null }
  }, [scene, gl, camera])
  // nova largada (ou troca de veículo): a câmera pula pro piloto, os portões se refazem
  useEffect(() => { cam.current.ok = false; ultCp.current = -1; acc.current = 0 }, [rodada])
  // (21/12) saiu dos túneis: a brisa não fica ligada
  useEffect(() => () => { BRISA.ativo = false; BRISA.alvo = 0; BRISA.a = 0; camera.up.set(0, 1, 0) }, [camera])

  useFrame((_, dtq) => {
    const s = st.current, c = corrida.current
    // o relógio: passos fixos; a tela interpola entre o passo de antes e o de agora
    acc.current = Math.min(acc.current + Math.min(dtq, 0.1), 0.25)
    // (08/11) pintando uma parede livre: o piloto para e a câmera vai até ela
    const par = PAREDE_ABERTA.l
    const travado = c.fase === "contagem" || c.fase === "escolha" || !!par
    // (23/12) um portal do flashback aberto: a corrida (e o relógio) pausam
    if (MULTIVERSO.aberto) acc.current = 0
    while (acc.current >= PASSO) {
      let ent = c.fase === "chegou" ? PARADO : auto ? piloto(s, !parede) : entrada.current
      if (toque.current && !travado) { ent = { ...ent, pulo: true }; toque.current = false }
      passo(s, ent, PASSO, V, travado, c.fase === "livre" ? s.dist : c.tempo + (CONTAGEM - c.conta))
      if (c.fase !== "livre") passoCorrida(c, s, PASSO, veiculo, mudouFase)
      acc.current -= PASSO
    }
    // (23/12) no multiverso as rodas calam (a corrida está parada)
    if (MULTIVERSO.aberto) somPatins.current?.atualizar(0, false, false)
    else somPatins.current?.atualizar(Math.hypot(s.vx, s.vz) / V.vmax, !s.ar && !travado, s.ar)
    // (24/12) entrando/saindo do túnel do fluxo o piloto salta de lugar: sem interpolar, a câmera vai junto
    const saltou = s.hyper !== hyperAntes.current
    if (saltou) { hyperAntes.current = s.hyper; cam.current.ok = false; cam.current.u.set(s.ux, s.uy, s.uz) }
    const k = saltou ? 1 : acc.current / PASSO
    const x = s.ant.x + (s.x - s.ant.x) * k, z = s.ant.z + (s.z - s.ant.z) * k, y = s.ant.y + (s.y - s.ant.y) * k
    let dy = s.yaw - s.ant.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy))
    const yaw = s.ant.yaw + dy * k
    // (21/12) a brisa: o túnel cósmico em volta do piloto quando está no hyperlapse
    brisaEm(x, y, z, s.hyper)
    // (23/12) no sonho o mundo sai da câmera: o piloto e as luzes dele ficam (camada SONHO)
    if (BRISA.a > 0 && (sonhoMarca.current++ % 30 === 0)) { noSonho(corpo.current); noSonho(luzes.current) }
    const g = corpo.current
    if (g) {
      if (g.visible === !!par) g.visible = !par // o piloto não fica na frente da parede
      g.position.set(x, y, z)
      // de pé em relação à parede: inclina junto com a curva
      tmp.n.set(-s.nx * s.incl, 1, -s.nz * s.incl).normalize()
      tmp.q.setFromUnitVectors(tmp.up, tmp.n)
      tmp.qy.setFromAxisAngle(tmp.up, yaw)
      g.quaternion.copy(tmp.q).multiply(tmp.qy)
      if (s.muro || s.ar || s.hyper) {
        // (23/12, o half-pipe) de pé na superfície (a normal dela) e o nariz pra onde anda;
        // no ar, a manobra do toque gira o corpo; no hyperlapse, o balanço solto do surfe
        tmp.n.set(s.ux, s.uy, s.uz).normalize()
        if (s.muro) tmp.f.set(s.vx, s.vy, s.vz); else tmp.f.set(Math.sin(yaw), 0, Math.cos(yaw))
        tmp.f.addScaledVector(tmp.n, -tmp.f.dot(tmp.n))
        if (tmp.f.lengthSq() < 1e-6) tmp.f.set(-tmp.n.y, tmp.n.x, 0)
        tmp.f.normalize()
        if (s.muro && s.deriva) tmp.f.applyAxisAngle(tmp.n, s.deriva) // (23/12) o drift na parede: o nariz fora do rumo
        tmp.r.crossVectors(tmp.n, tmp.f).normalize()
        tmp.f.crossVectors(tmp.r, tmp.n).normalize()
        tmp.m.makeBasis(tmp.r, tmp.n, tmp.f)
        g.quaternion.setFromRotationMatrix(tmp.m)
        const ta = anguloTruque(s.truque)
        if (ta) { tmp.w.set(s.truque!.tipo === "360" ? 0 : s.truque!.tipo === "MORTAL" ? 1 : 0, s.truque!.tipo === "360" ? 1 : 0, s.truque!.tipo === "PARAFUSO" ? 1 : 0); g.quaternion.multiply(tmp.qy.setFromAxisAngle(tmp.w, ta)) }
      }
      // o balanço (pêndulo): no hyperlapse, largo e solto, do tamanho que o jogador quiser
      {
        const b = balanco.current, alvo = steer() * (s.hyper ? BALANCO.hyper : BALANCO.normal), dd = Math.min(dtq, 0.05)
        b.v += (BALANCO.mola * (alvo - b.a) - BALANCO.amort * b.v) * dd; b.a += b.v * dd
        if (Math.abs(b.a) > 1e-3) g.quaternion.multiply(tmp.qy.setFromAxisAngle(EIXO_Z, -b.a))
        const agacha = s.hyper ? BALANCO.agacha : 1
        if (Math.abs(g.scale.y - agacha) > 1e-3) g.scale.y += (agacha - g.scale.y) * (1 - Math.exp(-dtq * 3))
      }
      if (s.parede) {
        // T14: na parede, as rodas na parede e o nariz na direção em que anda (subindo ou descendo)
        tmp.f.set(Math.sin(yaw), 0, Math.cos(yaw))
        tmp.w.crossVectors(tmp.f, tmp.n).normalize(); if (tmp.w.y < 0) tmp.w.negate()
        const a = Math.max(-0.6, Math.min(0.6, s.pitch))
        tmp.f.multiplyScalar(Math.cos(a)).addScaledVector(tmp.w, Math.sin(a))
        tmp.f.addScaledVector(tmp.n, -tmp.f.dot(tmp.n)).normalize()
        tmp.r.crossVectors(tmp.n, tmp.f).normalize()
        tmp.m.makeBasis(tmp.r, tmp.n, tmp.f)
        g.quaternion.setFromRotationMatrix(tmp.m)
      }
    }
    if (emCorrida) {
      // os rivais (interpolados igual) e o fantasma
      for (let i = 0; i < c.rivais.length; i++) {
        const r = c.rivais[i]
        const m = rivaisRef.current[i]; if (!m) continue
        const p = naVolta(r.ant.d + (r.d - r.ant.d) * k, r.ant.lado + (r.lado - r.ant.lado) * k, tmp.pose)
        m.position.set(p.x, p.y, p.z)
        tmp.n.set(-p.nx * p.incl, 1, -p.nz * p.incl).normalize()
        tmp.q.setFromUnitVectors(tmp.up, tmp.n); tmp.qy.setFromAxisAngle(tmp.up, p.yaw)
        m.quaternion.copy(tmp.q).multiply(tmp.qy)
      }
      const f = fantasmaRef.current
      if (f) {
        const ok = !!c.fantasma && (c.fase === "correndo" || c.fase === "chegou") && poseFantasma(c.fantasma.rastro, c.tempo, tmp.fp)
        f.visible = ok
        if (ok) { f.position.set(tmp.fp.x, tmp.fp.y, tmp.fp.z); f.rotation.set(0, tmp.fp.yaw, 0) }
      }
      // os portões: o próximo acende, os passados ficam verdes e fracos
      if (ultCp.current !== c.cp) {
        ultCp.current = c.cp
        portaoMat.current.forEach((mat, i) => {
          if (!mat) return
          const prox = i > 0 && (i <= CHECKPOINTS.length ? i - 1 === c.cp : c.cp === CHECKPOINTS.length)
          const passou = i === 0 || (i <= CHECKPOINTS.length && i - 1 < c.cp)
          mat.color.set(passou ? "#4dffa0" : PORTOES[i].cor)
          mat.opacity = prox ? 1 : passou ? 0.18 : 0.3
        })
      }
    }
    // a câmera atrás, um pouco acima; não entra na parede nem no vidro
    const fx = Math.sin(yaw), fz = Math.cos(yaw)
    // (21/12) no hyperlapse a velocidade passa de 1000 m/s: a câmera não se afasta
    // mais que a 40 m/s e (abaixo) segue presa ao piloto, sem ficar pra trás
    const vel = Math.hypot(s.vx, s.vz), vc = Math.min(vel, 40)
    // (23/12, o dono: "a câmera tem que apontar pra frente, na rota, mostrando a
    // pista") correndo rápido no sentido da volta (e sempre no hyperlapse) a
    // câmera mira a rota lá na frente (CAM_ROTA), não o nariz do piloto
    let rx = fx, rz = fz, wr = 0, ry = y
    if (emCorrida || s.hyper) {
      const frente = s.hyper ? CAM_ROTA.frenteHyper : Math.min(CAM_ROTA.frenteMax, CAM_ROTA.frenteMin + vel * CAM_ROTA.frenteVel)
      if (s.hyper) naFluxo(s.hyperD + frente, tmp.pose); else naVolta(CUM[s.iVolta] + frente, 0, tmp.pose)
      const ax = tmp.pose.x - x, az = tmp.pose.z - z, al = Math.hypot(ax, az) || 1
      rx = ax / al; rz = az / al; ry = tmp.pose.y
      const indo = vel > 0.5 ? (s.vx * rx + s.vz * rz) / vel : 0
      const sat = (u: number) => Math.max(0, Math.min(1, u))
      wr = s.hyper ? 1 : sat((vel - CAM_ROTA.velMin) / CAM_ROTA.velFaixa) * sat((indo - 0.3) / 0.4)
    }
    let cx = fx + (rx - fx) * wr, cz = fz + (rz - fz) * wr
    const cl = Math.hypot(cx, cz) || 1; cx /= cl; cz /= cl
    const longe = 7.4 + vc * 0.05 - wr * 1.0 // (23/12, o dono: "o tubo achatado") mais atrás e mais alto: o tubo se lê redondo
    // (23/12, o half-pipe) "em cima" do piloto é a normal da superfície (na parede, no teto)
    const camU = cam.current.u.lerp(tmp.w.set(s.ux, s.uy, s.uz), 1 - Math.exp(-dtq * 4)), alto = 4.4 + vc * 0.012 - wr * 0.6
    tmp.alvo.set(x - cx * longe + camU.x * alto, y + camU.y * alto, z - cz * longe + camU.z * alto)
    if (!s.hyper) prenderNoTubo(tmp.alvo, 1.4)
    tmp.olha.set(x + fx * 5 + camU.x * 1.3, y + camU.y * 1.3, z + fz * 5 + camU.z * 1.3)
    if (wr > 0) { const lf = CAM_ROTA.olha; tmp.olha.lerp(tmp.r.set(x + rx * lf, Math.max(y, ry) + 1.1, z + rz * lf), wr) }
    if (par) { tmp.alvo.set(par.x + par.nx * PAREDE_ABERTA.d, par.y, par.z + par.nz * PAREDE_ABERTA.d); tmp.olha.set(par.x, par.y, par.z) }
    // (23/12, o dono: "o mundo corre; o piloto, calmo") no hyperlapse a câmera segue devagar
    // (23/12) a 13 000 km/h a volta passa em ~1 s: quanto mais rápido, mais firme a câmera segue a curva
    const rapido = s.hyper ? Math.max(1, vel / DRIFT.vHyper) : 1
    const cm = cam.current, kk = 1 - Math.exp(-dtq * (s.hyper ? CAM_HYPER.segue * rapido : 7))
    // (21/12) a câmera suaviza em relação ao piloto (não ao mundo): a 1000 m/s
    // ela ficaria 140 m pra trás. cm.p/cm.olhar = onde está em relação a (x, y, z)
    tmp.alvo.x -= x; tmp.alvo.y -= y; tmp.alvo.z -= z; tmp.olha.x -= x; tmp.olha.y -= y; tmp.olha.z -= z
    if (!cm.ok) { cm.p.copy(tmp.alvo); cm.olhar.copy(tmp.olha); cm.ok = true }
    cm.p.lerp(tmp.alvo, kk); cm.olhar.lerp(tmp.olha, 1 - Math.exp(-dtq * (s.hyper ? CAM_HYPER.olha * rapido : 12)))
    camera.position.set(cm.p.x + x, cm.p.y + y, cm.p.z + z)
    // (23/12, o loop) a câmera atrasada não sai pelo vidro nem pelo chão
    if (!s.hyper) prenderNoTubo(camera.position, 1.0)
    tmp.r.set(cm.olhar.x + x, cm.olhar.y + y, cm.olhar.z + z)
    // (23/12, o dono: "o teto está invertendo a direção") a câmera gira junto com o piloto:
    // o "em cima" da tela é o "em cima" dele (no teto também), e a esquerda dele fica na esquerda da tela
    camera.up.copy(camU).normalize(); camera.lookAt(tmp.r)
    if (s.hyper) camera.rotateZ(balanco.current.a * CAM_HYPER.rola) // inclina de leve junto com o balanço
    // só os pedaços perto da câmera desenham (o resto já sumiu na névoa)
    for (let i = 0; i < pedacos.length; i++) {
      const gr = grupos.current[i]; if (!gr) continue
      const p = pedacos[i], vis = Math.hypot(camera.position.x - p.x, camera.position.z - p.z) - p.r < VER
      if (gr.visible !== vis) gr.visible = vis
    }
    atualizarChao([mats.chao, mats.plantas], performance.now() / 1000, suave(BRISA.a))
    // (23/12) o turbo do drift abre a lente (como na Kombi); no hyperlapse, cada vez que a velocidade dobra, abre mais
    const fovH = s.hyper ? Math.min(26, 6.5 * Math.log2(Math.max(1, vel / DRIFT.vHyper))) : 0
    const pc = camera as THREE.PerspectiveCamera, fov = par ? FOV_PAREDE : 62 + Math.min(12, vel * 0.3) * (1 - suave(BRISA.a)) + (s.turboT > 0 ? 10 : 0) + fovH // no sonho a lente acalma
    if (Math.abs(pc.fov - fov) > 0.05) { pc.fov += (fov - pc.fov) * kk; pc.updateProjectionMatrix() }
  })

  const s = st.current
  // (23/12) no hyperlapse o piloto desliza calmo (a animação não sente os 300 m/s)
  const vel = () => st.current.hyper ? BALANCO.velHyper : Math.hypot(st.current.vx, st.current.vz)
  const steer = () => (entrada.current.esq ? 1 : 0) - (entrada.current.dir ? 1 : 0)
  const noAr = () => st.current.ar
  // (21/12) as manobras saíram (voltam na fase 2: skate parks, surf)
  const manobra = (): Manobra => null
  // o nariz da moto em relação ao corpo: no chão, a empinada; no ar, o nariz todo; na parede, a base já faz
  const pitchMoto = () => { const m = st.current; return m.parede ? 0 : m.ar ? m.pitch : m.pitch - m.pitchChao }
  return (
    <>
      <group ref={luzes}>
        <hemisphereLight args={["#8a68b8", "#2a1f3c", 2]} />
        <directionalLight position={[0.3, 1, 0.2]} intensity={0.9} color="#ffb070" />
      </group>
      {/* (23/12, o dono: "tem que parecer que a gente continua dentro do túnel") as raízes e os neons viram riscos de luz presos no mundo */}
      <HyperTunel fluxo={() => st.current.hyper} distancia={() => st.current.hyper ? st.current.hyperD : CUM[st.current.iVolta]} velocidade={() => Math.hypot(st.current.vx, st.current.vz)} />
      {/* (23/12) os portais do flashback: adesivos ovais na parede, presos no mundo, que esticam com a velocidade */}
      <PortaisParede fluxo={() => st.current.hyper} distancia={() => st.current.hyper ? st.current.hyperD : CUM[st.current.iVolta]} velocidade={() => Math.min(DRIFT.vHyper, Math.hypot(st.current.vx, st.current.vz))} />
      {pedacos.map((p, i) => (
        <group key={i} ref={(g) => { grupos.current[i] = g }} matrixAutoUpdate={false}>
          {p.concreto && <mesh geometry={p.concreto} material={mats.concreto} matrixAutoUpdate={false} />}
          {p.chao && <mesh geometry={p.chao} material={mats.chao} matrixAutoUpdate={false} />}
          {p.plantas && <mesh geometry={p.plantas} material={mats.plantas} matrixAutoUpdate={false} />}
          {p.neon && <mesh geometry={p.neon} material={mats.neon} matrixAutoUpdate={false} />}
          {p.atlas && <mesh geometry={p.atlas} material={mats.atlas} matrixAutoUpdate={false} />}
          {p.raizes && <mesh geometry={p.raizes} material={mats.raiz} matrixAutoUpdate={false} />}
          {p.vidro && <mesh geometry={p.vidro} material={mats.vidro} matrixAutoUpdate={false} renderOrder={2} />}
          {p.poeira && <points geometry={p.poeira} material={mats.poeira} matrixAutoUpdate={false} renderOrder={3} />}
        </group>
      ))}
      {/* (06/11) o trem parado no salão do metrô (metro.glb; reserva: as caixas de antes) */}
      <TremTuneis concreto={mats.concreto} neon={mats.neon} />
      {/* o trilho do grind: só pro skate */}
      {veiculo === "skate" && (
        <mesh geometry={trilho} matrixAutoUpdate={false} renderOrder={2}><meshBasicMaterial color="#7dffb0" transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
      )}
      {emCorrida && portoes.map((pg, i) => (
        <mesh key={i} geometry={pg} matrixAutoUpdate={false} renderOrder={2}>
          <meshBasicMaterial ref={(m) => { portaoMat.current[i] = m }} color={PORTOES[i].cor} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      {emCorrida && corpos.map((cg, i) => (
        <mesh key={i} ref={(m) => { rivaisRef.current[i] = m }} geometry={cg}><meshStandardMaterial vertexColors roughness={0.65} /></mesh>
      ))}
      {emCorrida && (
        <mesh ref={fantasmaRef} geometry={corpoFantasma} visible={false} renderOrder={4}>
          <meshBasicMaterial vertexColors transparent opacity={0.32} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
      <group ref={corpo} position={[s.x, 0, s.z]}>
        {veiculo === "patins" && (
          <Patinador vel={vel} steer={steer} ar={noAr} jato={() => false} />
        )}
        {veiculo === "bmx" && <Ciclista vel={vel} steer={steer} ar={noAr} manobra={manobra} />}
        {veiculo === "skate" && <Skatista vel={vel} steer={steer} ar={noAr} manobra={manobra} grind={() => false} empurra={() => st.current.empurrando} />}
        {veiculo === "moto" && <Motoqueiro vel={vel} steer={steer} ar={noAr} pitch={pitchMoto} empurra={() => entrada.current.frente || auto} />}
      </group>
    </>
  )
}

// o mapinha: os rios, os salões, os portões, os rivais e você
const VIEWBOX = (() => { const l = LIMITES, w = l.x1 - l.x0, h = l.z1 - l.z0, m = Math.max(w, h); return `${((l.x0 + l.x1 - m) / 2).toFixed(0)} ${((l.z0 + l.z1 - m) / 2).toFixed(0)} ${m.toFixed(0)} ${m.toFixed(0)}` })()
function Mapinha({ ponto, rivais, cores }: { ponto: React.RefObject<SVGCircleElement | null>; rivais: React.RefObject<(SVGCircleElement | null)[]>; cores: string[] | null }) {
  const caminhos = useMemo(() => AVENIDAS.map((a) => a.pts.filter((_, k) => k % 6 === 0 || k === a.pts.length - 1).map((p) => `${p.x.toFixed(0)},${p.z.toFixed(0)}`).join(" ")), [])
  return (
    <svg className="tr-mapa" viewBox={VIEWBOX} aria-hidden>
      {caminhos.map((c, i) => <polyline key={i} points={c} fill="none" stroke={AVENIDAS[i].cor} strokeWidth={36} strokeLinecap="round" opacity={AVENIDAS[i].volta ? 0.75 : 0.45} />)}
      {SALOES.map((t) => <circle key={t.i} cx={t.c.x} cy={t.c.z} r={t.r} fill={COR_TORRE} opacity={t.torre ? 0.85 : 0.6} />)}
      {PORTAS.map((p, i) => <rect key={i} x={p.c.x - 16} y={p.c.z - 16} width={32} height={32} fill="#ffcf8a" />)}
      {/* (elevadores) o ícone do elevador em cada torre: a cabine com ▲▼ */}
      {TORRES.map((t) => (
        <g key={`el${t.i}`} transform={`translate(${t.torre.x} ${t.torre.z})`}>
          <rect x={-30} y={-38} width={60} height={76} rx={8} fill="#14121c" stroke="#ffcf8a" strokeWidth={8} />
          <path d="M0 -28 L14 -8 L-14 -8 Z M0 28 L14 8 L-14 8 Z" fill="#ffcf8a" />
        </g>
      ))}
      {cores && CHECKPOINTS.map((g, i) => <rect key={i} x={g.x - 24} y={g.z - 24} width={48} height={48} fill="none" stroke="#fff" strokeWidth={10} transform={`rotate(45 ${g.x} ${g.z})`} />)}
      {cores && cores.map((cor, i) => <circle key={i} ref={(el) => { if (rivais.current) rivais.current[i] = el }} r={24} fill={cor} />)}
      <circle ref={ponto} r={36} fill="#fff" stroke="#14121c" strokeWidth={10} />
    </svg>
  )
}

function lerVeiculo(q: URLSearchParams, motos: boolean): Veiculo | null {
  const v = q.get("veiculo")
  return v === "bmx" || v === "patins" || v === "skate" || (v === "moto" && motos) ? v : null
}

// (T63) dentro do jogo: com a missão dos túneis pegada, a corrida (a escolha do
// veículo); sem ela, só passear (de patins; "correr" segue ali). Subir = de volta
// pro subúrbio, contando se correu uma volta inteira
// (vitrine, 02/11) `tranca`: a corrida ainda não abriu (o aviso do que libera);
// dá pra entrar e passear, e a escolha mostra os veículos com o cadeado
// `motos`: a moto já liberada (a regra de estrada/zonas.ts, motoLiberada: ganha na missão dos túneis)
export type NoJogo = { missao: string | null; onSubir: (correu: boolean) => void; tranca?: string | null; motos?: boolean
  // (T64) algo em 3D por cima (a fuga do metrô no trem do salão): o canvas para (frameloop "never")
  pausado?: boolean
  // (elevadores, 06/11) as 3 torres dos salões sobem pras torres das pontas (disco/elevadores.ts);
  // tranca = o cadeado (antes da missão dos túneis); chegaNa = desceu pelo elevador N
  elevador?: { tranca: string | null; onSubir: (n: number, modo: "patins" | "moto") => void }
  chegaNa?: number | null }

export function Trincheiras({ noJogo }: { noJogo?: NoJogo } = {}) {
  const st = useRef<Estado>(estadoInicial())
  const entrada = useRef<Entrada>({ frente: false, re: false, esq: false, dir: false, pulo: false, jato: false })
  const toque = useRef(false)
  const corrida = useRef<Corrida>(corridaInicial("escolha"))
  const [auto, setAuto] = useState(false)
  const [parede, setParede] = useState(false)
  const [motos, setMotos] = useState(!!noJogo?.motos) // T14: a regra mora em estrada/zonas.ts (motoLiberada); ?motos libera pra testar
  const [fixa, setFixa] = useState<number | null>(null)
  const [intro, setIntro] = useState(false)
  const [fase, setFase] = useState<Fase>("escolha")
  const [veiculo, setVeiculo] = useState<Veiculo>("patins")
  const [recordes, setRecordes] = useState<Partial<Record<Veiculo, Recorde>>>({})
  const [rodada, setRodada] = useState(0) // muda a cada largada
  // (T57) veio do mapa pela boca do túnel (?volta=disco): a volta sobe pro subúrbio; correu = conta pra missão
  const [volta, setVolta] = useState(false)
  const [correu, setCorreu] = useState(false)
  const [subindo, setSubindo] = useState(false)
  // (elevadores) perto de qual torre (1–3, 0 = nenhuma): muda só ao chegar/sair (o painel de 20/s compara)
  const [elevPerto, setElevPerto] = useState(0)
  const elevPertoRef = useRef(0)
  const [cabine, setCabine] = useState<number | null>(null)
  // (T47, RASCUNHO) o elevador de terror: subindo pelo poço do elevador 2 (null = não)
  const [terror, setTerror] = useState<number | null>(null)
  const [viuTerror, setViuTerror] = useState(false)
  useEffect(() => { setViuTerror(terrorVisto()) }, []) // eslint-disable-line react-hooks/set-state-in-effect -- o save, no cliente
  // (23/12) dentro do quarto do multiverso os túneis nem desenham (a corrida já está pausada)
  const noQuarto = useSyncExternalStore(ouvirMultiverso, () => MULTIVERSO.fase === "dentro", () => false)
  const [painel, setPainel] = useState<Painel>({ recordeAntes: null, fantasma: false, resultado: null, parciais: [] })
  const velRef = useRef<HTMLSpanElement>(null)
  const ondeRef = useRef<HTMLSpanElement>(null)
  const torreRef = useRef<HTMLParagraphElement>(null)
  const tempoRef = useRef<HTMLSpanElement>(null)
  const cpRef = useRef<HTMLSpanElement>(null)
  const lugarRef = useRef<HTMLSpanElement>(null)
  const contaRef = useRef<HTMLParagraphElement>(null)
  const avisoRef = useRef<HTMLParagraphElement>(null)
  const jatoRef = useRef<HTMLSpanElement>(null)
  const driftRef = useRef<HTMLSpanElement>(null)
  const flowRef = useRef<HTMLSpanElement>(null)
  const turboAntes = useRef(false), pumAntes = useRef(0)
  const ponto = useRef<SVGCircleElement>(null)
  const pontosRivais = useRef<(SVGCircleElement | null)[]>([])
  const narizRef = useRef<HTMLSpanElement>(null)
  const coresRivais = useMemo(() => criarRivais(veiculo).map((r) => r.cor), [veiculo])

  // larga: zera o piloto e a corrida, carrega o fantasma, começa a contagem
  const largar = (v: Veiculo) => {
    const recs = lerRecordes(), r = recs[v]
    st.current = estadoInicial()
    const c = corridaInicial("contagem", v)
    c.fantasma = r ?? null
    c.recordeAntes = r ? r.ms / 1000 : null
    corrida.current = c
    setPainel({ recordeAntes: c.recordeAntes, fantasma: !!c.fantasma, resultado: null, parciais: [] })
    setRecordes(recs); setVeiculo(v); setFase("contagem"); setIntro(false); setRodada((n) => n + 1)
  }
  // o passeio: ao descer, começa na porta (a descida); da tela da corrida, ali mesmo na TORRE 1
  const passear = (v: Veiculo, onde: "largada" | "descida" | number = "largada") => {
    st.current = estadoInicial(onde)
    corrida.current = corridaInicial("livre", v)
    setVeiculo(v); setFase("livre"); setIntro(true); setRodada((n) => n + 1)
  }
  const escolher = () => { corrida.current = corridaInicial("escolha"); st.current = estadoInicial(); setRecordes(lerRecordes()); setFase("escolha"); setIntro(false); setRodada((n) => n + 1) }
  const brisaTeste = useRef(false)
  const mudouFase = (f: Fase) => {
    setFase(f)
    // (23/12) ?brisa=direto (só fora da produção, pra testar): no "VAI!" já conta os 20 s de drift e entra no hyperlapse
    if (f === "correndo" && brisaTeste.current) { const s = st.current, v = FISICA[veiculo].vmax * DRIFT.fatorHyper; s.vx = Math.sin(s.yaw) * v; s.vz = Math.cos(s.yaw) * v; s.drift.t = DRIFT.tHyper; s.drift.fora = 0 }
    if (f === "chegou") { setCorreu(true); const c = corrida.current; setRecordes(lerRecordes()); setPainel((p) => ({ ...p, resultado: c.resultado, parciais: [...c.parciais] })) }
  }

  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const motosAqui = !!noJogo?.motos || q.has("motos")
    const v = lerVeiculo(q, motosAqui)
    /* eslint-disable react-hooks/set-state-in-effect -- lê a URL uma vez, no cliente */
    // (23/12) só fora da produção, pros testes: ?voltas=N encurta a corrida (a de verdade tem CORRIDA.voltas = 100)
    const vq = Number(q.get("voltas")); if (vq >= 1 && atalhosLiberados()) CORRIDA.voltas = Math.floor(vq)
    if (q.has("auto")) setAuto(true)
    if (q.has("parede")) setParede(true)
    if (q.has("motos")) setMotos(true)
    if (q.get("volta") === "disco" || noJogo) setVolta(true)
    const d = q.get("dpr"); if (q.has("medir") && d) setFixa(+d)
    setRecordes(lerRecordes())
    // ?livre, ou ?auto sozinho (a medição e o teste do T11): passeio
    // (21/12, mesa de testes: ?parte=hyperlapse) ?brisa: larga a corrida (o
    // hyperlapse vem pelo drift: 20 s seguidos). (23/12) ?brisa=direto, só fora
    // da produção: no "VAI!" já entra no hyperlapse (pra testar)
    const brisa = q.has("brisa"); brisaTeste.current = brisa && q.get("brisa") === "direto" && process.env.NODE_ENV !== "production"
    if (!brisa && (q.has("livre") || (q.has("auto") && !q.has("corrida") && !v) || (noJogo && !noJogo.missao && !v))) passear(v ?? (noJogo?.chegaNa ? veiculoTunel() : null) ?? (noJogo && motosAqui && naMoto.agora ? "moto" : "patins"), q.has("auto") ? "largada" : noJogo?.chegaNa ?? "descida") // desceu de moto: segue de moto
    else if (v || brisa) largar(v ?? "patins")
    /* eslint-enable react-hooks/set-state-in-effect */
    const w = window as unknown as Record<string, unknown>
    w.__estado = () => {
      const s = st.current, c = corrida.current
      return {
        x: +s.x.toFixed(1), z: +s.z.toFixed(1), y: +s.y.toFixed(2), kmh: Math.round(Math.hypot(s.vx, s.vz, s.vy) * 3.6), dist: Math.round(s.dist), ar: s.ar, onde: nomeDe(s.onde), voos: s.voos,
        fase: c.fase, cp: c.cp, tempo: +c.tempo.toFixed(2), lugar: c.lugar, grind: s.grind, manobras: s.total.manobras, grinds: s.total.grinds, tombos: s.total.tombos,
        rivais: c.rivais.map((r) => ({ nome: r.nome, d: Math.round(r.d), fim: r.fim })), resultado: c.resultado,
        // T14: a moto
        volta: c.volta, voltas: c.voltas, parede: s.parede, paredes: s.total.paredes, paredeMaxT: +s.paredeMaxT.toFixed(2), pousos: s.total.pousos, flips: s.total.flips, pitch: +s.pitch.toFixed(2),
        // (21/12) o drift e a brisa
        muro: s.muro, hp: +s.hp.toFixed(1), ht: +s.ht.toFixed(1), hv: +s.hv.toFixed(1), loop: s.loop, driftLado: s.driftLado, turboT: +s.turboT.toFixed(2), turboPum: s.turboPum, hyperT: +s.hyperT.toFixed(1), hyperV: +s.hyperV.toFixed(1), yaw: +s.yaw.toFixed(2), hyper: s.hyper, drift: { bom: s.drift.bom, t: +s.drift.t.toFixed(2), k: +s.drift.k.toFixed(3) }, deriva: +s.deriva.toFixed(2),
        // (23/12) pro teste do zigue-zague no teclado: pra que lado fica a volta à frente (rad, + = esquerda)
        alvo: (() => { const q = VOLTA[(s.iVolta + 12) % VOLTA.length], a = Math.atan2(q.x - s.x, q.z - s.z) - s.yaw; return +Math.atan2(Math.sin(a), Math.cos(a)).toFixed(2) })(),
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uma vez, ao descer
  }, [])
  useEffect(() => { if (!intro) return; const t = setTimeout(() => setIntro(false), 6000); return () => clearTimeout(t) }, [intro])

  // (21/12, o dono: "dentro dos túneis vamos ter a mesma mecânica de direção do
  // carro lá em cima") a direção da Kombi (controle.ts, via entradaControle):
  // acelerador automático; ↑ frente, ↓ freia e, parado, dá ré; ←/→ vira.
  // No toque: a metade esquerda/direita da tela vira, as duas juntas freiam (e ré)
  const teclas = useRef({ cima: false, baixo: false, esq: false, dir: false })
  const toques = useRef(new Map<number, { lado: "esq" | "dir"; t0: number }>())
  const memToque = useRef<MemToque>({ freou: false })
  const recalcular = () => {
    // (23/12, o half-pipe) na parede e no ar, um dedo só vira depois de HALFPIPE.toqueMax
    // (antes disso pode ser o toque da manobra / do loop); no chão vira na hora
    // (23/12, o dono: "o drift não funciona") o dedo vira NA HORA, em qualquer lugar (antes esperava
    // HALFPIPE.toqueMax no tubo, e o drift não pegava); um toque rápido, além disso, é o pulo
    const l = [...toques.current.values()].map((q) => q.lado)
    entrada.current = entradaControle(l.includes("esq"), l.includes("dir"), teclas.current, Math.hypot(st.current.vx, st.current.vz), memToque.current)
  }
  const tocou = (e: React.PointerEvent, solta: boolean) => {
    if (solta) {
      // soltou rápido, com um dedo só: o TOQUE (os dois lados juntos seguem sendo o freio)
      const q = toques.current.get(e.pointerId)
      if (q && toques.current.size === 1 && performance.now() - q.t0 < HALFPIPE.toqueMax * 1000) toque.current = true
      toques.current.delete(e.pointerId)
    }
    else if (tocarPortal(e.clientX, e.clientY, window.innerWidth, window.innerHeight)) { e.preventDefault(); return } // (23/12) um portal do flashback
    else { e.preventDefault(); toques.current.set(e.pointerId, { lado: e.clientX < window.innerWidth / 2 ? "esq" : "dir", t0: performance.now() }); setIntro(false) }
    recalcular()
  }
  useEffect(() => {
    recalcular()
    const mapa: Record<string, keyof typeof teclas.current> = { ArrowUp: "cima", KeyW: "cima", ArrowDown: "baixo", KeyS: "baixo", ArrowLeft: "esq", KeyA: "esq", ArrowRight: "dir", KeyD: "dir" }
    const f = (v: boolean) => (ev: KeyboardEvent) => { if (ev.code === "Space") { ev.preventDefault(); if (v && !ev.repeat) toque.current = true; return } const k = mapa[ev.code]; if (!k) return; ev.preventDefault(); teclas.current[k] = v; recalcular(); if (v) setIntro(false) }
    const d = f(true), u = f(false)
    window.addEventListener("keydown", d); window.addEventListener("keyup", u)
    return () => { window.removeEventListener("keydown", d); window.removeEventListener("keyup", u) }
  }, [])

  // o painel: 20 vezes por segundo, direto no DOM (sem render do React)
  useEffect(() => {
    const pose: Pose = { x: 0, z: 0, y: 0, yaw: 0, incl: 0, nx: 0, nz: 0 }
    const id = setInterval(() => {
      const s = st.current, c = corrida.current
      if (velRef.current) velRef.current.textContent = String(Math.round(Math.hypot(s.vx, s.vz, s.vy) * 3.6))
      if (ondeRef.current) ondeRef.current.textContent = nomeDe(s.onde)
      if (ponto.current) { const mp = s.hyper ? naVolta(s.hyperD, 0, POSE_MAPA) : s; ponto.current.setAttribute("cx", mp.x.toFixed(0)); ponto.current.setAttribute("cy", mp.z.toFixed(0)) } // (24/12) no fluxo, o ponto segue a volta de verdade
      if (torreRef.current) {
        const perto = c.fase === "livre" ? TORRES.find((t) => Math.hypot(s.x - t.c.x, s.z - t.c.z) < 24) : undefined // (23/12, a junta) no tubo que passa pelo meio do salão
        const naPorta = c.fase === "livre" && PORTAS.some((p) => Math.hypot(s.x - p.c.x, s.z - p.c.z) < 18) // (21/12) qualquer boca
        // (elevadores) as torres viraram elevador: sobem pra torre da ponta (no jogo); fora dele, o texto de antes
        const n = perto && noJogo?.elevador ? TORRES.indexOf(perto) + 1 : 0
        if (n !== elevPertoRef.current) { elevPertoRef.current = n; setElevPerto(n) }
        torreRef.current.textContent = perto ? (n ? `${NOME_SALAO[perto.i]} · o elevador sobe pra torre ${n}, lá na cidade` : `${NOME_SALAO[perto.i]} · fechada por cima: a saída é A PORTA (o quadradinho laranja no mapinha)`) : naPorta ? "A PORTA · por aqui se sobe pro subúrbio (a Kombi espera lá fora)" : ""
      }
      // (21/12) o drift é a onda: o ganho de agora e o hyperlapse
      if (driftRef.current) {
        const d = s.drift
        // (23/12) o drift liga o TURBO (o mesmo aviso da Kombi: a vibração do turbo e o roxo do botão)
        if (s.turboPum !== pumAntes.current) { pumAntes.current = s.turboPum; vib([15, 20, 40]) } // o tranco do turbo
        turboAntes.current = d.bom
        // (23/12, o dono: "só a dinâmica: deu drift, o turbo aciona, como na Kombi") nada de texto
        // de manobra nem de flow: o rótulo do velocímetro vira TURBO (roxo, como o botão da Kombi)
        driftRef.current.textContent = s.hyper ? "HYPERLAPSE" : d.bom || s.turboT > 0 ? "TURBO" : ""
        driftRef.current.classList.toggle("is-on", s.hyper || d.bom || s.turboT > 0)
        driftRef.current.classList.toggle("is-turbo", (d.bom || s.turboT > 0) && !s.hyper)
        if (flowRef.current) flowRef.current.textContent = ""
      }
      if (jatoRef.current) jatoRef.current.style.transform = `scaleX(${Math.max(0, 1 - s.jatoT / 2.5)})`
      // a moto: o nariz (no ar, pra acertar o pouso: verde = alinhado com o chão embaixo)
      if (narizRef.current) {
        const dif = Math.abs(Math.atan2(Math.sin(s.pitch - s.pitchChao), Math.cos(s.pitch - s.pitchChao)))
        narizRef.current.style.transform = `rotate(${(-s.pitch * 180 / Math.PI).toFixed(0)}deg)`
        narizRef.current.style.background = s.parede ? "#ffc857" : !s.ar ? "rgba(242,238,250,0.5)" : dif < 0.22 ? "#7dffb0" : dif < 0.55 ? "#ffc857" : "#ff4d4d"
      }
      const agora = c.fase === "livre" ? s.dist : c.tempo + (CONTAGEM - c.conta)
      if (avisoRef.current) avisoRef.current.textContent = s.aviso && s.aviso.ate > agora ? s.aviso.txt : ""
      if (c.fase === "livre" || c.fase === "escolha") return
      if (tempoRef.current) tempoRef.current.textContent = relogio(c.resultado ? c.resultado.tempo : c.tempo)
      const vt = c.voltas > 1 ? `VOLTA ${c.volta}/${c.voltas} · ` : ""
      if (cpRef.current) cpRef.current.textContent = vt + (c.cp < CHECKPOINTS.length ? `portão ${c.cp}/${CHECKPOINTS.length} · próximo: ${CHECKPOINTS[c.cp].nome}` : `${CHECKPOINTS.length}/${CHECKPOINTS.length} · volte pra ${SALAO_LARGADA.nome}${c.volta < c.voltas ? " (mais uma volta)" : ""}`)
      if (lugarRef.current) lugarRef.current.textContent = `${c.lugar}º de ${c.rivais.length + 1}`
      if (contaRef.current) contaRef.current.textContent = c.fase === "contagem" ? String(Math.max(1, Math.ceil(c.conta))) : c.fase === "correndo" && c.tempo < 0.8 ? "VAI!" : ""
      c.rivais.forEach((r, i) => {
        const el = pontosRivais.current[i]; if (!el) return
        naVolta(r.d, r.lado, pose)
        el.setAttribute("cx", pose.x.toFixed(0)); el.setAttribute("cy", pose.z.toFixed(0))
      })
    }, 50)
    return () => clearInterval(id)
  }, [])

  const emCorrida = fase !== "livre" && fase !== "escolha"
  const res = painel.resultado
  // (T63) subir pro subúrbio: no jogo, escurece a subida e devolve pro /linha (sem trocar de página)
  const subir = (contou: boolean) => {
    if (!noJogo || subindo) return
    setSubindo(true)
    setTimeout(() => noJogo.onSubir(contou), 700)
  }
  const linkSubir = (contou: boolean, cls?: string, rotulo = "subir pro subúrbio") => noJogo
    ? <button type="button" className={cls} onClick={() => subir(contou)} data-subir>{rotulo}</button>
    : <a href={`/linha?mapa=disco&de=tuneis${contou ? "&corrida=1" : ""}`} className={cls} data-subir>{rotulo}</a>
  const rec = recordes[veiculo]
  // (elevadores) a cabine sobe (curta, a tela não fica preta) e o jogo monta a cidade lá em cima
  // (T47) o elevador 2 sobe pelo poço do terror (a 1ª vez sempre; depois, "subir rápido" pula)
  // BMX/skate: a cidade só desembarca de patins/moto; o elevador lembra o veículo e devolve na descida
  const subirElevador = (n: number, rapido = false) => {
    const el = noJogo?.elevador
    if (!el || el.tranca || cabine || terror || subindo) return
    lembrarVeiculoTunel(veiculo)
    if (n === TERROR.elevador && !rapido) { setTerror(n); return }
    setCabine(n)
    setTimeout(() => el.onSubir(n, veiculo === "moto" ? "moto" : "patins"), SEGUNDOS_CABINE * 1000)
  }
  const fimTerror = () => {
    const el = noJogo?.elevador
    marcarTerrorVisto(); setViuTerror(true)
    if (el && terror) el.onSubir(terror, veiculo === "moto" ? "moto" : "patins")
  }

  return (
    <div className={`tr-raiz${noJogo ? " is-jogo" : ""}${subindo ? " is-subindo" : ""}`}>
      {/* (revisão 6) no terror o Canvas dos túneis sai (um WebGL só no iPhone); o terror termina sempre subindo */}
      {!terror && <Canvas className="tr-cvs" onPointerDown={(e) => { tocarPortal(e.clientX, e.clientY, window.innerWidth, window.innerHeight) }} frameloop={noJogo?.pausado || noQuarto ? "never" : "always"} dpr={fixa ?? DPR.v ?? 1} gl={{ antialias: false, powerPreference: "high-performance", stencil: false }} camera={{ fov: 66, near: 0.1, far: NEVOA_LONGE + 60 }}>
        <Mundo rodada={rodada} st={st} entrada={entrada} toque={toque} auto={auto} parede={parede} veiculo={veiculo} corrida={corrida} mudouFase={mudouFase} />
        {/* (06/11) o mundo depois: a água nos rios (só com o final feito) */}
        <RioDepois />
        {/* (06/11) a entrada do elevador modelada em cada torre (disco/Elevadores3D.tsx; só perto) */}
        <EntradasElevador />
        {/* (08/11) as paredes livres do grafite: uma malha, um atlas, só perto */}
        <ParedesPintadas />
        {/* (16/11) o palco dos túneis no salão do metrô (o show mais colorido; só perto) */}
        <PalcoTuneis />
        <ResolucaoDinamica fixa={fixa} max={QUALIDADE.dprMax} />
        <Cinema maxLente={QUALIDADE.lente} />
      </Canvas>}
      {/* (23/12) o quarto do LU2CA, atrás dos portais do flashback do hyperlapse */}
      <SalaMultiverso />
      <div className="tr-hud">
        {volta
          ? linkSubir(correu, "tr-voltar", "↑ subir pro subúrbio")
          : <Link href="/teste" className="tr-voltar">← teste</Link>}
        <div className="tr-vel">
          <span ref={velRef} className="tr-vel-n">0</span><small>km/h · {INFO[veiculo].nome.toLowerCase()}</small>
          <span ref={driftRef} className="tr-drift" />
          <span ref={flowRef} className="tr-flow" />
          {emCorrida && <span ref={lugarRef} className="tr-lugar">1º de {coresRivais.length + 1}</span>}
        </div>
        <p className="tr-onde"><span ref={ondeRef}>{NOME_SALAO[0]}</span></p>
        {emCorrida && (
          <div className="tr-relogio">
            <span ref={tempoRef} className="tr-tempo">0:00.00</span>
            <span ref={cpRef} className="tr-cp">portão 0/{CHECKPOINTS.length}</span>
            <span className="tr-rec">recorde {INFO[veiculo].nome}: {relogio(painel.recordeAntes)}{painel.fantasma ? " · o fantasma corre junto" : ""}</span>
          </div>
        )}
        <Mapinha ponto={ponto} rivais={pontosRivais} cores={emCorrida ? coresRivais : null} />
        <p ref={torreRef} className="tr-torre" />
        <p ref={contaRef} className="tr-conta" />
        <p ref={avisoRef} className="tr-aviso" />
      </div>

      {fase === "escolha" && (
        <div className="tr-escolha">
          <h1>A CORRIDA DAS TRINCHEIRAS</h1>
          <p>{CORRIDA.voltas} voltas nos túneis: larga na TORRE 1, passa pelos 5 rios secos, pelo salão do metrô e pelo do grafite, e volta. Acelerar é sozinho; vire de um lado e de outro e faça DRIFT: a velocidade cresce sem parar, até o hyperlapse.{motos ? " De moto: contra quatro motos." : ""}</p>
          <div className="tr-cards">
            {VEICULOS.map((v) => {
              const trancada = (v === "moto" && !motos) || !!noJogo?.tranca
              return (
                <button key={v} type="button" className={`tr-card is-${v}${trancada ? " is-trancada cn-card-trancado" : ""}`} onClick={() => largar(v)} data-veiculo={v} disabled={trancada} aria-disabled={trancada}>
                  <strong>{trancada && <Cadeado />}{INFO[v].nome}</strong>
                  <span>{v === "moto" && !motos ? TRANCA_MOTO : INFO[v].frase}</span>
                  <em>{v === "moto" && !motos ? "trancada" : trancada ? "trancada" : `recorde: ${relogio(recordes[v] ? recordes[v]!.ms / 1000 : null)}`}</em>
                </button>
              )
            })}
          </div>
          {noJogo?.tranca && <Trancado texto={noJogo.tranca} />}
          <p className="tr-passeio">ou só passear: {VEICULOS.filter((v) => v !== "moto" || motos).map((v) => <button key={v} type="button" onClick={() => passear(v)}>{INFO[v].nome.toLowerCase()}</button>)}</p>
        </div>
      )}

      {fase === "contagem" && <p className="tr-dica">{INFO[veiculo].teclas}</p>}

      {fase === "chegou" && res && (
        <div className="tr-fim">
          <h2>{res.lugar === 1 ? "PRIMEIRO!" : `${res.lugar}º LUGAR`}</h2>
          <p className="tr-fim-tempo">{relogio(res.tempo)}{res.novo ? <b> · NOVO RECORDE</b> : <span> · recorde {relogio(rec ? rec.ms / 1000 : null)}</span>}</p>
          <ol>
            {[{ nome: "VOCÊ", cor: "#ffffff", fim: res.tempo as number | null }, ...res.rivais].sort((a, b) => (a.fim ?? 1e9) - (b.fim ?? 1e9)).map((r) => (
              <li key={r.nome}><i style={{ background: r.cor }} />{r.nome}<span>{r.fim != null ? relogio(r.fim) : "na pista"}</span></li>
            ))}
          </ol>
          <p className="tr-fim-parciais">{painel.parciais.map((p, i) => `${CHECKPOINTS[i]?.nome ?? ""} ${relogio(p)}`).join(" · ")}</p>
          <div className="tr-fim-botoes">
            <button type="button" onClick={() => largar(veiculo)}>correr de novo</button>
            <button type="button" onClick={escolher}>trocar de veículo</button>
            {volta && linkSubir(true)}
          </div>
        </div>
      )}

      {intro && fase === "livre" && (
        <div className="tr-intro" onPointerDown={() => setIntro(false)}>
          <h1>AS TRINCHEIRAS</h1>
          <p>as raízes da cidade. cinco rios secos, a galeria do atalho e salões enormes: as três torres que sobem pra rua, o metrô da linha 9 e o salão do grafite. a Kombi ficou lá fora; aqui é a pé, de patins, skate ou BMX.</p>
          <p className="tr-teclas">{INFO[veiculo].teclas}</p>
        </div>
      )}
      {fase === "livre" && elevPerto > 0 && noJogo?.elevador && !cabine && !terror && (
        <div className="tr-elev-linha">
          <button type="button" className={`tr-elevador${noJogo.elevador.tranca ? " is-trancado" : ""}`} onClick={() => subirElevador(elevPerto)} data-elevador={elevPerto} aria-disabled={!!noJogo.elevador.tranca}>
            {noJogo.elevador.tranca && <Cadeado />}{rotuloSubir(elevPerto)}{noJogo.elevador.tranca ? <small>{noJogo.elevador.tranca}</small> : null}
          </button>
          {elevPerto === TERROR.elevador && viuTerror && !noJogo.elevador.tranca && (
            <button type="button" className="tr-elevador-rapido" onClick={() => subirElevador(elevPerto, true)} data-elevador-rapido>subir rápido</button>
          )}
        </div>
      )}
      {terror && <PocoTerror onFim={fimTerror} />}
      {cabine && (
        <div className="tr-cabine" aria-live="polite" style={{ ["--dur" as string]: `${SEGUNDOS_CABINE}s` }}>
          <div className="tr-cabine-poco"><i /></div>
          <p>subindo · torre {cabine}</p>
        </div>
      )}
      {fase === "livre" && <button type="button" className="tr-correr" onClick={escolher}>{noJogo?.tranca && <Cadeado />}correr</button>}

      {/* (21/12) o toque da Kombi: metade da tela vira pra ela, as duas freiam (e ré) */}
      <div className="tr-toque" onPointerDown={(e) => tocou(e, false)} onPointerUp={(e) => tocou(e, true)} onPointerCancel={(e) => tocou(e, true)}>
        <span className="tr-meia">◀</span><span className="tr-meia">▶</span>
      </div>
    </div>
  )
}
