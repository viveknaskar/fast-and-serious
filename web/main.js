// ── Jobs: words, scoring text and per-job camera ───────────────────────────────────────────────
const JOBS = [
  { name: 'Quarter mile', task: 'Beat the yellow car', brief: 'Beat the yellow car to the finish line.', memo: 'Risk level: moderate.', act: 'Shift up', cam: [6.6, 2.3, 60],
    steps: ['Hold {gas} during the countdown, and keep holding it.', 'Watch the white bar. When it reaches green, press {act} to change gear. Do this five times.', 'From gear 3, also hold {nitro} for extra speed.'],
    rules: ['Cross the finish line before the yellow car.', 'The yellow car gets there first. Changing gear too early slows you down.', 'A good start and each gear change in the green is a perfect move. 4 perfect moves: 2 stars. 5 or more: 3 stars.'] },
  { name: 'The truck job', task: 'Take 5 crates from the truck', brief: 'Collect 5 crates from the moving truck before time runs out.', memo: 'Contents: toasters. We did not choose the cargo.', cam: [8.6, 3.3, 60],
    steps: ['Hold {gas} to catch the truck.', 'Stay in the yellow box behind it until you get a crate. Each crate takes 1.5 seconds.', 'The truck changes lanes. Follow it with short taps of {left} {right}. Let go of {gas} if you get too close, and steer around cars and barrels.'],
    rules: ['Collect 5 crates in 100 seconds.', 'Time runs out, the truck gets 320 m ahead, or crashes wreck your car.', 'Finish with 40 seconds left: 2 stars. With 65 seconds left: 3 stars.'] },
  { name: 'Sideways pass', task: 'Score 6,000 drift points', brief: 'Slide around the bends and score 6,000 points on the way down the hill.', memo: 'Tyres are deducted from your pay.', act: 'Slide', cam: [7.6, 3, 62],
    steps: ['Hold {gas}. Slow down a little before each bend.', 'In a bend, hold {act} and steer the same way as the bend. That is a slide, and it scores points.', 'If you slide too far in, let go of the steering for a moment. Hitting the guard rail loses the points from that slide.'],
    rules: ['Have 6,000 points when you reach the bottom of the hill, or when the 105 seconds run out. The more you slide, the more each slide scores, up to 4 times. Hitting the rail puts it back to 1.', 'You have fewer than 6,000 points at the end, or the rail wrecks your car. Sliding on a straight scores nothing.', '10,000 points: 2 stars. 14,000 points: 3 stars.'] },
  { name: 'Safe driving', task: 'Wreck 12 police cars', brief: 'You are pulling a heavy safe. Swing it into 12 police cars before the bridge.', memo: 'Yes, that is why it is called safe driving.', act: 'Whip', cam: [19, 8.6, 58],
    steps: ['Hold {gas}. The safe is behind your car, and police cars come up beside it.', 'When a police car is beside the safe, steer toward it and press {act}. The safe swings and hits it.', 'Drive around the police cars parked on the road.'],
    rules: ['Wreck 12 police cars before the bridge, 2,400 m away. You win as soon as you wreck the 12th. Parked ones count too, if the safe hits them.', 'You reach the bridge with fewer than 12, or your own car is wrecked. Hitting a police car with your car does not count.', 'Wreck the 12th with 600 m left to the bridge: 2 stars. With 1,200 m left: 3 stars.'] },
  { name: 'Endless runway', task: 'Hook both wings, then drive into the plane', brief: 'Drive under each wing to hook it, then drive into the back of the plane before it takes off.', memo: 'Nobody has ever measured this runway.', cam: [10.5, 4.2, 62],
    steps: ['Hold {gas} and {nitro} to catch the plane. Stay in the yellow box under one wing until it says Hooked.', 'Press {brake} to drop behind the plane, cross over, and do the same under the other wing.', 'Drop behind the plane again, line up with the middle, and drive up the ramp with {gas} and {nitro}.'],
    rules: ['Hook both wings, then get onto the ramp, all within 75 seconds. The ramp stays shut until both wings are hooked.', 'The plane takes off without you, or your car is wrecked. Watch for falling cargo and jeeps.', 'Finish with 14 seconds left: 2 stars. With 28 seconds left: 3 stars.'] },
  { name: 'Window shopping', task: 'Make 2 jumps, then stop in tower 3', brief: 'Drive out of the window and land in the next tower. Do it twice, then stop in tower 3.', memo: 'Parking validation is not available.', cam: [7.4, 2.7, 64],
    steps: ['Hold {gas} and {nitro}. Drive around the displays and straight out of the window.', 'In the air, keep the car flat. Hold {gas} to lift the front. Let go to lower it.', 'In tower 3, press {brake}. Stop after the first striped line and before the edge.'],
    rules: ['Make both jumps, then stop completely in tower 3 before the edge.', 'You jump too slowly and fall short, drive off the last edge, or wreck the car. Displays, walls and landings that are not flat damage it.', 'Stop within 20 m of the edge: 2 stars. Within 8 m: 3 stars.'] },
  { name: 'Ice breaker', task: 'Outrun the submarine, then jump the gap', brief: 'A submarine is chasing you. Stay ahead of it, reach the ramp and jump the gap.', memo: 'The submarine is also very serious.', cam: [10, 4.4, 62],
    steps: ['Hold {gas}. Ice is slippery, so steer early.', 'Drive around the dark holes. A red lane means a torpedo is coming, so leave that lane. Halfway, a second submarine comes up through the ice.', 'At the end, drive up the middle of the ramp as fast as you can. Hold {nitro}.'],
    rules: ['Stay ahead of the submarine for 2,500 m, then jump the gap and land on the other side.', 'The submarine catches you, you fall into the gap, or your car is wrecked. Holes, torpedoes, walls and the second submarine damage it.', 'Land with 45% of the car bar left: 2 stars. With 65% left: 3 stars.'] },
];
// {gas} and friends become the key to press, or the button name on a touch screen.
const touchy = () => document.body.classList.contains('touch');
const say = t => t.replace(/\{(\w+)\}/g, (_, k) => `<kbd>${(touchy() ? { gas: 'Gas', brake: 'Brake', left: '←', right: '→', nitro: 'Nitro', act: JOBS[level]?.act } : { gas: '↑', brake: '↓', left: '←', right: '→', nitro: 'Shift', act: 'Space' })[k]}</kbd>`);
// What the player should do right now, read from the live game state.
const turn = d => d > 0 ? '{right}' : '{left}';
// The nearest thing on the car's path, and which way is clear: -1 left, 1 right, 0 nothing there
function dodge(S, look, half, lag, wide) {
  const x = S[5] + S[9] * lag, z = S[7]; let best = look, way = 0, what = 0, at = 0, room = 0, hit = 0;
  for (let i = 1; i < 48; i++) {
    const o = 64 + i * 12, w = wide(S, o), dz = S[o + 3] - z; if (!w || dz < -3 || dz > best || Math.abs(S[o + 1] - x) > w) continue;
    best = dz; what = S[o]; at = S[o + 1]; room = w; hit = o; way = x >= S[o + 1] ? 1 : -1; if (Math.abs(S[o + 1] + way * w) > half - 1.2) way = -way;
  }
  // Another one right where that would take the car: go the other way if it is free
  const free = side => { const to = at + side * room; if (Math.abs(to) > half - 1.2) return false; for (let i = 1; i < 48; i++) { const o = 64 + i * 12, w = wide(S, o), dz = S[o + 3] - z; if (w && o !== hit && dz > -5 && dz < look && Math.abs(S[o + 1] - to) < w - .6) return false; } return true; };
  if (way && !free(way) && free(-way)) way = -way;
  return { way, what, far: best, stuck: way !== 0 && !free(way) };
}
// A tip must make sense on its own, so a slow car is also told to hold the gas
function coach(S) {
  const t = tip(S), slow = S[8] < [0, 24, 23, 18, 36, 25, 34][level];
  return S[2] === 1 && slow && S[27] > .5 && !last_i.gas && !/\{gas\}|\{brake\}/.test(t) ? 'Hold {gas}. ' + t.replace(/^.*(?=Steer)/, '') : t;
}
function tip(S) {
  const z = S[7], x = S[5], v = S[8], e = 64;
  if (S[2] === 0 && level) return 'Get ready. Hold {gas}';
  switch (level) {
    case 0: return S[2] === 0 ? 'Keep holding {gas}' : S[14] >= .8 - [0, .16, .08, .07, .045, .03, 0][S[15]] && S[15] < 6 ? 'Press {act} now' : S[15] >= 3 && S[16] > .03 ? 'Hold {gas} and {nitro}' : S[15] > 5 ? 'Keep holding {gas}' : 'Hold {gas}. Get ready to press {act}';
    case 1: { const gap = S[e + 3] - z - 2.2, dx = Math.max(-5, Math.min(5, S[e + 1])) - x - S[9] * .35, d = dodge(S, Math.max(26, (v - 18) * 1.6), 8, .25, (S, o) => S[o] === 4 ? 2.4 : S[o] === 2 ? 3.1 : 0);
      if (gap < -3) return 'You passed the truck. Press {brake}'; if (d.way) return `${d.what === 4 ? 'Barrel' : 'Car'} ahead. ${d.stuck && d.what === 2 ? 'Press {brake}' : 'Steer ' + turn(d.way)}`; if (Math.abs(x + S[9] * .35) > 6.4) return `Steer ${turn(-x)}, away from the rail`; if (gap < 3 && Math.abs(dx) < 2.6) return 'Too close. Press {brake}'; if (gap > 45) return 'Hold {gas} to catch the truck';
      if (gap < 20 && v - S[e + 5] > 1.5 + gap * .45) return 'Closing too fast. Press {brake}'; if (Math.abs(dx) > 1.5) return `Get behind the truck. Steer ${turn(dx)}`; return gap > 9 ? 'Closer. Hold {gas}' : v > S[e + 5] + 2 ? 'Good. Let go of {gas} for a moment' : 'Good. Stay in the yellow box'; }
    case 2: { const k = core.curve(2, z + v * .3), n = core.curve(2, z + 60), side = Math.sign(k), at = (x + S[9] * .35) * side; if (v < 12) return 'Hold {gas}';
      if (Math.abs(k) > .004) { if (at > 1.5) return `Too far in. Let go of ${turn(k)}`; return v > 31 ? `Too fast. Hold {act}, ${turn(k)} and {brake}` : `Slide. Hold {act} and ${turn(k)}`; }
      if (Math.abs(x) > 2) return `Steer ${turn(-x)} to the middle`; return Math.abs(n) > .004 && v > 29 ? `Bend to the ${n > 0 ? 'right' : 'left'} coming. Press {brake}` : 'Hold {gas} until the next bend'; }
    case 3: { const d = dodge(S, 60, 10, .15, (S, o) => S[o] === 5 && S[o + 7] === 2 ? 3.6 : 0); if (d.way) return `Parked police car ahead. Steer ${turn(d.way)}`;
      for (let i = 4; i < 48; i++) { const o = e + i * 12; if (S[o] === 5 && S[o + 7] === 1 && Math.abs(S[o + 3] - S[e + 3]) < 5) return `Police car beside the safe. Hold ${turn(S[o + 1] - S[e + 1])} and press {act}`; } return 'Hold {gas}. Wait for a police car'; }
    case 4: { const tail = S[e + 3], pv = S[e + 5], m = S[21] | 0, beside = z > tail - 5;
      if (S[39] > 0) return 'You are in'; if (m === 3 && !beside) return Math.abs(x + S[9] * .35) > 1.8 ? `Steer ${turn(-x - S[9] * .35)} to line up with the ramp` : 'Hold {gas} and {nitro}. Drive up the ramp';
      const w = m === 1 ? 11 : m === 2 ? -11 : x < 0 ? -11 : 11, d = tail + 17 - z; if (m === 3 || (x * w < 0 && beside)) return Math.abs(x) < 5 ? `Steer ${turn(x)} away from the plane` : m === 3 ? 'Both wings hooked. Press {brake} to drop behind the plane' : 'Press {brake} to drop behind the plane';
      const px = x + S[9] * .35, dv = v - pv, c = dodge(S, 45, 24, .35, (S, o) => S[o] === 10 ? 2.8 : 0); if (c.way) return `Cargo ahead. Steer ${turn(c.way)}`;
      if (Math.abs(px - w) > 2.2) return `Steer ${turn(w - px)} to the yellow box under the ${w < 0 ? 'left' : 'right'} wing`; if (d < -4 || dv > 3 + Math.max(0, d) * .45) return 'Too fast. Press {brake}'; if (d > 14) return 'Hold {gas} and {nitro} to catch up'; return d > 4 ? 'Hold {gas}. The yellow box is just ahead' : 'Good. Stay in the yellow box'; }
    case 5: { if (S[27] < .5) return S[12] > .08 ? 'Front too high. Let go of {gas}' : S[12] < -.08 ? 'Front too low. Hold {gas}' : 'The car is flat. Good';
      const d = dodge(S, Math.max(34, v * 1.6), 9, .3, (S, o) => S[o] === 11 && !S[o + 7] ? 2.9 : 0), left = 630 - z; if (d.way) return `Display ahead. Steer ${turn(d.way)}`; if (z < 447) return Math.abs(x) > 6 ? `Steer ${turn(-x)}, away from the wall` : 'Hold {gas} and {nitro}. Go straight out of the window';
      if (left < 4) return 'Press {brake} and stop here'; if (v * v / 34 + 5 > left) return 'Press {brake} now'; return v < 9 ? 'Roll closer to the edge. Hold {gas}' : 'Let go of {gas}'; }
    default: { const wide = (S, o) => S[o] === 14 ? S[o + 9] + 1.7 : S[o] === 16 ? 8.2 : 0, d = dodge(S, 105, 17, .42, wide);
      if (z > 2300) return Math.abs(x + S[9] * .4) > 2.5 ? `Steer ${turn(-x)} to the ramp` : 'Hold {gas} and {nitro}. Jump';
      if (d.what === 16) return `Submarine coming up ahead. Steer ${turn(d.way)}`; if (d.way && dodge(S, 60, 17, .42, wide).way) return `Hole ahead. Steer ${turn(d.way)}`;
      for (let i = 4; i < 48; i++) { const o = e + i * 12; if (S[o] === 13 && S[o + 3] < z && Math.abs(S[o + 1] - x) < 3.2) { const a = x - S[o + 1]; return `Torpedo behind you. Steer ${turn(Math.abs(a) > .4 ? a : -x || 1)}`; } }
      if (d.way) return `Hole ahead. Steer ${turn(d.way)}`; return S[16] > .3 ? 'Hold {gas} and {nitro}' : 'Hold {gas}'; }
  }
}
const WHY = { 1: 'Your car is wrecked. Too many crashes.', 2: 'The yellow car got there first.', 3: 'You ran out of time.', 4: 'The truck got away.', 5: 'You needed 6,000 drift points.', 6: 'You reached the bridge with fewer than 12 police cars wrecked.', 7: 'The plane left without you.', 8: 'You fell short of the next tower. Go faster before you jump.', 9: 'You drove off the last edge. Brake sooner.', 10: 'You did not clear the gap.', 11: 'The submarine caught you.' };
const NOTES = { 1: 'Perfect launch', 2: 'Wheelspin', 3: 'Slow launch', 4: 'Perfect shift', 5: 'Too early', 6: 'Too late', 7: 'Level landing' };
const $ = id => document.getElementById(id), fmt = n => Math.round(n).toLocaleString('en');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let best = {}; try { best = JSON.parse(localStorage.getItem('fast-serious') || '{}') } catch { }

