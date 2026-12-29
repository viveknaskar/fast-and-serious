// ── The look: glow, reflections, rounded car bodies, people and skies ───────────────────────────
const quietMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Light first goes into a high-range image. Bright parts bleed, then it is toned for the screen.
let post = null;
function initPost(gl) {
  if (!gl.capabilities.isWebGL2 || !gl.extensions.has('EXT_color_buffer_float')) return; // old hardware keeps the plain look
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(); quad.frustumCulled = false; sc.add(quad);
  const target = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
  const pass = (uniforms, fragmentShader, extra) => new T.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const main = target({ depthBuffer: true, samples: 4 }), back = target({ depthBuffer: true }), mir = target({ depthBuffer: true, samples: 2 }), chain = Array.from({ length: 5 }, () => target());
  const down = pass({ t: { value: null }, px: { value: new T.Vector2() }, cut: { value: 0 } }, 'uniform sampler2D t;uniform vec2 px;uniform float cut;varying vec2 u;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.));if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(cut,cut*2.2,l)/(1.+l*.12);}return c;}void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1.);}');
  const up = pass({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);c+=texture2D(t,u+d*px).rgb*2.;}c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*.85,1.);}', { blending: T.AdditiveBlending, transparent: true });
  const last = pass({ t: { value: null }, b: { value: null }, ex: { value: 1 }, glow: { value: 0 }, rush: { value: 0 }, vig: { value: 0 } }, `uniform sampler2D t,b;uniform float ex,glow,rush,vig;varying vec2 u;
    vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;return a/(v*(.983729*v+.432951)+.238081);}
    vec3 aces(vec3 c){c*=ex/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
    void main(){vec2 d=u-vec2(.5,.54);float far=smoothstep(.12,.7,length(d*vec2(1.25,1.)));vec3 c=texture2D(t,u).rgb;
      if(rush>.01){for(int i=1;i<8;i++)c+=texture2D(t,u-d*far*rush*.11*float(i)/7.).rgb;c/=8.;}
      c+=texture2D(b,u).rgb*glow;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c*=1.-vig*smoothstep(.35,.95,length((u-.5)*vec2(1.15,1.)));
      gl_FragColor=vec4(c,1.);}`);
  const draw = (mat, to) => { quad.material = mat; gl.setRenderTarget(to); gl.render(sc, cam); };
  const rcam = new T.PerspectiveCamera(), look = new T.Vector3(), clear = gl.autoClear;
  gl.toneMapping = T.NoToneMapping;
  post = {
    back, matrix: new T.Matrix4(),
    size(w, h) { main.setSize(w, h); back.setSize(w >> 1, h >> 1); chain.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); },
    // The world as seen in flat wet ground at height 0
    reflect(scene, cam) {
      if (!shiny.length) return; cam.updateMatrixWorld(); cam.getWorldDirection(look); rcam.projectionMatrix.copy(cam.projectionMatrix); rcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); rcam.lookAt(rcam.position.x + look.x, rcam.position.y - look.y, rcam.position.z + look.z); rcam.updateMatrixWorld(); post.matrix.multiplyMatrices(rcam.projectionMatrix, rcam.matrixWorldInverse);
      for (const m of shiny) m.visible = false; gl.setRenderTarget(back); gl.render(scene, rcam); for (const m of shiny) m.visible = true; gl.shadowMap.autoUpdate = false;
    },
    render(scene, cam, rush, night) {
      post.reflect(scene, cam); gl.setRenderTarget(main); gl.render(scene, cam); gl.shadowMap.autoUpdate = true;
      let src = main; chain.forEach((r, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(.5 / src.width, .5 / src.height); if (!i) down.uniforms.px.value.multiplyScalar(2); down.uniforms.cut.value = i ? 0 : night ? 1.5 : 2.4; draw(down, r); src = r; });
      gl.autoClear = false; for (let i = chain.length - 1; i > 0; i--) { up.uniforms.t.value = chain[i].texture; up.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); draw(up, chain[i - 1]); } gl.autoClear = clear;
      const q = last.uniforms; q.t.value = main.texture; q.b.value = chain[0].texture; q.ex.value = gl.toneMappingExposure; q.glow.value = night ? .34 : .16; q.rush.value = rush; q.vig.value = .34; draw(last, null);
    },
    inset(scene, cam, w, h) { const p = gl.getPixelRatio(), W = Math.round(w * p), H = Math.round(h * p); if (mir.width !== W || mir.height !== H) mir.setSize(W, H); gl.setRenderTarget(mir); gl.render(scene, cam); gl.setRenderTarget(null); },
    showInset() { const q = last.uniforms; q.t.value = mir.texture; q.glow.value = q.rush.value = q.vig.value = 0; draw(last, null); },
  };
}

