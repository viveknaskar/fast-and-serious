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
const flareGeo = new T.TorusGeometry(.47, .07, 8, 22, Math.PI).rotateY(Math.PI / 2);
function playerCar(i) {
  const C = GARAGE[i], S = SHAPES[C.kind], k = C.kind, g = new T.Group(), shell = new T.Group(), b = new T.Group(), big = k === 'pickup' ? 1.26 : k === 'hatch' ? .95 : 1.03;
  g.add(shell); g.shell = shell; shell.add(b); b.position.y = k === 'pickup' ? .16 : 0;
  const paint = carPaint(C.paint), trim = std(C.trim, .3, .35), dark = std('#0d0f10', .6, .2), chrome = std('#d5dadd', .16, 1), glass = std('#0b1216', .06, .6, { envMapIntensity: 1.7 });
  const nose = Math.max(...S.body.map(p => p[p.length - 2])) + .05, tail = Math.min(...S.body.map(p => p[0])) - .05, hw = S.w / 2, both = (f, d) => { for (const s of [-1, 1]) f(s * d, s); };
  const round = (r, mat, x, y, z, d = .1) => { mesh(cyl(r, r, d, 22), mat, x, y, z, b).rotation.x = Math.PI / 2; };
  coachwork(k, S, paint, k === 'hatch' ? trim : paint, glass, b); contact(g, S.w, nose - tail);
  mesh(box(S.w - .12, .12, nose - tail - .4), dark, 0, .3, -(nose + tail) / 2, b);
  both(x => { mesh(box(.03, .5, .025), dark, x, .67, -.72, b); mesh(box(.03, .5, .025), dark, x, .67, .62, b); mesh(box(.035, .04, .2), chrome, x, .8, .42, b); mesh(box(.2, .13, .12), paint, x * 1.06, S.cab[0][1] + .12, -.72, b); mesh(box(.05, .09, S.at[0] - S.at[1] - 1), dark, x, .3, -.02, b); }, hw);
  mesh(box(.5, .13, .03), std('#e9e6d8', .7), 0, .48, -tail + .06, b);
  // Shared small parts: front plate, lower lip, lamp housings and wipers
  kit(k + 'Lip', dark, b, [[S.w - .2, .06, .3, 0, .27, -nose + .16], [.52, .012, .02, .32, S.cab[3][1] + .05, -S.cab[3][0] - .02], [S.w - .36, .14, .14, 0, .38, tail * -1 - .04]]);
  mesh(box(.46, .11, .03), std('#e9e6d8', .7), 0, k === 'gt' ? .49 : k === 'pickup' ? .62 : .45, -nose - (k === 'pickup' ? .1 : .1), b);
  if (k === 'muscle') {
    kit('muscleGrille', std('#4c5357', .3, .9), b, [.55, .6, .68, .73].map(y => [.84, .014, .03, 0, y, -nose - .05])); kit('muscleBadge', chrome, b, [[.16, .07, .03, 0, .64, -nose - .07]]);
    kit('muscleSide', glow('#ff9a2c', 1.1), b, [[.16, .06, .06, .74, .36, -nose + .04]]); kit('muscleChin', paint, b, [[1.62, .09, .2, 0, .34, -nose + .08]]);
    for (const x of [-.24, .24]) mesh(profile('ps', S.body.map(p => p.length === 4 ? [p[0], p[1] + .066, p[2], p[3] + .066] : [p[0] * 1.004, p[1] + .066]), .26, 0), trim, x, 0, 0, b);
    mesh(box(1.5, .24, .1), dark, 0, .64, -nose, b); both(x => { round(.12, glow('#fff3d6', 3), x, .64, -nose - .05); round(.155, chrome, x, .64, -nose - .01); }, .58); mesh(box(1.7, .1, .16), chrome, 0, .45, -nose, b); mesh(box(1.7, .1, .14), chrome, 0, .5, -tail + .02, b);
    mesh(box(.62, .15, .95), dark, 0, 1.0, -1.3, b); mesh(box(.5, .06, .06), chrome, 0, 1.03, -1.78, b); both(x => { for (const d of [0, .2, .4]) mesh(box(.13, .15, .07), glow('#ff1a10', 2.4), x + Math.sign(x) * d, .76, -tail + .01, b); }, .34);
    mesh(box(1.66, .07, .26), paint, 0, 1.0, 2.1, b); both(x => { for (const z of [-S.at[0], -S.at[1]]) mesh(flareGeo, paint, x, .36, z, b); }, hw - .02);
  } else if (k === 'gt') {
    both(x => { const l = mesh(box(.5, .06, .1), glow('#eaf6ff', 3.4), x, .62, -nose + .2, b); l.rotation.y = -Math.sign(x) * .35; mesh(box(.05, .1, 2.3), trim, x * 1.52, .44, 0, b); mesh(box(.04, .2, .42), dark, x * 1.5, .66, 1.02, b); }, .65);
    mesh(box(1.3, .15, .1), dark, 0, .38, -nose + .02, b); mesh(box(1.9, .05, .3), dark, 0, .25, -nose + .1, b); mesh(box(1.62, .07, .08), glow('#ff1a10', 3), 0, .76, -tail - .02, b); mesh(box(1.4, .2, .16), dark, 0, .36, -tail - .02, b);
    const w = mesh(box(1.6, .05, .3), paint, 0, 1.04, 2.02, b); w.rotation.x = -.22; for (let n = 0; n < 4; n++) mesh(box(1.0 - n * .07, .03, .07), dark, 0, 1.17 - n * .055, .98 + n * .2, b); both(x => { mesh(box(.26, .03, .3), dark, x, .8, -1.2, b).rotation.x = -.09; }, .42);
  } else if (k === 'hatch') {
    both(x => { round(.16, glow('#fff3d6', 3), x, .74, -nose + .01); round(.2, chrome, x, .74, -nose + .05); mesh(box(.14, .4, .08), glow('#ff1a10', 2.4), x * 1.16, .84, -tail - .02, b); }, .62); mesh(box(.8, .15, .08), dark, 0, .74, -nose + .03, b); mesh(box(1.64, .17, .14), trim, 0, .46, -nose, b); mesh(box(1.64, .17, .14), trim, 0, .46, -tail - .03, b);
    both(x => { mesh(box(.03, .1, 2.5), trim, x, .56, 0, b); }, hw + .005); mesh(box(1.3, .05, .34), trim, 0, 1.6, 1.62, b); both(x => { mesh(box(.05, .06, 1.5), chrome, x, 1.66, .55, b); }, .5); for (const z of [.1, .95]) mesh(box(1.12, .05, .06), chrome, 0, 1.69, z, b); mesh(box(.8, .2, .6), std('#8a5a36', .8), 0, 1.81, .52, b); round(.13, trim, 0, .98, -1.2, .1);
  } else if (k === 'sport') {
    both(x => { mesh(box(.46, .15, .09), glow('#eaf6ff', 3), x, .72, -nose + .02, b); round(.105, glow('#ff1a10', 2.6), x, .78, -tail - .01); round(.105, glow('#ff1a10', 2.6), x * .62, .78, -tail - .01); round(.15, dark, x * .8, .4, -nose + .02); round(.11, glow('#ffe9a8', 1.6), x * .8, .4, -nose - .01); }, .68);
    mesh(box(.72, .16, .08), dark, 0, .7, -nose + .02, b); mesh(box(1.1, .2, .1), dark, 0, .42, -nose + .01, b); mesh(box(1.8, .05, .3), dark, 0, .25, -nose + .02, b); mesh(box(1.78, .06, .4), paint, 0, 1.42, 2.02, b); both(x => { mesh(box(.05, .44, .3), dark, x, 1.22, 2.02, b); mesh(box(.05, .2, .44), paint, x * 1.45, 1.44, 2.02, b); }, .62);
    mesh(box(.5, .12, .36), dark, 0, 1.54, -.1, b); mesh(box(.64, .1, .5), dark, 0, .99, -1.35, b); both(x => { for (const z of [-S.at[0], -S.at[1]]) mesh(flareGeo, paint, x, .36, z, b); mesh(box(.02, .05, 3), trim, x + Math.sign(x) * .01, .56, 0, b); }, hw - .02);
  } else {
    mesh(box(1.62, .05, 1.72), dark, 0, 1.12, 1.44, b); both(x => { mesh(box(.12, .16, 1.86), paint, x, 1.18, 1.44, b); for (const z of [-S.at[0], -S.at[1]]) mesh(flareGeo, trim, x * 1.1, .36, z, b); mesh(box(.12, .1, 2), trim, x * 1.12, .3, 0, b); }, hw - .12); mesh(box(1.72, .16, .1), paint, 0, 1.18, 2.36, b);
    mesh(cyl(.3, .3, .24, 22), dark, -.3, 1.36, 1.7, b).rotation.z = Math.PI / 2; mesh(box(.7, .34, .5), std('#c23b26', .5, .3), .32, 1.3, 1.0, b); both(x => { mesh(cyl(.045, .045, .8, 10), chrome, x, 1.5, .72, b); mesh(box(.42, .18, .1), glow('#fff3d6', 3), x * .95, .8, -nose + .03, b); mesh(box(.13, .34, .08), glow('#ff1a10', 2.4), x * 1.12, .86, -tail - .02, b); mesh(cyl(.045, .045, .6, 10), chrome, x * .55, .72, -nose - .14, b); }, .74);
    mesh(cyl(.045, .045, 1.52, 10), chrome, 0, 1.9, .72, b).rotation.z = Math.PI / 2; for (const x of [-.5, -.17, .17, .5]) round(.11, glow('#fff3d6', 2.6), x, 2.02, .68); mesh(box(.84, .24, .08), dark, 0, .78, -nose + .03, b); mesh(cyl(.05, .05, 1.2, 10), chrome, 0, .9, -nose - .14, b).rotation.z = Math.PI / 2; mesh(box(1.9, .2, .18), trim, 0, .46, -nose, b); mesh(box(1.9, .18, .16), trim, 0, .46, -tail - .03, b);
  }
  const pipes = k === 'gt' ? [-.2, .2] : k === 'sport' || k === 'hatch' ? [.5] : [-.5, .5]; for (const x of pipes) round(.075, chrome, x, .3, -tail, .3);
  const rim = { muscle: ['#c9ced2', 5], gt: ['#e3e7ea', 7], hatch: ['#f4f1e6', 4], sport: ['#d2a84a', 6], pickup: ['#8b9194', 3] }[k];
  g.wheels = [[-1, S.at[0]], [1, S.at[0]], [-1, S.at[1]], [1, S.at[1]]].map(([s, z]) => wheel(g, s * (hw - .1), .37 * big, -z, big, ...rim));
  g.fire = pipes.map(x => { const m = new T.Mesh(new T.ConeGeometry(.13, 1.15, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, .57), new T.MeshBasicMaterial({ color: '#3f8dff', transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.position.set(x, .3, -tail + .12); m.visible = false; b.add(m); return m; });
  return g;
}
