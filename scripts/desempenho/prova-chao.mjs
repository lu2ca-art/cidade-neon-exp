// prova do chão: o mesmo quadro nas duas versões, ponto a ponto, e o custo (gl.finish)
import { chromium } from "playwright"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
const [velho, novo, out] = process.argv.slice(2)
for (const [n, r] of [["v", velho], ["n", novo]]) {
  fs.writeFileSync(`${r}/_e.ts`, `import * as THREE from "three"\nimport { materialAreia } from "./app/linha/estrada/areia"\nimport { geoChao } from "./app/linha/estrada/chao"\nimport { montarMundoDisco } from "./app/linha/estrada/mundoDisco"\nimport { CRATERA } from "./app/linha/disco/historia"
montarMundoDisco();const W=1280,H=800,r=new THREE.WebGLRenderer({preserveDrawingBuffer:true,powerPreference:"high-performance"});r.setSize(W,H);document.body.append(r.domElement)
const s=new THREE.Scene();s.background=new THREE.Color("#3a2a3f");s.fog=new THREE.Fog("#3a2a3f",300,2600);s.add(new THREE.HemisphereLight("#8f7dff","#0b1a3a",1.6),new THREE.AmbientLight("#7f8cff",.35));const d=new THREE.DirectionalLight("#b9ccff",.9);d.position.set(200,300,-400);s.add(d)
const P=[];for(let i=0;i<5;i++){const p=new THREE.PointLight("#ffe9e4",75,26,2);s.add(p);P.push(p)}
s.add(new THREE.Mesh(geoChao(),materialAreia({vertexColors:true,mascara:true})));const c=new THREE.PerspectiveCamera(70,W/H,.1,3200),X=CRATERA.x,Z=CRATERA.z
const V=[["estrada",[X+900,12,Z],[X+200,0,Z]],["beira do lago",[X+560,30,Z+40],[X,-120,Z]],["dentro do lago",[X+150,-150,Z],[X-300,-120,Z]],["do alto",[X+500,420,Z+500],[X,-50,Z]],["deserto",[X+1700,-4,Z+700],[X+2300,-8,Z+900]]]
window.vistas=V.map(v=>v[0]);window.ver=(i)=>{c.position.set(...V[i][1]);c.lookAt(...V[i][2]);P.forEach((p,k)=>p.position.set(V[i][1][0]-8-k*4,V[i][1][1]-4,V[i][1][2]+k*3));r.render(s,c);const g=r.getContext(),b=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,b);return b}
window.custo=(i,n)=>{const g=r.getContext(),b=new Uint8Array(4);window.ver(i);const t=performance.now();for(let k=0;k<n;k++){r.render(s,c);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b)}return (performance.now()-t)/n}`)
  execFileSync("bun", ["build", `${r}/_e.ts`, "--outfile", `${out}/${n}.js`]); fs.rmSync(`${r}/_e.ts`)
  fs.writeFileSync(`${out}/${n}.html`, `<body style="margin:0"><script src="${n}.js"></script>`)
}
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] })
const pg = {}; for (const n of ["v", "n"]) { const p = (pg[n] = await b.newPage({ viewport: { width: 1280, height: 800 } })); p.on("pageerror", (e) => console.log(n, e.message)); p.on("console", (m) => /rror|warn|remendo/.test(m.text()) && console.log(n, m.text().slice(0, 300))); await p.goto(`file://${out}/${n}.html`); await p.waitForFunction(() => window.ver) }
const N = await pg.v.evaluate(() => window.vistas)
for (let i = 0; i < N.length; i++) {
  const [a, c] = await Promise.all(["v", "n"].map((n) => pg[n].evaluate((i) => { const x = window.ver(i); let s = ""; for (let k = 0; k < x.length; k += 8192) s += String.fromCharCode(...x.subarray(k, k + 8192)); return btoa(s) }, i)))
  const A = Buffer.from(a, "base64"), C = Buffer.from(c, "base64"); let dif = 0, max = 0
  for (let k = 0; k < A.length; k++) { const d = Math.abs(A[k] - C[k]); if (d) { dif++; max = Math.max(max, d) } }
  const m = { v: [], n: [] }; for (let q = 0; q < 6; q++) for (const n of q % 2 ? ["v", "n"] : ["n", "v"]) m[n].push(await pg[n].evaluate((i) => window.custo(i, 40), i))
  const med = (l) => l.sort((a, b) => a - b)[l.length >> 1]
  console.log(`${N[i].padEnd(16)} pontos diferentes ${dif} (máx ${max} de 255)   custo ${med(m.v).toFixed(2)} → ${med(m.n).toFixed(2)} ms`)
  if (i < 3) await pg.n.screenshot({ path: `${out}/vista${i}.png` })
}
await b.close()
