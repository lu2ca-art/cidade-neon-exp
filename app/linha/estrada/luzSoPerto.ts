// A LUZ SÓ PERTO (27/12, desempenho): as lâmpadas do jogo alcançam 10 a 40 m, mas o shader do three
// faz a conta inteira de cada uma (o brilho, o reflexo) em TODO pixel de todo material iluminado,
// mesmo onde ela chega como zero. O próprio three já calcula `directLight.visible` (a cor que chegou
// não é zero); aqui a conta só roda quando é verdade. Somar zero ou não somar dá o mesmo pixel.
//
// É um remendo no pedaço de shader do three (ShaderChunk), feito antes de qualquer material compilar:
// por isso este arquivo é importado por quem está no jogo desde o começo (areia.ts). Se uma versão
// nova do three mudar esse pedaço, o remendo não entra, avisa no console e o jogo segue como antes.
import * as THREE from "three"

const CHAMADA = "RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );"
const chunk = THREE.ShaderChunk as Record<string, string>
const antes = chunk.lights_fragment_begin
// a primeira chamada do arquivo é a do laço das lâmpadas (pointLights)
const i = antes.indexOf(CHAMADA), laco = antes.indexOf("NUM_POINT_LIGHTS; i ++"), spot = antes.indexOf("NUM_SPOT_LIGHTS; i ++")
if (i > laco && laco > 0 && (spot < 0 || i < spot)) {
  if (!antes.includes("/* so perto */")) chunk.lights_fragment_begin = antes.slice(0, i) + "/* so perto */ if ( directLight.visible ) { " + CHAMADA + " }" + antes.slice(i + CHAMADA.length)
} else console.warn("luzSoPerto: o shader de luz do three mudou; o remendo não entrou")
