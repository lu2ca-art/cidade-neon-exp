// OS PORTAIS DO FLASHBACK (23/12, o dono: "enquanto está no hyperlapse, vão
// passando flashbacks, como a TV que a gente criou no quarto do LU2CA: flashes
// aparecendo e sumindo, o bloquinho, os cadernos, a TV, os ingressos, tudo;
// como um easter egg. Aparece em moldura oval, como um portal, e dá pra entrar
// naquele quarto se clicar no portal (a gente não vai avisar); aí o tempo da
// corrida para e você vai pra esse multiverso, que vem de dentro do hyperlapse").
// Aqui mora a lógica: os pedaços do quarto (o que aparece), a agenda irregular
// dos flashes (piscam como neon/TV velha, não é desfile), o toque (raycast) e
// abrir/fechar o multiverso (pausa a corrida). O desenho dos portais mora em
// Portais.tsx; o quarto (a sala do multiverso) em SalaMultiverso.tsx. Sem texto
// de dica em lugar nenhum.
import * as THREE from "three"

const Q = "/multiverso/quarto/"
export type PortalFlashback = {
  id: string
  img: string // em public/
  /** recorte da imagem em px [x, y, w, h] (de cima pra baixo), opcional */
  rect?: [number, number, number, number]
  crt?: number // 0..1: quanto parece TV velha (chiado, linhas, imagem tremida)
  papel?: boolean // o caderno: pauta azul e margem vermelha por cima
}

// os pedaços do quarto que passam como flashback
export const PORTAIS_FLASHBACK: PortalFlashback[] = [
  { id: "tv", img: Q + "tex/tvcima.jpg", crt: 1 },
  { id: "mural", img: Q + "tex/mural.jpg", crt: 0.25 },
  { id: "caderno", img: Q + "tex/papel.jpg", crt: 0.15, papel: true },
  { id: "ingressos", img: Q + "3d/fundo.jpg", rect: [173, 153, 120, 122], crt: 0.3 },
  { id: "tv-baixo", img: Q + "tex/tvbaixo.jpg", crt: 1 },
  { id: "livros", img: Q + "tex/livros.jpg", crt: 0.25 },
  { id: "tablet", img: Q + "tex/tablet.jpg", crt: 0.45 },
  { id: "posters", img: Q + "tex/posters.jpg", crt: 0.25 },
  { id: "guitarra", img: Q + "3d/guitarra.webp", crt: 0.3 },
]

export const PORTAIS_CFG = {
  cicloS: 46, // s: a agenda se repete neste ritmo enquanto durar o hyperlapse
  primeiroS: 2.5, // s de hyperlapse até o primeiro flash
  durMin: 1.5, durMax: 3.4, // s que um flash fica
  vaoMin: 0.7, vaoMax: 3.6, // s de escuro entre um e outro
  juntos: 0.25, // chance de o próximo já aparecer antes do outro sumir
  longe: 24, perto: 19, // m à frente da câmera (chega um pouquinho enquanto está)
  afastaMin: 3, afastaMax: 6.5, // m pro lado
  altoMin: 0, altoMax: 3.2, // m acima da linha dos olhos
  largura: 7, altura: 9.5, // m (a moldura oval)
  escalaMin: 0.8, escalaMax: 1.2,
  entraS: 0.45, saiS: 0.4, // s do piscar de entrada e de saída
  toqueMin: 0.35, // abaixo deste envelope não dá pra clicar
} as const

export type Aparicao = { i: number; de: number; dur: number; lado: -1 | 1; afasta: number; alto: number; escala: number; sem: number }

// a agenda: sorteada uma vez (semente fixa), repete a cada ciclo; todos aparecem
function agenda(): Aparicao[] {
  let r = 20261223
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
  const entre = (a: number, b: number) => a + (b - a) * rnd()
  const C = PORTAIS_CFG, n = PORTAIS_FLASHBACK.length
  const lista: Aparicao[] = []
  let t: number = C.primeiroS, ant = -1, sacola: number[] = []
  while (true) {
    if (!sacola.length) sacola = [...Array(n).keys()].sort(() => rnd() - 0.5)
    let i = sacola.pop()!
    if (i === ant && sacola.length) { sacola.unshift(i); i = sacola.pop()! }
    const dur = entre(C.durMin, C.durMax)
    if (t + dur > C.cicloS - 0.5) break
    lista.push({ i, de: t, dur, lado: rnd() < 0.5 ? -1 : 1, afasta: entre(C.afastaMin, C.afastaMax), alto: entre(C.altoMin, C.altoMax), escala: entre(C.escalaMin, C.escalaMax), sem: rnd() * 100 })
    ant = i
    t += rnd() < C.juntos ? dur * entre(0.35, 0.7) : dur + entre(C.vaoMin, C.vaoMax)
  }
  // dois juntos não ficam do mesmo lado
  for (let k = 1; k < lista.length; k++) if (lista[k].de < lista[k - 1].de + lista[k - 1].dur) lista[k].lado = (-lista[k - 1].lado) as -1 | 1
  return lista
}
export const AGENDA = agenda()
const POR_PORTAL: Aparicao[][] = PORTAIS_FLASHBACK.map((_, i) => AGENDA.filter((a) => a.i === i))

const hash = (x: number) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

