// ─── bounce offline + export WAV ────────────────────────────────────────────
// Renderiza a música inteira num OfflineAudioContext (mesmo grafo de mixagem
// do motor ao vivo) e converte pra um WAV de verdade, baixável.

import { createMixBus, buildOneShotChain, scheduleTrackTick, secPerBar, secPerTick, TICKS_PER_BAR } from "./mixgraph"
import type { Song, Track, VoiceClip } from "./types"
import { carregarDaMusica } from "./amostras"

function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b) }
function lcm(a: number, b: number): number { return (a * b) / gcd(a, b) }
function lcmAll(nums: number[]): number { return nums.reduce((acc, n) => lcm(acc, n), 1) }

export async function renderSongOffline(song: Song): Promise<AudioBuffer> {
  const voiceTracks = song.tracks.filter((t): t is Track & { data: VoiceClip } => t.data.kind === "voice")
  const patternTracks = song.tracks.filter((t) => t.data.kind !== "voice")

  // ciclo completo = mínimo múltiplo comum de TODOS os tamanhos de padrão em
  // jogo (voz + bateria/baixo/acordes agora que cada faixa pode ter seu
  // próprio número de compassos) — assim o loop exportado fecha sem cortar
  // nenhuma faixa no meio. Todas as opções são potências de 2 (1/2/4/8/16),
  // então o mmc nunca passa do maior valor usado — não precisa de um teto
  // artificial alto pra manter o render leve.
  const barsList = [
    ...voiceTracks.map((t) => t.data.bars),
    ...patternTracks.map((t) => ("bars" in t.data ? t.data.bars ?? 1 : 1)),
  ]
  const cycleBars = Math.min(barsList.length ? lcmAll(barsList) : 1, 16)
  const spb = secPerBar(song.bpm)
  const totalSec = cycleBars * spb + 1.4 // cauda pro reverb/delay não cortar

  const sampleRate = 44100
  const offlineCtx = new OfflineAudioContext(2, Math.ceil(totalSec * sampleRate), sampleRate)
  const bus = createMixBus(offlineCtx)
  const songCtx = { bpm: song.bpm, rootNote: song.rootNote, mode: song.mode }

  for (const track of voiceTracks) {
    if (track.fx.muted) continue
    const arrBuf = await track.data.blob.arrayBuffer()
    const buf = await offlineCtx.decodeAudioData(arrBuf.slice(0))
    const source = offlineCtx.createBufferSource()
    source.buffer = buf
    source.loop = true
    source.loopStart = 0
    source.loopEnd = Math.max(0.05, track.data.bars * spb)
    const chain = buildOneShotChain(offlineCtx, bus, track.fx)
    source.connect(chain)
    source.start(0)
    source.stop(totalSec)
  }

  // timbres tirados das faixas precisam dos buffers antes de agendar
  await carregarDaMusica(offlineCtx, patternTracks)
  const totalTicks = cycleBars * TICKS_PER_BAR
  for (let globalTick = 0; globalTick < totalTicks; globalTick++) {
    const time = globalTick * secPerTick(song.bpm)
    for (const track of patternTracks) {
      scheduleTrackTick(offlineCtx, bus, songCtx, track, globalTick, time)
    }
  }

  return offlineCtx.startRendering()
}