// ── Blood core ─────────────────────────────────────────────────────────────────────────────────
const core = { mem: null, S: null };
async function loadCore() {
  const bin = Uint8Array.from(atob(WASM), c => c.charCodeAt(0)), { instance } = await WebAssembly.instantiate(bin, {}), e = instance.exports; e.__wasm_call_ctors?.();
  const N = e.fs_len(), p = e.blood_alloc(N * 8, 16) >>> 0, q = e.blood_alloc(64, 16) >>> 0;
  core.view = () => { if (core.mem !== e.memory.buffer) { core.mem = e.memory.buffer; core.S = new Float64Array(core.mem, p, N); core.O = new Float64Array(core.mem, q, 8); } return core.S; };
  core.init = (l, s) => { e.fs_init(p, N, l, s, chosen); return core.view(); };
  core.tick = (i, dt) => { e.fs_tick(p, N, i.steer, i.gas, i.brake, i.act ? 1 : 0, i.nitro ? 1 : 0, dt); core.view(); };
  core.bot = () => { e.fs_bot(p, N, q, 8); core.view(); const o = core.O; return { steer: o[0], gas: o[1], brake: o[2], act: o[3], nitro: o[4] }; };
  core.curve = e.fs_curve; core.car = e.fs_car;
}

// ── Scene ──────────────────────────────────────────────────────────────────────────────────────
let sharp = 1.75, gl, scene, cam, sun, hemi, head, sky3, level = -1, W, hero, cable, pmrem, envs = {}, seenW = 0, seenH = 0, mirror;
const slots = Array.from({ length: 48 }, () => ({ key: '', obj: null })), pool = {};
function initScene() {
  gl = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  gl.shadowMap.enabled = true; initPost(gl); gl.shadowMap.type = T.PCFSoftShadowMap; scene = new T.Scene(); cam = new T.PerspectiveCamera(60, 1, .1, 2600); cam.layers.enable(1); mirror = new T.PerspectiveCamera(48, 2.6, .5, 2600);
  sun = new T.DirectionalLight('#fff', 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 50, bottom: -26, near: 1, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; hemi = new T.HemisphereLight('#fff', '#888', 1);
  head = new T.SpotLight('#ffe9c8', 0, 75, .5, .7, 1.1); scene.add(sun, sun.target, hemi, head, head.target); pmrem = new T.PMREMGenerator(gl);
  setCar(chosen);
  cable = mesh(new T.CylinderGeometry(.07, .07, 1, 8).rotateX(Math.PI / 2), std('#22282b', .4, .8)); cable.visible = false; scene.add(cable); scene.add(fx.points);
}
const fleet = []; let chosen = 0, picky = false; // picky: the player has picked a car before
try { const c = localStorage.getItem('fast-serious-car'); if (c !== null && GARAGE[+c]) { chosen = +c; picky = true; } } catch { }
function setCar(i) { chosen = (i + GARAGE.length) % GARAGE.length; if (hero) hero.visible = false; hero = fleet[chosen]; if (!hero) { hero = fleet[chosen] = playerCar(chosen); scene.add(hero); } hero.visible = true; }
function resize() { const w = innerWidth, h = innerHeight; if (w === seenW && h === seenH) return; seenW = w; seenH = h; gl.setPixelRatio(Math.min(devicePixelRatio, sharp)); gl.setSize(w, h, false); post?.size(gl.domElement.width, gl.domElement.height); cam.aspect = w / h; cam.updateProjectionMatrix(); }
function enter(l) {
  if (l === level) return; level = l; W = WORLDS[l]; seed = 77 + l * 13;
  if (world) { scene.remove(world); scene.remove(sky3); discard(world); discard(sky3); }
  for (const s of slots) { if (s.obj) s.obj.visible = false; s.key = ''; s.obj = null; } for (const k in pool) { pool[k].forEach(o => { scene.remove(o); discard(o); }); delete pool[k]; }
  buildPath(l, W.len, W.slope || 0); world = new T.Group(); shiny = []; W.build(); scene.add(world);
  const d = new T.Vector3(...W.sun).normalize(); W.dir = d; sky3 = sky(W.sky, d, W.sunC, W.sunSize); if (l === 1) sky3.add(hills('#9a5b5c', 95, 120, 1150)); if (l === 2) sky3.add(hills('#1b3a4c', 330, 140, 1200, -400), hills('#122c3b', 210, 120, 900, -400)); if (l === 6) sky3.add(hills('#b9d9e5', 95, 90, 1200)); if (l === 4) sky3.add(hills('#1f2436', 60, 80, 1200)); if (W.night) sky3.add(starfield(l === 2 ? 500 : 900)); else sky3.add(clouds(...[, ['#ffd9b8', '#c9768a', 7, .7], , ['#ffffff', '#dfeaf0', 8, .95], , ['#ffe9cf', '#dba38a', 7, .75], ['#ffffff', '#d3e4ec', 8, .85]][l])); scene.add(sky3);
  gl.toneMappingExposure = W.exp || 1.12; scene.fog = new T.Fog(W.fog[0], W.fog[1], W.fog[2]); sun.color.set(W.sunC); sun.intensity = W.sunI; hemi.color.set(W.hemi[0]); hemi.groundColor.set(W.hemi[1]); hemi.intensity = W.hemi[2]; head.intensity = W.night ? 3.2 : 0;
  if (!envs[l]) { const es = new T.Scene(), g = sky3.clone(); g.scale.setScalar(.03); es.add(g); for (const [x, y, z, w, d] of [[-9, 14, 0, 2.2, 30], [9, 14, 0, 2.2, 30], [0, 18, -16, 14, 2]]) { const p = new T.Mesh(new T.BoxGeometry(w, .1, d), new T.MeshBasicMaterial({ fog: false })); p.material.color.setScalar(W.night ? 5 : 1.1); p.position.set(x, y, z); es.add(p); } envs[l] = pmrem.fromScene(es, .02).texture; } scene.environment = envs[l];
}

// ── Particles ──────────────────────────────────────────────────────────────────────────────────
const fx = (() => {
  const N = 700, g = new T.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N), p = Array.from({ length: N }, () => ({ life: 0 })); let at_ = 0;
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('tint', new T.BufferAttribute(col, 4)); g.setAttribute('size', new T.BufferAttribute(size, 1));
  const points = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 }, lin: { value: 0 } }, vertexShader: 'attribute vec4 tint;attribute float size;uniform float h;varying vec4 v;void main(){v=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(size*h/max(-p.z,.4),h*.5);}', fragmentShader: 'varying vec4 v;uniform float lin;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.15,d)*v.a;if(a<.01)discard;gl_FragColor=vec4(lin>0.?pow(v.rgb,vec3(2.2))*lin:v.rgb,a);}' })); points.frustumCulled = false; const c = new T.Color();
  function add(x, y, z, vx, vy, vz, o) { const q = p[at_ = (at_ + 1) % N]; c.set(o.c); Object.assign(q, { x, y, z, vx, vy, vz, life: o.life, max: o.life, s: o.s, grow: o.grow || 0, g: o.g || 0, a: o.a ?? .5, r: c.r ** .45, gg: c.g ** .45, b: c.b ** .45, drag: o.drag ?? 1 }); }
  return { points, add, burst(x, y, z, n, sp, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = Math.random(), k = sp * (.3 + Math.random()); add(x, y, z, Math.cos(a) * k, e * k * .9, Math.sin(a) * k, { ...o, c: Array.isArray(o.c) ? o.c[Math.random() * o.c.length | 0] : o.c }); } },
    step(dt) { points.material.uniforms.h.value = gl.domElement.height * .9; points.material.uniforms.lin.value = post ? 1.15 : 0; for (let i = 0; i < N; i++) { const q = p[i]; if (q.life > 0) { q.life -= dt; q.vy -= q.g * dt; const k = 1 - q.drag * dt; q.vx *= k; q.vz *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const u = Math.max(0, q.life / q.max); pos.set([q.x, q.y, q.z], i * 3); col.set([q.r, q.gg, q.b, q.a * u], i * 4); size[i] = q.s + q.grow * (1 - u); } else size[i] = 0, col[i * 4 + 3] = 0; } g.attributes.position.needsUpdate = g.attributes.tint.needsUpdate = g.attributes.size.needsUpdate = true; } };
})();
const FIRE = { c: ['#ffd27a', '#ff8a2c', '#ff4a1c'], s: .5, life: .6, a: 1, g: 6 }, SMOKE = { c: '#8d8f90', s: 1, grow: 4, life: 1.3, a: .32, g: -.6 }, ICE = { c: ['#ffffff', '#cfeef8', '#9fd0e2'], s: .5, life: 1.3, a: .95, g: 13 };