/**
 * O portal `i` em t (s de hyperlapse): a = o brilho com o pisca (como neon
 * falhando / TV pegando sinal), env = o envelope liso (vale pro toque),
 * prog = 0..1 dentro da aparição; ap = a aparição (posição, tamanho).
 */
export function brilhoPortal(i: number, t: number): { a: number; env: number; prog: number; ap: Aparicao | null } {
  const C = PORTAIS_CFG
  const c = ((t % C.cicloS) + C.cicloS) % C.cicloS
  for (const ap of POR_PORTAL[i]) {
    const u = c - ap.de
    if (u < 0 || u > ap.dur) continue
    const ent = Math.min(1, u / C.entraS), sai = Math.min(1, (ap.dur - u) / C.saiS)
    const env = Math.min(ent, sai)
    let a: number
    if (env < 1) {
      // o pisca: liga e desliga rápido, cada vez mais ligado
      const on = hash(Math.floor(u * 24) + ap.sem) < env * 1.15
      a = on ? 0.55 + 0.45 * env : 0.04
    } else {
      // aceso, com umas falhas raras e um tremor de brilho
      a = hash(Math.floor(u * 15) + ap.sem * 3) > 0.94 ? 0.3 : 0.88 + 0.12 * hash(Math.floor(u * 30) + ap.sem)
    }
    return { a, env, prog: u / ap.dur, ap }
  }
  return { a: 0, env: 0, prog: 0, ap: null }
}

// ---------- o estado do multiverso ----------
export type FaseMultiverso = "fora" | "entrando" | "dentro" | "saindo"
/** a moldura na tela (px) de onde a sala sai e para onde volta */
export type Origem = { x: number; y: number; rx: number; ry: number }
export const MULTIVERSO = {
  aberto: null as string | null, // portal aberto (null = correndo); enquanto aberto a corrida pausa
  abertoEm: 0,
  fase: "fora" as FaseMultiverso,
  origem: null as Origem | null,
}
const OUVINTES = new Set<() => void>()
let versao = 0
const avisar = () => { versao++; for (const f of OUVINTES) f() }
export function ouvirMultiverso(f: () => void) { OUVINTES.add(f); return () => { OUVINTES.delete(f) } }
export const versaoMultiverso = () => versao
export function faseMultiverso(f: FaseMultiverso) { if (MULTIVERSO.fase !== f) { MULTIVERSO.fase = f; avisar() } }

type Alvo = { id: string; malha: THREE.Object3D; a: number }
const ALVOS: Alvo[] = []
let CAMERA: THREE.Camera | null = null
export function registrarPortais(cam: THREE.Camera, alvos: Alvo[]) { CAMERA = cam; ALVOS.length = 0; ALVOS.push(...alvos) }

/** abre o multiverso pelo portal `id`: a corrida pausa (física e relógio) e a sala entra (SalaMultiverso) */
export function abrirMultiverso(id: string, origem?: Origem) {
  if (MULTIVERSO.aberto) return
  MULTIVERSO.aberto = id
  MULTIVERSO.abertoEm = performance.now()
  MULTIVERSO.origem = origem ?? null
  MULTIVERSO.fase = "entrando"
  avisar()
}
/** volta pra corrida (a sala chama isto quando a volta termina) */
export function fecharMultiverso() { MULTIVERSO.aberto = null; MULTIVERSO.fase = "fora"; avisar() }

const ray = new THREE.Raycaster()
ray.layers.enableAll()
const ndc = new THREE.Vector2()
const v = new THREE.Vector3(), b = new THREE.Vector3()
/** a moldura `m` (um plano largura × altura) na tela, em px */
function naTela(m: THREE.Object3D, w: number, h: number): Origem | undefined {
  if (!CAMERA) return
  v.setFromMatrixPosition(m.matrixWorld).project(CAMERA)
  const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h
  b.set(PORTAIS_CFG.largura / 2, PORTAIS_CFG.altura / 2, 0).applyMatrix4(m.matrixWorld).project(CAMERA)
  const bx = (b.x + 1) / 2 * w, by = (1 - b.y) / 2 * h
  return { x, y, rx: Math.max(8, Math.abs(bx - x)), ry: Math.max(8, Math.abs(by - y)) }
}
/** o portal `id` agora na tela (px), se estiver aparecendo */
export function portalNaTela(id: string, w: number, h: number): Origem | undefined {
  const al = ALVOS.find((a) => a.id === id)
  return al && al.a > 0 && al.malha.visible ? naTela(al.malha, w, h) : undefined
}
/** o toque na tela (px) acertou um portal visível? abre e devolve true */
export function tocarPortal(px: number, py: number, w: number, h: number): boolean {
  if (!CAMERA || MULTIVERSO.aberto) return false
  const vivos = ALVOS.filter((a) => a.a >= PORTAIS_CFG.toqueMin && a.malha.visible)
  if (!vivos.length) return false
  ndc.set((px / w) * 2 - 1, -(py / h) * 2 + 1)
  ray.setFromCamera(ndc, CAMERA)
  for (const al of vivos) {
    const hit = ray.intersectObject(al.malha, false)[0]
    // a moldura é oval: o canto do quadrado não conta
    if (hit?.uv && ((hit.uv.x - 0.5) / 0.5) ** 2 + ((hit.uv.y - 0.5) / 0.5) ** 2 <= 1) { abrirMultiverso(al.id, naTela(al.malha, w, h)); return true }
  }
  return false
}
