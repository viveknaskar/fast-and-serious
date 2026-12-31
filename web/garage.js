// ── The five player cars: original designs. Order must match cars.blood ─────────────────────────
Object.assign(SHAPES, {
  gt: { body: [[-2.1, .32], [-2.22, .62], [-2.2, .9, -1.85, .95], [-1.2, .94], [.6, .82], [1.75, .72, 2.22, .5], [2.27, .36], [2.15, .24]], cab: [[-1.95, .88], [-.72, 1.24], [0, 1.25], [1.1, .78]], roof: [[-.86, 1.19], [-.68, 1.27], [-.05, 1.29], [.12, 1.2]], w: 1.96, at: [1.38, -1.34] },
  hatch: { body: [[-1.8, .34], [-1.9, .7], [-1.88, 1.02, -1.75, 1.03], [-1, 1.01], [.85, .95], [1.68, .9, 1.9, .7], [1.94, .42], [1.84, .28]], cab: [[-1.84, .97], [-1.56, 1.5], [.2, 1.54], [1.05, .92]], roof: [[-1.68, 1.45], [-1.56, 1.57], [.16, 1.6], [.32, 1.5]], w: 1.82, at: [1.2, -1.2] },
  sport: { body: [[-2.2, .32], [-2.3, .74], [-2.26, 1.02, -2.0, 1.04], [-1.4, 1.04], [.85, .98], [2.02, .93, 2.24, .76], [2.3, .42], [2.18, .26]], cab: [[-1.65, .99], [-1.12, 1.42], [.25, 1.44], [1.02, .94]], roof: [[-1.2, 1.38], [-1.06, 1.47], [.2, 1.49], [.36, 1.4]], w: 1.92, at: [1.4, -1.38] },
  pickup: { body: [[-2.4, .36], [-2.46, .7], [-2.44, 1.08, -2.3, 1.1], [-.5, 1.1], [.95, 1.08], [2.1, 1.04, 2.3, .88], [2.34, .48], [2.24, .34]], cab: [[-.62, 1.04], [-.5, 1.7], [.42, 1.72], [1.12, 1.03]], roof: [[-.6, 1.65], [-.48, 1.77], [.38, 1.79], [.54, 1.67]], w: 1.98, at: [1.45, -1.5] },
});
const GARAGE = [
  { name: 'The Magistrate', type: 'Muscle car', text: 'Big engine and a heavy nose. The fastest off the line, but it slides wide in bends.', kind: 'muscle', paint: '#e8331f', trim: '#f7f4ec' },
  { name: 'The Auditor', type: 'Sports coupe', text: 'Low and smooth, with the highest top speed. It dents easily.', kind: 'gt', paint: '#0f8d94', trim: '#e9dfc6' },
  { name: 'The Intern', type: 'Hatchback', text: 'Small and light. The best grip in the garage, but the lowest top speed.', kind: 'hatch', paint: '#f1ead8', trim: '#23345c' },
  { name: 'The Notary', type: 'Sport sedan', text: 'Good at everything, best at nothing. The easy choice for a first try.', kind: 'sport', paint: '#1c5a45', trim: '#d2a84a' },
  { name: 'The Foreman', type: 'Pickup truck', text: 'Built like a bridge. It takes a third less damage, so mistakes cost less.', kind: 'pickup', paint: '#d89a3c', trim: '#33302b' },
];
// A box with soft edges. `n` splits its width, and `back` curves its ends away, like a bumper.
function soft(w, h, d, n = 1, back = 0) {
  const key = `s${w},${h},${d},${n},${back}`; if (geos[key]) return geos[key];
  const g = new T.BoxGeometry(1, 1, 1, n + 2, 3, 3), a = g.attributes.position, b = g.attributes.normal, r = Math.min(.045, Math.min(w, h, d) * .36), e = new T.Vector3();
  const part = (t, k, half) => { const j = Math.round((t + .5) * (k + 2)); return j === 0 ? [-1, -half] : j === k + 2 ? [1, half] : [0, k === 1 ? Math.sign(t) * half : -half + 2 * half * (j - 1) / k]; };
  for (let i = 0; i < a.count; i++) {
    const [nx, x] = part(a.getX(i), n, w / 2 - r), [ny, y] = part(a.getY(i), 1, h / 2 - r), [nz, z] = part(a.getZ(i), 1, d / 2 - r); e.set(nx, ny, nz).normalize(); const u = (x + e.x * r) / (w / 2);
    a.setXYZ(i, x + e.x * r, y + e.y * r, z + e.z * r + back * u ** 4); e.x -= back * 4 * u ** 3 / (w / 2) * e.z; e.normalize(); b.setXYZ(i, e.x, e.y, e.z);
  }
  return geos[key] = g;
}
// Body paint with panel gaps, a dark cabin floor and road dirt. Lines are drawn from where a point sat on the
// undamaged car, so they bend with the metal. y: crease height, door: [from, to, bottom], hood and boot: [half width, edge, lowest].
const PANELS = {
  muscle: { y: .74, door: [-.64, .74, .36], hood: [.74, 1.02, .8], boot: [.68, -1.84, .7] }, gt: { y: .62, door: [-.5, .82, .34], hood: [.74, 1.2, .52], boot: [.7, -2.02, .82] },
  hatch: { y: .82, door: [-.52, .72, .38], hood: [.7, 1.12, .86], boot: [.72, -1.5, .56] }, sport: { y: .84, door: [-.16, .74, .36], hood: [.74, 1.1, .84], boot: [.68, -1.74, .72], rear: -.98 }, pickup: { y: .9, door: [-.42, .86, .4], hood: [.78, 1.2, .94], boot: [.8, -2.36, .6] },
};
const bodyPaints = {};
function bodyPaint(i) {
  const C = GARAGE[i]; if (bodyPaints[i]) return bodyPaints[i]; const S = SHAPES[C.kind], P = PANELS[C.kind], m = carPaint(C.paint).clone(); m.detail = C.kind;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { door: { value: new T.Vector4(...P.door, P.rear || P.door[0]) }, hood: { value: new T.Vector3(...P.hood) }, boot: { value: new T.Vector3(...P.boot) }, stripe: { value: new T.Color(C.kind === 'muscle' ? C.trim : C.paint) }, cab: { value: new T.Vector3(S.cab[0][0] + .12, S.cab[3][0] - .1, S.w / 2 - .2) } });
    s.vertexShader = 'attribute vec4 rest;varying vec4 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rest;');
    s.fragmentShader = `varying vec4 vR;uniform vec4 door;uniform vec3 hood,boot,cab,stripe;float gap,inside,dirt;
      float seam(float d){float p=fwidth(d)+1e-5;return (1.-smoothstep(.0055,.0055+p,abs(d)))*min(1.,.2+.011/p);}
      float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float ps=vR.z;float ax=abs(vR.x),y=vR.y;gap=0.;inside=0.;
      if(vR.w>.5){float c=(door.x+door.y)*.5;gap=seam(max(abs(ps-c)-(door.y-door.x)*.5+.06*smoothstep(door.z+.2,door.z,y),door.z-y));if(door.w<door.x)gap=max(gap,seam(max(ps-door.x,max(door.w-ps,door.z-y))));}
      else{gap=max(seam(max(ax-hood.x,max(hood.y-ps,hood.z-y))),seam(max(ax-boot.x,max(ps-boot.y,boot.z-y))));inside=step(cab.x,ps)*step(ps,cab.y)*step(ax,cab.z);}
      if(vR.w<.5&&y>.6){float e=fwidth(vR.x)+1e-5;diffuseColor.rgb=mix(diffuseColor.rgb,stripe,1.-smoothstep(.13-e*.5,.13+e*.5,abs(ax-.24)));}
      dirt=smoothstep(.62,.2,y)*(.35+.65*dn(vec2(ps*5.,y*9.+ax*3.)))*.5;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.1),dirt);diffuseColor.rgb*=1.-.93*gap;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),inside);`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nfloat dull=max(max(gap,inside),dirt*.9);material.clearcoat*=1.-dull;material.specularColor*=1.-max(gap,inside);material.roughness=mix(material.roughness,.95,dull);'); surfaced(m, s);
  }; return bodyPaints[i] = m;
}
// See-through glass, with fine heater wires across the back window
const carGlass = () => mats.carGlass ||= Object.assign(new T.MeshStandardMaterial({ color: '#0a1114', roughness: .05, metalness: .6, envMapIntensity: 1.9, transparent: true, opacity: .56 }), {
  onBeforeCompile(s) {
    s.vertexShader = 'varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;');
    s.fragmentShader = 'varying vec3 vG;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(abs(normalize(cross(dFdx(vG),dFdy(vG))).z)>.25&&vG.z>.5&&abs(vG.x)<.62){float p=fwidth(vG.y)+1e-5,w=1.-smoothstep(.003,.003+p,abs(fract(vG.y/.05)-.5)*.05);w*=min(.75,.005/p);diffuseColor=mix(diffuseColor,vec4(.2,.09,.05,.9),w*.8);}`);
  },
});
// Lamp patterns: bulbs behind ribbed plastic, or a bowl with a bright middle
const lampArt = {
  tail: (c, w, h) => { c.fillStyle = '#4a4a4a'; c.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const a = c.createRadialGradient((x + .5) * w / 6, (y + .5) * h / 4, 0, (x + .5) * w / 6, (y + .5) * h / 4, h / 7); a.addColorStop(0, '#fff'); a.addColorStop(1, '#5a5a5a00'); c.fillStyle = a; c.fillRect(x * w / 6, y * h / 4, w / 6, h / 4); } c.strokeStyle = '#161616'; c.lineWidth = w * .035; c.strokeRect(0, 0, w, h); },
  bowl: (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); [[0, '#fff'], [.3, '#fff'], [.36, '#555'], [.62, '#777'], [.8, '#aaa'], [.9, '#333'], [1, '#111']].forEach(a => g.addColorStop(...a)); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#0005'; c.lineWidth = 2; for (let x = 0; x < w; x += w / 11) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } },
  eyes: (c, w, h) => { c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, w, h); for (const x of [.3, .72]) { const g = c.createRadialGradient(w * x, h / 2, 0, w * x, h / 2, h * .46); [[0, '#fff'], [.55, '#fff'], [.66, '#444'], [.9, '#999'], [1, '#1c1c1c']].forEach(a => g.addColorStop(...a)); c.fillStyle = g; c.beginPath(); c.arc(w * x, h / 2, h * .46, 0, 7); c.fill(); } },
}, lampTex = {};
const lamp = (art, color, k, base) => { const m = new T.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: k, emissiveMap: lampTex[art] ||= canvasTex(128, art === 'bowl' ? 128 : 64, lampArt[art]), roughness: .1, metalness: .1, envMapIntensity: 1.6 }); m.idle = k; return m; };
const plate = text => new T.MeshStandardMaterial({ roughness: .5, map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#ece8d8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#22314a'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#1b2536'; c.font = '700 42px Saira,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 3); }) });
// Rounded wheel arch lip, tapered at both ends
const flareGeo = (() => { const g = new T.TorusGeometry(.465, .055, 8, 26, Math.PI), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) * .8); g.rotateY(Math.PI / 2); return g; })();
// A road wheel: tyre with lettering ring, dished rim, shaped spokes with nuts, and a brake behind them that does not turn
function roadWheel(parent, x, y, z, r, color, arms, caliper) {
  const g = new T.Group(), spin = new T.Group(), out = Math.sign(x); g.position.set(x, y, z); g.scale.setScalar(r); g.add(spin); g.spin = spin; parent.add(g);
  const rim = std(color, .24, .95), dark = std('#141516', .92), spokes = geos['rw' + arms] ||= merge(Array.from({ length: arms }, (_, i) => { const q = new T.BoxGeometry(.05, .24, .07, 1, 3, 1), a = q.attributes.position; for (let k = 0; k < a.count; k++) { const t = (a.getY(k) + .12) / .24; a.setZ(k, a.getZ(k) * (1.25 - .55 * t)); a.setX(k, a.getX(k) + .028 * Math.sin(t * Math.PI) - .012); } q.computeVertexNormals(); return q.translate(.085, .135, 0).rotateX(i / arms * Math.PI * 2); }).concat(cyl(.062, .075, .05, 20).clone().rotateZ(-Math.PI / 2).translate(.095, 0, 0)));
  mesh(tyreGeo, dark, 0, 0, 0, spin); mesh(dishGeo, rim, 0, 0, 0, spin); const s = mesh(spokes, rim, 0, 0, 0, spin); s.rotation.y = out < 0 ? Math.PI : 0;
  const n = mesh(geos['rn' + arms] ||= merge([...Array.from({ length: 5 }, (_, i) => cyl(.011, .011, .02, 6).clone().rotateZ(Math.PI / 2).translate(.122, .04, 0).rotateX(i * Math.PI * .4)), cyl(.024, .024, .02, 14).clone().rotateZ(Math.PI / 2).translate(.125, 0, 0), new T.TorusGeometry(.318, .004, 4, 40).rotateY(Math.PI / 2).translate(.137, 0, 0)]), std('#5b6063', .4, .8), 0, 0, 0, spin); n.rotation.y = s.rotation.y;
  mesh(geos.disc ||= merge([cyl(.185, .185, .022, 30).clone().rotateZ(Math.PI / 2), cyl(.09, .09, .05, 18).clone().rotateZ(Math.PI / 2)]), std('#8d9396', .32, .9), out * .035, 0, 0, g); mesh(geos.well ||= cyl(.235, .235, .03, 24).clone().rotateZ(Math.PI / 2), std('#08090a', 1), -out * .03, 0, 0, g);
  mesh(geos.caliper ||= new T.TorusGeometry(.155, .038, 6, 8, 1.1).rotateZ(-.55).rotateY(Math.PI / 2), std(caliper, .4, .2), out * .045, 0, 0, g);
  return g;
}
// Seats, wheel, dashboard and a driver, seen through the glass
function cabin(b, S, k) {
  const [a, f, r, d] = S.cab, belt = Math.max(a[1], d[1]), top = r[1], z = -((f[0] + r[0]) / 2) + .12, dark = std('#1a1a1c', .85), seat = std(k === 'gt' ? '#7a4a2c' : k === 'hatch' ? '#4b4f55' : k === 'muscle' ? '#2a2422' : '#3a332d', .7), h = top - belt;
  for (const x of [-.38, .38]) { mesh(soft(.42, h * .62 + .1, .13), seat, x, belt + h * .27, z + .16, b).rotation.x = -.14; mesh(soft(.24, .13, .09), seat, x, belt + h * .7, z + .23, b); }
  if (k === 'hatch' || k === 'sport') mesh(soft(1.1, h * .5, .12), seat, 0, belt + h * .22, z + .95, b);
  mesh(soft(S.w - .52, .12, .34), dark, 0, belt + .05, -d[0] + .42, b); const w = mesh(geos.steer ||= new T.TorusGeometry(.15, .017, 8, 24), dark, -.38, belt + .1, z - .5, b); w.rotation.x = -.4;
  mesh(soft(.2, .055, .03), dark, 0, top - .07, -r[0] + .12, b);
  const y = top - .165, skin = std('#c08a66', .7), coat = std('#2a3442', .85); // the driver
  mesh(geos.driver ||= new T.SphereGeometry(.098, 16, 12).scale(.86, 1.12, 1), skin, -.38, y, z + .02, b); mesh(geos.hair ||= new T.SphereGeometry(.107, 16, 8, 0, 6.2832, 0, 1.75).scale(.9, 1.1, 1.04).rotateX(.35), std('#1c1512', .9), -.38, y + .012, z + .03, b);
  mesh(soft(.4, .2, .2), coat, -.38, y - .21, z + .05, b); for (const s of [-1, 1]) strut([-.38 + s * .18, y - .2, z], [-.38 + s * .13, belt + .12, z - .46], .07, coat, b);
}
// Parts of one material become one shape, so more detail costs fewer draws. Lamps and printed parts stay apart.
function tidy(b) {
  b.updateMatrixWorld(true); const inv = b.matrixWorld.clone().invert(), sets = new Map();
  for (const m of [...b.children]) { const q = m.material; if (!m.isMesh || q.map || q.detail || q.transparent || q.emissiveIntensity > 1 && q.emissive.getHex()) continue; const g = m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)); if (!sets.has(q)) sets.set(q, []); sets.get(q).push(g); b.remove(m); }
  for (const [q, l] of sets) mesh(merge(l), q, 0, 0, 0, b);
}
function playerCar(i) {
  const C = GARAGE[i], S = SHAPES[C.kind], k = C.kind, P = PANELS[k], g = new T.Group(), shell = new T.Group(), b = new T.Group(), big = k === 'pickup' ? 1.26 : k === 'hatch' ? .95 : 1.03;
  g.add(shell); g.shell = shell; shell.add(b); b.position.y = k === 'pickup' ? .16 : 0;
  const paint = carPaint(C.paint), trim = std(C.trim, .3, .35), dark = std('#101213', .55, .2), black = std('#050606', .9), chrome = std('#d5dadd', .16, 1), glass = carGlass();
  const nose = Math.max(...S.body.map(p => p[p.length - 2])) + .05, tail = Math.min(...S.body.map(p => p[0])) - .05, both = (f, d) => { for (const s of [-1, 1]) f(s * d, s); };
  const put = (w, h, d, mat, x, y, z, n, back) => mesh(soft(w, h, d, n, back), mat, x, y, z, b), round = (r, mat, x, y, z, d = .1) => { const m = mesh(cyl(r, r, d, 28), mat, x, y, z, b); m.rotation.x = z < 0 ? -Math.PI / 2 : Math.PI / 2; return m; };
  const red = lamp('tail', '#ff0a04', 1.5, '#5a0a08'), redRound = lamp('bowl', '#ff0a04', 1.5, '#5a0a08'), white = lamp('eyes', '#f4f8ff', 2.6, '#c9d2d8'), whiteRound = lamp('bowl', '#fff1d8', 2.6, '#d8dcdc'), amber = std('#b85a10', .15, .1, { emissive: '#ff7a10', emissiveIntensity: .5 }), clear = std('#d9dcdc', .12, .3); g.stop = [red, redRound];
  coachwork(k, S, bodyPaint(i), k === 'hatch' ? trim : paint, glass, b, P.y); contact(g, S.w, nose - tail); cabin(b, S, k);
  const side = (s, y) => sideOf[k + 'B'](s, y), rear = -tail; // half width of the body at a place along it
  put(S.w - .5, .12, nose - tail - .5, black, 0, .3, -(nose + tail) / 2);
  both((_, s) => { // handles, mirrors, sills, fuel flap side and mud flaps
    const hy = P.y + .055, hz = -(P.door[0] + .2); put(.03, .032, .2, chrome, s * (side(-hz, hy) + .012), hy, hz); put(.012, .05, .15, black, s * (side(-hz, hy) + .002), hy - .012, hz);
    const mx = S.cab[3][0] - .3, my = S.cab[3][1] + .16; put(.19, .13, .13, paint, s * (side(mx, S.cab[3][1]) + .06), my, -mx, 1, .02); put(.15, .095, .012, std('#aebbc2', .03, 1), s * (side(mx, S.cab[3][1]) + .06), my, -mx + .068); put(.12, .03, .05, dark, s * (side(mx, S.cab[3][1]) - .05), my - .05, -mx);
    put(.09, .1, S.at[0] - S.at[1] - .92, dark, s * (S.w / 2 - .06), .29, -(S.at[0] + S.at[1]) / 2); put(.2, .15, .02, black, s * (S.w / 2 - .17), .27, -S.at[1] + .5);
  }, 1);
  const no = plate({ muscle: 'GAVEL 1', gt: 'AUD1T', hatch: 'UNPAID', sport: 'S1GNED', pickup: 'OVERT1ME' }[k]), py = { muscle: .6, gt: .56, hatch: .62, sport: .56, pickup: .66 }[k];
  put(.56, .17, .03, dark, 0, py, rear - .025); mesh(box(.46, .11, .012), no, 0, py, rear - .003, b); mesh(box(.46, .11, .012), no, 0, k === 'gt' ? .47 : k === 'pickup' ? .6 : .43, -nose - .1, b).rotation.y = Math.PI;
  both(x => { put(.035, .02, .03, clear, x, py + .095, rear - .02); }, .12);
  { const [w1, w2] = [S.cab[3], S.cab[2]]; for (const x of [-.44, .2]) { const t = .1, m = strut([x, w1[1] + .055, -w1[0] - .02], [x + .5, w1[1] + (w2[1] - w1[1]) * t + .07, -(w1[0] + (w2[0] - w1[0]) * t) - .02], .016, black, b); } } // wipers
  const lights = (w, h, x, y, mat = red) => { put(w + .05, h + .05, .08, black, x, y, rear - .05); mesh(soft(w, h, .06), mat, x, y, rear - .015, b); };
  if (k === 'muscle') {
    put(1.56, .26, .1, black, 0, .64, -nose + .01); kit('muscleGrille', std('#6a7276', .28, .9), b, [.55, .585, .62, .655, .69, .725].map(y => [.84, .012, .03, 0, y, -nose - .045])); put(.16, .07, .03, chrome, 0, .64, -nose - .07);
    both(x => { round(.125, whiteRound, x, .64, -nose - .05); round(.155, chrome, x, .64, -nose - .015); put(.13, .06, .05, amber, Math.sign(x) * .8, .47, -nose - .02); }, .58);
    put(1.72, .13, .17, chrome, 0, .45, -nose - .02, 12, .16); put(1.66, .1, .24, dark, 0, .32, -nose + .06, 12, .14); both(x => put(.07, .15, .06, dark, x, .46, -nose - .1), .36);
    put(1.74, .13, .16, chrome, 0, .45, rear + .02, 12, -.16); put(1.6, .16, .16, dark, 0, .33, rear - .05, 12, -.12); both(x => put(.07, .16, .06, dark, x, .46, rear + .1), .4);
    put(1.5, .22, .07, black, 0, .77, rear - .05); both((x, s) => { for (const d of [0, .175, .35]) lights(.14, .13, x + s * d, .78); put(.07, .1, .05, clear, s * .27, .78, rear - .01); }, .37); put(.12, .05, .02, chrome, 0, .79, rear - .008);
    put(.66, .13, .98, paint, 0, 1.02, -1.3); put(.54, .075, .05, black, 0, 1.03, -1.79); kit('muscleScoop', chrome, b, [[.5, .012, .02, 0, 1.03, -1.81]]);
    put(1.64, .06, .27, paint, 0, 1.035, 2.05, 10, -.05).rotation.x = .1; both(x => put(.1, .1, .2, paint, x, .985, 2.02), .6);
  } else if (k === 'gt') {
    both((x, s) => { const l = put(.52, .1, .12, black, x, .62, -nose + .19); l.rotation.y = -s * .35; const e = mesh(soft(.46, .06, .1), white, x, .625, -nose + .165, b); e.rotation.y = Math.PI - s * .35; put(.05, .09, 2.1, trim, s * (side(0, .43) + .005), .43, 0); put(.05, .19, .36, black, s * (side(-1.0, .7) - .005), .68, .82); for (const d of [0, .1, .2]) put(.06, .02, .34, dark, s * (side(-1, .7) + .002), .61 + d * .7, .82); }, .65);
    put(1.36, .16, .12, black, 0, .38, -nose + .03, 10, .1); kit('gtMesh', std('#3a4043', .4, .8), b, [.34, .38, .42].map(y => [1.1, .01, .02, 0, y, -nose - .035])); put(1.8, .045, .32, dark, 0, .25, -nose + .12, 12, .2);
    put(1.66, .13, .07, black, 0, .76, rear - .03, 10, -.04); mesh(soft(1.58, .075, .06, 10, -.04), red, 0, .765, rear, b); put(1.5, .24, .18, dark, 0, .36, rear - .04, 10, -.08); both(x => { for (const d of [0, .16, .32]) put(.02, .15, .24, black, x + d * Math.sign(x), .31, rear + .02); }, .32);
    const w = put(1.62, .045, .32, paint, 0, 1.05, 2.02, 10, -.06); w.rotation.x = -.18; for (let n = 0; n < 5; n++) put(1.02 - n * .05, .03, .08, black, 0, 1.2 - n * .052, .98 + n * .19); both(x => { put(.26, .025, .3, black, x, .81, -1.2).rotation.x = -.09; }, .42);
  } else if (k === 'hatch') {
    both((x, s) => { round(.165, whiteRound, x, .74, -nose - .01); round(.2, chrome, x, .74, -nose + .035); lights(.13, .24, s * .74, .94); put(.13, .08, .06, amber, s * .74, .765, rear - .012); put(.13, .07, .06, clear, s * .74, .685, rear - .012); put(.035, .1, 2.2, trim, s * (side(0, .56) + .006), .56, 0); }, .62);
    put(.86, .17, .08, black, 0, .74, -nose + .03); kit('hatchGrille', chrome, b, [.69, .74, .79].map(y => [.78, .012, .02, 0, y, -nose - .012])); put(1.62, .17, .16, trim, 0, .46, -nose - .01, 12, .16); put(1.62, .17, .16, trim, 0, .44, rear + .02, 12, -.14);
    put(1.3, .045, .34, trim, 0, 1.6, 1.62, 8, -.05); put(.34, .025, .02, black, 0, 1.56, 1.8); mesh(soft(.3, .025, .02), red, 0, 1.6, 1.8, b); put(.02, .02, .42, black, .1, 1.22, 1.86).rotation.set(0, 1.35, .1);
    both(x => { put(.045, .045, 1.5, chrome, x, 1.67, .55); }, .5); for (const z of [.1, .95]) put(1.12, .045, .06, chrome, 0, 1.69, z); put(.82, .2, .6, std('#7a4a2c', .75), 0, 1.81, .52); both(x => { put(.045, .215, .62, std('#3a2415', .8), x, 1.81, .52); }, .22); put(.16, .03, .04, chrome, 0, 1.83, .84);
  } else if (k === 'sport') {
    both((x, s) => { put(.5, .19, .1, black, x, .72, -nose + .025); const e = mesh(soft(.44, .13, .09), white, x, .72, -nose + .005, b); e.rotation.y = Math.PI; for (const d of [1, .6]) { round(.13, black, x * d, .78, rear - .04); round(.108, redRound, x * d, .78, rear - .01); } round(.15, dark, x * .84, .4, -nose - .005); round(.11, whiteRound, x * .84, .4, -nose - .03); put(.05, .19, .44, paint, x * 1.45, 1.44, 2.02); put(.045, .42, .26, dark, x, 1.22, 2.02); put(.016, .04, 2.9, trim, s * (side(0, .56) + .004), .54, 0); }, .68);
    put(.8, .17, .08, black, 0, .7, -nose + .02); kit('sportGrille', std('#6a7276', .3, .9), b, [.65, .7, .75].map(y => [.72, .012, .02, 0, y, -nose - .025])); put(1.1, .2, .12, black, 0, .42, -nose + .01); put(1.74, .05, .34, dark, 0, .25, -nose + .05, 12, .2); put(1.62, .1, .12, paint, 0, .56, -nose, 12, .13);
    put(1.66, .13, .16, paint, 0, .47, rear + .01, 12, -.14); put(1.5, .16, .18, dark, 0, .34, rear - .04, 10, -.1); put(1.78, .05, .4, paint, 0, 1.43, 2.02, 6, 0).rotation.x = .08; put(.5, .1, .36, dark, 0, 1.53, -.1); put(.6, .075, .46, black, 0, 1.025, -1.35).rotation.x = .04; mesh(soft(.36, .025, .02), red, 0, 1.37, 1.12, b);
  } else {
    put(1.6, .05, 1.72, black, 0, 1.17, 1.44); for (let x = -.7; x < .75; x += .14) put(.05, .02, 1.68, dark, x, 1.2, 1.44);
    both((x, s) => { put(.12, .15, 1.86, paint, x, 1.18, 1.44); put(.13, .1, 2, trim, s * (S.w / 2 - .02), .3, 0); }, S.w / 2 - .12); put(1.74, .16, .09, paint, 0, 1.18, 2.36); put(.26, .06, .02, black, 0, 1.02, rear - .015);
    const sp = mesh(tyreGeo, std('#141516', .92), -.3, 1.4, 1.7, b); sp.scale.setScalar(.86); put(.7, .32, .5, std('#b03222', .45, .3), .32, 1.32, 1.0); put(.72, .04, .52, dark, .32, 1.46, 1.0); put(.12, .06, .02, chrome, .32, 1.4, 1.26);
    both((x, s) => { mesh(cyl(.042, .042, .8, 14), chrome, x, 1.5, .72, b); put(.48, .23, .1, black, x * .95, .8, -nose + .03); const e = mesh(soft(.42, .17, .1), white, x * .95, .8, -nose + .012, b); e.rotation.y = Math.PI; lights(.12, .22, s * .84, .96); put(.12, .07, .06, amber, s * .84, .8, rear - .012); put(.12, .06, .06, clear, s * .84, .73, rear - .012); mesh(cyl(.042, .042, .6, 14), chrome, x * .55, .72, -nose - .14, b); }, .74);
    mesh(cyl(.042, .042, 1.52, 14), chrome, 0, 1.9, .72, b).rotation.z = Math.PI / 2; for (const x of [-.5, -.17, .17, .5]) { round(.125, black, x, 2.02, .7, .08); const m = round(.108, whiteRound, x, 2.02, .655); m.rotation.x = -Math.PI / 2; } put(.9, .26, .08, black, 0, .78, -nose + .03); kit('pickupGrille', chrome, b, [.71, .78, .85].map(y => [.82, .022, .03, 0, y, -nose - .02])); mesh(cyl(.045, .045, 1.2, 14), chrome, 0, .9, -nose - .14, b).rotation.z = Math.PI / 2;
    put(1.9, .2, .2, trim, 0, .46, -nose - .01, 12, .12); put(1.86, .17, .18, chrome, 0, .46, rear + .03, 12, -.08); put(.9, .02, .15, black, 0, .55, rear + .03); mesh(new T.SphereGeometry(.035, 12, 8), chrome, 0, .56, rear + .16, b);
  }
  if (k !== 'hatch' && k !== 'gt') both((_, s) => { for (const c of S.at) mesh(flareGeo, k === 'pickup' ? trim : paint, s * (side(c, .8) - .045), .36, -c, b); }, 1);
  put(.02, .02, .05, black, S.w * .3, S.roof[1][1] + .02, .5); // aerial
  const pipes = k === 'gt' ? [-.2, .2] : k === 'sport' || k === 'hatch' ? [.5] : [-.5, .5], tip = geos.tip ||= lathe([[.052, -.14], [.066, -.14], [.07, .13], [.064, .145], [.055, .13], [.05, -.1]], 22).rotateY(-Math.PI / 2);
  for (const x of pipes) { mesh(tip, std('#a9afb2', .2, 1, { side: T.DoubleSide }), x, .27, rear - .03, b); round(.05, black, x, .27, rear - .05, .06); }
  const rim = { muscle: ['#c9ced2', 5, '#b3231a'], gt: ['#dfe3e6', 10, '#d8b02a'], hatch: ['#f1eee4', 8, '#3a4048'], sport: ['#c79a3e', 6, '#b3231a'], pickup: ['#8b9194', 6, '#3a4048'] }[k];
  g.wheels = [[-1, S.at[0]], [1, S.at[0]], [-1, S.at[1]], [1, S.at[1]]].map(([s, z]) => roadWheel(g, s * (S.w / 2 - .1), .37 * big, -z, big, ...rim));
  tidy(b);
  g.fire = pipes.map(x => { const m = new T.Mesh(new T.ConeGeometry(.13, 1.15, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, .57), new T.MeshBasicMaterial({ color: '#3f8dff', transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.position.set(x, .27, rear + .09); m.visible = false; b.add(m); return m; });
  return g;
}