// ── State ──────────────────────────────────────────────────────────────────────────────────────
let mode = 'menu', picked = 0, acc = 0, last = 0, shake = 0, endT = 0, clock = 0, prev = {}, note = 0, orbit = 0, camS = { x: 0, y: 0, k: 0 }, runs = 0, slow = 0;
const keys = {}, touch = {}; let tapped = false; // a tap shorter than one frame still counts
const input = () => ({ steer: ((keys.right || touch.right) ? 1 : 0) - ((keys.left || touch.left) ? 1 : 0), gas: (keys.gas || touch.gas) ? 1 : 0, brake: (keys.brake || touch.brake) ? 1 : 0, act: keys.act || touch.act || tapped, nitro: keys.nitro || touch.nitro });
let steer = 0;
function start(l, m) { enter(l); core.init(l, 1 + (Math.random() * 1e9 | 0)); mode = m; acc = 0; endT = 0; shake = 0; steer = 0; prev = {}; slow = 0; tapped = false; camS.k = 0; if (m === 'menu') for (let i = 0; i < 340; i++) core.tick(core.bot(), 1 / 120); core.S[22] = 0; document.body.dataset.mode = m; hudReset(); coachT = 0; $('coach').innerHTML = ''; if (m === 'play') runs++; }
function step(dt) {
  acc = Math.min(acc + dt * (slow > 0 ? .35 : 1), .1); slow -= dt;
  while (acc >= 1 / 120) { acc -= 1 / 120; let i; if (mode === 'menu' || robot) i = core.bot(); else { i = input(); steer += Math.max(-1 / 120 * 7, Math.min(1 / 120 * 7, i.steer - steer)); i.steer = steer; tapped = false; } last_i = i; core.tick(i, 1 / 120); }
}
let last_i = {}, robot = false;

