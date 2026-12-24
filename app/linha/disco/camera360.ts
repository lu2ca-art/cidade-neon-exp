// A CÂMERA 360 DAS FASES (23/12, palavras do dono): "em toda fase a gente se posiciona
// bem no meio do lugar. A câmera fica fixa nesse ponto, mas olha 360 graus em volta (dá
// pra ver a cidade toda) e a gente clica nas coisas interativas."
//
// PROTÓTIPO (24/12): o primeiro teste é no terraço (?parte=terraco.360). Não troca nada
// do jogo: só liga por esse link.
//
// Sem three.js e sem React (como o CAM_FEIRA): a tela (Terraco360Tela) manda o arrasto e
// o clique, o 3D (estrada/Terraco360) diz onde é o ponto e onde estão as coisas, e a
// Corrida lê o CAM_360 na câmera. O giro anda no PASSO FIXO da física (passo360, chamado
// no laço de 120 Hz da Corrida), sem alocar nada: o arrasto só soma num acumulador.
//
// Os ângulos: `yaw` gira em volta (0 = olhando pro -Z do mundo, cresce pra esquerda) e
// `pitch` sobe/desce (0 = horizonte, + = pro céu). Rumo do olhar:
//   (-sen(yaw)·cos(pitch), sen(pitch), -cos(yaw)·cos(pitch))

const GRAU = Math.PI / 180

// ── o que dá pra regular (a velocidade do giro é pergunta pro dono) ──
export const CFG_360 = {
  /** altura dos olhos acima do piso do terraço (m) */
  olho: 1.7,
  /** a lente (graus, na vertical) */
  fov: 68,
  /** quanto o arrasto gira: arrastar o menor lado da tela inteiro gira fov × ganho (68° × 1,15 = 78°) */
  ganho: 1.15,
  /** a inércia depois de soltar: quanto maior, mais rápido para (1/s) */
  atrito: 3.2,
  /** o giro mais rápido que a inércia carrega (rad/s) */
  vMax: 5,
  /** não passa do céu nem do chão (graus) */
  cima: 55,
  baixo: -50,
  /** folga do clique em volta de cada coisa (graus): dedo é mais grosso que mouse */
  folga: 2.5,
}

export interface Coisa360 {
  id: "fliperama" | "beirada" | "notti"
  nome: string
  /** o que o balão oferece (só o fliperama: abre o que já existe) */
  acao?: string
  /** onde está no mundo (o 3D preenche) e o tamanho da área que brilha (m) */
  x: number; y: number; z: number; raio: number
}

// (os nomes são rascunho; o que mais deve ser clicável é pergunta pro dono)
export const COISAS_360: Coisa360[] = [
  { id: "fliperama", nome: "a máquina do fliperama", acao: "jogar", x: 0, y: 0, z: 0, raio: 1.1 },
  { id: "beirada", nome: "a beirada: a cidade toda lá embaixo", x: 0, y: 0, z: 0, raio: 1.3 },
  { id: "notti", nome: "onde o Notti senta", x: 0, y: 0, z: 0, raio: 1.3 },
]

export const CAM_360 = {
  /** o link pediu (a página liga); o 3D monta e a câmera passa a valer quando `ativo` */
  pedido: false,
  ativo: false,
  px: 0, py: 0, pz: 0,
  yaw: 0, pitch: 0,
  /** a velocidade do giro (rad/s): é ela que a inércia gasta */
  vYaw: 0, vPitch: 0,
  arrastando: false,
  /** o arrasto que chegou desde o último passo (rad) */
  pendYaw: 0, pendPitch: 0,
  /** o relógio do brilho (s) e o brilho de agora (0 a 1), pro 3D ler */
  t: 0, pulso: 0,
  /** a coisa com o balão aberto (índice em COISAS_360, -1 = nenhuma) */
  foco: -1,
}

// ── quem quer saber que ligou/desligou (a Corrida monta o 3D) ──
const ouvintes = new Set<() => void>()
export function ouvir360(f: () => void) { ouvintes.add(f); return () => { ouvintes.delete(f) } }
export function pedir360(sim: boolean) {
  if (CAM_360.pedido === sim) return
  CAM_360.pedido = sim
  if (!sim) { CAM_360.ativo = false; CAM_360.foco = -1; CAM_360.arrastando = false }
  for (const f of ouvintes) f()
}

/** o 3D achou o ponto: a câmera vai pra lá, olhando pro rumo `yaw` */
export function abrir360(px: number, py: number, pz: number, yaw: number) {
  const C = CAM_360
  C.px = px; C.py = py; C.pz = pz
  C.yaw = yaw; C.pitch = -6 * GRAU
  C.vYaw = 0; C.vPitch = 0; C.pendYaw = 0; C.pendPitch = 0
  C.arrastando = false; C.t = 0; C.pulso = 0; C.foco = -1
  C.ativo = true
}

/** o rumo (yaw) de quem olha de (px, pz) pra (x, z) */
export const yawPara = (px: number, pz: number, x: number, z: number) => Math.atan2(-(x - px), -(z - pz))

