// A BRISA (21/12, o dono: "se a pessoa entra no flow da velocidade, ela entra
// em hyperlapse e fica intangível, dentro ou fora da Kombi [...] é um estado de
// sonho, fora do tempo, um estado de contemplação"). Só a lógica, sem three:
// quem dirige (a Kombi em estrada/Corrida.tsx, os túneis em trincheiras/)
// diz se está no hyperlapse (alvo) e onde está o veículo; o túnel cósmico
// (TunelCosmico.tsx) e o resto da tela leem a mistura `a` (0 = mundo, 1 = sonho).

export const BRISA_CFG = {
  entraS: 3.2, // s: a transição suave de entrada
  saiS: 4, // s: a volta pro mundo (mais devagar ainda)
  // o túnel: um tubo achatado em volta do veículo (m). O chão do tubo fica rente
  // ao chão (o veículo "pousa" nele); o que estiver dentro (a cabine, o piloto,
  // um carro do lado) continua; o mundo de fora some atrás dele
  raioLado: 11,
  raioAlto: 7,
  comprimento: 420,
  ritmo: 0.35, // o quanto o desenho anda (bem devagar: "já nem se percebe a velocidade")
} as const

export const BRISA = { alvo: 0, a: 0, x: 0, y: 0, z: 0, ativo: false }

/** a mistura avança um passo (dt em s): sobe em entraS, desce em saiS */
export function passoBrisa(dt: number) {
  const s = BRISA.alvo > BRISA.a ? dt / BRISA_CFG.entraS : -dt / BRISA_CFG.saiS
  BRISA.a = Math.max(0, Math.min(1, BRISA.a + s))
  return BRISA.a
}
/** a mistura suave (0–1, sem tranco nas pontas) */
export const suave = (a: number) => a * a * (3 - 2 * a)
/** onde o veículo está (o centro do tubo) e se está no hyperlapse */
export function brisaEm(x: number, y: number, z: number, hyper: boolean) {
  BRISA.x = x; BRISA.y = y; BRISA.z = z; BRISA.alvo = hyper ? 1 : 0; BRISA.ativo = true
}
