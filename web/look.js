// ── The look: glow, reflections, rounded car bodies, people and skies ───────────────────────────
const quietMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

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
// `sculpt` gives a player's car swollen wings and a crease along the side.
const sideOf = {}; // half width of a skin at [along, height], so handles and trim can sit on it
function loft(key, pts, width, { lift = .06, r = .11, narrow = [.62, .2], taper = 0, arches, sculpt } = {}) {
  if (geos[key]) return geos[key];
  const sh = new T.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) p.length === 4 ? sh.quadraticCurveTo(...p) : sh.lineTo(p[0], p[1]);
  let line = []; const raw = sh.getPoints(8); raw.forEach((p, i) => { const q = raw[i + 1]; if (!q || p.distanceTo(q) < 1e-4) return; const k = Math.max(1, Math.ceil(p.distanceTo(q) / .12)); for (let j = 0; j < k; j++) line.push([p.x + (q.x - p.x) * j / k, p.y + (q.y - p.y) * j / k]); }); line.push([raw[raw.length - 1].x, raw[raw.length - 1].y]);
  for (let k = 0; k < 2; k++) line = line.map((p, i) => i && i < line.length - 1 ? [(line[i - 1][0] + p[0] * 2 + line[i + 1][0]) / 4, (line[i - 1][1] + p[1] * 2 + line[i + 1][1]) / 4] : p); // soften corners
  const N = line.length, nrm = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }), end = Math.max(...pts.map(p => Math.abs(p[0])));
  const half = (s, y) => width / 2 * (1 - Math.max(0, y - narrow[0]) * narrow[1]) * (1 - taper * ease(end - .9, end, Math.abs(s)) ** 1.5) * (1 - .1 * Math.max(0, .5 - y)) + (sculpt ? .016 * Math.exp(-(((y - sculpt) / .05) ** 2)) - .02 * Math.exp(-(((y - sculpt + .17) / .09) ** 2)) + arches.at.reduce((a, c) => a + .042 * Math.exp(-(((s - c) / .46) ** 2)) * ease(.3, sculpt, y) * (1 - ease(sculpt + .1, sculpt + .3, y)), 0) : 0); sideOf[key] = half;
  const pos = [], idx = [], cols = [-1, -.985, -.95, -.9, -.84, -.67, -.5, -.33, -.16, 0, .16, .33, .5, .67, .84, .9, .95, .985, 1], C = cols.length, e0 = .84;
  line.forEach(([s, y], i) => { const [nx, ny] = nrm[i]; for (const u of cols) { const k = Math.max(0, (Math.abs(u) - e0) / (1 - e0)), off = lift - r * (1 - Math.sqrt(1 - k * k)); pos.push(u * half(s + nx * off, y + ny * off), y + ny * off, -(s + nx * off)); } if (i < N - 1) for (let c = 0; c < C - 1; c++) { const a = i * C + c; idx.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); } });
  const inn = line.map(([s, y], i) => [s + nrm[i][0] * (lift - r), y + nrm[i][1] * (lift - r)]), s0 = Math.min(...inn.map(p => p[0])), s1 = Math.max(...inn.map(p => p[0])), top = s => { let m = -9; for (let i = 0; i < N - 1; i++) { const a = inn[i], b = inn[i + 1]; if ((a[0] - s) * (b[0] - s) <= 0) { const t = a[0] === b[0] ? 1 : (s - a[0]) / (b[0] - a[0]); m = Math.max(m, a[1] + (b[1] - a[1]) * t); } } return m; };
  const base = s => { const a = pts[0], b = pts[pts.length - 1]; let y = a[1] + (b[b.length - 1] - a[1]) * (s - a[0]) / (b[b.length - 2] - a[0]) - (arches ? .06 : 0); if (arches) for (const c of arches.at) if (Math.abs(s - c) < arches.r) y = Math.max(y, arches.y + Math.sqrt(arches.r ** 2 - (s - c) ** 2)); return y; };
  const st = []; for (let i = 0; i <= 72; i++) st.push(s0 + 1e-4 + (s1 - s0 - 2e-4) * i / 72); if (arches) for (const c of arches.at) st.push(c - arches.r + 1e-4, c - arches.r - 1e-4, c + arches.r - 1e-4, c + arches.r + 1e-4); st.sort((a, b) => a - b); while (st[0] < s0 + 1e-4) st.shift(); while (st[st.length - 1] > s1 - 1e-4 + 1e-9) st.pop(); const V = sculpt ? 15 : 7, tops = pos.length / 3;
  for (const d of [-1, 1]) { const o = pos.length / 3; st.forEach((s, i) => { const t = top(s) + .006, b = Math.min(t, base(s)); for (let v = 0; v < V; v++) { const y = b + (t - b) * v / (V - 1); pos.push(d * half(s, y), y, -s); if (i < st.length - 1 && v < V - 1) { const a = o + i * V + v; d < 0 ? idx.push(a, a + 1, a + V, a + 1, a + V + 1, a + V) : idx.push(a, a + V, a + 1, a + 1, a + V, a + V + 1); } } }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (sculpt) { const rest = new Float32Array(pos.length / 3 * 4); for (let i = 0; i < pos.length / 3; i++) rest.set([pos[i * 3], pos[i * 3 + 1], -pos[i * 3 + 2], i < tops ? 0 : 1], i * 4); g.setAttribute('rest', new T.BufferAttribute(rest, 4)); } // where each point sits on the undamaged car
  return geos[key] = g;
}
const paints = {};
const carPaint = c => paints[c] ||= new T.MeshPhysicalMaterial({ color: c, roughness: .42, metalness: .4, clearcoat: 1, clearcoatRoughness: .035, envMapIntensity: 1.25 });
function strut(a, b, w, mat, parent) { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = mesh(box(w, 1, w * .8), mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, parent); m.scale.y = v.length(); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return m; }
let blobTex;
function contact(g, w, l) { // the soft dark patch that sits a car on the road
  blobTex ||= canvasTex(128, 128, (c, n) => { c.filter = 'blur(11px)'; c.fillStyle = '#000'; c.fillRect(28, 24, n - 56, n - 48); });
  const m = new T.Mesh(geos.blob ||= new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mats.blob ||= new T.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: .78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.scale.set(w * 1.75, 1, l * 1.5); m.position.y = .035; g.add(m); g.blob = m;
}
function coachwork(kind, S, paint, roof, glass, parent, sculpt) {
  mesh(loft(kind + 'B', S.body, S.w, { sculpt, taper: sculpt ? .17 : .13, arches: { at: S.at, r: .44, y: .36 } }), paint, 0, 0, 0, parent); mesh(box(S.w - .56, .34, 3.4), std('#08090a', 1), 0, .46, 0, parent);
  mesh(loft(kind + 'C', S.cab, S.w - .22, { lift: .03, r: .07, narrow: [.95, .34] }), glass, 0, 0, 0, parent); mesh(loft(kind + 'R', S.roof, S.w - .42, { lift: .045, r: .05, narrow: [.95, .25] }), roof, 0, 0, 0, parent);
  const w = y => (S.w - .22) / 2 * (1 - (y - .95) * .34) - .012, [a, b, c, d] = S.cab, at_ = (p, k) => [k * w(p[1]), p[1] + .02, -p[0]], mid = (b[0] + c[0]) / 2 - .08;
  for (const k of [-1, 1]) { strut(at_(a, k), at_(b, k), .085, roof, parent); strut(at_(d, k), at_(c, k), .06, roof, parent); strut(at_([mid - .05, a[1]], k), at_([mid, (b[1] + c[1]) / 2], k), .06, std('#0d0f10', .5, .2), parent); strut(at_(b, k), at_(c, k), .06, roof, parent); }
}
const lathe = (p, n) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n).rotateZ(Math.PI / 2);
const tyreGeo = lathe([[.25, -.125], [.33, -.14], [.362, -.115], [.372, -.06], [.372, .06], [.362, .115], [.33, .14], [.25, .125]], 30), dishGeo = lathe([[.262, -.128], [.24, -.128], [.225, -.07], [.2, -.06], [.2, .06], [.225, .07], [.24, .128], [.262, .128]], 28);

// ── People ─────────────────────────────────────────────────────────────────────────────────────
const now = { value: 0 }; // seconds, shared by everything that moves on its own
// Every part of one person shares `ph`, made from where they stand, so the parts move together.
const PH = 'float ph=fract(instanceMatrix[3].z*.371+instanceMatrix[3].x*.773);';
function animated(mat, code) {
  const patch = m => { if (!quietMotion) { m.onBeforeCompile = s => { s.uniforms.now = now; if (m.isMeshStandardMaterial) surfaced(m, s); s.vertexShader = 'uniform float now;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PH + code); }; m.customProgramCacheKey = () => code; } return m; };
  const m = patch(mat.clone()); m.steps = quietMotion ? '' : code; m.shade = () => patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })); return m;
}
const lively = (mat, amount) => animated(mat, `transformed.y+=abs(sin(now*(4.5+ph*3.)+ph*40.))*${amount.toFixed(2)}*step(.35,ph);transformed.x+=sin(now*2.+ph*30.)*.03*position.y;`);
// Walking: up and down a short stretch of pavement. `part` is 1 for legs, -1 for arms, 0 for the rest.
const strolling = (mat, part) => animated(mat, `float st=now*(5.2+ph)+ph*40.;${part ? `float sd=position.x>0.?1.:-1.,pv=${part > 0 ? '.9' : '1.4'},dn=max(0.,pv-position.y),sw=sin(st)*sd*${part > 0 ? '.5' : '-.42'};transformed.z+=dn*sw;transformed.y+=dn*abs(sw)*.22;` : ''}transformed.y+=abs(cos(st))*.025;transformed.z+=mod(now*(1.15+ph*.3)+ph*97.,20.)-10.;`);
const SKIN = ['#8d5a3b', '#c08a66', '#5a3825', '#d9a883', '#e6bd9c', '#a8714d'], HAIR = ['#1c1512', '#2b1a12', '#4a2f1c', '#15161a', '#9a7340', '#77716c'], SHIRT = ['#b8453a', '#ded8ca', '#2f5a68', '#c99a3c', '#4a6590', '#7a8a90', '#6d4668', '#4a7356', '#e9e6df', '#33383f'], JACKET = ['#23303f', '#4a3a2c', '#3c4a3a', '#2a2a2d', '#7a5a3a', '#5a6670', '#6b2f2c'], TROUSERS = ['#24344a', '#2b2b2e', '#4a4238', '#3a5070', '#6e6550'], SHOES = ['#1a1a1c', '#e4e1d8', '#4a2f1f', '#33373c'];
// A limb or body: oval rings along a line, joined into one smooth skin. Ring: [x, y, z, half width, half depth].
function flesh(rings, n = 8, from = 0, to = 1) {
  const pos = [], idx = [], open = to - from < 1, C = open ? n + 1 : n, t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3();
  rings.forEach((r, i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); u.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); v.crossVectors(u, t); for (let k = 0; k < C; k++) { const g = (from + (to - from) * k / n) * Math.PI * 2, c = Math.cos(g) * r[3], d = Math.sin(g) * r[4]; pos.push(r[0] + u.x * c + v.x * d, r[1] + u.y * c + v.y * d, r[2] + u.z * c + v.z * d); } });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * C + k, b = i * C + (k + 1) % C, c = a + C, d = b + C; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const mirrored = f => merge([f(1), f(-1)]);