// ── Drawing the buffer ─────────────────────────────────────────────────────────────────────────
const q1 = {}, q2 = {}, tmp = new T.Vector3();
function take(key, make) { const l = pool[key] ||= []; let o = l.find(o => !o.busy); if (!o) { o = make(); l.push(o); scene.add(o); } o.busy = true; o.visible = true; return o; }
// Quarter mile only: streaks of light that stand still in the world and stretch with speed
let lines; const LINES = Array.from({ length: 90 }, (_, i) => ({ s: Math.random() * 110, x: (i % 2 ? 1 : -1) * (4.6 + Math.random() * 7), y: .3 + Math.random() * 5.5 }));
function streaks(z, v, k) {
  if (!lines) { if (!k) return; lines = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#dcecff', transparent: true, depthWrite: false, blending: T.AdditiveBlending }), LINES.length); lines.frustumCulled = false; scene.add(lines); }
  lines.visible = k > .05; if (!lines.visible) return; lines.material.opacity = .42 * k;
  LINES.forEach((o, i) => { const q = at(z - 8 + (((o.s - z) % 110) + 110) % 110, o.x, o.y, q2); lines.setMatrixAt(i, M4.makeScale(.022, .022, .5 + v * .075).setPosition(q.x, q.y, q.z)); }); lines.instanceMatrix.needsUpdate = true;
}
function draw(dt) {
  const S = core.view(), l = level, t = clock, v = S[8], live = S[2] === 1; let cops = false;
  now.value = t; hero.blob.visible = S[27] > .5;
  // Player
  at(S[7], S[5], S[6], q1); hero.position.set(q1.x, q1.y, q1.z); const acc_ = (v - (prev.v ?? v)) / Math.max(dt, .001); prev.v = v; prev.ap = (prev.ap || 0) + (Math.max(-20, Math.min(20, acc_)) * .0032 - (prev.ap || 0)) * Math.min(1, 8 * dt);
  hero.rotation.set(S[12] - (S[7] > 0 ? Math.atan(W.slope || 0) : 0), -(q1.h + S[11]), 0, 'YXZ'); hero.shell.rotation.set(prev.ap, 0, Math.max(-.09, Math.min(.09, S[9] * .008 + S[30] * .05))); hero.shell.position.y = Math.sin(t * 31) * .004 * Math.min(1, v / 20);
  hero.wheels.forEach((w, i) => { w.spin.rotation.x -= v * dt / .37 * (S[17] ? 1.3 : 1); if (i < 2) w.rotation.y = -(last_i.steer || 0) * .32 + S[30] * .7; }); hero.fire.forEach(f => { f.visible = S[17] > 0; f.scale.set(1, 1, .7 + Math.random() * .7); });
  const wx = -Math.sin(q1.h + S[11]), wz = Math.cos(q1.h + S[11]); // backwards
  if (W.night) { head.position.set(q1.x, q1.y + 1.3, q1.z); head.target.position.set(q1.x - wx * 24, q1.y - .4, q1.z - wz * 24); }
  const slide = S[27] > .5 ? Math.min(1, Math.abs(S[30]) * 1.8 + (l === 6 ? Math.abs(S[9]) * .03 : Math.max(0, Math.abs(S[9]) - 7) * .1) + (last_i.brake && v > 8 ? .7 : 0) + (l === 0 && S[35] > 0 && v > 1 ? .5 : 0) + (l === 0 && S[34] > 0 ? 1 : 0)) : 0;
  if (slide > .25 || l === 6) for (const d of [-.8, .8]) if (Math.random() < .55 && v > 3) fx.add(q1.x + wx * 1.5 + Math.cos(q1.h) * d, q1.y + .45, q1.z + wz * 1.5 + Math.sin(q1.h) * d, wx * v * -.35 + (Math.random() - .5) * 2, .8 + Math.random(), wz * v * -.35 + (Math.random() - .5) * 2, l === 6 ? { c: '#f4fdff', s: .5, grow: 2, life: .7, a: .5, g: 3 } : { c: l === 1 ? '#d8a884' : '#d9dcdd', s: .8, grow: 3.4, life: 1, a: .34, g: -.4 });
  if (l === 1 && v > 20 && Math.random() < .3 && Math.abs(S[5]) > 6) fx.add(q1.x, q1.y + .2, q1.z, 0, 1, 0, { c: '#d8a27c', s: 1, grow: 5, life: 1.2, a: .3 });
  if (S[18] < 40 && S[18] > 0 && Math.random() < .3 && mode !== 'menu') fx.add(q1.x - wx * 1.6, q1.y + 1, q1.z - wz * 1.6, wx * -v * .5, 2, wz * -v * .5, { c: '#3a3d3f', s: .5, grow: 2.4, life: .9, a: .4 });
  // Everyone else
  for (let i = 0; i < 48; i++) {
    const o = 64 + i * 12, type = S[o], sl = slots[i], key = type ? (type === 2 || type === 11 ? type + ':' + (S[o + 10] | 0) : '' + type) : '';
    if (key !== sl.key) { if (sl.obj) { sl.obj.visible = false; sl.obj.busy = false; } sl.key = key; sl.obj = key ? take(key, () => MAKE[type](S[o + 10] | 0)) : null; if (sl.obj?.roll) sl.obj.roll.rotation.set(0, 0, 0); }
    if (!type) continue; const m = sl.obj, z = S[o + 3], rel = S[o + 5]; at(z, S[o + 1], S[o + 2], q2); m.position.set(q2.x, q2.y, q2.z); m.rotation.set(W.slope && z > 0 ? -Math.atan(W.slope) : 0, -(q2.h + S[o + 6]), 0, 'YXZ');
    if (m.wheels) for (const w of m.wheels) w.spin.rotation.x -= rel * dt / .4;
    if (type === 4 || type === 10) { m.roll.rotation.x -= rel * dt / (type === 4 ? .5 : 1.6); }
    else if (type === 5) { const st = S[o + 7], on = Math.sin(t * 16 + i) > 0; if (st !== 9) { m.lampL.material.emissiveIntensity = on ? 7 : .2; m.lampR.material.emissiveIntensity = on ? .2 : 7; if (z > S[7] - 60) cops = true; } else { const k = (2.6 - S[o + 8]); m.rotation.set(k * 2.2 * (i % 2 ? 1 : -1) * Math.min(1, S[o + 2] + .3), -(q2.h + k * 3), Math.min(Math.PI, k * 4) * Math.sign(S[o + 4])); m.position.y += 1; if (Math.random() < .5) fx.add(q2.x, q2.y + 1, q2.z, 0, 2, 0, { c: '#4a4d4f', s: 1, grow: 4, life: 1, a: .4 }); } }
    else if (type === 6) { const a = tmp.set(q1.x + wx * 2.2, q1.y + .5, q1.z + wz * 2.2), dx = q2.x - a.x, dz = q2.z - a.z, L = Math.hypot(dx, dz) - 1.2; m.rotation.y = Math.atan2(dx, dz); cable.visible = true; cable.scale.z = L; cable.position.set(a.x + dx / 2 * .86, a.y + .25, a.z + dz / 2 * .86); cable.rotation.y = Math.atan2(dx, dz); if (v > 6 && Math.random() < .8) { const e = Math.random() < .5 ? -1 : 1; fx.add(q2.x + e * 1.1, q2.y + .12, q2.z + 1, (Math.random() - .5) * 5, 1 + Math.random() * 3, (Math.random() - .5) * 5, { c: ['#ffd27a', '#ff9a3c'][Math.random() * 2 | 0], s: .22, life: .45, a: 1, g: 9 }); } }
    else if (type === 8) { const ready = S[o + 7] > 0; m.ramp.rotation.x += ((ready ? .325 : -.55) - m.ramp.rotation.x) * Math.min(1, 3 * dt); m.lamps.forEach(x => { x.material.emissive.set(ready ? '#39ff6a' : '#ff2216'); }); m.props.forEach(p => p.rotation.z += dt * 34); m.hooks.forEach((h, k) => { const done = (S[21] | 0) & (1 << k); h.pad.visible = !done && live; h.pad.material.opacity = .2 + .1 * Math.sin(t * 6); h.ring.rotation.y = t * 2; h.ring.material.emissive.set(done ? '#39ff6a' : '#ffe14a'); }); if (S[2] === 2) m.position.y += Math.min(30, endT * endT * 1.1), hero.position.y += Math.min(30, endT * endT * 1.1); }
    else if (type === 12) { m.spinner.rotation.y = t * 2.4; m.position.y += Math.sin(t * 3 + i) * .15; }
    else if (type === 13) { m.lane.material.opacity = S[o + 8] > 0 ? .22 + .2 * Math.sin(t * 22) : .26; if (Math.random() < .7) fx.add(q2.x, q2.y + .4, q2.z + 2, 0, 1, 0, { c: '#ffffff', s: .5, grow: 3, life: .6, a: .5 }); }
    else if (type === 14) m.scale.setScalar(S[o + 9]);
    else if (type === 11) { if (S[o + 7] && !m.dead) { m.dead = true; m.visible = false; fx.burst(q2.x, q2.y + 1.6, q2.z, 46, 11, { ...ICE, c: ['#e6f7fb', '#bfe0e8', '#d8b04a'] }); } if (!S[o + 7]) { m.dead = false; m.visible = true; } }
    else if (type === 15) { m.position.y += -.4 + Math.sin(t * 1.3) * .3; for (let k = 0; k < 2; k++) fx.add(q2.x + (Math.random() - .5) * 9, .3, q2.z - 2 + Math.random() * 6, (Math.random() - .5) * 9, 4 + Math.random() * 6, (Math.random() - .5) * 9, { ...ICE, s: .9, c: ICE.c[k] }); }
    else if (type === 16) { const k = S[o + 2]; m.visible = S[o + 7] > 0; m.position.y = -16 + k * 15.5; m.rotation.set(.34 - k * .1, -.12, .08); if (m.visible && k < 1) for (let n = 0; n < 5; n++) fx.add(q2.x + (Math.random() - .5) * 12, .3, q2.z + (Math.random() - .5) * 24, (Math.random() - .5) * 8, 6 + Math.random() * 9, (Math.random() - .5) * 8, { ...ICE, s: 1.3 }); }
    else if (type === 3) { const h = S[31]; m.bay.visible = h > .02 && live; m.bay.position.set(0, 1.9 - h * .5, .6 + h * 4.6); }
  }
  if (l !== 3) cable.visible = false;
  if (l === 0) W.bulbs.forEach((b, i) => { const c = S[4], on = S[2] === 0 ? (i < 3 && c < 3 - i * .9) : i === 3; b.material.emissiveIntensity = on ? 5 : .05; });
  events(S);
  // Camera rides the road a fixed distance back
  const [cd, ch, fov] = JOBS[l].cam, boost = S[17] > 0 ? 1 : 0, k = Math.min(1, 7 * dt); if (!camS.k) { camS.x = S[5]; camS.y = q1.y; camS.k = 1; camS.f = fov; camS.d = cd; } camS.x += (S[5] - camS.x) * k; camS.y += (q1.y - camS.y) * Math.min(1, (S[27] > .5 ? 14 : 7) * dt); const rush = l === 0 && mode === 'play' && live ? Math.max(0, Math.min(1, (v - 10) / 50)) : 0; streaks(S[7], v, calm ? 0 : rush); camS.f += (fov + v * .24 + boost * 9 + (calm ? 0 : rush * 14) - camS.f) * Math.min(1, 3 * dt); camS.d += (cd + v * .012 + boost - rush * 1.6 - camS.d) * Math.min(1, 3 * dt);
  const lim = W.half - .8, narrow = Math.max(1, Math.min(1.45, 1.15 / cam.aspect)), cx = l === 5 ? Math.max(-lim, Math.min(lim, camS.x * .9)) : camS.x * .88;
  if (mode === 'garage') { // showroom: the car turns, the camera stays
    hero.rotation.set(0, calm ? 2.5 : clock * .45 + 2.4, 0); const wide = Math.max(1, 1.25 / cam.aspect), r = 7.2 * wide; at(S[7] - r, 0, 0, q2); cam.position.set(q2.x, 2.5, q2.z); cam.lookAt(q1.x, seenH < 520 ? .5 : -.55 * wide, q1.z); if (cam.fov !== 46) { cam.fov = 46; cam.updateProjectionMatrix(); } camS.k = 0;
  } else if (S[2] >= 2 || mode === 'menu') { orbit += dt * (mode === 'menu' ? .1 : .3); const w = mode === 'menu' ? .75 * Math.sin(orbit) : Math.min(1.1, endT * .3), r = camS.d * (l === 5 ? 1 : 1.05) * narrow; const a = q1.h + w; cam.position.set(q1.x - Math.sin(a) * r, camS.y + ch * (l === 5 ? .9 : .82), q1.z + Math.cos(a) * r); if (l === 5) { at(S[7] - camS.d, cx, 0, q2); cam.position.set(q2.x, camS.y + ch, q2.z); } if (l === 2 && mode === 'menu') { at(S[7] - camS.d, camS.x * .8, 0, q2); cam.position.set(q2.x, q1.y + ch, q2.z); } if (l === 4 && S[2] === 2) hero.visible = true; cam.lookAt(q1.x, camS.y + (mode === 'menu' ? .2 : .9), q1.z); }
  else { at(S[7] - camS.d * narrow, cx, 0, q2); cam.position.set(q2.x, camS.y + (ch - rush * .85) * (narrow > 1.2 ? 1.2 : 1) + (W.slope ? W.slope * camS.d * .6 : 0), q2.z); at(S[7] + 9, camS.x * .94, 0, q2); cam.lookAt(q2.x, camS.y + (S[27] > .5 ? 1.0 : -.8) - (W.slope || 0) * 9, q2.z); }
  if (rush > .4 && !calm) { const r = (rush - .4) * (boost ? .07 : .035); cam.position.x += (Math.random() - .5) * r; cam.position.y += (Math.random() - .5) * r; }
  if (shake > 0 && !calm) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; shake = Math.max(0, shake - dt * 1.6); } if (Math.abs(cam.fov - camS.f) > .02) { cam.fov = Math.min(100, camS.f); cam.updateProjectionMatrix(); }
  sun.target.position.set(q1.x - wx * 12, q1.y, q1.z - wz * 12); sun.position.copy(sun.target.position).addScaledVector(W.dir, 120); sky3.position.copy(cam.position); fx.step(dt);
  gl.setViewport(0, 0, seenW, seenH); gl.setScissorTest(false); if (post) post.render(scene, cam, calm || mode !== 'play' ? 0 : Math.min(1, rush * .8 + boost * .35), W.night); else gl.render(scene, cam);
  if (l === 6 && mode === 'play' && S[2] === 1) { // rear-view mirror, so the submarine is not just a number
    const w = Math.min(300, seenW * .42), h = w / 2.6, y = seenH - h - (seenW < 760 ? 250 : 16), x = (seenW - w) / 2; mirror.position.set(q1.x, q1.y + 2.6, q1.z); mirror.lookAt(q1.x + wx * 30, q1.y + 1.6, q1.z + wz * 30); hero.visible = false; gl.shadowMap.autoUpdate = false; if (post) { for (const m of shiny) m.visible = true; post.inset(scene, mirror, w, h); } gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); gl.setScissorTest(true); post ? post.showInset() : gl.render(scene, mirror); gl.setScissorTest(false); gl.shadowMap.autoUpdate = true; hero.visible = true; }
  if (mode === 'play') snd.drive(S[2] === 0 && l !== 0 ? .15 : S[14], last_i.gas || 0, v, slide * Math.min(1, v / 10), boost, cops && S[2] < 2); hud(S, dt);
}
function events(S) {
  const e = S[22] | 0; if (!e) return; S[22] = 0; const p = at(S[24], S[23], 0, q2), play = mode === 'play', y = level === 5 ? hero.position.y : p.y; note = S[37];
  if (e & 4) { shake = .55; if (play) snd.crash(); fx.burst(hero.position.x, hero.position.y + .7, hero.position.z, 26, 8, FIRE); fx.burst(hero.position.x, hero.position.y + .7, hero.position.z, 5, 2, SMOKE); $('hurt').animate?.([{ opacity: .55 }, { opacity: 0 }], 420); }
  if (e & 16) { shake = .4; slow = play && !calm ? .28 : 0; if (play) { snd.crash(); snd.good(); flash('Smash', .7); } fx.burst(p.x, p.y + 1, p.z, 36, 11, FIRE); fx.burst(p.x, p.y + 1, p.z, 8, 3, SMOKE); }
  if (e & 128) { shake = .6; if (play) snd.boom(); fx.burst(p.x, y + .5, p.z, 60, 15, level === 6 ? { ...ICE, s: .9 } : { ...FIRE, s: 1 }); }
  if (e & 32) { shake = .45; if (play) snd.crash(); fx.burst(hero.position.x, hero.position.y + .2, hero.position.z, 22, 7, level === 6 ? ICE : { ...SMOKE, c: '#e9e0d0' }); if (S[37] === 7 && play) flash(NOTES[7], 1); }
  if (e & 1024) { if (play) { snd.whoosh(); if (level === 5) snd.hiss(6000, .5, .5, 'highpass'); } if (level === 5) fx.burst(hero.position.x, hero.position.y + 1.5, hero.position.z, 70, 13, { ...ICE, s: .3 }); }
  if (!play) return;
  if (e & 1) { snd.good(); flash(NOTES[note], .8); } if (e & 2) { snd.bad(); flash(NOTES[note], .8); } if (e & 8) { snd.good(); flash(level === 1 ? 'Crate secured' : level === 4 ? 'Hooked' : '+' + fmt(S[20] - (prev.pts || 0)), 1); prev.pts = S[20]; } if (e & 64) snd.nitro(); if (e & 2048) { snd.good(); flash('Nitro', .6); } if (e & 4096) { snd.beep(1); if (level) flash('Go', .7); else if (note === 3) flash(NOTES[3], .8); } if (e & 8192) snd.whoosh();
  if (e & 768) { snd.quiet(); e & 512 ? snd.win() : snd.lose(); }
}

