// ── Materials, geometry and vehicles ───────────────────────────────────────────────────────────
const T = THREE;
T.ColorManagement.legacyMode = false;
const mats = {};
function std(color, rough = .7, metal = 0, extra) {
  const key = color + '|' + rough + '|' + metal + '|' + (extra ? JSON.stringify(extra) : '');
  return mats[key] || (mats[key] = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
}
const glow = (color, k = 2.2) => std('#000000', 1, 0, { emissive: color, emissiveIntensity: k });
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m); return m;
}
const geos = {};
const box = (w, h, d) => geos[`b${w},${h},${d}`] ||= new T.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, n = 18) => geos[`c${r1},${r2},${h},${n}`] ||= new T.CylinderGeometry(r1, r2, h, n);

// A side profile pushed out to a width. Profile x runs to the nose, which ends up facing -Z.
function profile(key, pts, width, bevel, narrow, arches) {
  if (geos[key]) return geos[key];
  const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) p.length === 4 ? s.quadraticCurveTo(...p) : s.lineTo(p[0], p[1]);
  if (arches) for (const cx of arches.at) { s.lineTo(cx + arches.r, arches.low); s.absarc(cx, arches.y, arches.r, 0, Math.PI, false); s.lineTo(cx - arches.r, arches.low); }
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(Math.PI / 2);
  if (narrow) {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const over = Math.max(0, a.getY(i) - narrow[0]); a.setX(i, a.getX(i) * (1 - over * narrow[1])); }
    g.computeVertexNormals();
  }
  return geos[key] = g;
}