// Flat ground that mirrors the world. `wet` is how much of it is puddle.
let shiny = [];
function wetGround(mat, strength, wet) {
  if (!post) return mat;
  mat.onBeforeCompile = s => {
    s.uniforms.mirrorT = { value: post.back.texture }; s.uniforms.mirrorM = { value: post.matrix };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mirrorM;varying vec4 vMir;varying vec3 vWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWet=(modelMatrix*vec4(position,1.)).xyz;vMir=mirrorM*vec4(vWet,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D mirrorT;varying vec4 vMir;varying vec3 vWet;
      float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <output_fragment>', `float n1=ns(vWet.xz*vec2(.42,.16))*.65+ns(vWet.xz*vec2(1.3,.6))*.35;float pud=smoothstep(${(1 - wet).toFixed(2)}-.12,${(1 - wet).toFixed(2)}+.12,n1);
      vec2 mu=vMir.xy/vMir.w*.5+.5;float ry=mix(.03,.006,pud);vec3 rf=vec3(0.);for(int i=0;i<6;i++){float k=(float(i)+hs(vWet.xz*9.+float(i)))/6.-.5;rf+=min(texture2D(mirrorT,mu+vec2((hs(vWet.xz*7.+float(i)*3.)-.5)*ry*.25,k*ry*2.)).rgb,vec3(5.));}rf/=6.;
      float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight=outgoingLight*mix(1.,.62,pud)+rf*(.08+.92*fr)*mix(.4,1.,pud)*${strength.toFixed(2)};\n#include <output_fragment>`);
  }; return mat;
}
function mirrorRibbon(...a) { const m = ribbon(...a); if (post) shiny.push(m); return m; }

// ── Shapes ─────────────────────────────────────────────────────────────────────────────────────
function merge(list) {
  const parts = list.map(g => g.index ? g.toNonIndexed() : g), n = parts.reduce((a, g) => a + g.attributes.position.count, 0), g = new T.BufferGeometry(); let o = 0;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); for (const p of parts) { pos.set(p.attributes.position.array, o); nor.set(p.attributes.normal.array, o); o += p.attributes.position.count * 3; }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); return g;
}
// Many small boxes as one shape, so extra detail costs one draw. Each is [width, height, depth, x, y, z, turn].
// `both` repeats the ones off the centre line on the other side.
function kit(key, mat, parent, list, both = true) {
  geos[key] ||= merge(list.flatMap(([w, h, d, x, y, z, turn = 0]) => (both && x ? [1, -1] : [1]).map(s => new T.BoxGeometry(w, h, d).rotateY(turn * s).translate(x * s, y, z))));
  return mesh(geos[key], mat, 0, 0, 0, parent);
}
const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// A car skin: the side profile swept across the width with round shoulders, and curved sides with wheel arches
function loft(key, pts, width, { lift = .06, r = .11, narrow = [.62, .2], taper = 0, arches } = {}) {
  if (geos[key]) return geos[key];
  const sh = new T.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) p.length === 4 ? sh.quadraticCurveTo(...p) : sh.lineTo(p[0], p[1]);
  let line = []; const raw = sh.getPoints(8); raw.forEach((p, i) => { const q = raw[i + 1]; if (!q || p.distanceTo(q) < 1e-4) return; const k = Math.max(1, Math.ceil(p.distanceTo(q) / .12)); for (let j = 0; j < k; j++) line.push([p.x + (q.x - p.x) * j / k, p.y + (q.y - p.y) * j / k]); }); line.push([raw[raw.length - 1].x, raw[raw.length - 1].y]);
  for (let k = 0; k < 2; k++) line = line.map((p, i) => i && i < line.length - 1 ? [(line[i - 1][0] + p[0] * 2 + line[i + 1][0]) / 4, (line[i - 1][1] + p[1] * 2 + line[i + 1][1]) / 4] : p); // soften corners
  const N = line.length, nrm = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }), end = Math.max(...pts.map(p => Math.abs(p[0])));
  const half = (s, y) => width / 2 * (1 - Math.max(0, y - narrow[0]) * narrow[1]) * (1 - taper * ease(end - .9, end, Math.abs(s)) ** 1.5) * (1 - .1 * Math.max(0, .5 - y));
  const pos = [], idx = [], cols = [-1, -.985, -.95, -.9, -.84, -.5, 0, .5, .84, .9, .95, .985, 1], C = cols.length, e0 = .84;
  line.forEach(([s, y], i) => { const [nx, ny] = nrm[i]; for (const u of cols) { const k = Math.max(0, (Math.abs(u) - e0) / (1 - e0)), off = lift - r * (1 - Math.sqrt(1 - k * k)); pos.push(u * half(s + nx * off, y + ny * off), y + ny * off, -(s + nx * off)); } if (i < N - 1) for (let c = 0; c < C - 1; c++) { const a = i * C + c; idx.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); } });
  const inn = line.map(([s, y], i) => [s + nrm[i][0] * (lift - r), y + nrm[i][1] * (lift - r)]), s0 = Math.min(...inn.map(p => p[0])), s1 = Math.max(...inn.map(p => p[0])), top = s => { let m = -9; for (let i = 0; i < N - 1; i++) { const a = inn[i], b = inn[i + 1]; if ((a[0] - s) * (b[0] - s) <= 0) { const t = a[0] === b[0] ? 1 : (s - a[0]) / (b[0] - a[0]); m = Math.max(m, a[1] + (b[1] - a[1]) * t); } } return m; };
  const base = s => { const a = pts[0], b = pts[pts.length - 1]; let y = a[1] + (b[b.length - 1] - a[1]) * (s - a[0]) / (b[b.length - 2] - a[0]) - (arches ? .06 : 0); if (arches) for (const c of arches.at) if (Math.abs(s - c) < arches.r) y = Math.max(y, arches.y + Math.sqrt(arches.r ** 2 - (s - c) ** 2)); return y; };
  const st = []; for (let i = 0; i <= 72; i++) st.push(s0 + 1e-4 + (s1 - s0 - 2e-4) * i / 72); if (arches) for (const c of arches.at) st.push(c - arches.r + 1e-4, c - arches.r - 1e-4, c + arches.r - 1e-4, c + arches.r + 1e-4); st.sort((a, b) => a - b); while (st[0] < s0 + 1e-4) st.shift(); while (st[st.length - 1] > s1 - 1e-4 + 1e-9) st.pop(); const V = 7;
  for (const d of [-1, 1]) { const o = pos.length / 3; st.forEach((s, i) => { const t = top(s) + .006, b = Math.min(t, base(s)); for (let v = 0; v < V; v++) { const y = b + (t - b) * v / (V - 1); pos.push(d * half(s, y), y, -s); if (i < st.length - 1 && v < V - 1) { const a = o + i * V + v; d < 0 ? idx.push(a, a + 1, a + V, a + 1, a + V + 1, a + V) : idx.push(a, a + V, a + 1, a + 1, a + V, a + V + 1); } } }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return geos[key] = g;
}
const paints = {};
const carPaint = c => paints[c] ||= new T.MeshPhysicalMaterial({ color: c, roughness: .42, metalness: .35, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.25 });
function strut(a, b, w, mat, parent) { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = mesh(box(w, 1, w * .8), mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, parent); m.scale.y = v.length(); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return m; }
let blobTex;
function contact(g, w, l) { // the soft dark patch that sits a car on the road
  blobTex ||= canvasTex(128, 128, (c, n) => { c.filter = 'blur(11px)'; c.fillStyle = '#000'; c.fillRect(28, 24, n - 56, n - 48); });
  const m = new T.Mesh(geos.blob ||= new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mats.blob ||= new T.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: .78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.scale.set(w * 1.75, 1, l * 1.5); m.position.y = .035; g.add(m); g.blob = m;
}
function coachwork(kind, S, paint, roof, glass, parent) {
  mesh(loft(kind + 'B', S.body, S.w, { taper: .13, arches: { at: S.at, r: .44, y: .36 } }), paint, 0, 0, 0, parent); mesh(box(S.w - .56, .34, 3.4), std('#08090a', 1), 0, .46, 0, parent);
  mesh(loft(kind + 'C', S.cab, S.w - .22, { lift: .03, r: .07, narrow: [.95, .34] }), glass, 0, 0, 0, parent); mesh(loft(kind + 'R', S.roof, S.w - .42, { lift: .045, r: .05, narrow: [.95, .25] }), roof, 0, 0, 0, parent);
  const w = y => (S.w - .22) / 2 * (1 - (y - .95) * .34) - .012, [a, b, c, d] = S.cab, at_ = (p, k) => [k * w(p[1]), p[1] + .02, -p[0]], mid = (b[0] + c[0]) / 2 - .08;
  for (const k of [-1, 1]) { strut(at_(a, k), at_(b, k), .085, roof, parent); strut(at_(d, k), at_(c, k), .06, roof, parent); strut(at_([mid - .05, a[1]], k), at_([mid, (b[1] + c[1]) / 2], k), .06, std('#0d0f10', .5, .2), parent); strut(at_(b, k), at_(c, k), .06, roof, parent); }
}
const lathe = (p, n) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n).rotateZ(Math.PI / 2);
const tyreGeo = lathe([[.25, -.125], [.33, -.14], [.362, -.115], [.372, -.06], [.372, .06], [.362, .115], [.33, .14], [.25, .125]], 30), dishGeo = lathe([[.262, -.128], [.24, -.128], [.225, -.07], [.2, -.06], [.2, .06], [.225, .07], [.24, .128], [.262, .128]], 28);

// ── People ─────────────────────────────────────────────────────────────────────────────────────
const now = { value: 0 }; // seconds, shared by everything that moves on its own
function lively(mat, amount) { const m = mat.clone(); if (quietMotion) return m; m.onBeforeCompile = s => { s.uniforms.now = now; s.vertexShader = 'uniform float now;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat ph=fract(instanceMatrix[3].z*.371+instanceMatrix[3].x*.773);transformed.y+=abs(sin(now*(4.5+ph*3.)+ph*40.))*${amount.toFixed(2)}*step(.35,ph);transformed.x+=sin(now*2.+ph*30.)*.03*position.y;`); }; return m; }
const SKIN = ['#8d5a3b', '#c98f68', '#5a3825', '#e0b08d', '#f0c8a4'], HAIR = ['#1c1512', '#3b2416', '#6e4424', '#15161a', '#b88a4a', '#8d8d8d'], SHIRT = ['#c33f2c', '#e0d9c8', '#2f6673', '#e2a72e', '#4a6fa5', '#7a8f99', '#7d4a7a', '#3f7a52'], TROUSERS = ['#1f2a3a', '#2b2b2e', '#4a4238', '#33475a'];
function people(list, cheer = true) {
  const cap = (r, l, x, y, z = 0, rz = 0, rx = 0) => { const g = new T.CapsuleGeometry(r, l, 2, 7); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; }, ball = (r, x, y, z, sy = 1) => new T.SphereGeometry(r, 9, 7).scale(1, sy, 1).translate(x, y, z), pick = a => a[R() * a.length | 0];
  const legs = merge([cap(.08, .62, -.1, .42), cap(.08, .62, .1, .42), new T.BoxGeometry(.13, .09, .26).translate(-.1, .045, .04), new T.BoxGeometry(.13, .09, .26).translate(.1, .045, .04)]), body = merge([new T.CapsuleGeometry(.2, .34, 3, 9).scale(1, 1, .68).translate(0, 1.13, 0), cap(.13, .06, 0, .86)]);
  const down = merge([cap(.055, .5, -.27, 1.08, .02, -.14), cap(.055, .5, .27, 1.08, .02, .14)]), high = merge([cap(.055, .5, -.33, 1.62, .03, .3), cap(.055, .5, .33, 1.62, .03, -.3)]), hands = merge([ball(.06, -.41, 1.93, .03), ball(.06, .41, 1.93, .03)]);
  const head = merge([ball(.135, 0, 1.6, 0, 1.18), new T.CylinderGeometry(.055, .06, .12, 7).translate(0, 1.42, 0), ball(.03, 0, 1.58, .135)]), hair = merge([new T.SphereGeometry(.15, 9, 6, 0, 6.3, 0, 1.5).scale(1, 1.1, 1.02).rotateX(-.35).translate(0, 1.62, -.012)]), eyes = merge([ball(.02, -.05, 1.62, .122), ball(.02, .05, 1.62, .122), new T.BoxGeometry(.075, .018, .02).translate(0, 1.525, .122)]);
  const P = list.map(o => ({ ...o, y: o.y || 0, k: .92 + R() * .16, r: o.r ?? (o.x > 0 ? -1 : 1) * Math.PI / 2 + (R() - .5) * .9, shirt: pick(SHIRT), skin: pick(SKIN), up: cheer && R() < .5 })), tint = (f, l = P) => l.map(o => ({ ...o, c: f(o) })), a = cheer ? .13 : 0, cloth = lively(std('#ffffff', .85), a), bare = lively(std('#ffffff', .6), a);
  many(legs, cloth, tint(() => pick(TROUSERS)), false); many(body, cloth, tint(o => o.shirt)); many(head, bare, tint(o => o.skin), false); many(hair, cloth, tint(() => pick(HAIR)), false); many(eyes, lively(std('#17120f', .4), a), P, false);
  many(high, cloth, tint(o => o.shirt, P.filter(o => o.up)), false); many(down, cloth, tint(o => o.shirt, P.filter(o => !o.up)), false); many(hands, bare, tint(o => o.skin, P.filter(o => o.up)), false);
}
function penguins(list) {
  const e = (r, x, y, z, a = 1, b = 1, c = 1) => new T.SphereGeometry(r, 10, 8).scale(a, b, c).translate(x, y, z), flip = d => e(.09, 0, 0, 0, .5, 2.6, 1).rotateZ(d * .35).translate(d * .27, .5, 0);
  many(merge([e(.27, 0, .5, 0, 1, 1.6, .95), e(.17, 0, 1.0, .02), flip(-1), flip(1)]), lively(std('#1b2027', .6), .09), list); many(e(.235, 0, .47, .07, .92, 1.55, .95), lively(std('#f7f7f2', .7), .09), list, false); many(merge([new T.ConeGeometry(.05, .17, 6).rotateX(Math.PI / 2).translate(0, .99, .22), e(.09, -.1, .04, .1, 1, .4, 1.5), e(.09, .1, .04, .1, 1, .4, 1.5)]), lively(std('#f39a2d', .6), .09), list, false);
}

// Frees what a finished job put on the graphics card, except what other jobs share
function discard(root) {
  const keepG = new Set(Object.values(geos)), keepM = new Set([...Object.values(mats), ...Object.values(paints)]), keepT = new Set([sideTex, blobTex]);
  root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.isSprite && !keepG.has(o.geometry)) o.geometry.dispose(); for (const m of [o.material].flat()) if (m && !keepM.has(m)) { for (const k of ['map', 'emissiveMap']) if (m[k] && !keepT.has(m[k])) m[k].dispose(); m.dispose(); } });
}

