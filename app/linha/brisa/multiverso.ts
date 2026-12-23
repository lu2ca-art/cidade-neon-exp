// OS PORTAIS DO FLASHBACK (23/12, o dono: imagens em moldura oval que aparecem
// e somem no túnel do hyperlapse, na frente do piloto; clicou, abre o
// multiverso). Por enquanto é só o gancho: a lista (o que aparece e quando), o
// toque (raycast) e abrirMultiverso(id), que pausa a corrida. A sala de destino
// vem depois. Sem texto de dica. Só a lógica e o toque; o desenho mora em
// Portais.tsx (só aparece no hyperlapse, na camada do sonho).
import * as THREE from "three"

export type PortalFlashback = {
  id: string
  img: string // em public/ (por enquanto quadros de domínio público, de enfeite)
  aposS: number // s de hyperlapse até ele aparecer (dentro do ciclo)
  durS: number // s que ele fica (entra e sai devagar)
  lado: -1 | 1 // de que lado do caminho ele flutua
  alto: number // m acima da linha dos olhos
}

export const PORTAIS_CFG = {
  cicloS: 16, // s: a lista se repete neste ritmo enquanto durar o hyperlapse
  longe: 55, // m à frente da câmera quando aparece
  perto: 16, // m à frente quando some (vem chegando devagar)
  afasta: 6.5, // m pro lado
  largura: 7, // m (a moldura oval)
  altura: 9.5,
  entraS: 1.6, // s do aparecer e do sumir
  toqueMin: 0.35, // abaixo desta opacidade não dá pra clicar
} as const

export const PORTAIS_FLASHBACK: PortalFlashback[] = [
  { id: "onda", img: "/galeria/great-wave.jpg", aposS: 3, durS: 6.5, lado: -1, alto: 2.5 },
  { id: "noite", img: "/galeria/starry-night.jpg", aposS: 10, durS: 6.5, lado: 1, alto: 3.2 },
]

/** a opacidade de um portal em t (s de hyperlapse): 0 fora da janela, sobe e desce suave */
export function brilhoPortal(p: PortalFlashback, t: number): { a: number; prog: number } {
  const c = ((t % PORTAIS_CFG.cicloS) + PORTAIS_CFG.cicloS) % PORTAIS_CFG.cicloS
  const u = c - p.aposS
  if (u < 0 || u > p.durS) return { a: 0, prog: 0 }
  const e = PORTAIS_CFG.entraS
  const a = Math.min(1, u / e, (p.durS - u) / e)
  return { a: a * a * (3 - 2 * a), prog: u / p.durS }
}

// o estado: o portal aberto (null = correndo) e quem pode ser tocado agora
export const MULTIVERSO = { aberto: null as string | null, abertoEm: 0 }
type Alvo = { id: string; malha: THREE.Object3D; a: number }
const ALVOS: Alvo[] = []
let CAMERA: THREE.Camera | null = null
export function registrarPortais(cam: THREE.Camera, alvos: Alvo[]) { CAMERA = cam; ALVOS.length = 0; ALVOS.push(...alvos) }

/**
 * Abre o multiverso pelo portal `id`. STUB: por enquanto só pausa a corrida
 * (o passo da física e o relógio param enquanto MULTIVERSO.aberto) e avisa no
 * console. A sala de destino entra aqui depois.
 */
export function abrirMultiverso(id: string) {
  if (MULTIVERSO.aberto) return
  MULTIVERSO.aberto = id
  MULTIVERSO.abertoEm = performance.now()
  console.info(`[multiverso] abriu o portal "${id}" (a sala vem depois; a corrida está pausada)`)
}
/** volta pra corrida (a sala chama isto quando sair) */
export function fecharMultiverso() { MULTIVERSO.aberto = null }

const ray = new THREE.Raycaster()
ray.layers.enableAll()
const ndc = new THREE.Vector2()
/** o toque na tela (px) acertou um portal visível? abre e devolve true */
export function tocarPortal(px: number, py: number, w: number, h: number): boolean {
  if (!CAMERA || MULTIVERSO.aberto) return false
  const vivos = ALVOS.filter((a) => a.a >= PORTAIS_CFG.toqueMin && a.malha.visible)
  if (!vivos.length) return false
  ndc.set((px / w) * 2 - 1, -(py / h) * 2 + 1)
  ray.setFromCamera(ndc, CAMERA)
  for (const v of vivos) {
    const hit = ray.intersectObject(v.malha, false)[0]
    // a moldura é oval: o canto do quadrado não conta
    if (hit?.uv && ((hit.uv.x - 0.5) / 0.5) ** 2 + ((hit.uv.y - 0.5) / 0.5) ** 2 <= 1) { abrirMultiverso(v.id); return true }
  }
  return false
}