const SHAPES = {
  muscle: { body: [[-2.2, .3], [-2.28, .62], [-2.2, .9, -1.9, .93], [-1.2, .96], [.75, .95], [1.9, .9, 2.2, .72], [2.3, .42], [2.2, .26]], cab: [[-1.75, .92], [-.95, 1.36], [.12, 1.38], [.92, .92]], roof: [[-1.02, 1.33], [-.86, 1.41], [.06, 1.43], [.2, 1.35]], w: 1.92, at: [1.42, -1.38] },
  coupe: { body: [[-2.1, .3], [-2.2, .66], [-2.15, .98, -1.8, 1.0], [-1.1, .98], [.7, .86], [1.8, .74, 2.15, .55], [2.2, .36], [2.1, .24]], cab: [[-1.7, .95], [-.8, 1.28], [.05, 1.28], [1.15, .82]], roof: [[-.88, 1.24], [-.75, 1.31], [0, 1.32], [.14, 1.25]], w: 1.84, at: [1.36, -1.36] },
  sedan: { body: [[-2.2, .32], [-2.28, .7], [-2.2, .98, -1.9, 1.0], [-1.3, 1.02], [.9, .98], [2.0, .9, 2.25, .7], [2.28, .42], [2.2, .28]], cab: [[-1.65, .98], [-1.05, 1.48], [.3, 1.5], [1.12, .95]], roof: [[-1.12, 1.45], [-.98, 1.53], [.24, 1.55], [.4, 1.46]], w: 1.84, at: [1.4, -1.38] },
  van: { body: [[-2.3, .35], [-2.36, .8], [-2.34, 1.1, -2.2, 1.1], [1.1, 1.1], [2.1, 1.0, 2.3, .8], [2.32, .45], [2.2, .32]], cab: [[-2.25, 1.05], [-2.15, 1.85], [.75, 1.87], [1.5, 1.06]], roof: [[-2.2, 1.8], [-2.1, 1.93], [.7, 1.95], [.86, 1.82]], w: 1.94, at: [1.45, -1.45] },
};
const wheelGeo = cyl(.37, .37, .27, 22).clone().rotateZ(Math.PI / 2), rimGeo = cyl(.25, .25, .285, 22).clone().rotateZ(Math.PI / 2);
const spoke = new T.BoxGeometry(.2, .45, .055), hubGeo = cyl(.055, .055, .23, 12).clone().rotateZ(Math.PI / 2);
function wheel(parent, x, y, z, r = 1, rim = '#c9ced2', arms = 3) {
  const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(r);
  const spin = new T.Group(); g.add(spin); g.spin = spin;
  mesh(tyreGeo, std('#141516', .92), 0, 0, 0, spin); mesh(dishGeo, std(rim, .22, .95), 0, 0, 0, spin); mesh(rimGeo, std('#1b1d1f', .6, .6), 0, 0, 0, spin).scale.set(.45, .92, .92); mesh(hubGeo, std(rim, .25, .95), 0, 0, 0, spin);
  for (let i = 0; i < arms; i++) mesh(spoke, std(rim, .25, .95), 0, 0, 0, spin).rotation.x = i * Math.PI / arms;
  parent.add(g); return g;
}
// Everything that is not paint on a traffic car: lamp housings, grille, bumpers, plates, sills, handles and door gaps
function carTrim(kind, S, shell) {
  S.nose ||= Math.max(...S.body.map(p => p[p.length - 2])); S.tail ||= -Math.min(...S.body.map(p => p[0])); const n = S.nose, t = S.tail, h = S.w / 2;
  kit(kind + 'Dark', std('#0d0f10', .6, .2), shell, [[.38, .2, .1, .6, .66, -n + .02], [.84, .15, .1, 0, .66, -n + .01], [S.w - .3, .16, .16, 0, .43, -n + .02], [S.w - .14, .07, .3, 0, .29, -n + .14], [.4, .2, .1, .6, .76, t - .02], [S.w - .3, .2, .16, 0, .42, t - .03], [.05, .1, 1.7, h - .03, .33, 0], [.014, .4, .016, h - .004, .68, -.72], [.014, .4, .016, h - .004, .68, .62], [.5, .012, .02, .3, S.cab[3][1] + .05, -S.cab[3][0] - .02]]);
  kit(kind + 'Chrome', std('#c4cacd', .22, 1), shell, [[.76, .02, .04, 0, .63, -n - .045], [.76, .02, .04, 0, .69, -n - .045], [.03, .035, .18, h + .004, .82, .36], [.03, .035, .18, h + .004, .82, -.42]]);
  kit(kind + 'Plate', std('#e9e6d8', .7), shell, [[.46, .11, .03, 0, .44, -n - .07], [.46, .11, .03, 0, .45, t + .06]]);
  kit(kind + 'Amber', glow('#ff9a2c', 1.1), shell, [[.1, .06, .08, .73, .52, -n + .02]]);
}
function car(kind, color, opt = {}) {
  const S = SHAPES[kind], g = new T.Group(), paint = carPaint(color); g.color = color;
  const shell = new T.Group(); g.add(shell); g.shell = shell;
  coachwork(kind, S, paint, paint, std('#0b1216', .05, .6, { envMapIntensity: 1.8 }), shell); contact(g, S.w, 4.5);
  for (const x of [-1, 1]) { mesh(box(.2, .12, .11), paint, x * S.w * .53, S.cab[0][1] + .1, -.75, shell); }
  carTrim(kind, S, shell);
  mesh(box(S.w - .1, .12, 4.1), std('#0c0d0e', .9), 0, .3, 0, shell);
  if (opt.stripes) for (const x of [-.2, .2]) mesh(profile(kind + 's', S.body.map(p => p.length === 4 ? [p[0], p[1] + .066, p[2], p[3] + .066] : [p[0] * 1.004, p[1] + .066]), .2, 0), std(opt.stripes, .35, .2), x, 0, 0, shell);
  for (const x of [-.6, .6]) {
    mesh(box(.3, .12, .1), glow('#fff3d6', 3), x, .66, -S.nose - .02, shell); mesh(box(.32, .13, .1), glow('#ff1a10', 2.4), x, .76, S.tail + .01, shell);
  }
  if (opt.wing) { mesh(box(1.7, .05, .36), paint, 0, 1.27, 1.98, shell); for (const x of [-.6, .6]) mesh(box(.05, .32, .2), std('#0c0d0e'), x, 1.12, 1.98, shell); }
  if (opt.scoop) mesh(box(.5, .16, .7), std('#0c0d0e', .5, .3), 0, 1.0, -1.35, shell);
  for (const x of [-.45, .45]) mesh(cyl(.06, .06, .3, 10), std('#b9bec2', .3, 1), x, .32, 2.25, shell).rotation.x = Math.PI / 2;
  g.wheels = [];
  for (const [x, z] of [[-.86, -S.at[0]], [.86, -S.at[0]], [-.86, -S.at[1]], [.86, -S.at[1]]]) g.wheels.push(wheel(g, x, .37, z));
  if (opt.cop) {
    mesh(geos.copDoor ||= new T.BoxGeometry(S.w + .02, .34, 1.7, 8, 3, 12), std('#f2f4f5', .35, .3), 0, .72, .05, shell);
    mesh(box(1.2, .08, .3), std('#15181a'), 0, 1.58, .3, shell);
    g.lampL = mesh(box(.5, .15, .26), glow('#ff2216', 4).clone(), -.33, 1.66, .3, shell); g.lampR = mesh(box(.5, .15, .26), glow('#1c6bff', 4).clone(), .33, 1.66, .3, shell);
  }
  return g;
}
function jeep() {
  const g = new T.Group(), p = std('#4e5a3a', .7, .1), s = new T.Group(); g.add(s); g.shell = s;
  mesh(geos.jeepBody ||= new T.BoxGeometry(1.95, .62, 4.1, 8, 3, 18), p, 0, .85, 0, s); mesh(geos.jeepHood ||= new T.BoxGeometry(1.8, .5, 1.5, 8, 3, 8), p, 0, 1.2, -1.2, s); mesh(box(1.7, .55, .06), std('#0b1216', .1, .6), 0, 1.6, -.45, s);
  for (const x of [-.85, .85]) mesh(box(.08, 1.0, .08), std('#151710'), x, 1.6, .9, s); mesh(box(1.8, .08, 1.5), std('#30382a'), 0, 2.08, .25, s);
  for (const x of [-.65, .65]) { mesh(box(.3, .24, .08), glow('#fff3d6', 3), x, 1.15, -2.08, s); mesh(box(.22, .16, .08), glow('#ff1a10', 2), x, .9, 2.08, s); }
  kit('jeepA', p, s, [[.34, .1, 1.15, .98, 1.02, -1.3], [.34, .1, 1.15, .98, 1.02, 1.3], [1.5, .1, 1.1, 0, 1.48, -1.25]]);
  kit('jeepB', std('#151710', .8), s, [[1.95, .16, .22, 0, .62, -2.16], [1.95, .16, .22, 0, .62, 2.16], [.06, .3, .05, .12, 1.18, -1.97], [.06, .3, .05, .3, 1.18, -1.97], [1.7, .06, .07, 0, 1.9, -.45], [.06, .62, .07, .84, 1.6, -.45], [.62, .5, .16, .45, 1.32, .35], [.62, .16, .5, .45, 1.15, .12], [.12, .06, 1.9, 1.02, .52, 0]]);
  kit('jeepC', std('#6b7346', .8), s, [[.26, .5, .16, .6, 1.38, 2.12]]); const spare = mesh(tyreGeo, std('#141516', .92), 0, 1.25, 2.2, s); spare.rotation.y = Math.PI / 2;
  g.wheels = []; for (const [x, z] of [[-.95, -1.3], [.95, -1.3], [-.95, 1.3], [.95, 1.3]]) g.wheels.push(wheel(g, x, .46, z, 1.24)); return g;
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
let sideTex;
function truck() {
  // Origin is the trailer doors; everything else sits ahead of them.
  const g = new T.Group(); g.wheels = [];
  sideTex ||= canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#e8e4d9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d5c63'; c.fillRect(0, 170, w, 40); c.font = '700 104px "Saira Extra Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('ORDINARY TOASTERS LTD', w / 2, 132); });
  const fine = (w, h, d, a, b, c) => geos[`f${w},${h},${d}`] ||= new T.BoxGeometry(w, h, d, a, b, c); // enough points to bend in a crash
  mesh(fine(2.6, 2.9, 11.5, 10, 12, 24), std('#e8e4d9', .6), 0, 2.65, -5.8, g);
  for (const s of [-1, 1]) { const p = mesh(new T.PlaneGeometry(11.4, 2.8), new T.MeshStandardMaterial({ map: sideTex, roughness: .6 }), s * 1.31, 2.65, -5.8, g); p.rotation.y = s * Math.PI / 2; }
  for (const x of [-.65, .65]) { mesh(fine(1.22, 2.7, .06, 8, 16, 1), std('#cfcabd', .5, .2), x, 2.65, 0, g); mesh(fine(.05, 2.5, .08, 1, 16, 1), std('#777', .4, .8), x * .5, 2.65, .04, g); mesh(box(.4, .18, .08), glow('#ff1a10', 2.6), x * 1.6, 1.05, .03, g); }
  mesh(fine(2.4, .16, .3, 16, 1, 2), std('#e33b22', .5), 0, .75, 0, g);
  mesh(box(2.5, 2.7, 2.6), std('#1d5c63', .4, .4), 0, 2.3, -13.6, g); mesh(box(2.3, .9, .06), std('#0b1216', .1, .6), 0, 2.9, -14.92, g); mesh(box(2.4, 1.3, 1.1), std('#1d5c63', .4, .4), 0, 1.4, -15.3, g);
  for (const z of [-1.4, -2.7, -11.6, -14.8]) for (const x of [-1.1, 1.1]) g.wheels.push(wheel(g, x, .5, z, 1.36));
  g.bay = mesh(box(.9, .7, .9), std('#a3713f', .9), 0, 1.9, 1.2, g); g.bay.visible = false;
  const pad = new T.Mesh(new T.PlaneGeometry(3.4, 11), new T.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: .34, depthWrite: false })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, .07, 8); g.add(pad); return g;
}
function safeBox() {
  const g = new T.Group(), steel = std('#8d979c', .32, .85);
  mesh(box(2.5, 2.2, 2.7), steel, 0, 1.25, 0, g); mesh(box(2.56, .16, 2.76), std('#3b4246', .4, .8), 0, .35, 0, g); mesh(box(2.56, .16, 2.76), std('#3b4246', .4, .8), 0, 2.2, 0, g);
  mesh(box(1.9, 1.6, .12), std('#a9b2b6', .25, .9), 0, 1.27, 1.38, g);
  const dial = mesh(cyl(.36, .36, .14, 26), std('#1a1d1f', .3, .7), -.25, 1.35, 1.48, g); dial.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) mesh(box(.07, .95, .07), std('#d8b04a', .3, 1), .5, 1.3, 1.5, g).rotation.z = i * Math.PI / 3; return g;
}
function plane() {
  // Origin is the tail ramp on the ground.
  const g = new T.Group(), skin = std('#7d8a90', .45, .5), dark = std('#1a2124', .8);
  const body = mesh(new T.CylinderGeometry(3.1, 3.1, 27, 28, 1, true), new T.MeshStandardMaterial({ color: '#7d8a90', roughness: .45, metalness: .5, side: T.DoubleSide }), 0, 4.5, -18, g); body.rotation.x = Math.PI / 2;
  const nose = mesh(new T.SphereGeometry(3.1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), skin, 0, 4.5, -31.4, g); nose.rotation.x = -Math.PI / 2; nose.scale.y = 1.6;
  const up = mesh(new T.CylinderGeometry(.5, 3.1, 10, 24, 1, true, Math.PI * .5, Math.PI), new T.MeshStandardMaterial({ color: '#7d8a90', roughness: .45, metalness: .5, side: T.DoubleSide }), 0, 5.1, .2, g); up.rotation.set(Math.PI / 2, 0, 0);
  mesh(box(5, .15, 30), dark, 0, 2.1, -18, g); mesh(box(4.4, 3.6, .2), glow('#ff9a4a', .5), 0, 4, -28, g);
  for (let z = -6; z > -26; z -= 4) mesh(box(3, .1, .3), glow('#ffd9a0', 2.5), 0, 6.9, z, g);
  g.ramp = new T.Group(); g.ramp.position.set(0, 2.1, -4.2); g.add(g.ramp); mesh(box(4.6, .18, 6.4), std('#59656a', .6, .4), 0, 0, 3.2, g.ramp);
  g.lamps = [-2.35, 2.35].map(x => mesh(box(.14, .2, 6.2), glow('#ff2216', 3).clone(), x, .15, 3.2, g.ramp));
  const w = new T.Shape(); w.moveTo(0, 0); w.lineTo(21, 3.2); w.lineTo(21, 5.4); w.lineTo(0, 6.6); const wg = new T.ExtrudeGeometry(w, { depth: .45, bevelEnabled: false }); wg.rotateX(Math.PI / 2);
  mesh(wg, skin, 0, 7.6, -20.2, g); const wl = mesh(wg, skin, 0, 7.6, -20.2, g); wl.scale.x = -1; wl.material = new T.MeshStandardMaterial({ color: '#7d8a90', roughness: .45, metalness: .5, side: T.DoubleSide });
  g.props = [];
  for (const x of [-15.5, -7, 7, 15.5]) { mesh(cyl(.85, .7, 4, 18), dark, x, 6.6, -19.8, g).rotation.x = Math.PI / 2; const p = new T.Group(); p.position.set(x, 6.6, -22); for (let i = 0; i < 2; i++) mesh(box(3.6, .24, .06), std('#101314'), 0, 0, 0, p).rotation.z = i * Math.PI / 2; g.add(p); g.props.push(p); }
  mesh(box(.4, 6.4, 4), skin, 0, 9.4, 1.6, g).rotation.x = .25; mesh(box(13, .3, 2.6), skin, 0, 12.2, 3, g);
  for (const x of [-2.7, 2.7]) for (const z of [-15, -18]) mesh(cyl(.8, .8, .6, 18), std('#0e0f10', .9), x, .8, z, g).rotation.z = Math.PI / 2;
  mesh(cyl(.6, .6, .6, 18), std('#0e0f10', .9), 0, .6, -29, g).rotation.z = Math.PI / 2;
  // Hook points hang under each wing at x = ±11
  g.hooks = [-11, 11].map(x => { const h = new T.Group(); h.position.set(x, 0, -17); mesh(cyl(.06, .06, 4.6, 8), std('#c9ced2', .3, 1), 0, 5.2, 0, h); const r = mesh(new T.TorusGeometry(.75, .13, 10, 28), glow('#ffe14a', 3).clone(), 0, 2.6, 0, h); h.ring = r;
    const b = new T.Mesh(new T.PlaneGeometry(5.4, 13), new T.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: .22, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = .06; h.add(b); h.pad = b; g.add(h); return h; });
  return g;
}
function submarine() {
  const g = new T.Group(), hull = std('#1b2529', .5, .4);
  const h = mesh(new T.CapsuleGeometry(4.2, 30, 8, 24), hull, 0, -1.6, 14, g); h.rotation.x = Math.PI / 2;
  mesh(profile('sail', [[-3.6, 0], [-3.2, 5.6], [2.6, 5.8], [3.6, 5.2, 4, 0]], 2, .25), hull, 0, 2, 4, g);
  mesh(box(7, .25, 1.6), hull, 0, 5.4, 4, g); for (const x of [-.4, .4]) mesh(cyl(.1, .1, 3, 8), std('#3a474c', .4, .8), x, 9, 4.6, g);
  for (const x of [-.6, .6]) mesh(box(.5, .22, .1), glow('#ff2216', 5), x, 6.6, -.1, g); return g;
}
function nitroBottle() { const g = new T.Group(); const b = new T.Group(); b.position.y = 1; g.add(b); g.spinner = b; mesh(new T.CapsuleGeometry(.28, .75, 6, 16), std('#1f7dff', .25, .6, { emissive: '#0b49c9', emissiveIntensity: .9 }), 0, 0, 0, b); mesh(cyl(.1, .1, .3, 10), std('#e0e4e6', .2, 1), 0, .78, 0, b); mesh(new T.TorusGeometry(.85, .05, 8, 32), glow('#5fb2ff', 3), 0, 0, 0, g).position.y = 1; b.rotation.z = .4; return g; }
function torpedo() { const g = new T.Group(); const b = mesh(new T.CapsuleGeometry(.38, 3, 6, 14), std('#39454a', .35, .7), 0, .45, 0, g); b.rotation.x = Math.PI / 2; mesh(cyl(.3, .1, .8, 12), glow('#ff8a3c', 4), 0, .45, 2.2, g).rotation.x = Math.PI / 2;
  g.lane = new T.Mesh(new T.PlaneGeometry(2.6, 190), new T.MeshBasicMaterial({ color: '#ff2c1c', transparent: true, opacity: .3, depthWrite: false })); g.lane.rotation.x = -Math.PI / 2; g.lane.position.set(0, .07, -95); g.add(g.lane); return g; }
function iceHole() { const g = new T.Group(); const rim = mesh(new T.CircleGeometry(1.22, 13), std('#f6fdff', .6), 0, .05, 0, g); rim.rotation.x = -Math.PI / 2; const w = mesh(new T.CircleGeometry(1, 11), std('#04222e', .08, .3), 0, .08, 0, g); w.rotation.x = -Math.PI / 2; w.castShadow = rim.castShadow = false;
  for (let i = 0; i < 7; i++) { const a = i * .9 + .3, s = mesh(new T.TetrahedronGeometry(.2 + (i % 3) * .07), std('#d8f3fb', .3), Math.cos(a) * 1.12, .1, Math.sin(a) * 1.12, g); s.rotation.set(a, a * 2, 0); } return g; }
function exhibit(kind) {
  const g = new T.Group();
  if (kind === 0) { mesh(box(2.2, 1, 2.2), std('#efe9dc', .5), 0, .5, 0, g); mesh(box(1.9, 1.7, 1.9), std('#bfe6ee', .05, .1, { transparent: true, opacity: .35 }), 0, 1.85, 0, g); const v = mesh(new T.LatheGeometry([[.0, 0], [.35, .02], [.5, .4], [.22, .85], [.3, 1.1]].map(p => new T.Vector2(...p)), 20), std('#1d6f8c', .15, .3), 0, 1.05, 0, g); v.material.side = T.DoubleSide; }
  else if (kind === 1) { mesh(cyl(1.1, 1.2, .5, 24), std('#2b2f31', .4, .4), 0, .25, 0, g); const k = mesh(new T.TorusKnotGeometry(.75, .22, 80, 12), std('#d8a93f', .2, 1), 0, 1.75, 0, g); k.rotation.y = .6; }
  else { mesh(cyl(.8, .8, 6.4, 24), std('#e7ddcb', .5), 0, 3.2, 0, g); mesh(cyl(1, 1, .4, 24), std('#b98f4a', .3, .8), 0, .2, 0, g); } return g;
}
const TRAFFIC_LOOKS = [['sedan', '#8fa7b3'], ['van', '#d9d5ca'], ['sedan', '#5c2f2a'], ['coupe', '#2f4f7a'], ['van', '#3f6b57']];
// Entity type → model. Must match the constants in core.blood.
const MAKE = {
  1: () => car('coupe', '#f0c022', { wing: 1 }), 2: b => car(...TRAFFIC_LOOKS[b | 0]), 3: truck,
  4: () => { const g = new T.Group(); const r = new T.Group(); r.position.y = .5; g.add(r); g.roll = r; mesh(cyl(.5, .5, 1.1, 20), std('#2b7a86', .4, .5), 0, 0, 0, r).rotation.z = Math.PI / 2; for (const x of [-.3, .3]) mesh(cyl(.53, .53, .07, 20), std('#e9e6d8', .4, .4), x, 0, 0, r).rotation.z = Math.PI / 2; return g; },
  5: () => car('sedan', '#14181b', { cop: 1 }), 6: safeBox, 8: plane, 9: jeep,
  10: () => { const g = new T.Group(); const r = new T.Group(); r.position.y = .75; g.add(r); g.roll = r; mesh(box(1.5, 1.5, 1.5), std('#a9753f', .9), 0, 0, 0, r); for (const a of [-.62, .62]) { mesh(box(1.56, .2, 1.56), std('#6e4822', .9), 0, a, 0, r); } return g; },
  11: exhibit, 12: nitroBottle, 13: torpedo, 14: iceHole, 15: submarine, 16: submarine,
};