// ── HUD and menus ──────────────────────────────────────────────────────────────────────────────
const set = (id, v) => { if (prev['_' + id] !== v) { prev['_' + id] = v; $(id).textContent = v; } }, bar = (id, v) => { v = Math.round(v * 200) / 2; if (prev['b' + id] !== v) { prev['b' + id] = v; $(id).style.width = v + '%'; } };
let flashT = 0, coachT = 0; function flash(t, d) { $('note').textContent = t; $('note').className = 'on'; flashT = d; }
function hudReset() { $('count').textContent = ''; $('note').className = ''; $('g0').textContent = JOBS[level].task; $('jn').textContent = JOBS[level].name; $('jb').textContent = JOBS[level].brief; $('job').className = ''; $('revs').hidden = level !== 0; $('mir').hidden = level !== 6; $('hold').parentNode.hidden = ![1, 4].includes(level); $('tact').hidden = !JOBS[level].act; $('tact').textContent = JOBS[level].act || ''; $('end').hidden = true; $('pause').hidden = true; $('how').hidden = true; }
function goal(S) {
  const t = Math.max(0, S[41]);
  switch (level) {
    case 0: { const g = S[21]; return ['Gap to the yellow car', (g < 0 ? '' : '+') + g.toFixed(1) + ' m', `${Math.max(0, 402 - S[7]) | 0} m to go`]; }
    case 1: return ['Crates', `${S[20]} / 5`, `${t | 0} s left` + (S[31] > .02 ? ', hold it there' : S[67] - S[7] > 14 ? `, truck ${S[67] - S[7] | 0} m ahead` : '')];
    case 2: return ['Drift points', fmt(S[20]) + (S[31] > 5 ? ' +' + fmt(S[31]) : ''), `${fmt(6000)} needed, ${t | 0} s left, x${S[38].toFixed(1)}`];
    case 3: return ['Police cars wrecked', `${Math.min(12, S[20])} / 12`, `${Math.max(0, 2400 - S[7]) | 0} m to the bridge`];
    case 4: return [S[20] < 2 ? 'Wings hooked' : 'Ramp is open', S[20] < 2 ? `${S[20]} / 2` : 'Go up', `Takeoff in ${t | 0} s`];
    case 5: { const n = S[7] < 215 ? 1 : S[7] < 447 ? 2 : 3; return ['Tower', `${n} / 3`, n < 3 ? `${Math.max(0, [170, 385][n - 1] - S[7]) | 0} m to the window` : `${Math.max(0, 637.8 - S[7]) | 0} m to the edge, stop!`]; }
    default: return ['Submarine', `${Math.max(0, S[21]) | 0} m`, `behind you. ${Math.max(0, 2500 - S[7]) | 0} m to the jump`];
  }
}
function hud(S, dt) {
  if ((flashT -= dt) < 0 && prev.fl !== 0) { $('note').className = ''; } if (mode !== 'play') return;
  if ((coachT -= dt) <= 0) { const c = S[2] < 2 ? say(coach(S)) : ''; if (prev.co !== c) { prev.co = c; $('coach').innerHTML = c; coachT = .3; } }
  const intro = S[2] === 0 || (S[2] === 1 && S[1] < (level ? 1.2 : .1)); if (prev.in !== intro) { prev.in = intro; $('job').className = intro ? 'on' : ''; }
  const [a, b, c] = goal(S); set('g1', a); set('g2', b); set('g3', c); set('spd', String(Math.round(S[8] * 3.6))); set('gear', 'Gear ' + S[15]); bar('hp', S[18] / 100); bar('ni', S[16]); $('hold').style.width = ([1, 4].includes(level) ? S[31] * 100 : 0) + '%';
  if (level === 0) { bar('rv', Math.min(1, S[14])); const wait = S[2] === 0; if (prev.w !== wait) { prev.w = wait; Object.assign($('zone').style, wait ? { left: '55%', width: '27%' } : { left: '80%', width: '19%' }); set('rl', wait ? 'Engine speed. Green is best' : 'Engine speed. Change gear in the green'); } }
  if (S[2] === 0) { const n = Math.ceil(S[4]); if (n !== prev.n) { prev.n = n; set('count', String(n)); snd.beep(0); } } else if (prev.n) { prev.n = 0; set('count', ''); }
  if (S[2] >= 2) { endT += dt; if (endT > 1.5 && $('end').hidden) finish(S); }
}
function finish(S) {
  const won = S[2] === 2, t = S[1], k = level, old = best[k] || {}, rec = won && (!old.t || t < old.t); if (won) { best[k] = { s: Math.max(old.s || 0, S[28]), t: Math.min(old.t || 1e9, t) }; try { localStorage.setItem('fast-serious', JSON.stringify(best)) } catch { } }
  const detail = [() => `${Math.abs(S[21]).toFixed(1)} m ${S[21] > 0 ? 'ahead' : 'behind'}, ${S[20]} perfect moves`, () => `${S[20]} crates of toasters`, () => `${fmt(S[20])} drift points`, () => `${S[20]} police cars wrecked` + (won ? `, ${fmt(S[21])} m before the bridge` : ''), () => `${S[20]} of 2 wings hooked`, () => won ? `Stopped ${S[21].toFixed(1)} m from the edge` : `Reached tower ${S[7] < 215 ? 1 : S[7] < 447 ? 2 : 3}`, () => `${fmt(Math.max(0, Math.min(2500, S[7])))} m of ice crossed`][k]();
  $('eh').textContent = won ? 'Job done' : 'Job not done'; $('ew').textContent = won ? ['Acceptable.', 'Good. Nobody smiled.', 'Flawless. Extremely serious.'][S[28] - 1] : WHY[S[3]]; $('es').innerHTML = stars(S[28]); $('ed').textContent = `${detail}. Time ${t.toFixed(2)} s${rec ? ', a new best' : old.t ? `, best ${old.t.toFixed(2)} s` : ''}.`;
  $('next').hidden = !won || k > 5; $('end').hidden = false; (won && k < 6 ? $('next') : $('again')).focus({ preventScroll: true }); cards();
}
const stars = n => [1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}" aria-hidden="true"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6l-6.4 3.7 1.6-7.1L1.8 9.4 9 8.6z"/></svg>`).join('') + `<span class="sr">${n || 0} of 3 stars</span>`;
function cards() { $('jobs').innerHTML = JOBS.map((j, i) => `<button id="job${i}" role="option" aria-selected="${i === picked}" data-i="${i}"><b>${j.name}</b><span class="stars">${stars(best[i]?.s)}</span></button>`).join(''); }
function pick(i, build = true) { picked = (i + 7) % 7; const j = JOBS[picked]; $('bt').textContent = j.name; $('bb').textContent = j.brief; $('bm').textContent = j.memo; cards(); $('job' + picked).scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (build) { $('fade').style.opacity = 1; clearTimeout(pick.t); pick.t = setTimeout(() => { start(picked, 'menu'); $('fade').style.opacity = 0; }, 130); } }
const seen = {};
function howto(i) { clearTimeout(pick.t); $('fade').style.opacity = 0; snd.start(); snd.quiet(); picked = i; start(i, 'brief'); const j = JOBS[i]; $('ht').textContent = j.name; $('hb').textContent = j.brief; $('hs').innerHTML = j.steps.map(t => `<li>${say(t)}</li>`).join(''); $('hr').innerHTML = ['You win', 'You lose', 'Stars'].map((n, k) => `<dt>${n}</dt><dd>${j.rules[k]}</dd>`).join(''); $('hk').innerHTML = [['{gas}', 'Gas'], ['{brake}', 'Brake'], ['{left} {right}', 'Steer'], ...(j.act ? [['{act}', j.act]] : []), ['{nitro}', 'Nitro']].map(([k, n]) => `<span>${say(k)}${touchy() && n !== 'Steer' ? '' : ' ' + n}</span>`).join(''); $('how').hidden = false; $('begin').focus({ preventScroll: true }); }
let back = 'menu', before = 0;
function garage(from) { clearTimeout(pick.t); $('fade').style.opacity = 0; snd.start(); snd.quiet(); back = from; before = chosen; start(5, 'garage'); showCar(chosen); $('use').textContent = from === 'job' ? 'Use this car and go' : 'Use this car'; $('use').focus({ preventScroll: true }); }
function showCar(i) {
  setCar(i); const c = GARAGE[chosen]; $('cn').textContent = c.name; $('ct').textContent = c.type; $('cd').textContent = c.text;
  const v = (n, k) => core.car(n, k), all = k => GARAGE.map((_, n) => k === 3 ? 1 / v(n, 3) : v(n, k)); // bars run from the weakest car to the strongest
  $('cs').innerHTML = ['Top speed', 'Acceleration', 'Grip', 'Strength'].map((n, k) => { const a = all(k), lo = Math.min(...a), hi = Math.max(...a); return `<div><span>${n}</span><div class="bar"><i style="width:${Math.round(30 + 70 * (a[chosen] - lo) / (hi - lo))}%"></i></div></div>`; }).join('');
  $('cars').innerHTML = GARAGE.map((g, n) => `<button id="car${n}" role="option" aria-selected="${n === chosen}" data-i="${n}"><i style="background:${g.paint}"><i style="background:${g.trim}"></i></i><span><b>${g.name.slice(4)}</b>${g.type}</span></button>`).join(''); $('car' + chosen).scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function useCar() { picky = true; try { localStorage.setItem('fast-serious-car', chosen); } catch { } $('mc').textContent = 'Car: ' + GARAGE[chosen].name; back === 'job' ? howto(picked) : menu(); }
const take_ = i => seen[i] ? play(i) : howto(i);
// Analytics: the first start of each job per visit counts as a page view, such as /play/the-truck-job
const count = i => window.va?.('pageview', { path: '/play/' + JOBS[i].name.toLowerCase().replaceAll(' ', '-') });
function play(i) { if (!seen[i]) count(i); seen[i] = 1; $('how').hidden = true; clearTimeout(pick.t); $('fade').style.opacity = 0; snd.start(); picked = i; robot = false; start(i, 'play'); document.activeElement?.blur(); }
function menu() { snd.quiet(); start(picked, 'menu'); pick(picked, false); $('go').focus({ preventScroll: true }); }
function pause(on) { if (mode === 'play' && on && $('end').hidden) { mode = 'pause'; $('pause').hidden = false; snd.quiet(); for (const k in keys) keys[k] = false; $('resume').focus(); } else if (mode === 'pause' && !on) { mode = 'play'; $('pause').hidden = true; } }
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', Space: 'act', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro' };
function wire() {
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (mode === 'menu') { if (e.code === 'ArrowRight') { pick(picked + 1); e.preventDefault(); } else if (e.code === 'ArrowLeft') { pick(picked - 1); e.preventDefault(); } else if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') $('go').click(); return; }
    if (mode === 'garage') { if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { showCar(chosen + (e.code === 'ArrowRight' ? 1 : -1)); $('use').focus({ preventScroll: true }); e.preventDefault(); } else if (e.code === 'Escape') $('cancel').click(); return; }
    if (mode === 'brief') { if (e.code === 'Escape') menu(); else if (e.repeat) e.preventDefault(); return; }
    if (e.code === 'KeyR' && mode !== 'pause') return play(level); if (e.code === 'KeyM') return sound(); if (e.code === 'KeyB') return tunes(); if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) pause(mode === 'play'); return; }
    if (!$('end').hidden || mode === 'pause') { if (e.repeat) e.preventDefault(); return; } const k = KEYS[e.code]; if (k) { if (k === 'act' && !e.repeat) tapped = true; keys[k] = true; e.preventDefault(); } });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) keys[k] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; pause(true); }); document.addEventListener('visibilitychange', () => document.hidden && pause(true));
  $('jobs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) +b.dataset.i === picked ? take_(picked) : pick(+b.dataset.i); }); $('go').onclick = () => picky ? howto(picked) : garage('job'); $('mc').textContent = 'Car: ' + GARAGE[chosen].name; $('mc').onclick = () => garage('menu'); $('swap').onclick = () => garage('job'); $('use').onclick = useCar; $('cancel').onclick = () => { setCar(before); back === 'job' && picky ? howto(picked) : menu(); };
  $('cars').addEventListener('click', e => { const t = e.target.closest('button'); if (t) { showCar(+t.dataset.i); $('car' + chosen).focus({ preventScroll: true }); } }); $('begin').onclick = () => play(level); $('help').onclick = () => howto(level); $('again').onclick = () => play(level); $('next').onclick = () => take_(level + 1); for (const b of document.querySelectorAll('.tomenu')) b.onclick = menu; $('resume').onclick = () => pause(false); $('redo').onclick = () => play(level); $('pz').onclick = () => pause(true);
  const sound = () => { snd.start(); const on = snd.toggle(); for (const b of document.querySelectorAll('.snd')) b.textContent = on ? 'Sound on' : 'Sound off'; }; for (const b of document.querySelectorAll('.snd')) b.onclick = sound;
  const label = () => { for (const b of document.querySelectorAll('.mus')) { b.textContent = snd.tune ? 'Music on' : 'Music off'; b.setAttribute('aria-pressed', snd.tune); } }, tunes = () => { snd.setTune(!snd.tune); label(); }; for (const b of document.querySelectorAll('.mus')) b.onclick = tunes; label();
  for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.k, on = e => { touch[k] = true; if (k === 'act') tapped = true; b.classList.add('dn'); try { b.setPointerCapture(e.pointerId) } catch { } e.preventDefault(); }, off = () => { touch[k] = false; b.classList.remove('dn'); }; b.addEventListener('pointerdown', on); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); }
  addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
}
function frame(now) { requestAnimationFrame(frame); const real = (now - last) / 1000 || .016, dt = Math.min(.05, real); last = now; if (window.__hold || mode === 'pause' || document.hidden) return; tickFrame(dt); pace(real); }
// Slow computers get a softer picture, not a slower game
// If that does not help, the limit is the screen or battery mode, so the sharp picture comes back
let paceN = 0, paceT = 0, paceWas = 0, paceSharp = 0, paceDone = false;
function pace(t) {
  if (paceDone || t > .5) return; paceT += t; if (++paceN < 90) return; const avg = paceT / paceN; paceN = paceT = 0;
  if (paceWas && avg > paceWas * .92) { sharp = paceSharp; seenW = 0; paceDone = true; return; } paceWas = 0;
  if (avg > .024 && sharp > .8) { paceWas = avg; paceSharp = sharp; sharp = Math.max(.8, Math.min(sharp, devicePixelRatio) * .75); seenW = 0; }
}
function tickFrame(dt) { resize(); clock += dt; if (mode !== 'brief' && mode !== 'garage') step(dt); draw(dt); if (mode === 'menu' && core.S[2] >= 2) { endT += dt; if (endT > 2) start(picked, 'menu'); } }
(async () => {
  try { await document.fonts?.load('800 40px "Saira Extra Condensed"'); } catch { }
  try { await loadCore(); initScene(); if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch'); wire(); resize(); pick(0, false); start(0, 'menu'); $('load').hidden = true; requestAnimationFrame(frame); window.game = { start, step: tickFrame, core, play, menu, setRobot: v => robot = v, get level() { return level }, gl }; }
  catch (e) { console.error(e); $('load').textContent = /webgl/i.test(e.message) ? 'This game needs WebGL, which is switched off in this browser. Turn on hardware acceleration, or try another browser.' : 'The game could not start: ' + e.message; }
})();