let bodies;
function anatomy() {
  const bit = (w, h, d, x, y, z, rx = 0) => new T.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), egg = (r, x, y, z, a = 1, b = 1, c = 1) => new T.SphereGeometry(r, 7, 5).scale(a, b, c).translate(x, y, z);
  const down = [[1.462, .178, -.004, .02, .03], [1.448, .2, -.002, .046, .054], [1.4, .226, -.004, .058, .062], [1.3, .245, -.012, .054, .058], [1.14, .262, -.012, .045, .05], [1.02, .268, .02, .042, .045], [.88, .268, .06, .032, .036], [.875, .268, .06, .005, .005]], up = [[1.36, .19, 0, .02, .02], [1.38, .205, 0, .058, .062], [1.5, .255, .01, .054, .058], [1.66, .3, .03, .045, .048], [1.78, .285, .05, .041, .044], [1.92, .25, .06, .031, .034], [1.925, .25, .06, .005, .005]];
  const arm = (rows, d) => flesh(rows.map(([y, x, z, a, b]) => [x * d, y, z, a, b]), 7), hand = (d, y, x, z, s) => merge([egg(.042, x * d, y + s * .045, z, .62, 1.25, 1), bit(.028, .085, .06, x * d, y + s * .115, z + .012), bit(.02, .06, .022, (x - .012) * d, y + s * .055, z + .05, s * .5)]);
  const coat = (g, k) => [[0, .84, 0, .172 + g, .112 + g], [0, .96, 0, .168 + g, .112 + g], [0, 1.1, 0, .158 + g, .106 + g], [0, 1.26, .006, .182 + g, .122 + g], [0, 1.38, 0, .198 + g, .112 + g], [0, 1.44, -.006, .165 + k, .085 + k], [0, 1.475, -.012, .08 + k, .066 + k]];
  return {
    legs: merge([mirrored(d => flesh([[.088 * d, .93, 0, .088, .105], [.092 * d, .78, .004, .084, .098], [.098 * d, .5, .012, .06, .066], [.1 * d, .36, -.006, .058, .066], [.103 * d, .1, -.008, .046, .056], [.103 * d, .085, -.008, .05, .06]], 8)), flesh([[0, .84, 0, .1, .08], [0, .88, 0, .166, .108], [0, .93, 0, .166, .108]], 10)]),
    shoes: mirrored(d => merge([flesh([[.104 * d, .012, -.085, .03, .012], [.104 * d, .055, -.08, .044, .05], [.106 * d, .055, .03, .05, .048], [.11 * d, .04, .13, .046, .032], [.112 * d, .03, .175, .02, .014]], 7), bit(.088, .02, .262, .107 * d, .01, .045)])),
    torso: flesh([[0, .925, 0, .168, .112], ...coat(0, 0).slice(1)], 12), belt: merge([flesh([[0, .905, 0, .165, .108], [0, .91, 0, .173, .117], [0, .945, 0, .173, .117], [0, .95, 0, .165, .108]], 12), bit(.04, .034, .014, 0, .928, .118)]),
    jacket: merge([flesh(coat(.02, .014), 12, .29, 1.21), mirrored(d => bit(.05, .2, .012, .062 * d, 1.33, .13, -.12))]),
    armDown: [1, -1].map(d => arm(down, d)), armUp: [1, -1].map(d => arm(up, d)), handDown: [1, -1].map(d => hand(d, .875, .268, .065, -1)), handUp: [1, -1].map(d => hand(d, 1.92, .25, .062, 1)),
    head: merge([flesh([[0, 1.4, -.012, .06, .06], [0, 1.47, -.008, .05, .053], [0, 1.54, -.002, .05, .054]], 8), flesh([[0, 1.508, .05, .012, .01], [0, 1.514, .042, .036, .036], [0, 1.545, .022, .06, .068], [0, 1.6, .006, .073, .09], [0, 1.655, 0, .078, .097], [0, 1.71, -.004, .073, .092], [0, 1.75, -.008, .052, .066], [0, 1.768, -.01, .012, .014]], 11), bit(.02, .045, .026, 0, 1.612, .098, -.3), mirrored(d => egg(.02, .078 * d, 1.62, -.004, .45, 1.25, .85)), mirrored(d => egg(.013, .009 * d, 1.594, .102))]),
    whites: mirrored(d => egg(.0125, .03 * d, 1.636, .0855, 1.25, .75, .7)), pupils: mirrored(d => egg(.0066, .03 * d, 1.636, .0935)), lips: bit(.04, .009, .012, 0, 1.565, .083), brows: mirrored(d => bit(.032, .008, .014, .031 * d, 1.659, .09)),
    short: merge([flesh([[0, 1.655, -.034, .083, .077], [0, 1.7, -.018, .084, .09], [0, 1.75, -.006, .069, .084], [0, 1.785, -.012, .034, .046], [0, 1.792, -.014, .004, .004]], 10), flesh([[0, 1.55, -.052, .05, .036], [0, 1.6, -.044, .069, .06], [0, 1.67, -.036, .08, .073]], 8)]),
    long: merge([flesh([[0, 1.655, -.034, .086, .08], [0, 1.7, -.018, .087, .093], [0, 1.75, -.006, .072, .087], [0, 1.79, -.012, .036, .048], [0, 1.797, -.014, .004, .004]], 10), flesh([[0, 1.37, -.085, .075, .02], [0, 1.42, -.078, .094, .042], [0, 1.52, -.052, .092, .062], [0, 1.67, -.034, .088, .08]], 9)]),
    cap: merge([flesh([[0, 1.688, -.006, .086, .1], [0, 1.74, -.008, .08, .092], [0, 1.782, -.012, .046, .056], [0, 1.795, -.012, .004, .004]], 10), bit(.12, .01, .085, 0, 1.695, .125, .14)]),
  };
}
const MADE = { .55: 'skin', .8: 'cloth', .85: 'cloth', .9: 'cloth', .75: 'hair', .6: 'plastic' };
function people(list, cheer = true) {
  const B = bodies ||= anatomy(); for (const k in B) [B[k]].flat().forEach((g, i) => geos['p' + k + i] = g); // kept between jobs
  const apart = []; for (const o of list) if (!apart.some(q => Math.abs(q.s - o.s) < .62 && Math.abs(q.x - o.x) < .62)) apart.push(o); // nobody stands inside anybody
  const pick = a => a[R() * a.length | 0], P = apart.map(o => { const shirt = pick(SHIRT), jacket = R() < .45 ? pick(JACKET) : 0, w = .92 + R() * .2; return { ...o, y: o.y || 0, k: .93 + R() * .12, w, r: o.r ?? (o.x > 0 ? -1 : 1) * Math.PI / 2 + (R() - .5) * .9, shirt, jacket, sleeve: jacket || shirt, skin: pick(SKIN), hair: pick(HAIR), legs: pick(TROUSERS), shoes: pick(SHOES), cloth: pick(SHIRT), long: R() < .42, cap: R() < .16, up: [cheer && R() < .5, cheer && R() < .42] }; });
  const move = part => { const m = {}; return (rough, color = '#ffffff') => m[rough + color] ||= (q => made(MADE[rough] || 'none', q))(cheer ? lively(std(color, rough), .13) : strolling(std(color, rough), part)); }, still = move(0), arms = move(-1), legs = move(1);
  const add = (geo, mat, c, l = P, shadow = false) => { const im = many(geo, mat, c ? l.map(o => ({ ...o, c: o[c] })) : l, shadow); if (im && shadow) im.customDepthMaterial = mat.shade(); if (im && !cheer && mat.steps) { im.steps = mat.steps; (world.walkers ||= []).push(im); } };
  add(B.legs, legs(.9), 'legs', P, true); add(B.shoes, legs(.6), 'shoes'); add(B.torso, still(.85), 'shirt', P, true); add(B.belt, still(.5, '#1d1916'), 0); add(B.jacket, still(.8), 'jacket', P.filter(o => o.jacket));
  for (const i of [0, 1]) { const up = P.filter(o => o.up[i]), down = P.filter(o => !o.up[i]); add(B.armUp[i], arms(.85), 'sleeve', up, true); add(B.handUp[i], arms(.55), 'skin', up); add(B.armDown[i], arms(.85), 'sleeve', down, true); add(B.handDown[i], arms(.55), 'skin', down); }
  add(B.head, still(.55), 'skin', P, true); add(B.whites, still(.3, '#f2efe8')); add(B.pupils, still(.2, '#1a1310')); add(B.lips, still(.5, '#8a4238')); add(B.brows, still(.9), 'hair');
  add(B.short, still(.75), 'hair', P.filter(o => !o.long)); add(B.long, still(.6), 'hair', P.filter(o => o.long)); add(B.cap, still(.8), 'cloth', P.filter(o => o.cap));
}
function penguins(list) {
  const e = (r, x, y, z, a = 1, b = 1, c = 1) => new T.SphereGeometry(r, 10, 8).scale(a, b, c).translate(x, y, z), flip = d => e(.09, 0, 0, 0, .5, 2.6, 1).rotateZ(d * .35).translate(d * .27, .5, 0);
  many(merge([e(.27, 0, .5, 0, 1, 1.6, .95), e(.17, 0, 1.0, .02), flip(-1), flip(1)]), lively(std('#1b2027', .6), .09), list); many(e(.235, 0, .47, .07, .92, 1.55, .95), lively(std('#f7f7f2', .7), .09), list, false); many(merge([new T.ConeGeometry(.05, .17, 6).rotateX(Math.PI / 2).translate(0, .99, .22), e(.09, -.1, .04, .1, 1, .4, 1.5), e(.09, .1, .04, .1, 1, .4, 1.5)]), lively(std('#f39a2d', .6), .09), list, false);
}

