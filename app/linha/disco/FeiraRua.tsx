"use client"

// A FEIRA NO CHÃO DO SUBÚRBIO (ep. 5 · Swav; referências em referencias-feira.md):
// a rua fechada, duas fileiras de barracas de lona listrada com a banca virada
// pro corredor, os legumes separados por cor, as placas de preço, o pastel e o
// caldo de cana, as bacias da xepa. Uma peça só no mundo: 1 desenho do que é
// grande, 1 das frutas (some de longe), 1 das placas, 1 das lâmpadas. A barganha
// (FeiraBanca) só monta quando abre. Sem letreiro de estabelecimento: quem diz o
// que é a feira é a própria feira.

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import * as THREE from "three"
import { CHAO_LUGARES } from "./historia"
import { COZINHA_VIVA, FEIRA_RUMO, FEIRA_VIVO, LOCAL_COZINHA, naFeira, ouvirFeira } from "./feira"
import { FeiraBanca } from "./FeiraBanca"
import { CozinhaTony } from "./CozinhaTony"
import { materialFeira, materialFeiraLampada, materialFeiraPlacas } from "./feiraMaterial"
import { atlasPlacas, conduzirFeira, feiraPronta, type GeoFeira } from "./feiraGeo"

export function FeiraRua({ chao, alvo }: { chao: (x: number, z: number) => number; alvo: boolean }) {
  const F = CHAO_LUGARES.feira
  const aberta = useSyncExternalStore(ouvirFeira, () => FEIRA_VIVO.aberta, () => false)
  const naCozinha = useSyncExternalStore(ouvirFeira, () => COZINHA_VIVA.aberta, () => false)
  const yC = useMemo(() => chao(F.x, F.z), [chao, F.x, F.z])
  const yCoz = useMemo(() => { const p = naFeira(LOCAL_COZINHA.lx, LOCAL_COZINHA.lz); return chao(p.x, p.z) }, [chao])
  // (27/12, desempenho) a geometria é montada aos poucos (feiraGeo.ts), uns milissegundos por quadro,
  // e fica guardada no módulo: montar tudo num render só travava 150–183 ms (M1, trace do Chrome).
  // Até ficar pronta, a feira não desenha nada (ela monta longe: chega uns quadros depois)
  const [d, setD] = useState<GeoFeira | null>(() => feiraPronta(chao))
  const [falha, setFalha] = useState<Error | null>(null)

  const mats = useMemo(() => {
    // (27/12) o material saiu pra feiraMaterial.ts: a estrada esquenta o mesmo na abertura
    const m = materialFeira()
    return {
      m,
      lamp: materialFeiraLampada(),
      placas: materialFeiraPlacas(atlasPlacas()),
      alvoF: new THREE.MeshBasicMaterial({ color: F.cor, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    }
  }, [F.cor])
  // (27/12) a geometria fica guardada no módulo (voltar à feira não monta de novo): ao sair, só solta da placa
  useEffect(() => () => { if (d) { d.opaco.dispose(); d.fruta.dispose(); d.luz.dispose(); d.textos.dispose() } }, [d])
  useEffect(() => () => {
    mats.m.dispose(); mats.lamp.dispose(); mats.placas.map?.dispose(); mats.placas.dispose(); mats.alvoF.dispose()
  }, [mats])

  // as frutas somem de longe (o resto continua): a conta é de leve, poucos quadros por segundo
  const frutRef = useRef<THREE.Mesh>(null)
  const passo = useRef(0)
  // (27/12, desempenho) as malhas entram uma por quadro: subir as quatro (60 mil vértices) e montar o
  // estado de desenho de cada uma no mesmo quadro dava ~150 ms de tranco ao chegar perto (M1)
  const [quantas, setQuantas] = useState(1)
  useFrame((st) => {
    if (!d) {
      if (falha) return
      try { const g = conduzirFeira(chao, 3); if (g) setD(g) } catch (e) { setFalha(e instanceof Error ? e : new Error(String(e))) }
      return
    }
    if (quantas < 4) setQuantas(quantas + 1)
    if (++passo.current % 24 !== 0 || !frutRef.current) return
    const dx = st.camera.position.x - F.x, dz = st.camera.position.z - F.z
    const perto = dx * dx + dz * dz < 200 * 200
    if (frutRef.current.visible !== perto) frutRef.current.visible = perto
  })
  // o erro da montagem sai no render, como saía quando ela era um useMemo (no useFrame ele escapava do React)
  if (falha) throw falha
  return (
    <>
      {d && <group position={[F.x, yC, F.z]} rotation={[0, FEIRA_RUMO, 0]}>
        <mesh geometry={d.opaco} material={mats.m} />
        {/* as frutas nascem apagadas: a conta de perto (acima) acende quando a câmera chega a 200 m */}
        {quantas > 1 && <mesh ref={frutRef} geometry={d.fruta} material={mats.m} visible={false} />}
        {quantas > 2 && <mesh geometry={d.luz} material={mats.lamp} />}
        {quantas > 3 && <mesh geometry={d.textos} material={mats.placas} />}
      </group>}
      {alvo && <mesh position={[F.x, yC + 70, F.z]} material={mats.alvoF}><cylinderGeometry args={[2.4, 3.6, 140, 10, 1, true]} /></mesh>}
      {aberta && <FeiraBanca y={yC} />}
      {naCozinha && <CozinhaTony y={yCoz} />}
    </>
  )
}
