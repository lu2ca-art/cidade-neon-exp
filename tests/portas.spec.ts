import { expect, test } from "@playwright/test"
import { luzDasPistas, pistasFeitas } from "../app/linha/estrada/atos"
import { curarChuva, type HistoriaDisco } from "../app/linha/disco/historia"
import {
  CONFIG13, IDS13, MISSOES13, abrirPorta, alvo13, checklist13, concluir, contarEvento, disponiveis, feita13, musicasDoGuitar,
  kombiNoConserto, normalizarMissao, passoAgora, recompensaDe, sincronizar, trancado,
} from "../app/linha/disco/portas"
import { cidadeLiberada } from "../app/linha/disco/cidadeLiberada"

// (T02) o modelo das 13 missões, sem navegador: arte → jogo → a porta → a recompensa,
// a peça "em breve" que não trava, a feira e as músicas do Guitar Driver
const CARREIRA: HistoriaDisco = { fase: "carreira", holo: true }
const luz = (objetos: string[]) => luzDasPistas(pistasFeitas(objetos as never))

test("as 13 portas da tabela", () => {
  expect(IDS13).toHaveLength(13)
  expect(IDS13.filter((id) => MISSOES13[id].onde === "suburbio")).toEqual(["dbee", "oficina", "quadra", "tuneis", "mubarak"]) // (09/11) o Mubarak desceu pro subúrbio
  // cada faixa do Vol.1 é liberada uma vez só no Guitar Driver (a Nectar já vem aberta)
  const faixas = IDS13.map((id) => MISSOES13[id].recompensa.guitar).filter(Boolean)
  expect(new Set(faixas).size).toBe(faixas.length)
  expect(faixas).not.toContain(CONFIG13.musicasDoInicio[0])
})

test("arte e jogo na ordem da missão → porta, com a peça em breve pulando", () => {
  // (T15, A3+A4 30/10) o Drew: primeiro o jogo (de patins e jetpack até ele), depois a arte (a moda reciclada)
  let h: HistoriaDisco = { ...CARREIRA, missao: "drew" }
  expect(passoAgora(h, "drew")).toBe("jogo")
  expect(checklist13(h, "drew").map((x) => x.estado)).toEqual(["agora", "depois", "depois"])
  expect(checklist13(h, "drew").map((x) => x.nome.split(" · ")[0])).toEqual(["o jogo", "a arte", "a recompensa"])
  // (23/12, 22ededd) a casa do Drewboy saiu da pista e mora no chão da margem
  expect(alvo13(h, "drew")).toEqual({ chao: "casa-drewboy" })
  expect(kombiNoConserto(h)).toBe(true)
  h = concluir(h, "drew", "jogo")
  expect(passoAgora(h, "drew")).toBe("arte")
  h = concluir(h, "drew", "arte")
  expect(passoAgora(h, "drew")).toBe("porta")
  // (24/12, o dono) nada trancado: o ginásio está aberto sem a missão do Alohan; a porta do Drew não abre lugar
  expect(trancado(h, "ginasio")).toBeNull()
  expect(MISSOES13.drew.abre).toEqual([])
  h = abrirPorta(h, "drew")
  expect(feita13(h, "drew")).toBe(true)
  expect(passoAgora(h, "drew")).toBeNull()
  expect(h.missao).toBeUndefined()
  expect(kombiNoConserto(h)).toBe(false)
  // (09/11) a porta não libera mais faixa no Guitar Driver (os nove são os donos das músicas)
  expect(musicasDoGuitar(h)).toContain("nectar")
  // a peça "em breve" não trava: (hoje todas existem) com o grafite dos túneis
  // desligado, a arte deles vira "em breve" e a missão pula direto pro jogo
  const tuneis: HistoriaDisco = { ...CARREIRA, missao: "tuneis" }
  expect(passoAgora(tuneis, "tuneis")).toBe("arte")
  const antes = CONFIG13.grafiteNoMapa
  try {
    CONFIG13.grafiteNoMapa = false
    expect(passoAgora(tuneis, "tuneis")).toBe("jogo")
    expect(checklist13(tuneis, "tuneis").map((x) => x.estado)).toEqual(["em breve", "agora", "depois"])
    expect(passoAgora(concluir(tuneis, "tuneis", "jogo"), "tuneis")).toBe("porta")
  } finally { CONFIG13.grafiteNoMapa = antes }
})

