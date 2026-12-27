// A impressão digital do mapa-disco: todos os números dele (pistas, alturas, inclinações, lugares,
// e uma amostra de teto/chão/pouso) num código só. Serve pra provar que uma otimização não moveu
// nada: rode nas duas versões, na mesma máquina, e compare.
//   bun scripts/mapa-digital.ts                    esta pasta
//   bun scripts/mapa-digital.ts ~/outra-pasta      outra cópia do repo
import { createHash } from "node:crypto"
import { join } from "node:path"

async function digital(raiz: string) {
  const { montarMundoDisco } = (await import(join(raiz, "app/linha/estrada/mundoDisco"))) as typeof import("../app/linha/estrada/mundoDisco")
  const t = performance.now(), M = montarMundoDisco(), ms = performance.now() - t
  const h = createHash("sha256"), vistos = new Map<object, number>()
  let numeros = 0
  const v = (x: unknown): void => {
    if (typeof x === "number") { numeros++; h.update(new Uint8Array(new Float64Array([x]).buffer)); return }
    if (x === null || typeof x !== "object") { h.update(typeof x === "function" ? "f" : String(x)); return }
    const ja = vistos.get(x)
    if (ja !== undefined) { h.update(`@${ja}`); return }
    vistos.set(x, vistos.size)
    if (ArrayBuffer.isView(x)) { numeros += (x as Float32Array).length; h.update(new Uint8Array(x.buffer, x.byteOffset, x.byteLength)); return }
    if (x instanceof Map) { h.update("M"); x.forEach((b, a) => { v(a); v(b) }); return }
    if (x instanceof Set) { h.update("S"); x.forEach(v); return }
    h.update(Array.isArray(x) ? "[" : "{")
    for (const [k, y] of Object.entries(x)) { h.update(k); v(y) }
    h.update("}")
  }
  v(M)
  for (let i = 0; i < 3000; i++) {
    const x = Math.sin(i) * 2500, z = Math.cos(i * 1.7) * 2500
    v(M.teto(x, z, 60)); v(M.chaoEm(x, z)); v(M.pousar(x, z, 40, 1, 0)); v(M.livre?.(x, z, 3))
  }
  console.log(`${h.digest("hex").slice(0, 24)}  ${numeros} números · montar: ${ms.toFixed(0)} ms`)
}
void digital(process.argv[2] ?? join(import.meta.dirname, ".."))
