// O QUARTO DO LU2CA no multiverso (23/12): o cenário 2.5D da página do quarto
// (cena3d.js, three 0.160) portado pro three do jogo. A foto é projetada sobre
// uma geometria com profundidade real (paredes, chão, teto e os recortes em
// camadas); vista da posição inicial, a imagem é idêntica à foto; arrastando,
// há paralaxe. Mais: os neons piscando, a TV de cima com chiado, a TV de baixo
// passando as imagens do quarto com linhas e desfoque, a chuva no vidro, a
// poeira no ar e a lente olho de peixe. Sem botões nem painéis (só o quarto).
// Um WebGL próprio, leve; destruir() devolve tudo (GPU, eventos, canvas).
import * as THREE from "three"

const W = 1600, H = 900, F = 1086, CX = 800, CY = 340
const K = 0.34, ZOOM = 0.98 // K: curvatura da lente (olho de peixe)
const CHAO = -1.5, TETO = 1.65, FUNDO = 5, ESQ = -2.3, DIR = 2.35, TAMPO = -0.91, FRENTE = 2.9
type Ret = [number, number, number, number]
const META: Record<string, Ret> = { cadeira: [578, 670, 419, 230], mesa: [398, 580, 933, 320], luminaria: [468, 360, 190, 267], tablet: [944, 494, 171, 143], lava: [1132, 443, 55, 180], guitarra: [28, 406, 175, 442], amp: [138, 460, 217, 301], skate: [343, 498, 80, 235], tvbaixo: [1326, 513, 274, 290], tvcima: [1120, 120, 205, 166], rack: [1123, 376, 170, 227], mural: [556, 158, 534, 329] }
const PROF: Record<string, number> = { cadeira: 2.5, luminaria: 3.6, tablet: 3.43, lava: 3.5, guitarra: 3.35, amp: 3.9, skate: 4.05, tvbaixo: 3.5, tvcima: 4.6, rack: 4.55, mural: 4.9 }
const BASE = "/multiverso/quarto/"
// o que passa na TV de baixo: as próprias coisas do quarto
const CAPAS = ["tex/posters.jpg", "tex/mural.jpg", "tex/selva.jpg", "tex/livros.jpg", "tex/ceu.jpg", "tex/tablet.jpg"].map((s) => BASE + s)

