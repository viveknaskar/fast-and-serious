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
// Small things on the ground: split into stretches of road, so only the ones near the car are drawn, and not in reflections
function strewn(geo, mat, list) {
  const parts = {}; for (const o of list) (parts[Math.floor(o.s / 150)] ||= []).push(o);
  for (const k in parts) { const im = many(geo, mat, parts[k], false); im.layers.set(1); world.near.push([im, k * 150]); }
}
function put(obj, s, lat, y = 0, r = 0) { const q = at(s, lat, y, {}); obj.position.set(q.x, q.y, q.z); obj.rotation.y = -q.h + r; world.add(obj); return obj; }
function asphalt(lanes, o = {}) {
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = o.base || '#3a3c3f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 30000; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .13})`; c.fillRect(R() * w, R() * h, 1 + R() * 1.6, 1 + R() * 1.6); }
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(0,0,0,${.06 + R() * .09})`; c.fillRect(R() * w, R() * h, 60 + R() * 170, 40 + R() * 150); } c.strokeStyle = 'rgba(0,0,0,.34)'; for (let i = 0; i < 9; i++) { let x = R() * w, y = R() * h; c.lineWidth = 1 + R() * 1.5; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - .5) * 60; y += R() * 34; c.lineTo(x, y); } c.stroke(); }
    for (let l = 0; l < lanes; l++) for (const t of [.3, .7]) { const x = (l + t) * w / lanes, g = c.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 30, 0, 60, h); }
    const pw = w / (o.width || 16) * .15; c.fillStyle = o.edge || '#dfdcd0'; c.fillRect(pw * 2, 0, pw, h); c.fillRect(w - pw * 3, 0, pw, h);
    for (let l = 1; l < lanes; l++) { const mid = o.two && l === lanes / 2; c.fillStyle = mid ? '#e3b53a' : '#dfdcd0'; const x = l * w / lanes; if (mid) { c.fillRect(x - pw * 1.6, 0, pw, h); c.fillRect(x + pw * .6, 0, pw, h); } else for (let y = 0; y < h; y += h / 2) c.fillRect(x - pw / 2, y, pw, h * .2); }
  }, true);
}
function noiseTex(a, b, n = 5000, rep) { const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; for (let i = 0; i < n; i++) { c.globalAlpha = R() * .35; c.beginPath(); c.arc(R() * w, R() * h, 1 + R() * 7, 0, 7); c.fill(); } }, true); if (rep) t.repeat.set(rep, 1); return t; }
// Draws a shape again across each edge it might cross, so the picture repeats without a seam
const seamless = (c, w, h, draw) => { for (const x of [-w, 0, w]) for (const y of [-h, 0, h]) { c.save(); c.translate(x, y); draw(); c.restore(); } };
// Broken rock, 18 m square: split faces, layers running along the hill, cracks and grit
function rockTex() {
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#46545a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const x = R() * w, y = R() * h, r = 14 + R() * R() * 110, a = R() * 6.3, n = 4 + (R() * 3 | 0), p = []; for (let k = 0; k < n; k++) { const q = a + (k + R() * .6) * 6.283 / n, d = r * (.6 + R() * .5); p.push([x + Math.cos(q) * d * .75, y + Math.sin(q) * d * 1.3]); }
      const up = R() < .5, o = .07 + R() * .15; seamless(c, w, h, () => { c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fillStyle = up ? `rgba(150,176,186,${o})` : `rgba(14,22,28,${o * 1.3})`; c.fill(); c.lineWidth = 1.6; c.strokeStyle = up ? `rgba(196,216,222,${o * .9})` : `rgba(6,10,14,${o * 1.5})`; c.beginPath(); c.moveTo(...p[0]); c.lineTo(...p[1]); c.lineTo(...p[2]); c.stroke(); }); }
    for (let i = 0; i < 9; i++) { const x = (i + R() * .7) * w / 9, a = 8 + R() * 20, f = 1 + (R() * 3 | 0), q = R() * 6, t = 3 + R() * 9, path_ = o => { c.beginPath(); for (let y = 0; y <= h; y += 16) c.lineTo(x + o + Math.sin(y / h * 6.283 * f + q) * a + Math.sin(y / h * 6.283 * 9 + q) * 4 + Math.sin(y / h * 6.283 * 23 + q * 3) * 2.5, y); }; for (const X of [0, -w]) { c.lineWidth = t; c.strokeStyle = 'rgba(10,16,20,.2)'; path_(X); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(6,10,13,.3)'; path_(X + t * .4); c.stroke(); } }
    for (let i = 0; i < 26; i++) { let x = R() * w, y = R() * h, a = (R() - .5) * 1.2 + (R() < .5 ? 0 : Math.PI); const p = [[x, y]]; for (let k = 0; k < 7; k++) { a += (R() - .5) * 1.1; x += Math.cos(a) * (12 + R() * 26); y += Math.sin(a) * (12 + R() * 26); p.push([x, y]); } const t = .8 + R() * 1.2; seamless(c, w, h, () => { c.beginPath(); p.forEach(q => c.lineTo(...q)); c.lineWidth = t; c.strokeStyle = 'rgba(6,10,13,.45)'; c.stroke(); }); }
    for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${R() < .55 ? '0,0,0' : '205,222,228'},${R() * .16})`; c.fillRect(R() * w, R() * h, 1 + R() * 2.4, 1 + R() * 2.4); }
  }, true);
}
// A rough hillside from a few guide points [side, height]. `sway` is the large movement at each guide point, `jag` the broken surface.
function cliff(guide, mat, sway, jag) {
  const prof = [], at_ = []; let len = 0;
  guide.forEach(([x, y], j) => { if (!j) { prof.push([x, y, 0]); at_.push(0); return; } const [px, py] = guide[j - 1], d = Math.hypot(x - px, y - py), n = Math.max(1, Math.round(d / 2.1)); for (let k = 1; k <= n; k++) { const t = k / n; prof.push([px + (x - px) * t, py + (y - py) * t, (len + d * t) / 18]); at_.push(j - 1 + t); } len += d; });
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, last = guide.length - 1;
  const m = ribbon(prof, -200, 3100, mat, { ds: 2.5, v: 18, wob: (j, s) => { const g = at_[j], a = Math.floor(g), t = g - a; return sway(a, s) * (1 - t) + sway(Math.min(last, a + 1), s) * t + jag(g) * ((hash(j, Math.round(s / 2.5)) - .5) * 1.9 + (hash(j >> 1, Math.floor(s / 10)) - .5) * 2.6); } });
  const n = m.geometry.attributes.position.count, w = prof.length, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = i / w | 0, j = i % w, k = .84 + .2 * Math.sin(r * .083 + j * .5) * Math.sin(r * .031 + j * .9) + hash(j, r) * .22; col.set([k, k, k * 1.02], i * 3); } m.geometry.setAttribute('color', new T.BufferAttribute(col, 3));
  return (s, x) => { let j = 1; while (j < last && (guide[j][0] < x)) j++; const [px, py] = guide[j - 1], t = (x - px) / (guide[j][0] - px); return py + (guide[j][1] - py) * t + sway(j - 1, s) * (1 - t) + sway(j, s) * t; }; // height of the ground there
}
// Pavement, 6.4 m square: slabs 80 cm wide laid like bricks, no two quite the same shade
function pavingTex() {
  return canvasTex(1024, 1024, (c, w, h) => {
    const q = w / 8; c.fillStyle = '#5f5a52'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < 8; x++) for (let y = -1; y < 8; y++) { const Y = (y + (x % 2) * .5) * q; if (y < 0 && !(x % 2)) continue; const n = (x * 31 + ((y + 8) % 8) * 17) * 2.37 % 1, l = 53 + n * 9; c.fillStyle = `hsl(${32 + n * 8},${9 + n * 5}%,${l}%)`; c.fillRect(x * q + 2, Y + 2, q - 4, q - 4); c.fillStyle = 'rgba(255,250,238,.16)'; c.fillRect(x * q + 2, Y + 2, q - 4, 3); c.fillRect(x * q + 2, Y + 2, 3, q - 4); c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x * q + 2, Y + q - 5, q - 4, 3); c.fillRect(x * q + q - 5, Y + 2, 3, q - 4); }
    for (let i = 0; i < 16; i++) { const x = R() * w, y = R() * h, r = 25 + R() * 80, o = .05 + R() * .08; seamless(c, w, h, () => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(40,34,28,${o})`); g.addColorStop(1, 'rgba(40,34,28,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }); }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(48,44,40,.35)'; c.beginPath(); c.ellipse(R() * w, R() * h, 3 + R() * 3, 3 + R() * 2, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 24000; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,252,244'},${R() * .13})`; c.fillRect(R() * w, R() * h, 1 + R() * 1.8, 1 + R() * 1.8); }
  }, true);
}
function facade(lit, wall, frame) {
  const paint = night => canvasTex(512, 1024, (c, w, h) => { c.scale(2, 2); w = 256; h = 512; if (!night) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); facade.g = g; } c.fillStyle = night ? '#000' : wall; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const on = R() < lit; if (night) { if (!on) continue; c.fillStyle = ['#ffd79a', '#ffe9c4', '#bfe0ff'][R() * 3 | 0]; c.globalAlpha = .4 + R() * .6; } else c.fillStyle = frame[R() * frame.length | 0]; if (night) { c.fillRect(x * 32 + 7, y * 32 + 8, 18, 17); c.globalAlpha = 1; continue; } const X = x * 32 + 7, Y = y * 32 + 8, f = c.fillStyle; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X - 2, Y - 2, 22, 21); c.fillStyle = f; c.fillRect(X, Y, 18, 17); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 11, Y); c.lineTo(X, Y + 13); c.fill(); if (R() < .4) { c.fillStyle = 'rgba(255,246,228,.6)'; c.fillRect(X, Y, 18, 3 + R() * 8); } c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(X + 8.4, Y, 1.2, 17); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(X - 3, Y + 18, 24, 2); if (!x) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(0, y * 32, w, 1.5); } } if (!night) { c.fillStyle = facade.g; c.fillRect(0, 0, w, h); } });
  const m = { map: paint(false), roughness: .7, metalness: .1 }; const s = seed; if (lit) { m.emissiveMap = paint(true); m.emissive = '#ffffff'; m.emissiveIntensity = 1.1; } seed = s; return raised(new T.MeshStandardMaterial(m), .12);
}
const unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
// A building: walls take the first material, the roof the second
const block = (() => { const g = unit.clone(), i = [...g.index.array]; g.setIndex([...i.slice(0, 12), ...i.slice(24), ...i.slice(12, 18)]); g.clearGroups(); g.addGroup(0, 24, 0); g.addGroup(24, 6, 1); return g; })();
const FLOOR = 3.6 * 16, ROOM = 3.2 * 8; // metres covered by one facade picture: 16 floors, 8 windows
// Windows keep their size whatever the size of the building, and each building starts at a different one
function storeys(mat) {
  for (const t of [mat.map, mat.emissiveMap]) if (t) t.wrapS = t.wrapT = T.RepeatWrapping;
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    { vec3 e = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec2 o = floor(fract(instanceMatrix[3].xz * .137) * vec2(8., 16.)) / vec2(8., 16.);
      vUv = uv * vec2(max(1., floor((abs(normal.x) > .5 ? e.z : e.x) / 3.2 + .5)) / 8., floor(e.y / 3.6 + .5) / 16.) + o; }`); surfaced(mat, s); }; return mat;
}
function roofTop() {
  return new T.MeshStandardMaterial({ roughness: .95, map: canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#8d8982'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .16})`; c.fillRect(R() * w, R() * h, 2, 2); }
    for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(40,36,32,${.05 + R() * .1})`; c.beginPath(); c.ellipse(R() * w, R() * h, 30 + R() * 70, 20 + R() * 50, R() * 3, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * w / 6, 0); c.lineTo(i * w / 6, h); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 46; c.strokeRect(0, 0, w, h); c.strokeStyle = '#d9d2c6'; c.lineWidth = 30; c.strokeRect(0, 0, w, h);
  }) });
}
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
// Eight shop fronts on one picture. Everything is drawn in metres: 11 wide, 2.8 of window with a sign above it.
const SHOPS = [
  ['DAILY BREAD', '#7a3b22', '#ffe9c2', (c, x, w) => { for (const y of [1.35, 1.85, 2.35]) { c.fillStyle = '#a9774a'; c.fillRect(x, y, w, .07); for (let i = x + .25; i < x + w - .2; i += .42) { c.fillStyle = ['#c98a45', '#b8702f', '#dca45c'][R() * 3 | 0]; c.beginPath(); c.ellipse(i, y - .1, .19, .11, 0, 0, 7); c.fill(); c.strokeStyle = '#f0cf98'; c.lineWidth = .025; for (const k of [-.07, .03]) { c.beginPath(); c.moveTo(i + k, y - .16); c.lineTo(i + k + .05, y - .06); c.stroke(); } } } }],
  ['THIRD-BEST SUITS', '#1d2a3c', '#e8dcc0', (c, x, w) => { for (let i = 0; i < 4; i++) { const X = x + w * (i + .5) / 4, k = ['#34465e', '#7a2f35', '#6a6f64', '#c9b48c'][i]; c.fillStyle = '#d9c7ae'; c.beginPath(); c.ellipse(X, .72, .1, .14, 0, 0, 7); c.fill(); c.fillRect(X - .04, .8, .08, .14); c.fillStyle = k; c.beginPath(); c.moveTo(X - .3, 1); c.quadraticCurveTo(X, .84, X + .3, 1); c.lineTo(X + .33, 1.6); c.lineTo(X + .22, 1.6); c.lineTo(X + .2, 1.75); c.lineTo(X + .17, 2.38); c.lineTo(X + .03, 2.38); c.lineTo(X, 1.85); c.lineTo(X - .03, 2.38); c.lineTo(X - .17, 2.38); c.lineTo(X - .2, 1.75); c.lineTo(X - .22, 1.6); c.lineTo(X - .33, 1.6); c.fill(); c.fillStyle = '#f4efe4'; c.beginPath(); c.moveTo(X - .08, .92); c.lineTo(X + .08, .92); c.lineTo(X, 1.3); c.fill(); c.fillStyle = '#b8322a'; c.fillRect(X - .02, .95, .04, .27); } }],
  ['OVERDUE BOOKS', '#23463a', '#f2e3b8', (c, x, w) => { for (const y of [.95, 1.42, 1.89, 2.36]) { for (let i = x; i < x + w - .06;) { const b = .04 + R() * .05; c.fillStyle = ['#8c3b2e', '#d9c391', '#2f5a68', '#44583a', '#c88a3a', '#5a3f58', '#e8e0cc'][R() * 7 | 0]; if (R() < .88) c.fillRect(i, y - .3 - R() * .06, b - .008, .36); i += b; } c.fillStyle = '#6b4527'; c.fillRect(x, y, w, .06); } }],
  ['PETAL TO THE METAL', '#d8e4d2', '#2c5136', (c, x, w) => { for (let i = 0; i < 6; i++) { const X = x + w * (i + .5) / 6, Y = i % 2 ? 1.55 : 1.8, k = ['#e8506a', '#f6c544', '#f7f0ea', '#b05ad0', '#f08a4a', '#e23c3c'][i]; c.strokeStyle = '#3f7a3a'; c.lineWidth = .03; for (let j = 0; j < 9; j++) { c.beginPath(); c.moveTo(X, 2.2); c.lineTo(X + (R() - .5) * .6, Y + (R() - .5) * .4); c.stroke(); } for (let j = 0; j < 24; j++) { const a = R() * 6.3, r = Math.sqrt(R()); c.fillStyle = j < 7 ? '#4d8a44' : k; c.beginPath(); c.arc(X + Math.cos(a) * r * .32, Y + Math.sin(a) * r * .3 - .05, .05 + R() * .03, 0, 7); c.fill(); } c.fillStyle = '#9aa7ab'; c.beginPath(); c.moveTo(X - .19, 2.02); c.lineTo(X + .19, 2.02); c.lineTo(X + .14, 2.42); c.lineTo(X - .14, 2.42); c.fill(); } }],
  ['FAIRLY FRESH FRUIT', '#2f7a3c', '#fff3d0', (c, x, w) => { for (const [n, y] of [[0, 1.35], [1, 1.95]]) for (let i = 0; i < 4; i++) { const X = x + w * i / 4 + .04, W = w / 4 - .08, k = ['#d8382c', '#f09a28', '#8fbf3c', '#f2d044', '#6b3a72', '#e06a3a', '#c9d860', '#b8282c'][n * 4 + i]; for (let r = 0; r < 3; r++) for (let j = 0; j < 7; j++) { c.fillStyle = k; c.beginPath(); c.arc(X + W * (j + .5 + (r % 2) * .3) / 7.4, y + r * .11 - .05, .075, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(X + W * (j + .5 + (r % 2) * .3) / 7.4 - .02, y + r * .11 - .08, .02, 0, 7); c.fill(); } c.fillStyle = '#a87842'; c.fillRect(X, y + .22, W, .22); c.fillStyle = '#7d5429'; c.fillRect(X, y + .32, W, .02); } }],
  ['BEAN COUNTERS', '#3a2a22', '#f0d9b0', (c, x, w) => { for (let i = 0; i < 2; i++) { const X = x + w * (i * 2 + 1) / 4; c.fillStyle = '#15100d'; c.fillRect(X - .01, .3, .02, .45); c.fillStyle = '#ffd68a'; c.beginPath(); c.arc(X, .85, .15, Math.PI, 0); c.fill(); for (const d of [-1, 1]) { const q = X + d * .52; c.fillStyle = SKIN[R() * 6 | 0]; c.beginPath(); c.arc(q, 1.3, .13, 0, 7); c.fill(); c.fillStyle = HAIR[R() * 6 | 0]; c.beginPath(); c.arc(q + d * .02, 1.27, .14, Math.PI * .95, Math.PI * 2.05); c.fill(); c.fillStyle = SHIRT[R() * 10 | 0]; c.beginPath(); c.moveTo(q - .2, 2.1); c.quadraticCurveTo(q - .24, 1.45, q, 1.44); c.quadraticCurveTo(q + .24, 1.45, q + .2, 2.1); c.fill(); } c.fillStyle = '#c79a62'; c.fillRect(X - .42, 1.86, .84, .06); c.fillRect(X - .03, 1.9, .06, .55); c.fillStyle = '#fbf6ea'; for (const d of [-.2, .16]) c.fillRect(X + d, 1.76, .11, .1); } }],
  ['MIND YOUR HEAD HATS', '#e2b04a', '#2a1c12', (c, x, w) => { for (const [n, y] of [[0, 1.5], [1, 2.35]]) for (let i = 0; i < 4; i++) { const X = x + w * (i + .5) / 4, k = ['#2a2a2d', '#8c5a34', '#b8322a', '#e9dcc0', '#3c5a72', '#d9c391', '#4a3524', '#5b7a4a'][n * 4 + i]; c.fillStyle = '#6b4a2e'; c.fillRect(X - .02, y - .35, .04, .37); c.fillRect(X - .13, y, .26, .04); c.fillStyle = k; c.beginPath(); c.ellipse(X, y - .34, .32, .07, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(X - .19, y - .34); c.lineTo(X - .16, y - .62); c.quadraticCurveTo(X, y - .56 - (i % 2) * .16, X + .16, y - .62); c.lineTo(X + .19, y - .34); c.fill(); c.fillStyle = i % 2 ? '#1c1512' : '#c9a24a'; c.fillRect(X - .185, y - .42, .37, .055); } }],
  ['SLIGHTLY USED TELLIES', '#2a5a78', '#f4f1e8', (c, x, w) => { for (const y of [1.45, 2.38]) { c.fillStyle = '#4a3a30'; c.fillRect(x, y, w, .06); for (let i = 0; i < 3; i++) { const X = x + w * (i + .5) / 3; c.fillStyle = '#16181a'; c.fillRect(X - .48, y - .68, .96, .62); c.fillRect(X - .14, y - .06, .28, .06); const g = c.createLinearGradient(0, y - .64, 0, y - .1); g.addColorStop(0, ['#7fd0f0', '#f0a060', '#9a80e0'][i]); g.addColorStop(.55, '#f6f0d8'); g.addColorStop(.56, '#4a5a50'); g.addColorStop(1, '#2a3430'); c.fillStyle = g; c.fillRect(X - .44, y - .64, .88, .54); c.fillStyle = '#d8382c'; c.fillRect(X - .16, y - .32, .32, .09); c.fillRect(X - .08, y - .39, .17, .08); } } }],
];
function shopFronts(list) {
  const W = 11, H = 2.8, SIGN = .7, tex = canvasTex(2048, 1024, (c, w, h) => SHOPS.forEach(([name, bg, fg, goods], n) => {
    c.save(); c.translate(n % 2 * w / 2, (n >> 1) * h / 4); c.beginPath(); c.rect(0, 0, w / 2, h / 4); c.clip(); c.scale(w / 2 / W, h / 4 / (H + SIGN));
    c.fillStyle = bg; c.fillRect(0, 0, W, SIGN); c.strokeStyle = fg; c.lineWidth = .03; c.strokeRect(.1, .07, W - .2, SIGN - .14); c.fillStyle = fg; c.font = '800 .46px Saira, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, W / 2, SIGN / 2 + .05, W - .8);
    c.translate(0, SIGN); c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 0, W, H);
    const pane = (x, w, y, inside) => {
      c.save(); c.beginPath(); c.rect(x, .18, w, y - .18); c.clip(); let g = c.createLinearGradient(0, .18, 0, y); g.addColorStop(0, '#4a3a2c'); g.addColorStop(.5, '#6a5440'); g.addColorStop(1, '#2c241e'); c.fillStyle = g; c.fillRect(x, 0, w, H);
      for (let i = .5; i < w; i += 1) { g = c.createRadialGradient(x + i, .3, .02, x + i, .3, .8); g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(.12, 'rgba(255,214,140,.4)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(x, 0, w, H); }
      inside(); g = c.createLinearGradient(0, .18, 0, y); g.addColorStop(0, 'rgba(150,200,225,.34)'); g.addColorStop(.5, 'rgba(150,190,205,.08)'); g.addColorStop(1, 'rgba(20,30,36,.16)'); c.fillStyle = g; c.fillRect(x, 0, w, H);
      c.fillStyle = 'rgba(225,242,250,.13)'; for (const [a, b] of [[.12, .5], [.66, .16]]) { c.beginPath(); c.moveTo(x + w * a + .9, 0); c.lineTo(x + w * a + .9 + b, 0); c.lineTo(x + w * a + b - .3, H); c.lineTo(x + w * a - .3, H); c.fill(); }
      c.restore(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .05; c.strokeRect(x, .18, w, y - .18);
    };
    for (const x of [.25, 6.75]) { pane(x, 4, 2.42, () => goods(c, x + .1, 3.8)); c.fillStyle = bg; c.fillRect(x + 1.97, .18, .06, 2.24); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - .05, 2.42, 4.1, .05); }
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(4.6, .1, 1.8, H); c.fillStyle = bg; c.fillRect(4.8, .2, 1.4, H); pane(4.95, 1.1, 2.3, () => {}); c.fillStyle = '#e9d9a8'; c.fillRect(5.88, 1.35, .05, .42); c.fillStyle = '#f7f1e2'; c.fillRect(5.2, 1.05, .6, .24); c.fillStyle = '#b8322a'; c.font = '800 .19px Saira, sans-serif'; c.fillText('OPEN', 5.5, 1.18);
    c.restore();
  }));
  // a window box and a sign box: the first takes the lower part of its picture, the second the strip above it
  const a = unit.clone().scale(.12, H, W), b = unit.clone().scale(.24, SIGN, W).translate(0, 3.42, 0), g = new T.BufferGeometry(), cut = H / (H + SIGN), uv = [];
  for (const [q, lo, hi] of [[a, 0, cut], [b, cut, 1]]) { const u = q.attributes.uv, n = q.attributes.normal; for (let i = 0; i < u.count; i++) { const face = Math.abs(n.getX(i)) > .5; uv.push(face ? u.getX(i) : .004, face ? lo + u.getY(i) * (hi - lo) : lo + .03); } }
  for (const k of ['position', 'normal']) g.setAttribute(k, new T.BufferAttribute(new Float32Array([...a.attributes[k].array, ...b.attributes[k].array]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + 24)]);
  g.setAttribute('pick', new T.InstancedBufferAttribute(new Float32Array(list.map(o => o.n)), 1));
  const m = new T.MeshStandardMaterial({ map: tex, roughness: .35, metalness: .05 }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float pick;\n' + s.vertexShader.replace('#include <uv_vertex>', 'vUv = (uv + vec2(mod(pick, 2.), 3. - floor(pick / 2.))) / vec2(2., 4.);'); surfaced(m, s); };
  many(g, m, list, false);
}
// Palm tops: arched fronds with separate leaflets, young ones pointing up and old ones hanging down
function palmTops(tops) {
  const t = canvasTex(256, 512, (c, w, h) => {
    c.lineCap = 'round'; for (let i = 0; i < 34; i++) for (const d of [-1, 1]) { const k = i / 33, y = h * (.93 - k * .86), len = w * .47 * Math.min(1, .35 + k * 3) * Math.sqrt(1 - k * k * .9) * (.8 + R() * .2), lift = 50 + k * 34 + R() * 10, b = 4.8 - k * 1.8, l = 25 + R() * 13; c.fillStyle = `hsl(${88 + R() * 22},${42 + R() * 14}%,${l}%)`; c.beginPath(); c.moveTo(w / 2, y + b); c.quadraticCurveTo(w / 2 + d * len * .6, y - lift * .35 + b, w / 2 + d * len, y - lift); c.quadraticCurveTo(w / 2 + d * len * .5, y - lift * .5 - b, w / 2, y - b); c.fill(); }
    c.strokeStyle = '#a8b060'; c.lineWidth = 7; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, h * .5); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, h * .5); c.lineTo(w / 2, h * .06); c.stroke();
  });
  const g = new T.PlaneGeometry(1.5, 3.7, 2, 7); g.rotateX(-Math.PI / 2); g.translate(0, 0, -1.85); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = -a.getZ(i) / 3.7; a.setY(i, z * .8 - z * z * 2.3 - Math.abs(a.getX(i)) * (.35 + z * .35)); } g.computeVertexNormals();
  const leaf = [], hub = []; for (const o of tops) { hub.push({ ...o, y: o.y - .45 }); for (const [n, lo, hi, k, cs] of [[5, .75, 1.1, .8, ['#ffffff', '#eaffd0']], [7, .25, .6, 1, ['#ffffff', '#e4f2d0']], [6, -.45, -.1, .92, ['#dfe6b4', '#cfd8a8', '#e8c88a']]]) { const turn = R() * 6.3; for (let i = 0; i < n; i++) leaf.push({ ...o, r: turn + (i + R() * .5) * 6.283 / n, rx: lo + R() * (hi - lo), k: k * (.9 + R() * .2), c: cs[R() * cs.length | 0] }); } }
  many(g, new T.MeshStandardMaterial({ map: t, alphaTest: .35, side: T.DoubleSide, roughness: .75 }), leaf);
  many(merge([new T.CylinderGeometry(.2, .13, .6, 8).translate(0, .3, 0), ...[0, 1, 2, 3].map(i => new T.SphereGeometry(.13, 7, 5).translate(Math.cos(i * 1.7) * .22, .3 + i % 2 * .1, Math.sin(i * 1.7) * .22))]), std('#7a6a3a', .9), hub);
}
const lampPool = () => new T.MeshBasicMaterial({ map: canvasTex(128, 128, (c, w) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,190,110,.55)'); r.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = r; c.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
function lamps(s0, s1, gap, lat, tall = 7.5, both = true) {
  const a = [], h = [], pool = []; for (let s = s0; s < s1; s += gap) for (const d of both ? [-1, 1] : [1]) { a.push({ s, x: d * lat, w: .16, d: .16, t: tall }); a.push({ s, x: d * (lat - 1.1), y: tall, w: 2.4, d: .14, t: .12 }); h.push({ s, x: d * (lat - 2.1), y: tall - .12, w: .7, d: .3, t: .1 }); pool.push({ s, x: d * (lat - 2.6), y: .05, rx: -Math.PI / 2 - Math.atan(path.slope) }); }
  many(unit, std('#2c3236', .6, .5), a); many(unit, glow('#ffc987', 5), h, false); many(new T.PlaneGeometry(17, 17), lampPool(), pool, false);
}
function rail(lat, s0, s1, mat) { for (const d of [-1, 1]) { ribbon([[d * lat, .45], [d * lat + .01, .82]], s0, s1, mat, { ds: 4 }); const posts = []; for (let s = s0; s < s1; s += 4) posts.push({ s, x: d * (lat + .08), w: .12, d: .12, t: .8 }); many(unit, mat, posts, false); } }
function banner(text, w, bg, fg) { return new T.Mesh(new T.PlaneGeometry(w, w / 6), new T.MeshStandardMaterial({ map: canvasTex(1200, 200, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.font = 'italic 800 150px "Saira Extra Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 8); }), side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: .0, roughness: .7 })); }
function gantry(s, half, text, bg = '#f4f1e8', fg = '#17191a') { const g = new T.Group(); for (const x of [-half, half]) mesh(box(.4, 7, .4), std('#2c3236', .5, .6), x, 3.5, 0, g); mesh(box(half * 2 + .4, .4, .5), std('#2c3236', .5, .6), 0, 7, 0, g); const b = banner(text, Math.min(half * 1.7, 14), bg, fg); b.position.set(0, 5.6, .3); b.material.emissiveMap = b.material.map; b.material.emissiveIntensity = .5; g.add(b); put(g, s, 0); }
function checker(s, half) { const t = canvasTex(512, 64, (c, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { c.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; c.fillRect(x * 32, y * 32, 32, 32); } }); const m = new T.Mesh(new T.PlaneGeometry(half * 2, 2), new T.MeshStandardMaterial({ map: t, roughness: .8 })); const h = new T.Group(); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; h.add(m); put(h, s, 0, .04); }
// A lump of ice or rock: a ball pushed about by noise, flat at the bottom. Colour runs from `low` to `top`.
function crag(n, tall, low, top, rough = .34, fine = 1) {
  const g = new T.IcosahedronGeometry(1, fine), a = g.attributes.position, col = new Float32Array(a.count * 3), lo = new T.Color(low), hi = new T.Color(top), v = new T.Vector3(), seen = {};
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i); const key = v.toArray().map(x => x.toFixed(3)).join(), k = seen[key] ??= 1 - rough + R() * rough * 1.6 + rough * .5 * Math.sin(v.x * 4 + n * 2) * Math.cos(v.z * 5 + n);
    const up = Math.max(0, v.y); a.setXYZ(i, v.x * k * (1 - up * .45), v.y < 0 ? v.y * .12 : up * k * tall, v.z * k * (1 - up * .45));
  }
  g.computeVertexNormals(); const nor = g.attributes.normal; // three corners share one normal here, so each face gets one colour
  for (let i = 0; i < a.count; i++) { const t = ease(.2, .62, nor.getY(i)); C3.copy(lo).lerp(hi, t); col.set([C3.r, C3.g, C3.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); return g;
}
const tuft = () => merge([0, 1, 2, 3, 4, 5].map(i => new T.ConeGeometry(.05, .5 + (i % 3) * .16, 3).translate(0, .26, 0).rotateX(.18 + (i % 3) * .16).rotateY(i * 1.05)));
const ragged = o => made(o ? 'snow' : 'stone', new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, ...o }));

const WORLDS = [
  // 0. Harbour drag strip, night
  { mist: [.0022, 9, 0], len: 402, half: 7, sky: [[-1, '#0a1518'], [0, '#3d2c26'], [.08, '#1c2a31'], [.35, '#0a141b'], [1, '#04090d']], fog: ['#2a2624', 60, 620], sun: [-.4, .7, .3], sunC: '#9fc3dc', sunI: 1.5, hemi: ['#8fb0c2', '#6a4c38', 1.7], night: 1, exp: 1.35, build() {
    ribbon([[-90, -.05], [90, -.05]], -200, 1000, new T.MeshStandardMaterial({ map: noiseTex('#41464a', '#262b2e', 5000, 9), roughness: .9 }), { v: 18 });
    mirrorRibbon([[-7.5, 0], [7.5, 0]], -200, 1000, wetGround(made('road', new T.MeshStandardMaterial({ map: asphalt(2, { width: 15, base: '#33373a' }), roughness: .5, metalness: .1 })), .95, .46));
    const town = []; for (let s = -150; s < 1000; s += 24) for (const d of [-1, 1]) town.push({ s, x: d * (95 + R() * 150), w: 16 + R() * 18, d: 16 + R() * 14, t: 22 + R() * R() * 95 }); many(unit, facade(.34, '#161d23', ['#0e1418', '#1c262d']), town, false);
    const cs = ['#b5402c', '#2d6c78', '#d0a33a', '#7c868a', '#3f6b50', '#8b4a2a'], cont = []; for (let s = -80; s < 760; s += 13) for (const d of [-1, 1]) { const n = 1 + (R() * 4 | 0); for (let k = 0; k < n; k++) cont.push({ s: s + R() * 1.4, x: d * (22 + R() * 2), y: k * 2.6, w: 2.6, t: 2.55, d: 12, c: cs[R() * 6 | 0] }); }
    many(unit, new T.MeshStandardMaterial({ map: canvasTex(256, 64, (c, w, h) => { for (let x = 0; x < w; x += 8) { c.fillStyle = x % 16 ? '#e2e2e2' : '#a9a9a9'; c.fillRect(x, 0, 8, h); } }), roughness: .6, metalness: .3, userData: { k: 'metal' } }), cont);
    lamps(-40, 760, 32, 12); const crowd = []; for (let i = 0; i < 330; i++) { const s = R() < .6 ? -8 + R() * 60 : 350 + R() * 95, d = R() < .5 ? -1 : 1; crowd.push({ s, x: d * (9.2 + R() * 4.5) }); }
    for (let i = 0; i < 170; i++) crowd.push({ s: 52 + R() * 298, x: (R() < .5 ? -1 : 1) * (9.2 + R() * 3) });
    // Close to the road, so the speed shows: striped barriers and arches of light
    const wall = [], posts = [], tubes = []; for (let s = -36; s < 520; s += 4) for (const d of [-1, 1]) wall.push({ s, x: d * 8.3, w: .4, t: .75, d: 3.9, c: (s / 4) % 2 ? '#e8e4da' : '#c8321f' });
    for (let s = 50; s < 380; s += 36) { for (const d of [-1, 1]) { posts.push({ s, x: d * 8.7, w: .22, d: .22, t: 6.4 }); tubes.push({ s: s - .14, x: d * 8.55, y: .8, w: .1, d: .1, t: 5.5 }); } posts.push({ s, x: 0, y: 6.3, w: 17.6, d: .22, t: .22 }); tubes.push({ s: s - .14, x: 0, y: 6.2, w: 17, d: .1, t: .1 }); }
    many(unit, std('#ffffff', .7), wall); many(unit, std('#2c3236', .6, .5), posts); many(unit, glow('#7fd4ff', 4), tubes, false);
    people(crowd);
    for (const [s, x, k, c] of [[14, -11, 'coupe', '#4a9a5c'], [22, 11, 'muscle', '#30465f'], [33, -11.5, 'sedan', '#c7c2b4'], [44, 11.5, 'coupe', '#8a2f6a'], [372, -11, 'muscle', '#d07a28'], [386, 11, 'coupe', '#dcdcd6']]) put(car(k, c, { wing: R() < .5 }), s, x, 0, 1.3 * Math.sign(x) + R() * .4);
    const crane = new T.Group(), y = std('#c9542c', .6, .3); for (const x of [-14, 14]) for (const z of [-8, 8]) mesh(box(1.4, 42, 1.4), y, x, 21, z, crane); mesh(box(80, 2.4, 3), y, 14, 43, 0, crane); mesh(box(30, 1.6, 17), y, 0, 38, 0, crane); for (const s of [180, 430, 700]) put(crane.clone(), s, s === 430 ? -62 : 62, 0, s === 430 ? Math.PI : 0);
    checker(0, 7.4); checker(402, 7.4); gantry(402, 8.6, 'FINISH, CALMLY'); this.tree = new T.Group(); mesh(box(.5, 3.4, .3), std('#17191a', .6), 0, 1.7, 0, this.tree); this.bulbs = [2.9, 2.2, 1.5, .8].map((h, i) => mesh(new T.SphereGeometry(.2, 16, 12), glow(i === 3 ? '#39ff6a' : '#ffb01f', 0.05).clone(), 0, h, .16, this.tree)); put(this.tree, 7, 0);
  } },
  // 1. Desert highway, sunset
  { mist: [.0007, 18, 0], len: 6000, half: 8, sky: [[-1, '#7a4a33'], [0, '#ffb07a'], [.06, '#f48f63'], [.22, '#b56a75'], [.55, '#4f5784'], [1, '#26345c']], fog: ['#e59a6e', 90, 900], sun: [-.55, .26, -.8], sunC: '#ffcf97', sunI: 3, hemi: ['#a7a0c0', '#8a5a3c', .85], sunSize: 420, build() {
    const sand = new T.MeshStandardMaterial({ map: canvasTex(1024, 1024, (c, w, h) => {
      c.fillStyle = '#b87c50'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h, r = 60 + R() * 150, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, R() < .5 ? 'rgba(222,160,108,.3)' : 'rgba(126,74,46,.26)'); g.addColorStop(1, 'rgba(160,100,60,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let y = 0; y < h; y += 16) for (const [o, s] of [[0, 'rgba(110,62,38,.3)'], [5, 'rgba(255,205,150,.22)']]) { c.strokeStyle = s; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + o + Math.sin(x / w * 12.566 + Math.sin(y / h * 6.283) * 2) * 9 + Math.sin(x / w * 37.7) * 3); c.stroke(); }
      for (let i = 0; i < 2600; i++) { c.fillStyle = R() < .5 ? 'rgba(90,50,30,.35)' : 'rgba(255,220,175,.3)'; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); }
    }, true), roughness: 1 }); raised(sand, .25); sand.map.repeat.set(12, 1);
    ribbon([[-180, 6], [-70, 1.2], [-24, -.2], [-9, -.06], [9, -.06], [24, -.2], [70, 1.2], [180, 6]], -200, 6500, sand, { ds: 10, v: 30, wob: (j, s) => (j < 3 || j > 4) ? Math.sin(s * .013 + j) * (Math.abs(j - 3.5) - 1) * 1.1 : 0 });
    ribbon([[-8.4, 0], [8.4, 0]], -200, 6500, made('road', new T.MeshStandardMaterial({ map: asphalt(4, { width: 16.8, base: '#4a4644' }), roughness: .75 })));
    rail(8.9, -100, 6400, std('#a7a39a', .45, .7)); const bush = [], cac = [], arm = [], rock = [], pole = [];
    for (let s = -60; s < 6400; s += 9) { const d = R() < .5 ? -1 : 1; bush.push({ s, x: d * (13 + R() * 60), y: -.2, k: .5 + R() * 1.1, r: R() * 6, t: .7, c: ['#6b6a3a', '#8a7c45', '#565b36'][R() * 3 | 0] }); if (R() < .28) { const x = d * (15 + R() * 45), k = .8 + R() * .7; cac.push({ s, x, k }); arm.push({ s, x: x + .75 * k, y: 1.7 * k, k: k * .5 }, { s, x: x - .7 * k, y: 1.2 * k, k: k * .45 }); } if (R() < .2) rock.push({ s, x: d * (24 + R() * 90), y: -.5, k: 1 + R() * 4, r: R() * 6 }); }
    many(new T.IcosahedronGeometry(1, 0), std('#ffffff', 1), bush); many(new T.CapsuleGeometry(.32, 3.4, 6, 12).translate(0, 1.9, 0), std('#5c6e3c', .9), cac); many(new T.CapsuleGeometry(.4, 2.2, 6, 10).translate(0, 1.2, 0), std('#5c6e3c', .9), arm); many(new T.DodecahedronGeometry(1, 0), std('#8f5a3b', 1), rock);
    for (let s = 0; s < 6400; s += 60) { pole.push({ s, x: 14, w: .24, d: .24, t: 9 }, { s, x: 14, y: 8.2, w: 2.6, d: .16, t: .16 }); } many(unit, std('#4d3525', 1), pole);
    const mesa = []; for (let s = 100; s < 6600; s += 190) for (const d of [-1, 1]) if (R() < .75) { const x = d * (190 + R() * 140), w = 50 + R() * 90, t = 26 + R() * 46; mesa.push({ s, x, w, d: 60 + R() * 60, t, r: R(), y: -2 }, { s, x, w: w * 1.35, d: 105, t: t * .4, r: R(), y: -2 }); } many(new T.CylinderGeometry(.46, .54, 1, 9).translate(0, .5, 0), new T.MeshStandardMaterial({ map: canvasTex(64, 256, (c, w, h) => { for (let y = 0; y < h; y += 8) { c.fillStyle = ['#a5583a', '#b9694a', '#8e4a33', '#c27a55'][R() * 4 | 0]; c.fillRect(0, y, w, 8 + R() * 8); } }), roughness: 1, flatShading: true }), mesa, false);
    // Close to the road, where the speed shows: stones, dry grass and boulders
    const peb = [], dry = [], big = []; for (let s = -60; s < 6400; s += 3.2) { const d = R() < .5 ? -1 : 1; peb.push({ s, x: d * (9.8 + R() * R() * 26), y: -.12, k: .1 + R() * .3, r: R() * 6, c: ['#8f5a3b', '#a9714c', '#6f4630'][R() * 3 | 0] }); if (R() < .6) dry.push({ s: s + R() * 3, x: d * (10.4 + R() * R() * 34), y: -.15, k: 1 + R() * 1.1, r: R() * 6, c: ['#c9a25c', '#a98645', '#8f8a4a'][R() * 3 | 0] }); if (R() < .05) big.push({ s, x: d * (15 + R() * 30), y: -.5, k: 1 + R() * 2.2, r: R() * 6 }); }
    strewn(new T.DodecahedronGeometry(1, 0), std('#ffffff', 1), peb); strewn(tuft(), std('#ffffff', 1), dry); many(crag(1, 1.1, '#7d4a31', '#c58457'), ragged(), big);
    for (const [s, t] of [[420, 'NEXT TOASTER 900 KM'], [1500, 'DRIVE SENSIBLY'], [2900, 'YOU ARE STILL SPEEDING']]) gantry(s, 10, t, '#1d5c63', '#f4f1e8');
  } },
  // 2. Mountain pass, blue moonlight
  { mist: [.0014, 40, -60], len: 2600, half: 6.2, slope: .05, sky: [[-1, '#0b1a26'], [0, '#4a7286'], [.1, '#2b5068'], [.4, '#112a3f'], [1, '#071422']], fog: ['#37596b', 30, 330], sun: [.5, .62, -.3], sunC: '#bfe0f2', sunI: 1.5, hemi: ['#6f9fb8', '#20312c', .85], night: 1, sunSize: 200, build() {
    const rock = raised(new T.MeshStandardMaterial({ map: rockTex(), roughness: 1, flatShading: !surfaceT, vertexColors: true }), .5), wob = (j, s) => Math.sin(s * .21 + j * 2.1) * 1.1 + Math.sin(s * .07 + j) * 1.6;
    const above = cliff([[-36, 34], [-25, 25], [-16, 13], [-11, 4.2], [-8, .1], [-6.6, -.04]], rock, (j, s) => j < 4 ? wob(j, s) * (4 - j) * .55 : 0, g => Math.min(1, Math.max(0, 4 - g) * 1.4));
    const below = cliff([[6.6, -.04], [8.6, -.3], [13, -6], [22, -19], [36, -40]], rock, (j, s) => j > 1 ? wob(j, s) * (j - 1) * .5 : 0, g => Math.min(1, Math.max(0, g - 1) * 1.4));
    ribbon([[-6.8, 0], [6.8, 0]], -200, 3100, made('road', new T.MeshStandardMaterial({ map: asphalt(2, { width: 13.6, two: 1, base: '#33383b' }), roughness: .5, metalness: .1 })), { ds: 2 });
    rail(6.5, -100, 2900, std('#c9d2d5', .4, .7)); const refl = [], tree = [], tip = [], arrow = [];
    for (let s = -80; s < 3000; s += 8) refl.push({ s, x: 6.42, y: .62, w: .05, d: .2, t: .12 }, { s, x: -6.42, y: .62, w: .05, d: .2, t: .12 }); many(unit, glow('#ff5a3c', 2), refl, false);
    for (let s = -90; s < 3050; s += 3.4) { const l = R() < .5, x = l ? -(15 + R() * 19) : 11 + R() * 20, k = 1 + R() * .9, y = (l ? above : below)(s, x + k * .8) - .5 * k - .6; tree.push({ s, x, y, k, w: .74, d: .74 }); tip.push({ s, x, y: y + 1.9 * k, k: k * .95, w: .74, d: .74 }); }
    many(new T.ConeGeometry(1.7, 5.4, 8).translate(0, 3.2, 0), std('#1f3d36', 1), tree); many(new T.ConeGeometry(1.25, 4.4, 8).translate(0, 3.6, 0), std('#2a4d43', 1), tip);
    for (let i = 0; i < 20; i++) { const k = core.curve(2, i * 130 + 65); if (Math.abs(k) > .01) for (let u = 20; u < 115; u += 12) arrow.push({ s: i * 130 + u, x: k > 0 ? -7.2 : 7.2, y: .9, sgn: Math.sign(k) }); }
    const ag = new T.PlaneGeometry(1.5, 1.1); for (const sg of [-1, 1]) { const t = canvasTex(150, 110, (c, w, h) => { c.fillStyle = '#e8331f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 22; c.beginPath(); const a = sg > 0 ? 50 : 100, b = sg > 0 ? 100 : 50; c.moveTo(a, 12); c.lineTo(b, 55); c.lineTo(a, 98); c.stroke(); }); many(ag, new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .75, side: T.DoubleSide }), arrow.filter(a => a.sgn === sg), false); }
    const fall = [], grass = [], snow = []; for (let s = -90; s < 3050; s += 3) { if (R() < .55) fall.push({ s, x: -(7.7 + R() * 1.6), y: -.1, k: .18 + R() * R() * .8, r: R() * 6 }); if (R() < .5) grass.push({ s, x: -(7.3 + R() * 2.4), y: 0, k: .9 + R() * .8, r: R() * 6, c: ['#4f6b58', '#5f7a5e', '#3f5a50'][R() * 3 | 0] }); if (R() < .5) grass.push({ s, x: 7.2 + R() * 1.4, y: -.12, k: .9 + R() * .8, r: R() * 6, c: '#4f6b58' }); if (R() < .16) snow.push({ s, x: -(8.6 + R() * 1.2), y: .1, w: 1 + R() * 1.4, d: 1.6 + R() * 3, t: .3 + R() * .5, rz: -.4 }); }
    strewn(crag(2, 1, '#34454c', '#7f959c'), ragged(), fall); strewn(tuft(), std('#ffffff', 1), grass); strewn(new T.SphereGeometry(1, 10, 6), std('#c5dbe6', .8), snow);
    lamps(30, 2700, 65, 7.6, 7, false); gantry(2600, 8, 'BOTTOM OF HILL'); checker(2600, 6.6);
  } },
  // 3. Seaside city, noon
  { mist: [.0006, 25, 0], len: 2400, half: 10, sky: [[-1, '#8fb9c4'], [0, '#e6f3ee'], [.12, '#a8dcea'], [.5, '#4aa5d4'], [1, '#2476b5']], fog: ['#d3ebec', 140, 900], sun: [-.45, .8, -.25], sunC: '#fff1d2', sunI: 2.6, hemi: ['#bfe3f2', '#b59a78', 1], sunSize: 260, build() {
    ribbon([[-90, 0], [90, 0]], -200, 3000, new T.MeshStandardMaterial({ map: noiseTex('#cdbb9c', '#ad9875', 3000, 8), roughness: 1 }), { v: 20 }).position.y = -.06;
    ribbon([[-10.5, 0], [10.5, 0]], -200, 3000, made('road', new T.MeshStandardMaterial({ map: asphalt(4, { width: 21, two: 1, base: '#55585a' }), roughness: .8 })));
    const paving = raised(new T.MeshStandardMaterial({ map: pavingTex(), roughness: .85 }), .03), kerb = new T.MeshStandardMaterial({ map: canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#8f8a80'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .16})`; c.fillRect(R() * w, R() * h, 2, 2); } c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(w * .6, 0, w * .4, h); c.fillStyle = '#4a4640'; c.fillRect(0, 0, w, 5); c.fillRect(0, 0, 4, h); }, true), roughness: .9 });
    ribbon([[-17.2, .22, 0], [-10.8, .22, 1]], -200, 3000, paving, { v: 6.4 }); ribbon([[10.8, .22, 0], [17.2, .22, 1]], -200, 3000, paving, { v: 6.4 });
    ribbon([[-10.8, .22, 0], [-10.5, .22, .6], [-10.44, 0, 1]], -200, 3000, kerb, { v: 1.2 }); ribbon([[10.44, 0, 1], [10.5, .22, .6], [10.8, .22, 0]], -200, 3000, kerb, { v: 1.2 });
    const f = [facade(0, '#ffffff', ['#3e6b7c', '#558797', '#2c4f60', '#e9efe9']), facade(0, '#f2f2f2', ['#4b3c34', '#6d5a4e', '#8fb0b6'])], cs = ['#f2b8a0', '#f4dca2', '#a9d6cf', '#e98f76', '#fbf4e4', '#c9d9a8', '#8fc1d6', '#e7c7b2'], b = [[], []], aw = [], tr = [], tops = [], shop = []; let kind = 0;
    for (let s = -120; s < 2900; s += 16) for (const d of [-1, 1]) { const t = 12 + R() * 26; b[R() * 2 | 0].push({ s, x: d * 25, w: 15.6, d: 15.6, t, c: cs[R() * 8 | 0] }); if (R() < .6) b[R() * 2 | 0].push({ s, x: d * 46, w: 22, d: 16, t: t + 12 + R() * 30, c: cs[R() * 8 | 0] }); aw.push({ s, x: d * 16.6, y: 3.3, w: 2.4, d: 11, t: .16, rz: d * -.22, c: ['#d9432c', '#f4f1e8', '#1f7a86', '#e2a72e'][R() * 4 | 0] }); shop.push({ s, x: d * 17.15, y: .22, n: kind = (kind + 1 + (R() * 3 | 0)) % 8 }); }
    for (let s = -100; s < 2850; s += 22) for (const d of [-1, 1]) { const h = 7 + R() * 3, rz = (R() - .5) * .1; tr.push({ s, x: d * 12.6, t: h, rz }); tops.push({ s, x: d * 12.6 - Math.sin(rz) * h, y: Math.cos(rz) * h }); }
    b.forEach((l, i) => many(unit, f[i], l)); many(unit, std('#ffffff', .8), aw); shopFronts(shop);
    const walk = [], zebra = [], post_ = [], head_ = [], bench = []; for (let s = -60; s < 2800; s += 13) for (const d of [-1, 1]) if (R() < .8) walk.push({ s: s + R() * 9, x: d * (13.6 + R() * 2), y: .22, r: (R() < .5 ? 0 : Math.PI) + (R() - .5) * .16 }); people(walk, false);
    for (let s = 60; s < 2390; s += 180) for (let x = -9; x < 10; x += 1.5) zebra.push({ s, x, y: .012, w: .75, d: 3.4, t: .004 }); many(unit, std('#efece2', .8), zebra, false);
    for (let s = -90; s < 2800; s += 44) for (const d of [-1, 1]) { post_.push({ s, x: d * 11.4, y: .2, w: .14, d: .14, t: 7 }, { s, x: d * 10.5, y: 7.1, w: 1.9, d: .1, t: .1 }); head_.push({ s, x: d * 9.8, y: 6.98, w: .7, d: .26, t: .1 }); bench.push({ s: s + 9, x: d * 15.6, y: .62, w: .5, d: 1.8, t: .08, c: '#8a5a36' }, { s: s + 9, x: d * 15.85, y: .7, w: .07, d: 1.8, t: .5, c: '#8a5a36' }, { s: s + 9, x: d * 15.6, y: .22, w: .4, d: .1, t: .4, c: '#2c3236' }); } many(unit, std('#33454d', .5, .5), post_); many(unit, std('#f4f1e8', .4), head_, false); many(unit, std('#ffffff', .8), bench); many(new T.CylinderGeometry(.14, .26, 1, 8).translate(0, .5, 0), std('#9b7a55', 1), tr);
    palmTops(tops);
    gantry(2400, 11.5, 'TOLL BRIDGE. EXACT CHANGE.'); checker(2400, 10.4);
  } },
  // 4. Runway, night
  { mist: [.0014, 7, 0], len: 6000, half: 24, sky: [[-1, '#0a1220'], [0, '#6a4b49'], [.05, '#3b3f55'], [.3, '#14233a'], [1, '#070f1d']], fog: ['#33364a', 120, 1100], sun: [.4, .6, .5], sunC: '#b9cdf0', sunI: 1.9, hemi: ['#8aa2cc', '#3a3a3c', 1.4], night: 1, exp: 1.25, build() {
    ribbon([[-200, -.1], [200, -.1]], -200, 6600, new T.MeshStandardMaterial({ map: canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#2a3a2c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(70,98,66,.4)'; c.fillRect(0, 0, w / 2, h); for (let i = 0; i < 9000; i++) { c.fillStyle = R() < .5 ? 'rgba(16,26,18,.4)' : 'rgba(104,132,88,.3)'; c.fillRect(R() * w, R() * h, 1.5, 3 + R() * 7); } }, true), roughness: 1 }), { v: 17, ds: 20 });
    const t = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#34373b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .12})`; c.fillRect(R() * w, R() * h, 1, 1.6); } c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; for (let y = 0; y < h; y += 170) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(w * .36, 0, w * .1, h); c.fillRect(w * .54, 0, w * .1, h); c.fillStyle = '#e6e3d8'; c.fillRect(w / 2 - 9, 0, 18, h * .55); c.fillRect(26, 0, 14, h); c.fillRect(w - 40, 0, 14, h); }, true);
    mirrorRibbon([[-24.5, 0], [24.5, 0]], -200, 6600, wetGround(new T.MeshStandardMaterial({ map: t, roughness: .5, metalness: .1, userData: { k: 'road' } }), .8, .4), { v: 50 });
    const e = [], c = [], g = []; for (let s = -100; s < 6500; s += 15) { for (const d of [-1, 1]) e.push({ s, x: d * 24.3, y: .25 }); c.push({ s, x: 0, y: .06, k: .7 }); if (s % 45 < 15) for (const d of [-1, 1]) g.push({ s, x: d * 33, y: .4 }); } const sp = new T.SphereGeometry(.22, 10, 8); many(sp, glow('#ffe3b0', 6), e, false); many(sp, glow('#ffffff', 5), c, false); many(sp, glow('#2f7bff', 7), g, false);
    const lawn = []; for (let s = -100; s < 6500; s += 2.6) lawn.push({ s, x: (R() < .5 ? -1 : 1) * (25.4 + R() * R() * 26), y: -.1, k: .9 + R() * .9, r: R() * 6, c: ['#4d6a48', '#5d7a50', '#3d553d'][R() * 3 | 0] }); strewn(tuft(), std('#ffffff', 1), lawn);
    const hang = []; for (let s = 0; s < 6500; s += 150) { const d = R() < .5 ? -1 : 1; hang.push({ s, x: d * (75 + R() * 20), w: 40, d: 46, t: 1 }); } many(new T.CylinderGeometry(.5, .5, 1, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 28, 1), std('#59666e', .5, .5), hang, false);
    const door = [], lampH = [], tw = [], cab = [], cap = [], beacon = []; for (const o of hang) { const d = Math.sign(o.x); door.push({ s: o.s, x: o.x - d * 20.2, y: 0, w: .5, d: 26, t: 7.5 }); lampH.push({ s: o.s - 12, x: o.x - d * 21, y: 9.5, w: .5, d: 1.6, t: .3 }, { s: o.s + 12, x: o.x - d * 21, y: 9.5, w: .5, d: 1.6, t: .3 }); } many(unit, glow('#ffb765', .55), door, false); many(unit, glow('#ffe3b0', 5), lampH, false);
    for (let s = 260; s < 6500; s += 900) { const x = s % 1800 < 900 ? 58 : -58; tw.push({ s, x, w: 4, d: 4, t: 21 }); cab.push({ s, x, y: 21, w: 7.5, d: 7.5, t: 3 }); cap.push({ s, x, y: 24, w: 8.4, d: 8.4, t: .5 }, { s, x, y: 20.6, w: 8.4, d: 8.4, t: .4 }); beacon.push({ s, x, y: 26, w: .5, d: .5, t: .5 }); } many(unit, std('#b9c0c4', .8), tw); many(unit, glow('#8fd8ff', 1.3), cab, false); many(unit, std('#39444a', .6), cap); many(unit, glow('#ff2216', 7), beacon, false);
    const sign = ['STILL GOING', '11 KM LEFT', 'WHO BUILT THIS', 'IT DOES END']; for (let i = 0; i < 4; i++) { const b = banner(sign[i], 16, '#111416', '#ffd84a'); b.material.emissiveMap = b.material.map; b.material.emissiveIntensity = .9; const h = new T.Group(); b.position.y = 2.4; h.add(b); put(h, 500 + i * 900, i % 2 ? 36 : -36, 0, i % 2 ? -.4 : .4); }
  } },
  // 5. Three towers, golden hour
  { mist: [.0012, 50, -150], len: 640, half: 9, sky: [[-1, '#d98f63'], [-.12, '#f0b483'], [0, '#ffd3a0'], [.1, '#f6b48a'], [.4, '#8aa6c4'], [1, '#3f6ea3']], fog: ['#efb88c', 140, 1100], sun: [.72, .3, -.6], sunC: '#ffdcaa', sunI: 3, hemi: ['#d7dcec', '#c08d63', 1], sunSize: 380, build() {
    const FR = [-60, 215, 447], TO = [170, 385, 640], FL = [0, -14, -32], CH = [7, 18, 20], marble = new T.MeshStandardMaterial({ map: canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#e9e0d0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { c.fillStyle = '#c9b79a'; c.fillRect(i * 256, j * 256, 256, 256); } c.strokeStyle = 'rgba(120,95,70,.25)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(R() * w, R() * h); c.bezierCurveTo(R() * w, R() * h, R() * w, R() * h, R() * w, R() * h); c.stroke(); } }, true), roughness: .22, metalness: .05 });
    marble.map.repeat.set(3, 1); const wall = facade(.35, '#7d8f9c', ['#27475a', '#3a6277', '#55839a']); for (const t of [wall.map, wall.emissiveMap]) t.wrapS = t.wrapT = T.RepeatWrapping;
    const tower = (h, L) => { const g = new T.BoxGeometry(20, h, L), a = g.attributes.uv; for (let i = 0; i < 24; i++) a.setXY(i, a.getX(i) * Math.round((i < 8 ? L : 20) / 3.2) / 8, a.getY(i) * h / FLOOR); return g; };
    const glass = std('#a9d2de', .05, .1, { transparent: true, opacity: .16 }), gold = std('#c3995a', .3, .85), trimL = [], ceil = [], rug = std('#8c2b22', .95);
    for (let n = 0; n < 3; n++) { const a = FR[n], b = TO[n], y = FL[n], L = b - a, m = (a + b) / 2, H = CH[n];
      ribbon([[-9.6, y], [9.6, y]], a, b, marble, { v: 6 }); ribbon([[-1.6, y + .02], [1.6, y + .02]], a + 8, b - 8, rug); const o = new T.Group(); mesh(tower(190, L), wall, 0, -95.2, 0, o); mesh(box(20, .7, L), std('#efe6d6', .8), 0, H + .05, 0, o); mesh(tower(n ? 26 : 60, L), wall, 0, H + (n ? 13.4 : 30.4), 0, o);
      for (const d of [-1, 1]) { const g = mesh(box(.08, H - .3, L), glass, d * 9.5, H / 2 - .15, 0, o); g.castShadow = false; mesh(box(.3, .3, L), gold, d * 9.45, .15, 0, o); mesh(box(.3, .3, L), gold, d * 9.45, H - .45, 0, o); } put(o, m, 0, y);
      for (let s = a; s <= b; s += 6) for (const d of [-1, 1]) trimL.push({ s, x: d * 9.5, y, w: .2, d: .2, t: H - .3 }); for (let s = a + 6; s < b; s += 12) ceil.push({ s, x: -4, y: y + H - .4, w: 2.4, d: .5, t: .08 }, { s, x: 4, y: y + H - .4, w: 2.4, d: .5, t: .08 }); }
    const pot = [], bush = []; for (let n = 0; n < 3; n++) for (let s = Math.max(6, FR[n] + 9); s < TO[n] - 6; s += 12) for (const d of [-1, 1]) { pot.push({ s, x: d * 9.05, y: FL[n], w: .62, d: .62, t: .6 }); for (let i = 0; i < 7; i++) bush.push({ s, x: d * 9.05, y: FL[n] + .55, r: i * .9 + R(), rx: .35 + R() * .5, k: .85 + R() * .5, c: ['#3d7d3a', '#57914a', '#2f6a3c'][R() * 3 | 0] }); }
    many(unit, std('#2b3337', .4, .3), pot); const blade = std('#ffffff', .7).clone(); blade.side = T.DoubleSide; many(new T.ConeGeometry(.11, 1.3, 4).scale(1, 1, .3).translate(0, .6, 0), blade, bush, false);
    many(unit, gold, trimL); many(unit, glow('#ffe7c2', 3), ceil, false);
    const hz = new T.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f0c022'; c.fillRect(0, 0, w, h); c.fillStyle = '#17191a'; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 32, 0); c.lineTo(i * 64 + 288, 256); c.lineTo(i * 64 + 256, 256); c.fill(); } }, true), roughness: .6 }); hz.map.repeat.set(4, 1); ribbon([[-9.3, -31.96], [9.3, -31.96]], 632, 640, hz, { v: 4 }); ribbon([[-9.3, -31.97], [9.3, -31.97]], 595, 597, hz, { v: 4 }); const pk = banner('PARK HERE', 9, '#f0c022', '#17191a'), pg = new T.Group(); pk.position.y = 5.1; pg.add(pk); put(pg, 606, 0, -32);
    const far = [[], []], fac = [facade(.3, '#c9a78a', ['#4c6474', '#6b8492', '#9db0b6']), facade(.3, '#a8b4ba', ['#2f5165', '#456f85'])]; for (let i = 0; i < 620; i++) { const s = -150 + R() * 1300, d = R() < .5 ? -1 : 1, x = d * (34 + Math.pow(R(), 1.5) * 480), t = 50 + R() * R() * 190; far[i % 2].push({ s, x, y: -200, w: 18 + R() * 16, d: 18 + R() * 16, t, c: ['#ffe2c4', '#e9c5a5', '#d7dde0', '#c7a68c'][R() * 4 | 0] }); } const roof = roofTop(); far.forEach((l, i) => many(block, [storeys(fac[i]), roof], l, false));
    // Low walls, stair huts, cooling units and water tanks on the roofs near the road
    const lip = [], hut = [], unit_ = [], tank = [], legs = []; for (const o of far.flat()) { if (Math.abs(o.x) > 260) continue; const y = o.y + o.t, add = (l, x, z, w, d, t, up = 0, c) => l.push({ s: o.s + z, x: o.x + x, y: y + up, w, d, t, c });
      for (const k of [-1, 1]) { add(lip, k * (o.w / 2 - .25), 0, .5, o.d, 1.1, 0, o.c); add(lip, 0, k * (o.d / 2 - .25), o.w, .5, 1.1, 0, o.c); }
      const a = R() < .5 ? -1 : 1, b = R() < .5 ? -1 : 1; add(hut, a * o.w * .22, b * o.d * .2, 4.6, 3.8, 3.2, 0, o.c); for (let n = 1 + R() * 4 | 0; n--;) add(unit_, -a * o.w * (.1 + R() * .24), (R() - .5) * o.d * .7, 1.6 + R() * 1.4, 1.4 + R(), 1.1 + R() * .7);
      if (R() < .4) { const x = a * o.w * .2, z = -b * o.d * .25; add(tank, x, z, 3, 3, 3.2, 2); add(legs, x, z, 2, 2, 2); } }
    const plaster = std('#d8d2c8', .9); many(unit, plaster, lip, false); many(unit, plaster, hut, false); many(unit, std('#a4abad', .5, .5), unit_, false); many(new T.CylinderGeometry(.5, .5, 1, 14).translate(0, .5, 0), std('#7b5138', .85), tank, false); many(unit, std('#3b3d3f', .7, .4), legs, false);
    ribbon([[-700, -200], [700, -200]], -200, 1300, std('#b98b68', 1), { ds: 100 });
  } },
  // 6. Frozen sea, cold daylight
  { mist: [.0011, 14, 0], len: 2600, half: 17, sky: [[-1, '#8fb6c6'], [0, '#eef8fa'], [.1, '#c4e3ee'], [.45, '#78b3d2'], [1, '#3a7cab']], fog: ['#c3e0ea', 160, 950], sun: [-.6, .42, -.55], sunC: '#fff0dc', sunI: 1.75, hemi: ['#a9d6ea', '#6fa0b4', .62], sunSize: 300, exp: .74, build() {
    const ice = new T.MeshStandardMaterial({ map: canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#8fc3d6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 130, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, R() < .6 ? 'rgba(235,250,255,.42)' : 'rgba(50,120,150,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 26; i++) { let x = R() * w, y = R() * h; c.strokeStyle = R() < .5 ? 'rgba(255,255,255,.8)' : 'rgba(60,125,155,.5)'; c.lineWidth = 1 + R() * 3; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - .5) * 190; y += (R() - .5) * 190; c.lineTo(x, y); } c.stroke(); } }, true), roughness: .5, metalness: 0, envMapIntensity: .55, userData: { k: 'snow' } }); ice.map.repeat.set(6, 1);
    wetGround(ice, .22, .4); mirrorRibbon([[-120, 0], [120, 0]], -240, 2500, ice, { v: 40, ds: 20 }); mirrorRibbon([[-120, 0], [120, 0]], 2546, 3200, ice, { v: 40, ds: 20 });
    const birds = []; for (let s = 20; s < 2450; s += 30) { const d = R() < .5 ? -1 : 1, x = d * (19 + R() * 3); for (let i = 0, n = 1 + R() * 4 | 0; i < n; i++) birds.push({ s: s + R() * 4, x: x + R() * 3 * d, k: .8 + R() * .5, r: -d * Math.PI / 2 + (R() - .5) }); } penguins(birds); ribbon([[-400, -1.6], [400, -1.6]], -240, 3300, std('#0b3a4a', .08, .4), { ds: 60 });
    const lip = std('#8fc4d6', .4); for (const s of [2500, 2546]) { const m = mesh(box(240, 1.7, .4), lip, 0, 0, 0); put(m, s, 0, -.86); }
    const berg = [[], [], []], drift = [], sh = [], mark = []; for (let s = -100; s < 3100; s += 11) for (const d of [-1, 1]) { if (s > 2470 && s < 2575) continue; sh.push({ s, x: d * (18.6 + R() * 5), y: .1, k: .6 + R() * 1.7, r: R() * 6, rx: R() }); if (R() < .28) berg[R() * 3 | 0].push({ s, x: d * (48 + R() * 70), y: -.6, w: 6 + R() * 13, d: 7 + R() * 13, t: 5 + R() * 13, r: R() * 6 }); if (R() < .5) drift.push({ s: s + R() * 8, x: d * (18.8 + R() * R() * 40), y: -.12, w: 2 + R() * 4, d: 3 + R() * 6, t: .5 + R() * .7, r: R() - .5 }); if (s % 55 < 11) mark.push({ s, x: d * 17.4, w: .12, d: .12, t: 2.2 }); }
    many(crag(3, 1.1, '#7fbdd6', '#f4fcff'), ragged({ roughness: .4 }), sh); [1.15, 1.6, .8].forEach((t, i) => many(crag(i * 1.7, t, '#7ab6d2', '#ffffff', .3, 2), ragged({ roughness: .45 }), berg[i], false)); strewn(new T.SphereGeometry(1, 14, 8), std('#eef9fd', .7), drift); many(unit, std('#e8331f', .6), mark);
    const rg = new T.BufferGeometry(), w = 5.6, L = 20, H = 3.2; rg.setAttribute('position', new T.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w, H, -L, -w, H, -L, -w, 0, -L, w, 0, -L], 3)); rg.setIndex([0, 1, 2, 0, 2, 3, 1, 5, 2, 0, 3, 4, 3, 2, 5, 3, 5, 4]); const rn = rg.toNonIndexed(); rn.computeVertexNormals(); const rm = mesh(rn, std('#b8dfeb', .4), 0, 0, 0); put(rm, 2480, 0, .02); for (const x of [-5.2, 5.2]) { const f = mesh(box(.5, .3, 20.2), std('#e8331f', .5), 0, 0, 0), h = new T.Group(); f.position.set(x, 1.72, -10); f.rotation.x = .1587; h.add(f); put(h, 2480, 0); } gantry(2476, 7, 'NO LIFEGUARD', '#e8331f', '#ffffff');
  } },
];
