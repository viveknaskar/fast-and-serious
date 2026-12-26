// ── Worlds: path, sky, road and scenery for each job ───────────────────────────────────────────
let path, STEP = 2, BACK = 240;
function buildPath(level, len, slope) {
  const n = Math.ceil((len + BACK + 700) / STEP), p = { x: new Float32Array(n), z: new Float32Array(n), h: new Float32Array(n), n, slope, len };
  let x = 0, z = BACK, h = 0;
  for (let i = 0; i < n; i++) { p.x[i] = x; p.z[i] = z; p.h[i] = h; h += core.curve(level, i * STEP - BACK) * STEP; x += Math.sin(h) * STEP; z -= Math.cos(h) * STEP; }
  path = p;
}
const P = { x: 0, y: 0, z: 0, h: 0 };
function at(s, lat = 0, y = 0, out = P) {
  const f = Math.min(Math.max((s + BACK) / STEP, 0), path.n - 1.001), i = f | 0, u = f - i, h = path.h[i] + (path.h[i + 1] - path.h[i]) * u;
  out.x = path.x[i] + (path.x[i + 1] - path.x[i]) * u + Math.cos(h) * lat; out.z = path.z[i] + (path.z[i + 1] - path.z[i]) * u + Math.sin(h) * lat; out.y = y - Math.max(0, s) * path.slope; out.h = h; return out;
}
let seed = 1; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let world; // the current job's group; thrown away on change
function ribbon(prof, s0, s1, mat, { ds = 4, v = 24, wob } = {}) {
  const n = Math.ceil((s1 - s0) / ds) + 1, m = prof.length, pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx = [], q = {};
  for (let i = 0; i < n; i++) { const s = Math.min(s0 + i * ds, s1); for (let j = 0; j < m; j++) { const [lat, y, u] = prof[j]; at(s, lat, y + (wob ? wob(j, s) : 0), q); const k = i * m + j; pos.set([q.x, q.y, q.z], k * 3); uv.set([u ?? j / (m - 1), s / v], k * 2); if (i < n - 1 && j < m - 1) idx.push(k, k + 1, k + m, k + 1, k + m + 1, k + m); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const r = new T.Mesh(g, mat); r.receiveShadow = true; world.add(r); return r;
}
const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E3 = new T.Euler(), V3 = new T.Vector3(), S3 = new T.Vector3(), C3 = new T.Color();
function many(geo, mat, list, shadow = true) {
  if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length), q = {};
  list.forEach((o, i) => { at(o.s, o.x, o.y || 0, q); E3.set(o.rx || 0, -q.h + (o.r || 0), o.rz || 0, 'YXZ'); Q4.setFromEuler(E3); const k = o.k ?? 1; M4.compose(V3.set(q.x, q.y, q.z), Q4, S3.set(k * (o.w ?? 1), k * (o.t ?? 1), k * (o.d ?? 1))); im.setMatrixAt(i, M4); if (o.c) im.setColorAt(i, C3.set(o.c)); });
  im.castShadow = shadow; im.receiveShadow = shadow; im.frustumCulled = false; world.add(im); return im;
}
function put(obj, s, lat, y = 0, r = 0) { const q = at(s, lat, y, {}); obj.position.set(q.x, q.y, q.z); obj.rotation.y = -q.h + r; world.add(obj); return obj; }
function asphalt(lanes, o = {}) {
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = o.base || '#3a3c3f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .07})`; c.fillRect(R() * w, R() * h, 2 + R() * 3, 2 + R() * 5); }
    for (let l = 0; l < lanes; l++) for (const t of [.3, .7]) { const x = (l + t) * w / lanes, g = c.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 30, 0, 60, h); }
    const pw = w / (o.width || 16) * .15; c.fillStyle = o.edge || '#dfdcd0'; c.fillRect(pw * 2, 0, pw, h); c.fillRect(w - pw * 3, 0, pw, h);
    for (let l = 1; l < lanes; l++) { const mid = o.two && l === lanes / 2; c.fillStyle = mid ? '#e3b53a' : '#dfdcd0'; const x = l * w / lanes; if (mid) { c.fillRect(x - pw * 1.6, 0, pw, h); c.fillRect(x + pw * .6, 0, pw, h); } else for (let y = 0; y < h; y += h / 2) c.fillRect(x - pw / 2, y, pw, h * .2); }
  }, true);
}
function noiseTex(a, b, n = 5000, rep) { const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; for (let i = 0; i < n; i++) { c.globalAlpha = R() * .35; c.beginPath(); c.arc(R() * w, R() * h, 1 + R() * 7, 0, 7); c.fill(); } }, true); if (rep) t.repeat.set(rep, 1); return t; }
function facade(lit, wall, frame) {
  const paint = night => canvasTex(256, 512, (c, w, h) => { c.fillStyle = night ? '#000' : wall; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const on = R() < lit; if (night) { if (!on) continue; c.fillStyle = ['#ffd79a', '#ffe9c4', '#bfe0ff'][R() * 3 | 0]; c.globalAlpha = .4 + R() * .6; } else c.fillStyle = frame[R() * frame.length | 0]; c.fillRect(x * 32 + 6, y * 32 + 7, 20, 19); c.globalAlpha = 1; } });
  const m = { map: paint(false), roughness: .7, metalness: .1 }; const s = seed; if (lit) { m.emissiveMap = paint(true); m.emissive = '#ffffff'; m.emissiveIntensity = 1.1; } seed = s; return new T.MeshStandardMaterial(m);
}
const unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
function sky(stops, sunDir, sunColor, sunSize) {
  const g = new T.SphereGeometry(1, 32, 40), n = g.attributes.position.count, col = new Float32Array(n * 3), a = new T.Color(), b = new T.Color();
  for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i); let k = 0; while (k < stops.length - 2 && y > stops[k + 1][0]) k++; const t = Math.min(1, Math.max(0, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))); a.set(stops[k][1]).lerp(b.set(stops[k + 1][1]), t); col.set([a.r, a.g, a.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const dome = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; dome.frustumCulled = false;
  const grp = new T.Group(); dome.scale.setScalar(1500); grp.add(dome);
  if (sunSize) { const t = canvasTex(256, 256, (c, w) => { const r = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#fff'); r.addColorStop(.16, sunColor); r.addColorStop(.22, sunColor + '66'); r.addColorStop(1, sunColor + '00'); c.fillStyle = r; c.fillRect(0, 0, w, w); }); const sp = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, depthWrite: false, blending: T.AdditiveBlending })); sp.position.copy(sunDir).multiplyScalar(1300); sp.scale.setScalar(sunSize); sp.renderOrder = -9; grp.add(sp); }
  grp.dome = dome; return grp;
}
function hills(color, h, n, r0, base = -20) { // distant ring, moves with the camera
  const pts = [], idx = []; let v = R() * 9; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, y = h * (.45 + .3 * Math.sin(a * 5 + v) + .2 * Math.sin(a * 13 + v * 2) + .14 * Math.sin(a * 31)); pts.push(Math.cos(a) * r0, base, Math.sin(a) * r0, Math.cos(a) * r0, Math.max(2, y), Math.sin(a) * r0); if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setIndex(idx); return new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide, fog: false }));
}
const lampPool = () => new T.MeshBasicMaterial({ map: canvasTex(128, 128, (c, w) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,190,110,.55)'); r.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = r; c.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
function lamps(s0, s1, gap, lat, tall = 7.5, both = true) {
  const a = [], h = [], pool = []; for (let s = s0; s < s1; s += gap) for (const d of both ? [-1, 1] : [1]) { a.push({ s, x: d * lat, w: .16, d: .16, t: tall }); a.push({ s, x: d * (lat - 1.1), y: tall, w: 2.4, d: .14, t: .12 }); h.push({ s, x: d * (lat - 2.1), y: tall - .12, w: .7, d: .3, t: .1 }); pool.push({ s, x: d * (lat - 2.6), y: .05, rx: -Math.PI / 2 }); }
  many(unit, std('#2c3236', .6, .5), a); many(unit, glow('#ffc987', 5), h, false); many(new T.PlaneGeometry(17, 17), lampPool(), pool, false);
}
function rail(lat, s0, s1, mat) { for (const d of [-1, 1]) { ribbon([[d * lat, .45], [d * lat + .01, .82]], s0, s1, mat, { ds: 4 }); const posts = []; for (let s = s0; s < s1; s += 4) posts.push({ s, x: d * (lat + .08), w: .12, d: .12, t: .8 }); many(unit, mat, posts, false); } }
function banner(text, w, bg, fg) { return new T.Mesh(new T.PlaneGeometry(w, w / 6), new T.MeshStandardMaterial({ map: canvasTex(1200, 200, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.font = 'italic 800 150px "Saira Extra Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 8); }), side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: .0, roughness: .7 })); }
function gantry(s, half, text, bg = '#f4f1e8', fg = '#17191a') { const g = new T.Group(); for (const x of [-half, half]) mesh(box(.4, 7, .4), std('#2c3236', .5, .6), x, 3.5, 0, g); mesh(box(half * 2 + .4, .4, .5), std('#2c3236', .5, .6), 0, 7, 0, g); const b = banner(text, Math.min(half * 1.7, 14), bg, fg); b.position.set(0, 5.6, .3); b.material.emissiveMap = b.material.map; b.material.emissiveIntensity = .5; g.add(b); put(g, s, 0); }
function checker(s, half) { const t = canvasTex(512, 64, (c, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { c.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; c.fillRect(x * 32, y * 32, 32, 32); } }); const m = new T.Mesh(new T.PlaneGeometry(half * 2, 2), new T.MeshStandardMaterial({ map: t, roughness: .8 })); const h = new T.Group(); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; h.add(m); put(h, s, 0, .04); }
function palm() { const g = new T.Group(); return g; }

const WORLDS = [
  // 0. Harbour drag strip, night
  { len: 402, half: 7, sky: [[-1, '#0a1518'], [0, '#3d2c26'], [.08, '#1c2a31'], [.35, '#0a141b'], [1, '#04090d']], fog: ['#2a2624', 60, 620], sun: [-.4, .7, .3], sunC: '#9fc3dc', sunI: 1.5, hemi: ['#8fb0c2', '#6a4c38', 1.7], night: 1, exp: 1.35, build() {
    ribbon([[-90, -.05], [90, -.05]], -200, 1000, new T.MeshStandardMaterial({ map: noiseTex('#41464a', '#262b2e', 5000, 9), roughness: .9 }), { v: 18 });
    ribbon([[-7.5, 0], [7.5, 0]], -200, 1000, new T.MeshStandardMaterial({ map: asphalt(2, { width: 15, base: '#43474a' }), roughness: .42, metalness: .15 }));
    const cs = ['#b5402c', '#2d6c78', '#d0a33a', '#7c868a', '#3f6b50', '#8b4a2a'], cont = []; for (let s = -80; s < 760; s += 13) for (const d of [-1, 1]) { const n = 1 + (R() * 4 | 0); for (let k = 0; k < n; k++) cont.push({ s: s + R() * 1.4, x: d * (22 + R() * 2), y: k * 2.6, w: 2.6, t: 2.55, d: 12, c: cs[R() * 6 | 0] }); }
    many(unit, new T.MeshStandardMaterial({ map: canvasTex(256, 64, (c, w, h) => { for (let x = 0; x < w; x += 8) { c.fillStyle = x % 16 ? '#e2e2e2' : '#a9a9a9'; c.fillRect(x, 0, 8, h); } }), roughness: .6, metalness: .3 }), cont);
    lamps(-40, 760, 32, 12); const crowd = [], heads = [], cc = ['#c33f2c', '#e0d9c8', '#2f6673', '#24282b', '#caa136', '#7a8f99', '#54616b']; for (let i = 0; i < 330; i++) { const s = R() < .6 ? -8 + R() * 60 : 350 + R() * 95, d = R() < .5 ? -1 : 1, x = d * (9.2 + R() * 4.5), k = .92 + R() * .16; crowd.push({ s, x, w: .46, d: .32, t: 1.45 * k, c: cc[R() * 7 | 0] }); heads.push({ s, x, y: 1.62 * k, c: ['#8d5a3b', '#c98f68', '#5a3825', '#e0b08d'][R() * 4 | 0] }); }
    many(unit, std('#ffffff', .8), crowd); many(new T.SphereGeometry(.16, 10, 8), std('#ffffff', .7), heads);
    for (const [s, x, k, c] of [[14, -11, 'coupe', '#4a9a5c'], [22, 11, 'muscle', '#30465f'], [33, -11.5, 'sedan', '#c7c2b4'], [44, 11.5, 'coupe', '#8a2f6a'], [372, -11, 'muscle', '#d07a28'], [386, 11, 'coupe', '#dcdcd6']]) put(car(k, c, { wing: R() < .5 }), s, x, 0, 1.3 * Math.sign(x) + R() * .4);
    const crane = new T.Group(), y = std('#c9542c', .6, .3); for (const x of [-14, 14]) for (const z of [-8, 8]) mesh(box(1.4, 42, 1.4), y, x, 21, z, crane); mesh(box(80, 2.4, 3), y, 14, 43, 0, crane); mesh(box(30, 1.6, 17), y, 0, 38, 0, crane); for (const s of [180, 430, 700]) put(crane.clone(), s, s === 430 ? -62 : 62, 0, s === 430 ? Math.PI : 0);
    checker(0, 7.4); checker(402, 7.4); gantry(402, 8.6, 'FINISH, CALMLY'); this.tree = new T.Group(); mesh(box(.5, 3.4, .3), std('#17191a', .6), 0, 1.7, 0, this.tree); this.bulbs = [2.9, 2.2, 1.5, .8].map((h, i) => mesh(new T.SphereGeometry(.2, 16, 12), glow(i === 3 ? '#39ff6a' : '#ffb01f', 0.05).clone(), 0, h, .16, this.tree)); put(this.tree, 7, 0);
  } },
  // 1. Desert highway, sunset
  { len: 6000, half: 8, sky: [[-1, '#7a4a33'], [0, '#ffb07a'], [.06, '#f48f63'], [.22, '#b56a75'], [.55, '#4f5784'], [1, '#26345c']], fog: ['#e59a6e', 90, 900], sun: [-.55, .26, -.8], sunC: '#ffcf97', sunI: 3, hemi: ['#a7a0c0', '#8a5a3c', .85], sunSize: 420, build() {
    const sand = new T.MeshStandardMaterial({ map: noiseTex('#b87c50', '#8d5836', 5000, 12), roughness: 1 });
    ribbon([[-180, 6], [-70, 1.2], [-24, -.2], [-9, -.06], [9, -.06], [24, -.2], [70, 1.2], [180, 6]], -200, 6500, sand, { ds: 10, v: 30, wob: (j, s) => (j < 3 || j > 4) ? Math.sin(s * .013 + j) * (Math.abs(j - 3.5) - 1) * 1.1 : 0 });
    ribbon([[-8.4, 0], [8.4, 0]], -200, 6500, new T.MeshStandardMaterial({ map: asphalt(4, { width: 16.8, base: '#4a4644' }), roughness: .75 }));
    rail(8.9, -100, 6400, std('#a7a39a', .45, .7)); const bush = [], cac = [], arm = [], rock = [], pole = [];
    for (let s = -60; s < 6400; s += 9) { const d = R() < .5 ? -1 : 1; bush.push({ s, x: d * (13 + R() * 60), y: -.2, k: .5 + R() * 1.1, r: R() * 6, t: .7, c: ['#6b6a3a', '#8a7c45', '#565b36'][R() * 3 | 0] }); if (R() < .28) { const x = d * (15 + R() * 45), k = .8 + R() * .7; cac.push({ s, x, k }); arm.push({ s, x: x + .75 * k, y: 1.7 * k, k: k * .5 }, { s, x: x - .7 * k, y: 1.2 * k, k: k * .45 }); } if (R() < .2) rock.push({ s, x: d * (24 + R() * 90), y: -.5, k: 1 + R() * 4, r: R() * 6 }); }
    many(new T.IcosahedronGeometry(1, 0), std('#ffffff', 1), bush); many(new T.CapsuleGeometry(.32, 3.4, 6, 12).translate(0, 1.9, 0), std('#5c6e3c', .9), cac); many(new T.CapsuleGeometry(.4, 2.2, 6, 10).translate(0, 1.2, 0), std('#5c6e3c', .9), arm); many(new T.DodecahedronGeometry(1, 0), std('#8f5a3b', 1), rock);
    for (let s = 0; s < 6400; s += 60) { pole.push({ s, x: 14, w: .24, d: .24, t: 9 }, { s, x: 14, y: 8.2, w: 2.6, d: .16, t: .16 }); } many(unit, std('#4d3525', 1), pole);
    const mesa = []; for (let s = 100; s < 6600; s += 190) for (const d of [-1, 1]) if (R() < .75) { const x = d * (190 + R() * 140), w = 50 + R() * 90, t = 26 + R() * 46; mesa.push({ s, x, w, d: 60 + R() * 60, t, r: R(), y: -2 }, { s, x, w: w * 1.35, d: 105, t: t * .4, r: R(), y: -2 }); } many(new T.CylinderGeometry(.46, .54, 1, 9).translate(0, .5, 0), new T.MeshStandardMaterial({ map: canvasTex(64, 256, (c, w, h) => { for (let y = 0; y < h; y += 8) { c.fillStyle = ['#a5583a', '#b9694a', '#8e4a33', '#c27a55'][R() * 4 | 0]; c.fillRect(0, y, w, 8 + R() * 8); } }), roughness: 1, flatShading: true }), mesa, false);
    for (const [s, t] of [[420, 'NEXT TOASTER 900 KM'], [1500, 'DRIVE SENSIBLY'], [2900, 'YOU ARE STILL SPEEDING']]) gantry(s, 10, t, '#1d5c63', '#f4f1e8');
  } },
  // 2. Mountain pass, blue moonlight
  { len: 2600, half: 6.2, slope: .05, sky: [[-1, '#0b1a26'], [0, '#4a7286'], [.1, '#2b5068'], [.4, '#112a3f'], [1, '#071422']], fog: ['#37596b', 30, 330], sun: [.5, .62, -.3], sunC: '#bfe0f2', sunI: 1.5, hemi: ['#6f9fb8', '#20312c', .85], night: 1, sunSize: 200, build() {
    const rock = new T.MeshStandardMaterial({ map: noiseTex('#46545a', '#2a363a', 5000, 3), roughness: 1, flatShading: true }), wob = (j, s) => Math.sin(s * .21 + j * 2.1) * 1.1 + Math.sin(s * .07 + j) * 1.6;
    ribbon([[-36, 34], [-25, 25], [-16, 13], [-11, 4.2], [-8, .1], [-6.6, -.04]], -200, 3100, rock, { ds: 5, v: 14, wob: (j, s) => j < 4 ? wob(j, s) * (4 - j) * .55 : 0 });
    ribbon([[6.6, -.04], [8.6, -.3], [13, -6], [22, -19], [36, -40]], -200, 3100, rock, { ds: 5, v: 14, wob: (j, s) => j > 1 ? wob(j, s) * (j - 1) * .5 : 0 });
    ribbon([[-6.8, 0], [6.8, 0]], -200, 3100, new T.MeshStandardMaterial({ map: asphalt(2, { width: 13.6, two: 1, base: '#33383b' }), roughness: .5, metalness: .1 }), { ds: 2 });
    rail(6.5, -100, 2900, std('#c9d2d5', .4, .7)); const refl = [], tree = [], tip = [], arrow = [];
    for (let s = -80; s < 3000; s += 8) refl.push({ s, x: 6.42, y: .62, w: .05, d: .2, t: .12 }, { s, x: -6.42, y: .62, w: .05, d: .2, t: .12 }); many(unit, glow('#ff5a3c', 2), refl, false);
    for (let s = -90; s < 3050; s += 3.4) { const l = R() < .5, x = l ? -(15 + R() * 19) : 11 + R() * 20, y = l ? (-x - 11) * 1.25 + 2.4 : -(x - 8) * 1.5 - 1.5; tree.push({ s, x, y, k: 1 + R() * .9 }); tip.push({ s, x, y: y + 2.6, k: .8 + R() * .7 }); }
    many(new T.ConeGeometry(1.7, 5.4, 8).translate(0, 3.2, 0), std('#1f3d36', 1), tree); many(new T.ConeGeometry(1.25, 4.4, 8).translate(0, 3.6, 0), std('#2a4d43', 1), tip);
    for (let i = 0; i < 20; i++) { const k = core.curve(2, i * 130 + 65); if (Math.abs(k) > .01) for (let u = 20; u < 115; u += 12) arrow.push({ s: i * 130 + u, x: k > 0 ? -7.2 : 7.2, y: .9, sgn: Math.sign(k) }); }
    const ag = new T.PlaneGeometry(1.5, 1.1); for (const sg of [-1, 1]) { const t = canvasTex(150, 110, (c, w, h) => { c.fillStyle = '#e8331f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 22; c.beginPath(); const a = sg > 0 ? 50 : 100, b = sg > 0 ? 100 : 50; c.moveTo(a, 12); c.lineTo(b, 55); c.lineTo(a, 98); c.stroke(); }); many(ag, new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .75, side: T.DoubleSide }), arrow.filter(a => a.sgn === sg), false); }
    lamps(30, 2700, 65, 7.6, 7, false); gantry(2600, 8, 'BOTTOM OF HILL'); checker(2600, 6.6);
  } },
  // 3. Seaside city, noon
  { len: 2400, half: 10, sky: [[-1, '#8fb9c4'], [0, '#e6f3ee'], [.12, '#a8dcea'], [.5, '#4aa5d4'], [1, '#2476b5']], fog: ['#d3ebec', 140, 900], sun: [-.45, .8, -.25], sunC: '#fff1d2', sunI: 2.6, hemi: ['#bfe3f2', '#b59a78', 1], sunSize: 260, build() {
    ribbon([[-90, 0], [90, 0]], -200, 3000, new T.MeshStandardMaterial({ map: noiseTex('#cdbb9c', '#ad9875', 3000, 8), roughness: 1 }), { v: 20 }).position.y = -.06;
    ribbon([[-10.5, 0], [10.5, 0]], -200, 3000, new T.MeshStandardMaterial({ map: asphalt(4, { width: 21, two: 1, base: '#55585a' }), roughness: .8 }));
    const kerb = new T.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e4dccb'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9ae98'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); }, true), roughness: .9 }); ribbon([[-17, .22], [-10.6, .22], [-10.55, 0]], -200, 3000, kerb, { v: 3 }); ribbon([[10.55, 0], [10.6, .22], [17, .22]], -200, 3000, kerb, { v: 3 });
    const f = [facade(0, '#ffffff', ['#3e6b7c', '#558797', '#2c4f60', '#e9efe9']), facade(0, '#f2f2f2', ['#4b3c34', '#6d5a4e', '#8fb0b6'])], cs = ['#f2b8a0', '#f4dca2', '#a9d6cf', '#e98f76', '#fbf4e4', '#c9d9a8', '#8fc1d6', '#e7c7b2'], b = [[], []], aw = [], tr = [], leaf = [], shop = [];
    for (let s = -120; s < 2900; s += 16) for (const d of [-1, 1]) { const t = 12 + R() * 26; b[R() * 2 | 0].push({ s, x: d * 25, w: 15.6, d: 15.6, t, c: cs[R() * 8 | 0] }); if (R() < .6) b[R() * 2 | 0].push({ s, x: d * 46, w: 22, d: 16, t: t + 12 + R() * 30, c: cs[R() * 8 | 0] }); aw.push({ s, x: d * 16.6, y: 3.3, w: 2.4, d: 11, t: .16, rz: d * -.22, c: ['#d9432c', '#f4f1e8', '#1f7a86', '#e2a72e'][R() * 4 | 0] }); shop.push({ s, x: d * 17.15, y: .3, w: .12, d: 11, t: 2.8 }); }
    for (let s = -100; s < 2850; s += 22) for (const d of [-1, 1]) { const h = 7 + R() * 3; tr.push({ s, x: d * 12.6, t: h, rz: (R() - .5) * .1 }); for (let i = 0; i < 8; i++) leaf.push({ s, x: d * 12.6, y: h - .1, r: i * .785 + R() * .3, rx: .28 + R() * .3 }); }
    b.forEach((l, i) => many(unit, f[i], l)); many(unit, std('#ffffff', .8), aw); many(unit, std('#17303a', .1, .5), shop, false); many(new T.CylinderGeometry(.14, .26, 1, 8).translate(0, .5, 0), std('#9b7a55', 1), tr);
    const lg = new T.PlaneGeometry(.95, 3.6, 2, 5); lg.rotateX(-Math.PI / 2); lg.translate(0, 0, -1.8); { const a = lg.attributes.position; for (let i = 0; i < a.count; i++) { const z = -a.getZ(i) / 3.6; a.setY(i, z * .7 - z * z * 2.1); a.setX(i, a.getX(i) * (z < .1 ? .3 : 1.15 - z)); } lg.computeVertexNormals(); } const lm = std('#3d7d3a', .8).clone(); lm.side = T.DoubleSide; many(lg, lm, leaf);
    gantry(2400, 11.5, 'TOLL BRIDGE. EXACT CHANGE.'); checker(2400, 10.4);
  } },
  // 4. Runway, night
  { len: 6000, half: 24, sky: [[-1, '#0a1220'], [0, '#6a4b49'], [.05, '#3b3f55'], [.3, '#14233a'], [1, '#070f1d']], fog: ['#33364a', 120, 1100], sun: [.4, .6, .5], sunC: '#b9cdf0', sunI: 1.9, hemi: ['#8aa2cc', '#3a3a3c', 1.4], night: 1, exp: 1.25, build() {
    ribbon([[-200, -.1], [200, -.1]], -200, 6600, new T.MeshStandardMaterial({ map: noiseTex('#2a3a2c', '#1b281f', 5000, 24), roughness: 1 }), { v: 17, ds: 20 });
    const t = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#34373b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .06})`; c.fillRect(R() * w, R() * h, 3, 5); } c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(w * .36, 0, w * .1, h); c.fillRect(w * .54, 0, w * .1, h); c.fillStyle = '#e6e3d8'; c.fillRect(w / 2 - 9, 0, 18, h * .55); c.fillRect(26, 0, 14, h); c.fillRect(w - 40, 0, 14, h); }, true);
    ribbon([[-24.5, 0], [24.5, 0]], -200, 6600, new T.MeshStandardMaterial({ map: t, roughness: .5, metalness: .1 }), { v: 50 });
    const e = [], c = [], g = []; for (let s = -100; s < 6500; s += 15) { for (const d of [-1, 1]) e.push({ s, x: d * 24.3, y: .25 }); c.push({ s, x: 0, y: .06, k: .7 }); if (s % 45 < 15) for (const d of [-1, 1]) g.push({ s, x: d * 33, y: .4 }); } const sp = new T.SphereGeometry(.22, 10, 8); many(sp, glow('#ffe3b0', 6), e, false); many(sp, glow('#ffffff', 5), c, false); many(sp, glow('#2f7bff', 7), g, false);
    const hang = []; for (let s = 0; s < 6500; s += 150) { const d = R() < .5 ? -1 : 1; hang.push({ s, x: d * (75 + R() * 20), w: 40, d: 46, t: 1 }); } many(new T.CylinderGeometry(.5, .5, 1, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 28, 1), std('#59666e', .5, .5), hang, false);
    const sign = ['STILL GOING', '11 KM LEFT', 'WHO BUILT THIS', 'IT DOES END']; for (let i = 0; i < 4; i++) { const b = banner(sign[i], 16, '#111416', '#ffd84a'); b.material.emissiveMap = b.material.map; b.material.emissiveIntensity = .9; const h = new T.Group(); b.position.y = 2.4; h.add(b); put(h, 500 + i * 900, i % 2 ? 36 : -36, 0, i % 2 ? -.4 : .4); }
  } },
  // 5. Three towers, golden hour
  { len: 640, half: 9, sky: [[-1, '#d98f63'], [-.12, '#f0b483'], [0, '#ffd3a0'], [.1, '#f6b48a'], [.4, '#8aa6c4'], [1, '#3f6ea3']], fog: ['#efb88c', 140, 1100], sun: [.72, .3, -.6], sunC: '#ffdcaa', sunI: 3, hemi: ['#d7dcec', '#c08d63', 1], sunSize: 380, build() {
    const FR = [-60, 215, 447], TO = [170, 385, 640], FL = [0, -14, -32], CH = [7, 18, 20], marble = new T.MeshStandardMaterial({ map: canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#e9e0d0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { c.fillStyle = '#c9b79a'; c.fillRect(i * 256, j * 256, 256, 256); } c.strokeStyle = 'rgba(120,95,70,.25)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(R() * w, R() * h); c.bezierCurveTo(R() * w, R() * h, R() * w, R() * h, R() * w, R() * h); c.stroke(); } }, true), roughness: .22, metalness: .05 });
    marble.map.repeat.set(3, 1); const wall = facade(.35, '#7d8f9c', ['#27475a', '#3a6277', '#55839a']); wall.map.wrapS = wall.map.wrapT = wall.emissiveMap.wrapS = wall.emissiveMap.wrapT = T.RepeatWrapping; wall.map.repeat.set(3, 2); wall.emissiveMap.repeat.set(3, 2);
    const glass = std('#a9d2de', .05, .1, { transparent: true, opacity: .16 }), gold = std('#c3995a', .3, .85), trimL = [], ceil = [], rug = std('#8c2b22', .95);
    for (let n = 0; n < 3; n++) { const a = FR[n], b = TO[n], y = FL[n], L = b - a, m = (a + b) / 2, H = CH[n];
      ribbon([[-9.6, y], [9.6, y]], a, b, marble, { v: 6 }); ribbon([[-1.6, y + .02], [1.6, y + .02]], a + 8, b - 8, rug); const o = new T.Group(); mesh(box(20, 190, L), wall, 0, -95.2, 0, o); mesh(box(20, .7, L), std('#efe6d6', .8), 0, H + .05, 0, o); mesh(box(20, n ? 26 : 60, L), wall, 0, H + (n ? 13.4 : 30.4), 0, o);
      for (const d of [-1, 1]) { const g = mesh(box(.08, H - .3, L), glass, d * 9.5, H / 2 - .15, 0, o); g.castShadow = false; mesh(box(.3, .3, L), gold, d * 9.45, .15, 0, o); mesh(box(.3, .3, L), gold, d * 9.45, H - .45, 0, o); } put(o, m, 0, y);
      for (let s = a; s <= b; s += 6) for (const d of [-1, 1]) trimL.push({ s, x: d * 9.5, y, w: .2, d: .2, t: H - .3 }); for (let s = a + 6; s < b; s += 12) ceil.push({ s, x: -4, y: y + H - .4, w: 2.4, d: .5, t: .08 }, { s, x: 4, y: y + H - .4, w: 2.4, d: .5, t: .08 }); }
    many(unit, gold, trimL); many(unit, glow('#ffe7c2', 3), ceil, false);
    const hz = new T.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f0c022'; c.fillRect(0, 0, w, h); c.fillStyle = '#17191a'; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 32, 0); c.lineTo(i * 64 + 288, 256); c.lineTo(i * 64 + 256, 256); c.fill(); } }, true), roughness: .6 }); hz.map.repeat.set(4, 1); ribbon([[-9.3, -31.96], [9.3, -31.96]], 632, 640, hz, { v: 4 }); ribbon([[-9.3, -31.97], [9.3, -31.97]], 595, 597, hz, { v: 4 }); const pk = banner('PARK HERE', 9, '#f0c022', '#17191a'), pg = new T.Group(); pk.position.y = 5.1; pg.add(pk); put(pg, 606, 0, -32);
    const far = [[], []], fac = [facade(.3, '#c9a78a', ['#4c6474', '#6b8492', '#9db0b6']), facade(.3, '#a8b4ba', ['#2f5165', '#456f85'])]; for (let i = 0; i < 620; i++) { const s = -150 + R() * 1300, d = R() < .5 ? -1 : 1, x = d * (34 + Math.pow(R(), 1.5) * 480), t = 50 + R() * R() * 190; far[i % 2].push({ s, x, y: -200, w: 18 + R() * 16, d: 18 + R() * 16, t, c: ['#ffe2c4', '#e9c5a5', '#d7dde0', '#c7a68c'][R() * 4 | 0] }); } far.forEach((l, i) => many(unit, fac[i], l, false));
    ribbon([[-700, -200], [700, -200]], -200, 1300, std('#b98b68', 1), { ds: 100 });
  } },
  // 6. Frozen sea, cold daylight
  { len: 2600, half: 17, sky: [[-1, '#8fb6c6'], [0, '#eef8fa'], [.1, '#c4e3ee'], [.45, '#78b3d2'], [1, '#3a7cab']], fog: ['#c3e0ea', 160, 950], sun: [-.6, .42, -.55], sunC: '#fff0dc', sunI: 1.75, hemi: ['#a9d6ea', '#6fa0b4', .62], sunSize: 300, exp: .92, build() {
    const ice = new T.MeshStandardMaterial({ map: canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#8fc3d6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 130, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, R() < .6 ? 'rgba(235,250,255,.42)' : 'rgba(50,120,150,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 26; i++) { let x = R() * w, y = R() * h; c.strokeStyle = R() < .5 ? 'rgba(255,255,255,.8)' : 'rgba(60,125,155,.5)'; c.lineWidth = 1 + R() * 3; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - .5) * 190; y += (R() - .5) * 190; c.lineTo(x, y); } c.stroke(); } }, true), roughness: .5, metalness: 0, envMapIntensity: .55 }); ice.map.repeat.set(6, 1);
    ribbon([[-120, 0], [120, 0]], -240, 2500, ice, { v: 40, ds: 20 }); ribbon([[-120, 0], [120, 0]], 2546, 3200, ice, { v: 40, ds: 20 }); ribbon([[-400, -1.6], [400, -1.6]], -240, 3300, std('#0b3a4a', .08, .4), { ds: 60 });
    const lip = std('#8fc4d6', .4); for (const s of [2500, 2546]) { const m = mesh(box(240, 1.7, .4), lip, 0, 0, 0); put(m, s, 0, -.86); }
    const berg = [], sh = [], mark = []; for (let s = -100; s < 3100; s += 11) for (const d of [-1, 1]) { if (s > 2470 && s < 2575) continue; sh.push({ s, x: d * (18.6 + R() * 5), y: .1, k: .6 + R() * 1.7, r: R() * 6, rx: R() }); if (R() < .28) berg.push({ s, x: d * (45 + R() * 70), y: -1, w: 10 + R() * 22, d: 12 + R() * 20, t: 6 + R() * 22, r: R() * 6 }); if (s % 55 < 11) mark.push({ s, x: d * 17.4, w: .12, d: .12, t: 2.2 }); }
    many(new T.DodecahedronGeometry(1, 0), std('#e4f6fb', .35, 0, { flatShading: true }), sh); many(new T.ConeGeometry(.6, 1, 6).translate(0, .5, 0), std('#cfe9f2', .5, 0, { flatShading: true }), berg); many(unit, std('#e8331f', .6), mark);
    const rg = new T.BufferGeometry(), w = 5.6, L = 20, H = 3.2; rg.setAttribute('position', new T.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w, H, -L, -w, H, -L, -w, 0, -L, w, 0, -L], 3)); rg.setIndex([0, 1, 2, 0, 2, 3, 1, 5, 2, 0, 3, 4, 3, 2, 5, 3, 5, 4]); const rn = rg.toNonIndexed(); rn.computeVertexNormals(); const rm = mesh(rn, std('#b8dfeb', .4), 0, 0, 0); put(rm, 2480, 0, .02); for (const x of [-5.2, 5.2]) { const f = mesh(box(.5, .3, 20.2), std('#e8331f', .5), 0, 0, 0), h = new T.Group(); f.position.set(x, 1.72, -10); f.rotation.x = .1587; h.add(f); put(h, 2480, 0); } gantry(2476, 7, 'NO LIFEGUARD', '#e8331f', '#ffffff');
  } },
];