test("(T22) a casa da Ella: o jogo e a arte na casa dela, depois a porta; (soNoTeste) só joga com o link de teste", () => {
  // (bloco 1 · A7, 30/10) o dono aprovou: a casa da Ella entrou no mapa (saiu de soNoTeste)
  expect(CONFIG13.soNoTeste).not.toContain("ella")
  // primeiro olhar (o jogo), depois pintar (a arte), na casa dela
  let h: HistoriaDisco = { ...CARREIRA, missao: "ella" }
  expect(passoAgora(h, "ella")).toBe("jogo")
  expect(checklist13(h, "ella").map((x) => x.estado)).toEqual(["agora", "depois", "depois"])
  expect(MISSOES13.ella.jogo.como).toEqual({ t: "casa", sala: "galeria-ella" })
  expect(MISSOES13.ella.arte.como).toEqual({ t: "casa", sala: "galeria-ella" })
  expect(alvo13(h, "ella")).toEqual({ lugar: "escondido" })
  h = concluir(concluir(h, "ella", "jogo"), "ella", "arte")
  expect(passoAgora(h, "ella")).toBe("porta")
  h = abrirPorta(h, "ella")
  expect(h.portas).toContain("galeria")
  // (09/11) a CHUVA não sai mais da Ella (o sinal do final toca ela); a Ella dá a flauta
  expect(MISSOES13.ella.recompensa.instrumento).toBe("flauta-bambu")
  // a regra 5 continua valendo pra próxima casa nova: em soNoTeste, no mapa as
  // peças da casa ficam "em breve" (a porta direto); com o link de teste (teste13), joga
  const antes = [...CONFIG13.soNoTeste]
  try {
    CONFIG13.soNoTeste.push("ella")
    expect(passoAgora({ ...CARREIRA, missao: "ella" }, "ella")).toBe("porta")
    expect(checklist13({ ...CARREIRA, missao: "ella" }, "ella").map((x) => x.estado)).toEqual(["em breve", "em breve", "agora"])
    expect(passoAgora({ ...CARREIRA, missao: "ella", teste13: ["ella"] }, "ella")).toBe("jogo")
  } finally { CONFIG13.soNoTeste.splice(0, CONFIG13.soNoTeste.length, ...antes) }
})

test("(T25) o Tony: o jogo antes da arte; (T24) o parque abre pra missão da Nizzy", () => {
  let h: HistoriaDisco = { ...CARREIRA, missao: "tony" }
  expect(passoAgora(h, "tony")).toBe("jogo")
  expect(checklist13(h, "tony").map((x) => x.nome.split(" · ")[0])).toEqual(["o jogo", "a arte", "a recompensa"]) // (24/12) os canteiros já estão abertos: a missão não promete abrir
  h = concluir(h, "tony", "jogo")
  expect(passoAgora(h, "tony")).toBe("arte")
  // (24/12, o dono: "não quero nada trancado") nenhum lugar tem cadeado, em nenhuma fase
  expect(CONFIG13.trancar).toEqual([])
  for (const id of IDS13) for (const porta of MISSOES13[id].abre) expect(trancado(CARREIRA, porta)).toBeNull()
  // a peça do cadeado continua funcionando, se um dia o dono quiser um: ela diz o episódio que abre
  const antes = [...CONFIG13.trancar]
  try {
    CONFIG13.trancar.push("parque", "loja-discos")
    expect(trancado(CARREIRA, "parque")).toBe("abre no ep. 8 · Rollercoaster (Notti)")
    expect(trancado({ ...CARREIRA, missao: "nizzy" }, "parque")).toBeNull()
    expect(trancado({ fase: "livre", holo: true }, "loja-discos")).toBeNull()
    expect(trancado(CARREIRA, "loja-discos")).toBe("abre no ep. 4 · Ojalá (Nizzy)")
    expect(checklist13(CARREIRA, "nizzy").at(-1)?.nome).toBe("a porta · o parque")
  } finally { CONFIG13.trancar.splice(0, CONFIG13.trancar.length, ...antes) }
})

test("a peça na rua conta eventos e não precisa de lugar", () => {
  // (T24) a arte (o clipe) acontece no palco dela; depois o jogo é na rua
  let h: HistoriaDisco = { ...CARREIRA, missao: "nizzy" }
  expect(passoAgora(h, "nizzy")).toBe("arte")
  expect(alvo13(h, "nizzy")).toEqual({ lugar: "palco-rollercoaster" })
  h = concluir(h, "nizzy", "arte")
  expect(alvo13(h, "nizzy")).toBeNull()
  h = contarEvento(h, "flor") // outro evento: não conta
  expect(passoAgora(h, "nizzy")).toBe("jogo")
  h = contarEvento(h, "montanha")
  expect(passoAgora(h, "nizzy")).toBe("porta")
  expect(alvo13(h, "nizzy")).toEqual({ lugar: "palco-rollercoaster" })
})

