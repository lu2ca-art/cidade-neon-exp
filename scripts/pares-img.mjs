// junta antes|depois lado a lado (JPG leve) e mede a diferença média de pixel
import sharp from "sharp"
import fs from "node:fs"
const pasta = process.argv[2], saida = process.argv[3]
fs.mkdirSync(saida, { recursive: true })
const nomes = fs.readdirSync(pasta).filter((f) => f.endsWith("-antes.png")).map((f) => f.replace(/-antes\.png$/, ""))
for (const n of nomes.sort()) {
  const a = `${pasta}/${n}-antes.png`, d = `${pasta}/${n}-depois.png`; if (!fs.existsSync(d)) continue
  const W = 640, A = await sharp(a).resize(W).toBuffer(), D = await sharp(d).resize(W).toBuffer()
  const m = await sharp(A).metadata()
  const ra = await sharp(A).raw().toBuffer(), rd = await sharp(D).raw().toBuffer()
  let s = 0; for (let i = 0; i < ra.length; i++) s += Math.abs(ra[i] - rd[i])
  const dif = (s / ra.length).toFixed(1)
  const rot = (t) => Buffer.from(`<svg width="${W}" height="22"><rect width="${W}" height="22" fill="black"/><text x="6" y="16" fill="white" font-size="15" font-family="Helvetica">${t}</text></svg>`)
  await sharp({ create: { width: W * 2 + 6, height: m.height + 22, channels: 3, background: "#000" } })
    .composite([{ input: rot(`ANTES · ${n}`), left: 0, top: 0 }, { input: rot(`DEPOIS · dif ${dif}`), left: W + 6, top: 0 }, { input: A, left: 0, top: 22 }, { input: D, left: W + 6, top: 22 }])
    .jpeg({ quality: 62 }).toFile(`${saida}/${n}.jpg`)
  console.log(n.padEnd(40), "dif", dif)
}