// ── o arrasto (a tela chama a cada movimento do dedo/mouse; `lado` = o MENOR lado da tela, em px:
// no celular em pé, atravessar a tela com o dedo gira uns 78°; no PC, a tela toda dá uns 139°) ──
export function pegar360() { CAM_360.arrastando = true; CAM_360.vYaw = 0; CAM_360.vPitch = 0 }
export function arrastar360(dx: number, dy: number, lado: number, dtS: number) {
  const C = CAM_360
  if (!C.arrastando || lado <= 0) return
  const k = (CFG_360.fov * GRAU * CFG_360.ganho) / lado
  C.pendYaw += dx * k
  C.pendPitch += dy * k
  // a velocidade do dedo no tempo de verdade (entre um movimento e outro), suavizada: é ela que a
  // inércia herda. Medida aqui, e não no passo, pra não depender de quantos quadros o aparelho dá
  if (dtS > 0.001 && dtS < 0.25) {
    const m = CFG_360.vMax
    C.vYaw += (Math.max(-m, Math.min(m, (dx * k) / dtS)) - C.vYaw) * 0.4
    C.vPitch += (Math.max(-m, Math.min(m, (dy * k) / dtS)) - C.vPitch) * 0.4
  }
}
export function soltar360() { CAM_360.arrastando = false }

/** UM PASSO FIXO do giro (a Corrida chama dentro do laço da física, dt = 1/120) */
export function passo360(dt: number) {
  const C = CAM_360
  if (!C.ativo) return
  const cima = CFG_360.cima * GRAU, baixo = CFG_360.baixo * GRAU
  if (C.arrastando) {
    // o dedo manda: gira o que ele andou. Dedo parado na tela: a velocidade guardada morre
    // (segurou e soltou = fica onde está, sem deslizar)
    if (C.pendYaw === 0 && C.pendPitch === 0) { const f = Math.exp(-14 * dt); C.vYaw *= f; C.vPitch *= f }
    C.yaw += C.pendYaw; C.pitch += C.pendPitch
  } else {
    // soltou: segue girando e vai parando
    const m = CFG_360.vMax
    if (C.vYaw > m) C.vYaw = m; else if (C.vYaw < -m) C.vYaw = -m
    if (C.vPitch > m) C.vPitch = m; else if (C.vPitch < -m) C.vPitch = -m
    C.yaw += C.vYaw * dt; C.pitch += C.vPitch * dt
    const f = Math.exp(-CFG_360.atrito * dt)
    C.vYaw *= f; C.vPitch *= f
    if (Math.abs(C.vYaw) < 1e-4) C.vYaw = 0
    if (Math.abs(C.vPitch) < 1e-4) C.vPitch = 0
  }
  C.pendYaw = 0; C.pendPitch = 0
  // não passa do céu nem do chão
  if (C.pitch > cima) { C.pitch = cima; C.vPitch = 0 } else if (C.pitch < baixo) { C.pitch = baixo; C.vPitch = 0 }
  // o giro em volta não tem fim: só mantém o número pequeno
  if (C.yaw > Math.PI) C.yaw -= 2 * Math.PI; else if (C.yaw < -Math.PI) C.yaw += 2 * Math.PI
  // o brilho de leve das coisas clicáveis (respira a cada ~2,6 s)
  C.t += dt
  C.pulso = 0.5 + 0.5 * Math.sin(C.t * 2.4)
}

// ── o clique: a câmera não sai do lugar, então acertar uma coisa é só comparar rumos ──
/** a coisa debaixo do ponto da tela (nx, ny de -1 a 1, y pra cima); -1 = nenhuma */
export function coisaNoClique(nx: number, ny: number, aspecto: number): number {
  const C = CAM_360
  const th = Math.tan((CFG_360.fov * GRAU) / 2)
  // o rumo do clique: na câmera (x direita, y cima, -z frente), depois pitch e yaw
  const cx = nx * th * aspecto, cy = ny * th
  const cp = Math.cos(C.pitch), sp = Math.sin(C.pitch), cyw = Math.cos(C.yaw), syw = Math.sin(C.yaw)
  const y1 = cy * cp + sp, z1 = cy * sp - cp // (gira em X; z da câmera = -1)
  const dx = cx * cyw + z1 * syw, dy = y1, dz = -cx * syw + z1 * cyw
  const dn = Math.hypot(dx, dy, dz)
  let melhor = -1, menor = Infinity
  for (let i = 0; i < COISAS_360.length; i++) {
    const o = COISAS_360[i]
    const ox = o.x - C.px, oy = o.y - C.py, oz = o.z - C.pz
    const d = Math.hypot(ox, oy, oz)
    if (d < 0.01) continue
    const ang = Math.acos(Math.max(-1, Math.min(1, (dx * ox + dy * oy + dz * oz) / (dn * d))))
    const lim = Math.asin(Math.min(1, o.raio / d)) + CFG_360.folga * GRAU
    if (ang <= lim && ang < menor) { menor = ang; melhor = i }
  }
  return melhor
}

/** onde uma coisa aparece na tela agora (nx, ny de -1 a 1; `frente` = está na frente da câmera) */
export function naTela360(i: number, aspecto: number): { x: number; y: number; frente: boolean } {
  const C = CAM_360, o = COISAS_360[i]
  const ox = o.x - C.px, oy = o.y - C.py, oz = o.z - C.pz
  const cyw = Math.cos(C.yaw), syw = Math.sin(C.yaw), cp = Math.cos(C.pitch), sp = Math.sin(C.pitch)
  // desfaz o yaw, depois o pitch
  const x1 = ox * cyw - oz * syw, z1 = ox * syw + oz * cyw
  const y2 = oy * cp + z1 * sp, z2 = -oy * sp + z1 * cp
  const th = Math.tan((CFG_360.fov * GRAU) / 2)
  const frente = z2 < -0.01
  return { x: frente ? x1 / (-z2 * th * aspecto) : 0, y: frente ? y2 / (-z2 * th) : 0, frente }
}