// (24/12, o dono) "o jogo é aberto. cada pessoa pode começar por um lugar diferente, ouvindo o disco
// em ordem diferente": o bar primeiro, a CHUVA por último, o meio na ordem que quiser
const MEIO_LIVRE = ["quadra", "mubarak", "tony", "drew", "ella", "nizzy"] as const
test("a ordem é livre: depois do bar, qualquer missão do meio; a CHUVA só com todas feitas", () => {
  const ini = disponiveis(CARREIRA)
  expect(ini).toEqual(expect.arrayContaining([...MEIO_LIVRE, "xeriff"]))
  expect(ini).not.toContain("notti") // (23/12) o fliperama é segredo: fica no jogo, mas não aparece na feira
  expect(ini).not.toContain("lu2ca")
  expect(ini).not.toContain("final")
  // começar por qualquer uma não fecha nenhuma outra
  for (const primeira of MEIO_LIVRE) {
    const d = disponiveis(abrirPorta(CARREIRA, primeira))
    expect(d).toEqual(expect.arrayContaining(MEIO_LIVRE.filter((x) => x !== primeira)))
    expect(d).not.toContain("lu2ca")
  }
  // os túneis são a segunda parte do ep. do Drew: abrem com ele
  expect(ini).not.toContain("tuneis")
  expect(disponiveis(abrirPorta(CARREIRA, "drew"))).toContain("tuneis")
  // faltando uma, a CHUVA não abre
  let quase: HistoriaDisco = { ...CARREIRA, perseguicao: { fase: "feita" }, metro: { fase: "feita" } } as HistoriaDisco
  for (const id of [...MEIO_LIVRE, "tuneis"] as const) { expect(disponiveis(quase)).not.toContain("lu2ca"); quase = abrirPorta(quase, id) }
  expect(disponiveis(quase)).toContain("lu2ca")
})

test("(24/12) o disco na ordem de cada um: 8 músicas tocam desde o começo; a CHUVA, no último show", () => {
  const ini = musicasDoGuitar(CARREIRA)
  expect(ini).toHaveLength(8)
  expect(ini).not.toContain("chuva")
})

test("a cidade só vira parque com a Rollercoaster e as outras feitas, em qualquer ordem", () => {
  expect(cidadeLiberada(abrirPorta(CARREIRA, "nizzy"))).toBe(false) // começar por ela não esvazia a cidade
  const todas = [...MEIO_LIVRE, "tuneis"] as const
  for (const ultima of todas) {
    let h: HistoriaDisco = CARREIRA
    for (const id of todas) if (id !== ultima) h = abrirPorta(h, id)
    expect(cidadeLiberada(h)).toBe(false)
    expect(cidadeLiberada(abrirPorta(h, ultima))).toBe(true)
  }
})

test("o fim: com tudo feito, só sobra o final, sem pedir o segredo nem a livre", () => {
  // tudo feito: só sobra a final
  let fim: HistoriaDisco = CARREIRA
  for (const id of IDS13) if (id !== "final") fim = abrirPorta(fim, id)
  expect(disponiveis(fim)).toEqual(["final"])
  // (24/12, o dono: nada trancado) o final não pede o segredo nem a livre:
  // quem não achou o fliperama nem fez o Xeriff chega ao final do mesmo jeito
  let semSegredo: HistoriaDisco = CARREIRA
  for (const id of IDS13) if (id !== "final" && id !== "notti" && id !== "xeriff") semSegredo = abrirPorta(semSegredo, id)
  expect(disponiveis(semSegredo)).toContain("final")
})

test("save antigo: a faixa feita conta e a missão pegada era a faixa", () => {
  expect(normalizarMissao("sexta")).toBe("drew")
  expect(normalizarMissao("chuva")).toBe("ella")
  // (09/11) o Mubarak desceu pro subúrbio; a faixa feita conta pras missões da cidade (a Sexta = o Drew)
  expect(feita13(sincronizar(CARREIRA, ["sexta"]), "drew")).toBe(true)
  // a recompensa diz o que ainda não existe: (T63) as corridas nos túneis já estão no jogo;
  // (05/11) a moto também (sai da Kombi e volta pra ela, liberada nesta porta)
  const r = recompensaDe("tuneis")
  expect(Object.fromEntries(r.abriu.map((a) => [a.id, a.emBreve]))).toEqual({ corridas: false, motos: false })
  // e o que é "em breve" vem de PORTAS[..].existe
  expect(recompensaDe("final").abriu.every((a) => typeof a.emBreve === "boolean")).toBe(true)
})

test("a CHUVA só conta como feita depois do show: o objeto da Nectar não é prova, e o save marcado se cura", () => {
  const meio: HistoriaDisco = { ...CARREIRA, feitas13: ["dbee", "oficina", "drew"] }
  expect(feita13(sincronizar(meio, ["nectar"]), "lu2ca")).toBe(false)
  const save = (h: HistoriaDisco) => ({ disco: h }) as unknown as Parameters<typeof curarChuva>[0]
  // marcado sem jogar: a marca sai e o resto fica
  expect(curarChuva(save({ ...meio, feitas13: [...meio.feitas13!, "lu2ca"] })).disco!.feitas13).toEqual(meio.feitas13)
  // jogou o show (a porta abriu), ou já está no final: nada muda
  const jogou = save(abrirPorta(meio, "lu2ca"))
  expect(curarChuva(jogou)).toBe(jogou)
  const noFim = save({ ...meio, feitas13: [...meio.feitas13!, "lu2ca"], missao: "final" })
  expect(curarChuva(noFim)).toBe(noFim)
})