// ── Skies ──────────────────────────────────────────────────────────────────────────────────────
function starfield(n) { const p = []; for (let i = 0; i < n; i++) { const a = R() * 6.283, y = .1 + R() * .9, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 1400, y * 1400, Math.sin(a) * r * 1400); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const m = new T.Points(g, new T.PointsMaterial({ color: '#cfe0ff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: .75, fog: false, depthWrite: false })); m.renderOrder = -9; m.frustumCulled = false; m.layers.set(1); return m; } // layer 1: seen by the main camera, not by reflections
function clouds(color, shade, n, opacity) {
  const g = new T.Group(); for (let v = 0; v < 3; v++) { const t = canvasTex(512, 256, (c, w, h) => { for (let i = 0; i < 46; i++) { const u = R(), x = 70 + u * (w - 140), y = h * .66 - Math.sin(u * 3.14) * R() * h * .4, r = 18 + Math.sin(u * 3.14) * 40 * (.5 + R() * .5), q = c.createRadialGradient(x, y - r * .25, 0, x, y, r); q.addColorStop(0, y > h * .55 ? shade : color); q.addColorStop(1, color + '00'); c.globalAlpha = .5; c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); } });
    for (let i = 0; i < n; i++) { const a = R() * 6.283, s = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true, opacity: opacity * (.6 + R() * .4) })), k = 260 + R() * 420; s.position.set(Math.cos(a) * 1250, 130 + R() * 380, Math.sin(a) * 1250); s.scale.set(k, k * .4, 1); s.renderOrder = -8; g.add(s); } } return g;
}
