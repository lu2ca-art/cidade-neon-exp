// As normais de uma malha (o mesmo que geometry.computeVertexNormals do three), escritas direto
// nos arrays. O do three passa cada número por funções de acesso e 9 vetores: na abertura do jogo
// (chão, lago e as fitas das pistas) isso era ~0,2 s travado. As contas são as mesmas, na mesma
// ordem: o resultado é igual bit a bit (scripts/normais-conferir.ts).
import * as THREE from "three"

/** Só pra malha com índice e posição em Float32 (o resto cai no do three). */
export function normaisDiretas(g: THREE.BufferGeometry) {
  const ap = g.getAttribute("position"), ind = g.index
  if (!ind || !(ap instanceof THREE.BufferAttribute) || !(ap.array instanceof Float32Array) || ap.itemSize !== 3 || g.getAttribute("normal")?.normalized) { g.computeVertexNormals(); return g }
  const P = ap.array, I = ind.array, N = new Float32Array(ap.count * 3)
  for (let t = 0; t < ind.count; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3
    const bx = P[b], by = P[b + 1], bz = P[b + 2]
    const cx = P[c] - bx, cy = P[c + 1] - by, cz = P[c + 2] - bz
    const ax = P[a] - bx, ay = P[a + 1] - by, az = P[a + 2] - bz
    const nx = cy * az - cz * ay, ny = cz * ax - cx * az, nz = cx * ay - cy * ax
    const a0 = N[a] + nx, a1 = N[a + 1] + ny, a2 = N[a + 2] + nz
    const b0 = N[b] + nx, b1 = N[b + 1] + ny, b2 = N[b + 2] + nz
    const c0 = N[c] + nx, c1 = N[c + 1] + ny, c2 = N[c + 2] + nz
    N[a] = a0; N[a + 1] = a1; N[a + 2] = a2
    N[b] = b0; N[b + 1] = b1; N[b + 2] = b2
    N[c] = c0; N[c + 1] = c1; N[c + 2] = c2
  }
  for (let i = 0; i < N.length; i += 3) {
    const x = N[i], y = N[i + 1], z = N[i + 2], f = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    N[i] = x * f; N[i + 1] = y * f; N[i + 2] = z * f
  }
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3))
  return g
}