// pixel da foto -> ponto no espaço
const em = (u: number, v: number, d: number) => new THREE.Vector3((u - CX) / F * d, (CY - v) / F * d, -d)
const noTampo = (u: number, v: number) => em(u, v, -TAMPO * F / (v - CY))
function quad(p: THREE.Vector3[], mat: THREE.Material) {
  const g = new THREE.BufferGeometry().setFromPoints([p[0], p[3], p[1], p[1], p[3], p[2]])
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m
}
const VS = "varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}"
const FS = `uniform sampler2D t;uniform vec4 r;varying vec3 p;void main(){float d=max(-p.z,.05);
vec2 q=vec2(${CX}.+${F}.*p.x/d,${CY}.-${F}.*p.y/d);vec4 c=texture2D(t,vec2((q.x-r.x)/r.z,1.-(q.y-r.y)/r.w));vec2 o=max(max(-q,q-vec2(${W}.,${H}.)),0.);float fora=length(o);
if(fora>0.){vec4 b=vec4(0.);for(int i=0;i<12;i++){float an=float(i)*2.39996,ra=min(fora,90.)*sqrt((float(i)+1.)/12.);b+=texture2D(t,vec2((q.x+cos(an)*ra-r.x)/r.z,1.-(q.y+sin(an)*ra-r.y)/r.w));}
c=mix(c,b/12.,smoothstep(0.,40.,fora));c.rgb*=mix(1.,.3,smoothstep(0.,190.,fora));}
if(c.a<.02)discard;gl_FragColor=c;}`
function halo() {
  const c = document.createElement("canvas"); c.width = c.height = 64
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, "#fff"); r.addColorStop(0.35, "#fff6"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

export type Quarto = { destruir(): void }

/** monta o quarto dentro de `caixa` (um canvas próprio, do tamanho dela) */
export function montarQuarto(caixa: HTMLElement, pronto?: () => void): Quarto {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false })
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R.outputColorSpace = THREE.LinearSRGBColorSpace
  const cv = R.domElement
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none"
  caixa.prepend(cv)
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera()
  let vivo = true
  const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches
  // as camadas da foto: avisa quando todas chegaram (a entrada espera por elas)
  const gerente = new THREE.LoadingManager(() => { if (vivo) pronto?.() }, undefined, () => { if (vivo) pronto?.() })
  const loader = new THREE.TextureLoader(gerente)
  const texturas: THREE.Texture[] = []
  function mat(nome: string, rect: Ret) {
    const t = loader.load(BASE + "3d/" + nome); texturas.push(t)
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter
    if (nome === "fundo.jpg") t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
    return new THREE.ShaderMaterial({ uniforms: { t: { value: t }, r: { value: new THREE.Vector4(...rect) } }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, transparent: true })
  }
  const V = (x: number, y: number, d: number) => new THREE.Vector3(x, y, -d), P = 0.8
  const fundo = mat("fundo.jpg", [0, 0, W, H])
  for (const q of [
    [V(ESQ, TETO, FUNDO), V(DIR, TETO, FUNDO), V(DIR, CHAO, FUNDO), V(ESQ, CHAO, FUNDO)],
    [V(ESQ, CHAO, FUNDO), V(DIR, CHAO, FUNDO), V(DIR, CHAO, P), V(ESQ, CHAO, P)],
    [V(ESQ, TETO, P), V(DIR, TETO, P), V(DIR, TETO, FUNDO), V(ESQ, TETO, FUNDO)],
    [V(ESQ, TETO, P), V(ESQ, TETO, FUNDO), V(ESQ, CHAO, FUNDO), V(ESQ, CHAO, P)],
    [V(DIR, TETO, FUNDO), V(DIR, TETO, P), V(DIR, CHAO, P), V(DIR, CHAO, FUNDO)],
  ]) { const m = quad(q, fundo); m.renderOrder = 0; S.add(m) }
  const ret = (x: number, y: number, w: number, h: number, f: (u: number, v: number) => THREE.Vector3) => [f(x, y), f(x + w, y), f(x + w, y + h), f(x, y + h)]
  for (const [k, r] of Object.entries(META)) {
    const m = mat(k + ".webp", r)
    if (k === "mesa") {
      const a = quad([noTampo(398, 580), noTampo(1331, 580), noTampo(1331, 680), noTampo(398, 680)], m), b = quad(ret(398, 680, 933, 220, (u, v) => em(u, v, FRENTE)), m)
      a.renderOrder = b.renderOrder = 10 - FRENTE - 0.5; S.add(a, b); continue
    }
    const q = quad(ret(...r, (u, v) => em(u, v, PROF[k])), m); q.renderOrder = 10 - PROF[k]; S.add(q)
  }

  // luzes vivas
  const luz = halo(); texturas.push(luz)
  const vivos: ((t: number) => void)[] = []
  type Anim = (q: THREE.Mesh, m: THREE.MeshBasicMaterial, t: number, op: number) => void
  function brilho(u: number, v: number, w: number, h: number, d: number, cor: string, op: number, anim?: Anim) {
    const m = new THREE.MeshBasicMaterial({ map: luz, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w / F * d, h / F * d), m); q.position.copy(em(u, v, d)); q.renderOrder = 20; S.add(q)
    if (anim) vivos.push((t) => anim(q, m, t, op))
    return q
  }
  const pisca = (f: number): Anim => (_q, m, t, op) => { m.opacity = op * (0.8 + 0.2 * Math.sin(t * f) * Math.sin(t * f * 2.7) + (Math.sin(t * 0.7 + f) > 0.985 ? -0.5 : 0)) }
  ;([[693, 112, 210, 44, 4.7, "#b6ff3a"], [325, 245, 52, 260, 4.6, "#ff2d95"], [1046, 45, 48, 150, 4.7, "#ff2d95"], [1350, 200, 42, 190, 4.3, "#39ff6a"], [1456, 190, 48, 230, 3.9, "#39ff6a"], [1525, 135, 48, 210, 3.7, "#ff2d95"], [1385, 52, 150, 56, 3.9, "#25e6e6"], [190, 42, 140, 70, 3.6, "#ff2d95"]] as [number, number, number, number, number, string][])
    .forEach(([u, v, w, h, d, c], i) => brilho(u, v, w, h, d, c, 0.55, pisca(5 + i * 1.3)))
  brilho(618, 462, 150, 110, 3.58, "#ffa640", 0.5, pisca(11))
  brilho(1225, 190, 190, 150, 4.55, "#4ad8ff", 0.3, pisca(17))
  brilho(1430, 625, 230, 190, 3.45, "#b95cff", 0.14, pisca(13))
  brilho(1028, 553, 150, 110, 3.4, "#3dffb0", 0.22, pisca(3))
  ;[0, 1, 2].forEach((i) => brilho(1158, 520, 24, 32, 3.45, "#ff4fb0", 0.7, (q, _m, t) => { const k = (Math.sin(t * (0.35 + i * 0.13) + i * 2.1) + 1) / 2; q.position.copy(em(1158 + Math.sin(t + i) * 4, 478 + k * 75, 3.45)) }))

  // chiado da TV de cima
  const rc = document.createElement("canvas"); rc.width = 64; rc.height = 48
  const rg = rc.getContext("2d")!, rt = new THREE.CanvasTexture(rc); rt.magFilter = THREE.NearestFilter; texturas.push(rt)
  {
    const q = quad(ret(1152, 142, 138, 108, (u, v) => em(u, v, 4.58)), new THREE.MeshBasicMaterial({ map: rt, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }))
    q.geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0], 2)); q.renderOrder = 21; S.add(q)
  }
  const chiado = rg.createImageData(64, 48)
  let ult = 0
  vivos.push((t) => {
    if (t - ult < 0.08) return; ult = t
    const d = chiado.data
    for (let y = 0; y < 48; y++) { const faixa = ((y + t * 30) % 24) < 3 ? 90 : 0; for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4, n = Math.random() * 120 + faixa; d[i] = n * 0.7; d[i + 1] = n; d[i + 2] = n * 1.2; d[i + 3] = 255 } }
    rg.putImageData(chiado, 0, 0); rt.needsUpdate = true
  })

  // TV velha de baixo: as imagens passam dentro da tela, com chiado, desfoque e linhas
  const tc = document.createElement("canvas"); tc.width = 320; tc.height = 256
  const tg = tc.getContext("2d")!, tt = new THREE.CanvasTexture(tc); tt.minFilter = THREE.LinearFilter; tt.generateMipmaps = false; texturas.push(tt)
  const tm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: tt }, h: { value: 0 }, troca: { value: 0 } },
    vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform sampler2D t;uniform float h,troca;varying vec2 q;
    float az(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 c=q-.5,u=.5+c*(1.+.09*dot(c,c));
      float linha=floor(u.y*96.),salto=step(.985-troca*.3,az(vec2(linha*.37,floor(h*12.))));
      u.x+=(az(vec2(linha,floor(h*24.)))-.5)*(.004+salto*.05+troca*.06);
      vec2 p=vec2(1./320.,1./256.)*1.7;vec3 s=vec3(0.);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 o=u+vec2(float(i),float(j))*p;float w=(i==0?2.:1.)*(j==0?2.:1.)/16.;
        s+=vec3(texture2D(t,o+vec2(.006,0.)).r,texture2D(t,o).g,texture2D(t,o-vec2(.006,0.)).b)*w;}
      float n=az(floor(q*vec2(200.,150.))+fract(h*7.)*97.);
      s=mix(s,vec3(n)*vec3(.7,.9,1.1),.13+troca*.7);
      s*=.82+.18*sin(u.y*96.*6.2831);
      s+=vec3(.05,.09,.13)*smoothstep(.12,0.,abs(fract(u.y*.8+h*.22)-.5));
      s=s*vec3(.92,.94,1.06)+vec3(.02,.01,.05);
      s*=1.-.9*dot(c,c);
      vec2 b=abs(c)-vec2(.5-.09);float borda=length(max(b,0.))-.09;
      gl_FragColor=vec4(s,1.-smoothstep(-.035,0.,borda));}`,
  })
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 12), tm); tela.renderOrder = 21; tela.frustumCulled = false; tela.visible = false; S.add(tela)
  {
    const C = [[1361, 549], [1516, 569], [1510, 713], [1357, 674]], g = tela.geometry, uvs = g.attributes.uv, pos2 = g.attributes.position
    for (let i = 0; i < uvs.count; i++) {
      const a = uvs.getX(i), b = 1 - uvs.getY(i), m = (k: number) => (C[0][k] * (1 - a) + C[1][k] * a) * (1 - b) + (C[3][k] * (1 - a) + C[2][k] * a) * b, w = em(m(0), m(1), 3.49)
      pos2.setXYZ(i, w.x, w.y, w.z)
    }
  }
  const fotos = new Map<string, HTMLImageElement>()
  let vezCapa = 0, proxima = 0
  function pinta(img: HTMLImageElement) {
    const W2 = tc.width, H2 = tc.height; tg.fillStyle = "#07050d"; tg.fillRect(0, 0, W2, H2)
    const enche = Math.max(W2 / img.width, H2 / img.height), cabe = Math.min(W2 / img.width, H2 / img.height)
    const d = (k: number) => tg.drawImage(img, (W2 - img.width * k) / 2, (H2 - img.height * k) / 2, img.width * k, img.height * k)
    tg.globalAlpha = 0.35; d(enche); tg.globalAlpha = 1; d(cabe); tt.needsUpdate = true; tela.visible = true
  }
  function tv(t: number) {
    tm.uniforms.troca.value = quieto ? 0 : Math.max(0, tm.uniforms.troca.value - 0.06)
    if (!quieto) tm.uniforms.h.value = t % 100
    if (t < proxima) return
    const url = CAPAS[vezCapa++ % CAPAS.length]; proxima = t + 4
    let img = fotos.get(url); if (!img) { img = new Image(); img.src = url; fotos.set(url, img) }
    const im = img
    im.decode().then(() => { if (!vivo) return; pinta(im); if (!quieto) tm.uniforms.troca.value = 1 }).catch(() => { proxima = 0 })
  }

  // chuva no vidro
  const N = 260, pos = new Float32Array(N * 6), gotas = [...Array(N)].map(() => ({ u: 330 + Math.random() * 990, v: Math.random() * 520, s: 220 + Math.random() * 260 }))
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(pos, 3))
  const chuva = new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.22, depthWrite: false })); chuva.renderOrder = 5.05; chuva.frustumCulled = false; S.add(chuva)
  const cai = (dt: number) => {
    gotas.forEach((g, i) => {
      g.v = (g.v + g.s * dt) % 540
      const k = 4.97 / F, x = (g.u - CX) * k
      pos[i * 6] = x; pos[i * 6 + 1] = (CY - g.v) * k; pos[i * 6 + 2] = -4.97
      pos[i * 6 + 3] = x; pos[i * 6 + 4] = (CY - g.v - 16) * k; pos[i * 6 + 5] = -4.97
    })
    cg.attributes.position.needsUpdate = true
  }
  cai(0)
  // poeira no ar
  const pp = new Float32Array(160 * 3); for (let i = 0; i < 160; i++) pp.set([(Math.random() - 0.5) * 4, CHAO + Math.random() * 2.8, -(1.8 + Math.random() * 3)], i * 3)
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3))
  const po = new THREE.Points(pg, new THREE.PointsMaterial({ map: luz, color: "#ffc4ee", size: 0.028, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); po.renderOrder = 22; S.add(po)
  vivos.push((t) => { po.position.set(Math.sin(t * 0.13) * 0.15, Math.sin(t * 0.21) * 0.08, 0) })

  // a lente (olho de peixe + aberração nas bordas + vinheta)
  const rt2 = new THREE.WebGLRenderTarget(2, 2, { samples: 4, depthBuffer: true }), lente = new THREE.Scene(), olho = new THREE.Camera()
  const lm = new THREE.ShaderMaterial({
    uniforms: { t: { value: rt2.texture }, a: { value: 1 } }, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D t;uniform float a;varying vec2 p;void main(){float r=(p.x*p.x*a*a+p.y*p.y)/(a*a+1.);
    vec2 d=p*(1.+${K.toFixed(3)}*r)/${(1 + K).toFixed(3)};vec2 f=p*r*.0022;
    vec3 c=vec3(texture2D(t,(d-f)*.5+.5).r,texture2D(t,d*.5+.5).g,texture2D(t,(d+f)*.5+.5).b);
    gl_FragColor=vec4(c*(1.-.55*smoothstep(.45,1.05,r)),1.);}`,
  })
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lm); tl.frustumCulled = false; lente.add(tl)

  // câmera e controles (arrastar = paralaxe; roda/pinça = chegar perto; setas)
  let lw = 1, lh = 1, tx = 0, ty = 0, tz = 0, x = 0, y = 0, z = 0, pan = 0, arrastou = false, pinca = 0
  const dedos = new Map<number, [number, number]>()
  const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  function tamanho() {
    lw = caixa.clientWidth || 1; lh = caixa.clientHeight || 1; R.setSize(lw, lh, false)
    const k = R.getPixelRatio() * (1 + K * 0.6); rt2.setSize(Math.round(lw * k), Math.round(lh * k)); lm.uniforms.a.value = lw / lh
  }
  const ro = new ResizeObserver(tamanho); ro.observe(caixa); tamanho()
  function janela() { const a = lw / lh; const hm = H / (a < 1 ? 0.8 : ZOOM); let w = W / ZOOM, h = w / a; if (h > hm) { h = hm; w = h * a } return { w, h } }
  const baixo = (e: PointerEvent) => { if (!dedos.size) arrastou = false; dedos.set(e.pointerId, [e.clientX, e.clientY]); pinca = 0 }
  const move = (e: PointerEvent) => {
    const d = dedos.get(e.pointerId); if (!d) return
    const dx = e.clientX - d[0], dy = e.clientY - d[1]
    if (!arrastou && Math.hypot(dx, dy) < 6) return
    arrastou = true; dedos.set(e.pointerId, [e.clientX, e.clientY])
    if (dedos.size > 1) { const [a, b] = [...dedos.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinca) tz = lim(tz + (s - pinca) * 0.006, -0.2, 0.9); pinca = s; return }
    const j = janela(), folga = Math.max(0, (W - j.w) / 2), px = dx * j.w / lw, antes = pan
    pan = lim(pan - px, -folga, folga)
    if (folga < 120 || antes === pan) tx = lim(tx - dx / lw * 1.1, -0.5, 0.5)
    ty = lim(ty + dy / lh * 0.6, -0.18, 0.28)
  }
  const solta = (e: PointerEvent) => { dedos.delete(e.pointerId); pinca = 0 }
  const roda = (e: WheelEvent) => { e.preventDefault(); tz = lim(tz - e.deltaY * 0.0015, -0.2, 0.9) }
  const tecla = (e: KeyboardEvent) => {
    const k = e.key
    if (k === "ArrowLeft") tx = lim(tx - 0.1, -0.5, 0.5); else if (k === "ArrowRight") tx = lim(tx + 0.1, -0.5, 0.5)
    else if (k === "ArrowUp") tz = lim(tz + 0.15, -0.2, 0.9); else if (k === "ArrowDown") tz = lim(tz - 0.15, -0.2, 0.9)
    else return
    e.stopPropagation()
  }
  cv.addEventListener("pointerdown", baixo); addEventListener("pointermove", move); addEventListener("pointerup", solta); addEventListener("pointercancel", solta)
  cv.addEventListener("wheel", roda, { passive: false }); addEventListener("keydown", tecla, true)

  let antes = 0
  function quadro(ms: number) {
    const t = ms / 1000, dt = Math.min(0.05, Math.max(0, t - antes)); antes = t
    const sx = quieto ? 0 : Math.sin(t * 0.23) * 0.06, sy = quieto ? 0 : Math.sin(t * 0.31) * 0.02
    // (passo fixo não precisa: a câmera só segue o alvo; o fator corrige pelo dt)
    const k = 1 - Math.pow(0.92, dt * 60)
    x += (tx + sx - x) * k; y += (ty + sy - y) * k; z += (tz - z) * k
    cam.position.set(x, y, -z); cam.updateMatrixWorld()
    const j = janela(), foco = 4 - z, cu = W / 2 + pan - F * x / foco, cvv = H / 2 + F * y / foco, n = 0.1, g = 1 + K
    cam.projectionMatrix.makePerspective((cu - j.w * g / 2 - CX) / F * n, (cu + j.w * g / 2 - CX) / F * n, (CY - (cvv - j.h * g / 2)) / F * n, (CY - (cvv + j.h * g / 2)) / F * n, n, 30)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    if (!quieto) { cai(dt); vivos.forEach((f) => f(t)) }
    tv(t)
    R.setRenderTarget(rt2); R.render(S, cam); R.setRenderTarget(null); R.render(lente, olho)
  }
  R.setAnimationLoop(quadro)

  return {
    destruir() {
      vivo = false
      R.setAnimationLoop(null); ro.disconnect()
      removeEventListener("pointermove", move); removeEventListener("pointerup", solta); removeEventListener("pointercancel", solta); removeEventListener("keydown", tecla, true)
      cv.removeEventListener("pointerdown", baixo); cv.removeEventListener("wheel", roda)
      const mats = new Set<THREE.Material>()
      for (const cena of [S, lente]) cena.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const ms = m.material; if (ms) for (const x of Array.isArray(ms) ? ms : [ms]) mats.add(x)
      })
      for (const m of mats) m.dispose()
      for (const t of texturas) t.dispose()
      fotos.clear()
      rt2.dispose(); R.dispose(); R.forceContextLoss(); cv.remove()
    },
  }
}
