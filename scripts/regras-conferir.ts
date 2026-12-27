// O RAIO-X DAS REGRAS (24/12): joga todas as partidas possíveis só com as tabelas
// do jogo (disco/episodios.ts, disco/portas.ts, estrada/pistas.ts, economia-rascunho.ts,
// disco/palcos.ts), sem abrir o jogo, e acusa o que nenhum print mostra.
//   bun scripts/regras-conferir.ts            (as regras desta pasta)
//   bun scripts/regras-conferir.ts <pasta>    (as de outra cópia: a raiz que tem app/linha)
// Sai com erro (1) quando existe partida que NÃO chega ao final. O resto é aviso.
// Não mexe em nada: só lê. Roda em qualquer branch (os campos novos são opcionais).
import { resolve } from "node:path"

const raiz = resolve(process.argv[2] ?? new URL("..", import.meta.url).pathname)
const R = raiz + "/app/linha/"
async function main() {
const ep = await import(R + "disco/episodios.ts")
const po = await import(R + "disco/portas.ts")
const pi = await import(R + "estrada/pistas.ts")
const ec = await import(R + "economia-rascunho.ts")
const pa = await import(R + "disco/palcos.ts")
const { EPISODIOS, etapaAgora, episodioDaMissao } = ep
const { MISSOES13, IDS13, disponiveis, abrirPorta, feita13, CONFIG13 } = po
const { PISTAS, velocidade } = pi
const volta = (p: any) => velocidade(p) * (p.duracao / 2) // m: a volta dura meia música
const LIVRES: string[] = ep.LIVRES ?? []
const SEGREDOS: string[] = ep.SEGREDOS ?? []
const opcionais = new Set([...LIVRES, ...SEGREDOS])
const nomeFaixa = (id: string) => PISTAS.find((p: any) => p.id === id)?.faixa ?? id

const erros: string[] = [], avisos: string[] = [], notas: string[] = []

// ── 1. todas as ordens: quem joga só o caminho (sem as livres nem os segredos) chega ao final? ──
// os marcos (a perseguição, a fuga) são da história: aqui contam como vividos quando a sequência chega neles
const comMarcos = (h: any) => ({ ...h, perseguicao: { fase: "feita" }, metro: { fase: "feita" } })
const noCaminho = (h: any) => disponiveis(h).filter((x: string) => !opcionais.has(x))
let ordens = 0, maxAbertas = 0; const becos: string[][] = []; const abertas: Record<number, number> = {}
function jogar(h: any) {
  let d = noCaminho(h)
  if (!d.length) { h = comMarcos(h); d = noCaminho(h) }
  maxAbertas = Math.max(maxAbertas, d.length); abertas[d.length] = (abertas[d.length] ?? 0) + 1
  if (!d.length) { if (feita13(h, "final")) ordens++; else becos.push(h.feitas13 ?? []); return }
  for (const id of d) jogar(abrirPorta(h, id))
}
jogar({ fase: "carreira", holo: true })
if (becos.length) {
  const falta = MISSOES13.final.requer.filter((r: string) => !feita13({ fase: "carreira", feitas13: becos[0] } as any, r))
  erros.push(`O FINAL NÃO CHEGA: ${becos.length} partida(s) acabam sem o final. Fez ${becos[0].join(", ")}; o final ainda pede: ${falta.join(", ") || "?"}` +
    (falta.some((f: string) => opcionais.has(f)) ? ` (${falta.filter((f: string) => opcionais.has(f)).join(", ")} é livre ou segredo: não aparece na feira)` : ""))
}
notas.push(`ordens possíveis do começo da carreira ao final: ${ordens}; no máximo ${maxAbertas} missão(ões) do caminho aberta(s) ao mesmo tempo (${Object.entries(abertas).map(([k, v]) => `${v}× com ${k}`).join(", ")})`)

// ── 2. o que o final pede × o que a sequência oferece ──
for (const r of MISSOES13.final.requer as string[]) {
  if (opcionais.has(r)) erros.push(`o final pede "${r}", que é ${SEGREDOS.includes(r) ? "segredo" : "livre"} (não conta na sequência)`)
  else if (!MISSOES13[r].prologo && !episodioDaMissao(r)) avisos.push(`o final pede "${r}", que não está em nenhum episódio`)
}
for (const l of LIVRES) if (MISSOES13[l]?.requer?.some((r: string) => !MISSOES13[r].prologo)) avisos.push(`"${l}" é livre (aparece desde o começo), mas a tabela diz que vem depois de: ${MISSOES13[l].requer.join(", ")}`)

// ── 3. quem apresenta cada faixa: as três tabelas ──
let concordam = 0
for (const p of PISTAS as any[]) {
  const e = EPISODIOS.find((x: any) => x.musica === p.id)
  const doEp = (e?.pecas ?? []).filter((x: any) => x.t === "missao").map((x: any) => MISSOES13[x.id]).filter((m: any) => !m.prologo)
  const apontam = IDS13.filter((i: string) => MISSOES13[i].faixa === p.id).map((i: string) => `${i} (${MISSOES13[i].quem})`)
  const nomes = new Set([p.personagem, e?.quem, ...IDS13.filter((i: string) => MISSOES13[i].faixa === p.id).map((i: string) => MISSOES13[i].quem)].filter(Boolean))
  if (nomes.size <= 1) concordam++
  else avisos.push(`${p.faixa}: a pista diz ${p.personagem}; o episódio diz ${e?.quem ?? "ninguém"} (missões: ${doEp.map((m: any) => `${m.id} com a faixa ${m.faixa ? nomeFaixa(m.faixa) : "nenhuma"}`).join(", ") || "só marcos"}); as missões que apontam pra ela: ${apontam.join(", ") || "nenhuma"}`)
}
notas.push(`quem apresenta cada faixa: as três tabelas concordam em ${concordam} de ${PISTAS.length}`)

// (27/12) o dono da faixa é o do episódio: a tabela das pistas tem que dizer o mesmo
for (const e of EPISODIOS as any[]) { const p = (PISTAS as any[]).find((x) => x.id === e.musica); if (p && p.personagem !== e.quem) erros.push(`${p.faixa}: a pista diz ${p.personagem}, o episódio diz ${e.quem}`) }

// ── 4. o disco: o que toca sem voz ──
const total = PISTAS.reduce((a: number, p: any) => a + p.duracao, 0)
const semVoz = (PISTAS as any[]).filter((p) => !p.voz)
if (semVoz.length) avisos.push(`sem versão cantada no jogo: ${semVoz.map((p) => p.faixa).join(", ")} = ${(semVoz.reduce((a, p) => a + p.duracao, 0) / 60).toFixed(1)} dos ${(total / 60).toFixed(1)} min do disco`)
notas.push(`ouvir o disco inteiro dirigindo: ${((PISTAS as any[]).reduce((a, p) => a + 2 * volta(p), 0) / 1000).toFixed(1)} km de pista`)

// ── 5. a economia ──
const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0)
const historia = Object.entries(ec.PAGA.missao).filter(([k]) => !opcionais.has(k)).reduce((a, [, v]) => a + num(v), 0)
const soma = (a: any[] | undefined) => (a ?? []).reduce((x, i) => x + num(i.preco ?? i.agua), 0)
const loja = soma(ec.CARROS) + soma(ec.INSTRUMENTOS) + soma(ec.ROUPAS) + soma(ec.MELHORIAS) + soma(ec.VIOLOES)
const topo = pa.PALCOS_CARREIRA[pa.PALCOS_CARREIRA.length - 1]
const cache = (n: number, fama: number) => Math.round((ec.PAGA.show.fixo + n * ec.PAGA.show.porNota + fama * ec.PAGA.show.porFama * n) * topo.paga)
notas.push(`economia: a história paga ${historia} Água$; a loja soma ${loja} (sem os discos); um show ${topo.no} paga ${cache(0.7, 0)} (nota 0,7, fama 0) a ${cache(1, 100)} (nota 1, fama 100)`)
if (pa.PALCOS_CONFIG.nivelLivre && cache(0.7, 0) * 6 > historia) avisos.push(`6 shows medianos ${topo.no}, com fama zero, pagam mais (${cache(0.7, 0) * 6}) que a história inteira (${historia}); esse palco abre desde o primeiro show`)

// ── 6. o que ainda tranca (o dono, 24/12: "o jogo é aberto, nada trancado") ──
const etapas = new Set(EPISODIOS.map((e: any) => e.etapa)).size
notas.push(`o que tranca hoje: ${etapas} etapas em fila pra ${EPISODIOS.length} episódios; ${CONFIG13.trancar.length} lugar(es) com cadeado (${CONFIG13.trancar.join(", ") || "nenhum"}); as músicas dos shows abrem por episódio feito`)

console.log(`\nRAIO-X DAS REGRAS · ${raiz}\n`)
for (const e of erros) console.log(`ERRO   ${e}`)
for (const a of avisos) console.log(`aviso  ${a}`)
for (const n of notas) console.log(`nota   ${n}`)
console.log(`\n${erros.length} erro(s), ${avisos.length} aviso(s).`)
process.exit(erros.length ? 1 : 0)
}
void main()