// Frees what a finished job put on the graphics card, except what other jobs share
function discard(root) {
  const keepG = new Set(Object.values(geos)), keepM = new Set([...Object.values(mats), ...Object.values(paints)]), keepT = new Set([sideTex, blobTex]);
  root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.isSprite && !keepG.has(o.geometry)) o.geometry.dispose(); for (const m of [o.material].flat()) if (m && !keepM.has(m)) { m.uniforms?.map?.value?.dispose(); for (const k of ['map', 'emissiveMap']) if (m[k] && !keepT.has(m[k])) m[k].dispose(); m.dispose(); } });
}

// ── Skies ──────────────────────────────────────────────────────────────────────────────────────
function starfield(n) { const p = []; for (let i = 0; i < n; i++) { const a = R() * 6.283, y = .1 + R() * .9, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 1400, y * 1400, Math.sin(a) * r * 1400); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const m = new T.Points(g, new T.PointsMaterial({ color: '#cfe0ff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: .75, fog: false, depthWrite: false })); m.renderOrder = -9; m.frustumCulled = false; m.layers.set(1); return m; } // layer 1: seen by the main camera, not by reflections
function clouds(color, shade, n, opacity) {
  const g = new T.Group(); for (let v = 0; v < 3; v++) { const t = canvasTex(512, 256, (c, w, h) => { for (let i = 0; i < 46; i++) { const u = R(), x = 70 + u * (w - 140), y = h * .66 - Math.sin(u * 3.14) * R() * h * .4, r = 18 + Math.sin(u * 3.14) * 40 * (.5 + R() * .5), q = c.createRadialGradient(x, y - r * .25, 0, x, y, r); q.addColorStop(0, y > h * .55 ? shade : color); q.addColorStop(1, color + '00'); c.globalAlpha = .5; c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); } });
    for (let i = 0; i < n; i++) { const a = R() * 6.283, s = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true, opacity: opacity * (.6 + R() * .4) })), k = 260 + R() * 420; s.position.set(Math.cos(a) * 1250, 130 + R() * 380, Math.sin(a) * 1250); s.scale.set(k, k * .4, 1); s.renderOrder = -8; g.add(s); } } return g;
}
