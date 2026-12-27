// API pública tipada pro analytics do jogo (PostHog EU Cloud).
// ÚNICA forma de emitir eventos — nunca chamar posthog.capture() direto
// fora deste arquivo. Contrato de eventos: ~/vault/projetos/cidade-neon/analytics.md
// Nomes e propriedades são contrato — mudar quebra dashboards históricos.

import type { PostHog } from "posthog-js"

export type DeviceType = "desktop" | "mobile" | "tablet"
export type PlaceType = "museu" | "galeria" | "loja-discos" | "drive-v2" | "radio" | string
export type MusicSource = "radio" | "toca-discos" | "loja-discos" | "museu" | "other"

export interface AnalyticsEvents {
  // 1. Acesso
  game_opened: {
    session_id: string
    user_id_anon: string
    referrer: string
    utm_source?: string
    utm_campaign?: string
    utm_content?: string
    utm_medium?: string
    utm_term?: string
  }
  session_started: {
    session_id: string
    timestamp: number
    device_type: DeviceType
  }
  session_ended: {
    session_id: string
    duration_ms: number
    sessions_this_user_total: number
  }

  // 2. Perfil (agregado, zero PII)
  device_detected: {
    device_type: DeviceType
    os: string
    browser: string
    language: string
    timezone: string
    region_approx?: string
  }

  // 3. Movimentação
  place_entered: {
    place_id: string
    place_type: PlaceType
    from_place?: string
    coords?: { x: number; y: number; z?: number }
  }
  place_exited: {
    place_id: string
    duration_ms: number
    exit_action: "walked" | "drove" | "closed_tab" | "idle"
  }
  // Throttle: max 1/segundo, agrupa por segmento contínuo
  path_segment: {
    from_place: string
    to_place: string
    distance_units: number
    mode: "drive" | "walk" | "teleport"
  }
  abandonment: {
    last_place: string
    time_since_open_ms: number
    reason: "idle" | "tab_hidden" | "closed"
  }

  // 4. Interações
  item_discovered: {
    item_id: string
    place_id: string
    discovery_type: "clicked" | "proximity" | "triggered"
  }
  mission_started: { mission_id: string; place_id: string }
  mission_completed: { mission_id: string; duration_ms: number }
  // passo dentro de uma missão (Linha 222): chamado → busca → entrega, o
  // resultado do quiz (estação + perfil + fio) e subida de nível. perfil e
  // fio_pos = de que jeito a pessoa joga e em que ponto do fio dela a
  // missão caiu — é o que mostra qual caminho prende cada tipo de pessoa
  mission_step: { mission_id: string; step: string; perfil: string; fio_pos: number; fio?: string }
  resource_used: { resource_id: string; place_id: string; action: string }
  // fallback pra elementos sem evento dedicado
  click: { element_id: string; place_id: string; kind: string }

  // 5. Música
  music_play_started: {
    track_id: string | number
    track_name: string
    source: MusicSource
    place_id?: string
    // true = faixa do LU2CA (/audio/tracks/); false = vinil de domínio público
    lu2ca?: boolean
  }
  music_progress: { track_id: string | number; milestone: 25 | 50 | 75 | 100; source?: MusicSource; lu2ca?: boolean }
  music_replayed: { track_id: string | number; replay_number: number }
  music_abandoned: {
    track_id: string | number
    position_ms: number
    total_ms: number
    position_pct: number
    reason: string
  }
  music_link_to_spotify_click: {
    track_id: string | number
    spotify_track_id: string
    utm_source: "cidade-neon"
  }

  // 6. Conversão externa
  external_link_click: {
    // "untitled" = untitled.stream, o hub de distribuição/compra do álbum
    // (ver CLAUDE.md do repo) — categoria própria porque é a conversão que
    // mais importa aqui, não cabe bem em "other" nem é literalmente Spotify.
    destination: "spotify" | "apple" | "deezer" | "presave" | "instagram" | "youtube" | "untitled" | "other"
    track_id?: string | number
    place_id?: string
    utm_source?: string
    utm_campaign?: string
    utm_medium?: string
  }
}

export type AnalyticsEventName = keyof AnalyticsEvents

// O PostHog (~90 KB comprimidos) NÃO vem no pacote da página: só baixa depois do
// consentimento (ligarAnalytics, chamado pelo PostHogProvider). Três estados:
//   sem consentimento → track() não faz nada (como sempre foi: nada é guardado);
//   baixando          → o evento espera na fila, com a hora e a página em que aconteceu;
//   pronto            → vai direto.
// A fila também fica no sessionStorage: a navegação do jogo recarrega a página
// inteira, e um evento que esperava sai na página seguinte em vez de se perder.
type Espera = { nome: string; props: Record<string, unknown>; em: number; url: string }
type Acao = (ph: PostHog) => void

const FILA_KEY = "cidade-neon-analytics-fila"
const FILA_MAX = 200
let cliente: PostHog | null = null
let fila: (Espera | Acao)[] | null = null // null = sem consentimento

function guardarFila() {
  try {
    const e = fila?.filter((x) => typeof x !== "function") ?? []
    if (e.length) sessionStorage.setItem(FILA_KEY, JSON.stringify(e))
    else sessionStorage.removeItem(FILA_KEY)
  } catch {}
}
// o que ficou da página anterior (o iframe de um app não pega a fila da janela do jogo)
function filaGuardada(): Espera[] {
  try {
    if (window.self !== window.top) return []
    const e: unknown = JSON.parse(sessionStorage.getItem(FILA_KEY) ?? "[]")
    return Array.isArray(e) ? (e as Espera[]) : []
  } catch { return [] }
}

/** Só com consentimento: baixa o PostHog, roda `iniciar` (o init) e solta a fila em ordem. */
export function ligarAnalytics(iniciar: (ph: PostHog) => void) {
  if (cliente) { iniciar(cliente); return }
  if (fila) return // já está baixando
  fila = filaGuardada()
  import("posthog-js").then(({ default: ph }) => {
    iniciar(ph)
    cliente = ph
    const espera = fila ?? []
    fila = null
    guardarFila()
    for (const x of espera) {
      if (typeof x === "function") { x(ph); continue }
      // o id anônimo só existe depois do init (game_opened)
      if (x.props.user_id_anon === "") x.props.user_id_anon = ph.get_distinct_id() ?? x.props.session_id
      ph.capture(x.nome, { ...x.props, $current_url: x.url }, { timestamp: new Date(x.em) })
    }
  }).catch(() => {}) // não baixou: a fila segue guardada pra próxima página
}

export function track<K extends AnalyticsEventName>(name: K, props: AnalyticsEvents[K]) {
  if (typeof window === "undefined") return
  if (cliente) { cliente.capture(name, props as Record<string, unknown>); return }
  if (!fila || fila.length >= FILA_MAX) return
  fila.push({ nome: name, props: { ...props }, em: Date.now(), url: location.href })
  guardarFila()
}

/** Um erro do jogo pro PostHog (o Sentry pega os dele sozinho). Sem consentimento, nada. */
export function capturarErro(erro: unknown, extra?: Record<string, unknown>) {
  if (cliente) cliente.captureException(erro, extra)
  else if (fila && fila.length < FILA_MAX) fila.push((ph) => { ph.captureException(erro, extra) })
}
