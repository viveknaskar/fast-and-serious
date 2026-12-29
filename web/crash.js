// ── Crashes in the truck job and Safe driving: bent bodywork, cracked glass, flying parts, sparks, smoke and skid marks ──
const wreckage = (() => {
  const v = new T.Vector3(), w = new T.Vector3(), p1 = new T.Vector3(), d1 = new T.Vector3(), inv = new T.Matrix4(), rel = new T.Matrix4(), back = new T.Matrix4(), q = new T.Quaternion(), spin = new T.Quaternion(), M = new T.Matrix4(), FWD = new T.Vector3(0, 0, 1), rnd = (a = 1) => (Math.random() - .5) * 2 * a, any = a => a[Math.random() * a.length | 0];
  const hash = (x, y, z) => { const s = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5; return s - Math.floor(s); };
  const rough = (x, y, z) => Math.sin(x * 9 + z * 5) * .5 + Math.sin(y * 13 + x * 4) * .3 + Math.sin(z * 17 + y * 7) * .3; // folds in the metal

  // Bodywork ---------------------------------------------------------------------------------------
  const dead = () => std('#1b1c1d', .35, .3), scratched = m => { const k = '#' + m.color.getHexString(T.SRGBColorSpace) + 'bent'; return paints[k] ||= Object.assign(m.clone(), { vertexColors: true, clearcoatRoughness: .3, side: T.DoubleSide }); };
  // Cracks run out from two points, front and back, drawn on the glass itself
  const cracked = () => mats.cracked ||= Object.assign(new T.MeshStandardMaterial({ color: '#141c21', roughness: .18, metalness: .3, envMapIntensity: 1.5 }), {
    onBeforeCompile(s) {
      s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = `varying vec3 vO;
        float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        // Distance to the nearest edge between small uneven pieces
        float grain(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=g+vec2(h1(i+g),h1(i+g+7.7))-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
        float split(vec3 c){vec3 p=vO-c;float d=length(p),px=fwidth(vO.x)+fwidth(vO.y)+.0015,a=atan(p.y*1.5,p.x)/6.2832+.5;
          float k=a*13.+.5*h1(vec2(floor(a*13.),3.))+.09*sin(d*11.+floor(a*13.)*5.)+.018*sin(d*67.),far=.35+.75*h1(vec2(floor(k),1.));
          float ray=(1.-smoothstep(.002,.002+px*1.4,(.5-abs(fract(k)-.5))*d*.48))*step(d,far)*.75;
          vec2 s=vec2(vO.x+vO.z*.35,vO.y*1.3+vO.z*.8);float fine=(1.-smoothstep(.02,.16,grain(s*34.)))*smoothstep(.42,.08,d+.12*h1(floor(s*9.)));
          return clamp(ray+fine*.8+smoothstep(.3,.02,d)*.45,0.,1.);}
        ` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat ck=max(split(vec3(.28,1.16,-.7)),split(vec3(-.3,1.18,1.25)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.67,.7),ck*.8);');
    },
  });
  // Pushes every point near `p` along `d`. Metal further along the car buckles upwards.
  function bend(car, p, d, r, depth, glass) {
    const root = car.shell || car; car.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert(); car.bent ||= new Map(); car.hits = (car.hits || 0) + 1; const end = Math.abs(d.z) > .5;
    root.traverse(m => {
      if (!m.isMesh || m === car.bay || m.material.isMeshBasicMaterial) return;
      rel.multiplyMatrices(inv, m.matrixWorld); if (!car.bent.has(m)) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); v.copy(m.geometry.boundingSphere.center).applyMatrix4(rel); if (v.distanceTo(p) > m.geometry.boundingSphere.radius * rel.getMaxScaleOnAxis() + r * 1.6) return; car.bent.set(m, { geo: m.geometry, mat: m.material }); m.geometry = m.geometry.clone(); }
      const o = car.bent.get(m), a = m.geometry.attributes.position, from = o.geo.attributes.position; back.copy(rel).invert(); let col = m.geometry.attributes.color, paint = o.mat.isMeshPhysicalMaterial;
      if (paint && !col) { col = new T.BufferAttribute(new Float32Array(a.count * 3).fill(1), 3); m.geometry.setAttribute('color', col); m.material = scratched(o.mat); }
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i).applyMatrix4(rel); const x = v.x, y = v.y, z = v.z, f = Math.hypot(x - p.x, (y - p.y) * .8, z - p.z) / r; let k = f < 1 ? (1 - f * f) ** 1.4 : 0; const n = rough(x, y, z);
        const up = end && y > .7 ? Math.exp(-Math.abs(z - Math.sign(p.z) * (1.42 + x * .16)) / .2) * Math.exp(-(((x - p.x * .5) / .85) ** 2)) * depth * (.42 + n * .14) : 0; if (k < .01 && up < .01) continue;
        const go = depth * k * (.8 + n * .45), fold = depth * k * .24; v.x += d.x * go + rough(y, z, x) * fold; v.y += up - (end ? k * depth * .12 : 0) + rough(z, x, y) * fold; v.z += d.z * go + (end ? 0 : n * fold);
        w.fromBufferAttribute(from, i).applyMatrix4(rel); v.sub(w); if (v.length() > .75) v.setLength(.75); v.y = Math.max(v.y, .06 - w.y); v.add(w).applyMatrix4(back); a.setXYZ(i, v.x, v.y, v.z);
        if (paint && k > .12) { const s = hash(Math.round(x * 14), Math.round(y * 40), Math.round(z * 14)) < k * .55 ? .28 : 1 - k * .3; col.setXYZ(i, Math.min(col.getX(i), s), Math.min(col.getY(i), s), Math.min(col.getZ(i), s)); }
      }
      a.needsUpdate = true; if (col) col.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
      if (o.mat.emissiveIntensity > 1 && o.mat.emissive?.getHex()) { v.set(0, 0, 0).applyMatrix4(rel); if (v.distanceTo(p) < r * .8) m.material = dead(); }
      if (glass && o.mat.metalness === .6 && o.mat.roughness < .07) m.material = cracked();
    });
    if (car.wheels && car.shell) { let best = 1.1, hit; for (const g of car.wheels) { const l = Math.hypot(g.position.x - p.x, g.position.z - p.z); if (l < best) { best = l; hit = g; } } if (hit) hit.rotation.z = Math.sign(hit.position.x) * Math.min(.28, depth * .5); }
  }
  function repair(car) { if (!car) return; car.jolt = car.trail = car.air = null; if (!car.bent) return; for (const [m, o] of car.bent) { m.geometry.dispose(); m.geometry = o.geo; m.material = o.mat; } for (const g of car.wheels || []) g.rotation.z = 0; car.bent = null; car.hits = 0; }

  // A knocked car rocks on its springs
  function shove(car, x, y, z) { const j = car.jolt ||= { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; j.vx += x; j.vy += y; j.vz += z; }
  function rock(car, dt) { const j = car.jolt; if (!j) return; for (let n = 0; n < 4; n++) for (const k of 'xyz') { j['v' + k] += (-150 * j[k] - 9 * j['v' + k]) * dt / 4; j[k] += j['v' + k] * dt / 4; } car.shell.rotation.x += j.x; car.shell.rotation.z += j.z; car.rotation.y += j.y; }

  // Bends a car on the side that faces `from`, whichever way the car is turned
  function batter(m, from, depth, r) { const glass = depth > .4;
    m.updateWorldMatrix(true, true); v.copy(from); m.worldToLocal(v); const x = v.x, z = v.z;
    if (Math.abs(x) / .95 > Math.abs(z) / 2.25) { const s = Math.sign(x) || 1; bend(m, p1.set(s * .93, .74, Math.max(-1.5, Math.min(1.5, z))), d1.set(-s, .05, 0), r, depth, glass); }
    else { const s = Math.sign(z) || 1; bend(m, p1.set(Math.max(-.7, Math.min(.7, x)), .7, s * 2.25), d1.set(0, 0, -s), r, depth, glass); }
  }
  // A thrown car turns in the air, never sinks into the road, and settles on its wheels or its roof
  const mid = new T.Vector3(), up = new T.Vector3(), rest = new T.Quaternion();
  function tumble(m, S, o) {
    const a = m.air, g = Math.min(.1, Math.max(0, a.t - S[o + 8])), low = S[o + 2] < .03; a.t = S[o + 8];
    const l = a.w.length(); if (l > .01) a.q.premultiply(spin.setFromAxisAngle(v.copy(a.w).divideScalar(l), l * g));
    up.set(0, 1, 0).applyQuaternion(a.q); if (low) { a.w.multiplyScalar(Math.max(0, 1 - 5 * g)); rest.setFromUnitVectors(up, v.set(0, up.y < 0 ? -1 : 1, 0)).multiply(a.q); a.q.slerp(rest, Math.min(1, 6 * g)); } a.q.normalize();
    M.makeRotationFromQuaternion(a.q); const e = M.elements; mid.set(m.position.x, m.position.y + Math.abs(e[1]) * .93 + Math.abs(e[5]) * .74 + Math.abs(e[9]) * 2.2, m.position.z); m.quaternion.copy(a.q); m.position.copy(mid).sub(v.set(0, .74, 0).applyQuaternion(a.q)); m.blob.visible = low && up.y > .8;
    const u = Math.hypot(S[o + 4], S[o + 5]); if (low && up.y < .8 && u > 3 && g > 0) scrape(mid.x + rnd(.8), .06, mid.z + rnd(1.2), 0, -S[o + 5] * .6, 3);
    if (Math.random() < 30 * g) { v.set(rnd(.4), .9, -1.5).applyQuaternion(a.q).add(m.position); smoke(v.x, v.y, v.z, rnd(.5), 1, -S[o + 5] * .6, any(['#7d7c7b', '#5d5b5a', '#a3a19e']), .5, 3, 1.3, .32); }
  }

  // Loose parts ------------------------------------------------------------------------------------
  function flock(n, geo, mat, shadow) { const im = new T.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = false; im.setColorAt(0, C3.set('#fff')); for (let i = 0; i < n; i++) im.setMatrixAt(i, M.makeScale(0, 0, 0)); return { im, n, at: 0, p: Array.from({ length: n }, () => ({ life: 0, x: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), ax: new T.Vector3(), s: new T.Vector3() })) }; }
  let glass, chips, sparks, marks, puffs, was = 0, hurtT = 9, warm = null, warmN = 0;
  const PN = 260, puff = Array.from({ length: PN }, () => ({ life: 0 })); let puffAt = 0;
  function setup() {
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.4, .6, .03, -.2, -.1, 0, .6, -.5, -.05, -.4, -.1, -.05, .6, .6, -.02, -.2], 3)); tri.computeVertexNormals();
    glass = flock(200, tri, new T.MeshStandardMaterial({ color: '#d4ebe8', roughness: .04, metalness: .75, envMapIntensity: 2.4, side: T.DoubleSide }), false);
    chips = flock(90, new T.BoxGeometry(1, 1, 1, 2, 1, 2), new T.MeshStandardMaterial({ roughness: .5, metalness: .3 }), true); const a = chips.im.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * (1 - .3 * hash(a.getZ(i), 1, a.getX(i))), a.getY(i) + a.getX(i) ** 2 * 1.5, a.getZ(i) * (1 - .35 * hash(a.getX(i), 2, a.getZ(i)))); chips.im.geometry.computeVertexNormals();
    sparks = flock(170, new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ blending: T.AdditiveBlending, transparent: true, depthWrite: false }), false);
    marks = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#070708', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 800); marks.frustumCulled = false; marks.n = 0; for (let i = 0; i < 800; i++) marks.setMatrixAt(i, M.makeScale(0, 0, 0));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(PN * 3), 3)); g.setAttribute('tint', new T.BufferAttribute(new Float32Array(PN * 4), 4)); g.setAttribute('form', new T.BufferAttribute(new Float32Array(PN * 2), 2));
    // Four lumpy clouds on one sheet would repeat; one cloud turned to any angle does not
    const cloud = canvasTex(256, 256, (c, n) => { const im = c.createImageData(n, n), f = (x, y) => { let s = 0, a = .5; for (let o = 0; o < 5; o++) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, t = y - Y, U = u * u * (3 - 2 * u), V = t * t * (3 - 2 * t); s += a * ((hash(X, Y, o) * (1 - U) + hash(X + 1, Y, o) * U) * (1 - V) + (hash(X, Y + 1, o) * (1 - U) + hash(X + 1, Y + 1, o) * U) * V); x *= 2.03; y *= 2.03; a *= .5; } return s; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x / n - .5, y / n - .5) * 2, a = f(x / 42, y / 42), h = f(x / 42 + .25, y / 42 - .3), k = (y * n + x) * 4, L = 190 + (a - h) * 420; im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.max(70, Math.min(255, L)); im.data[k + 3] = 255 * Math.min(1, Math.max(0, (1 - d) * 1.7)) * Math.min(1, Math.max(0, a * 2.6 - .55)); } c.putImageData(im, 0, 0); });
    puffs = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: cloud }, h: { value: 700 }, lin: { value: 0 } }, vertexShader: 'attribute vec4 tint;attribute vec2 form;uniform float h;varying vec4 c;varying vec2 r;void main(){c=tint;r=vec2(cos(form.y),sin(form.y));vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vec4 e=projectionMatrix*vec4(p.xy,min(p.z+form.x*.55,-.2),1.);gl_Position.z=e.z/e.w*gl_Position.w;gl_PointSize=min(form.x*h/max(-p.z,.5),h);}', fragmentShader: 'uniform sampler2D map;uniform float lin;varying vec4 c;varying vec2 r;void main(){vec2 p=gl_PointCoord-.5;p=vec2(p.x*r.x-p.y*r.y,p.x*r.y+p.y*r.x);if(dot(p,p)>.25)discard;vec4 t=texture2D(map,p+.5);float a=t.a*c.a;if(a<.004)discard;vec3 k=c.rgb*mix(1.,t.r,.8);gl_FragColor=vec4(lin>0.?pow(k,vec3(2.2)):k,a);}' })); puffs.frustumCulled = false;
    scene.add(glass.im, chips.im, sparks.im, marks, puffs);
    // Drawn once, far too small to see, so the first crash does not stop to prepare its materials
    warm = new T.Group(); for (const m of [cracked(), scratched(carPaint(GARAGE[chosen].paint)), dead()]) { const g = new T.BoxGeometry(1, 1, 1); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(72).fill(1), 3)); const b = mesh(g, m, 0, 0, 0, warm); b.scale.setScalar(.001); b.frustumCulled = false; } scene.add(warm); warmN = 3;
  }
  const drop = (f, x, vel, s, life, color) => { const o = f.p[f.at = (f.at + 1) % f.n]; o.x.copy(x); o.v.copy(vel); o.s.copy(s); o.life = o.max = life; o.ax.set(rnd(), rnd(), rnd()).normalize(); o.w = 6 + Math.random() * 18; o.q.setFromAxisAngle(o.ax, Math.random() * 6); f.im.setColorAt(f.at, C3.set(color).multiplyScalar(f === sparks ? 5 : 1)); f.im.instanceColor.needsUpdate = true; return o; };
  function smoke(x, y, z, vx, vy, vz, c, s, grow, life, a, heat = 1) { const o = puff[puffAt = (puffAt + 1) % PN]; C3.set(c); Object.assign(o, { x, y, z, vx, vy, vz, r: C3.r ** .45 * heat, g: C3.g ** .45 * heat, b: C3.b ** .45 * heat, s, grow, life, max: life, a, t: Math.random() * 6.28, dt: rnd(.7) }); }
  // Everything that flies off keeps part of the car's own speed, so it tumbles along beside it
  const pos = new T.Vector3(), vel = new T.Vector3(), run = new T.Vector3(), size = new T.Vector3();
  function spray(p, along, sev, colors) {
    const n = calm ? .4 : 1;
    for (let i = 0; i < 110 * sev * n; i++) { pos.set(p.x + rnd(.6), p.y + .1 + rnd(.35), p.z + rnd(.4)); vel.copy(along).multiplyScalar(.55 + Math.random() * .5).add(w.set(rnd(6), 1 + Math.random() * 5.5, rnd(6))); const k = .022 + Math.random() * .05; drop(glass, pos, vel, size.set(k, k, k), 3.5 + Math.random() * 2, '#ffffff'); }
    for (let i = 0; i < 24 * sev * n; i++) { pos.set(p.x + rnd(.7), p.y + rnd(.3), p.z + rnd(.4)); vel.copy(along).multiplyScalar(.5 + Math.random() * .55).add(w.set(rnd(5), 1.5 + Math.random() * 5, rnd(5))); const k = .08 + Math.random() ** 3 * .3; drop(chips, pos, vel, size.set(k, .025, k * (.4 + Math.random() * .6)), 5 + Math.random() * 3, any(colors)); }
    for (let i = 0; i < 85 * sev * n; i++) { pos.set(p.x + rnd(.4), p.y + rnd(.25), p.z + rnd(.3)); vel.copy(along).multiplyScalar(.35 + Math.random() * .6).add(w.set(rnd(9), Math.random() * 7, rnd(9))); drop(sparks, pos, vel, size.set(.009, .009, 1), .25 + Math.random() * .6, any(['#fff1c9', '#ffc766', '#ff9a3a'])); }
    for (let i = 0; i < 9 * n; i++) smoke(p.x + rnd(.8), p.y + rnd(.3), p.z + rnd(.5), along.x * .5 + rnd(2.5), .6 + Math.random() * 1.4, along.z * .5 + rnd(2.5), any(level === 3 ? ['#c4c4c2', '#a3a4a4', '#8b8c8d'] : ['#c9b59d', '#a89c90', '#8d8a86']), .7, 3.2, .9 + Math.random() * .7, .5);
  }
  function scrape(x, y, z, vx, vz, n) { for (let i = 0; i < n; i++) { pos.set(x + rnd(.2), y, z + rnd(.2)); vel.set(vx + rnd(3), 1 + Math.random() * 3.5, vz + rnd(3)); drop(sparks, pos, vel, size.set(.009, .009, 1), .2 + Math.random() * .4, any(['#fff1c9', '#ffc766', '#ff9a3a'])); } }
  function bumper(p, along, color) { pos.copy(p); vel.copy(along).multiplyScalar(.8).add(w.set(rnd(3), 4, rnd(3))); const o = drop(chips, pos, vel, size.set(1.55, .13, .16), 9, color); o.w = 5; }
  function mark(a, b, wide) { const l = Math.hypot(b.x - a.x, b.z - a.z); if (l < .05 || l > 4) return; q.setFromAxisAngle(v.set(0, 1, 0), Math.atan2(b.x - a.x, b.z - a.z)); M.compose(w.set((a.x + b.x) / 2, .03, (a.z + b.z) / 2), q, size.set(wide, 1, l)); marks.setMatrixAt(marks.n = (marks.n + 1) % 800, M); marks.instanceMatrix.needsUpdate = true; }
  function skid(car, fumes, vx, vz) {
    const t = car.trail ||= [{}, {}, {}, {}]; car.wheels.forEach((g, i) => { g.getWorldPosition(v); const p = t[i], n = { x: v.x, z: v.z }; if (p.x !== undefined && Math.hypot(n.x - p.x, n.z - p.z) < .3) return; if (p.x !== undefined) mark(p, n, .2); t[i] = n; if (Math.random() < fumes) smoke(n.x, .25, n.z, vx * .25 + rnd(), .5 + Math.random() * .6, vz * .25 + rnd(), '#d8d2cb', .5, 3.4, .8 + Math.random() * .8, .34); });
  }

  // What did the player hit? Checked at the moment the rules report a crash ---------------------------------
  const last = [], at1 = new T.Vector3();
  function hit(S, slots) {
    const speed = Math.max(was, S[8]), P = GARAGE[chosen], paint = P.paint, half = SHAPES[P.kind].w / 2; run.set(0, 0, -1).applyAxisAngle(v.set(0, 1, 0), hero.rotation.y).multiplyScalar(speed); hurtT = 0;
    let sev, x, z, other = null, colors = [paint, paint, '#17191a', '#2a2d2f', '#c9ced2'];
    const tdx = S[65] - S[5], gap = S[67] - S[7], side = Math.sign(tdx) || 1;
    for (let i = 4; i < 48 && !other; i++) { const o = 64 + i * 12; if (S[o] === 2 && S[o + 7] > 0 && S[o + 8] < .12) other = { m: slots[i].obj, dx: S[o + 1] - S[5], dz: S[o + 3] - S[7], v: Math.max(19, S[o + 5] - 12) }; }
    const barrel = !other && last.findIndex((l, i) => l && !S[64 + i * 12] && Math.abs(l.z - S[7]) < 9 && Math.abs(l.x - S[5]) < 3);
    if (level === 3) { // police cars: parked across the road, or pushing from the side
      let cop = null, near = 5.5; for (let i = 4; i < 48; i++) { const o = 64 + i * 12; if (S[o] !== 5 || !slots[i].obj) continue; const parked = S[o + 7] === 9 && last[i]?.st === 2, d = Math.hypot(S[o + 1] - S[5], S[o + 3] - S[7]); if ((parked || (S[o + 7] === 1 && S[o + 8] > 2.25)) && d < near) { near = d; cop = { m: slots[i].obj, parked, dx: S[o + 1] - S[5], dz: S[o + 3] - S[7] }; } }
      colors.push('#14181b', '#f2f4f5', '#b01c12'); const s = Math.sign(cop ? cop.dx : S[5]) || 1;
      if (cop?.parked) { sev = 1; x = Math.max(-.7, Math.min(.7, cop.dx / 2)); z = -2.3; bend(hero, p1.set(x, .62, z), d1.set(0, 0, 1), 1.35, .62, true); shove(hero, -1.6, -x, x); cop.m.by = hero.position; bumper(at1.set(x, .5, z).applyMatrix4(hero.matrixWorld), run, '#1a1c1d'); }
      else { sev = cop ? .45 : .35; x = s * half; z = cop ? Math.max(-1.6, Math.min(1.6, -cop.dz)) : -.6; bend(hero, p1.set(x, .66, z), d1.set(-s, 0, 0), 1.15, cop ? .2 : .12, hero.hits > 2); shove(hero, 0, s * .4, -s); if (cop) { batter(cop.m, hero.position, .2, 1.1); shove(cop.m, 0, 0, s); } }
      spray(at1.set(x, .65, z).applyMatrix4(hero.matrixWorld), run, sev, colors); return sev;
    }
    if (other) {
      sev = Math.min(1, .35 + Math.max(0, speed - other.v) / 28); const front = Math.abs(other.dz) > 2.6; colors.push(other.m.color, other.m.color, '#b01c12'); x = Math.max(-.7, Math.min(.7, other.dx / 2));
      if (front) { const f = Math.sign(other.dz); bend(hero, p1.set(x, .62, -2.25 * f), d1.set(0, 0, f), 1.25, .3 + sev * .4, sev > .6 || hero.hits > 1); bend(other.m, p1.set(-x, .7, 2.3 * f), d1.set(0, 0, -f), 1.45, .35 + sev * .5, true); z = -2.3 * f; bumper(at1.set(x, .5, z - .2 * f).applyMatrix4(hero.matrixWorld), run, '#1a1c1d'); shove(hero, -1.5 * sev * f, -x * 1.1, x * .8); shove(other.m, -1.7 * sev * f, 0, side * .9); }
      else { const s = Math.sign(other.dx) || 1; z = -other.dz / 2; x = s * half; bend(hero, p1.set(x, .66, z), d1.set(-s, 0, 0), 1.2, .16 + sev * .2, false); bend(other.m, p1.set(-s * .93, .66, -z), d1.set(s, 0, 0), 1.35, .2 + sev * .3, true); shove(hero, 0, s * .5, -s * 1.3); shove(other.m, 0, 0, s * 1.8); }
    } else if (barrel > 0) { sev = .4; x = Math.max(-.6, Math.min(.6, last[barrel].x - S[5])); z = -2.3; colors = ['#2b7a86', '#2b7a86', '#e9e6d8', paint, '#17191a']; bend(hero, p1.set(x, .7, z), d1.set(0, -.2, 1), .9, .26, hero.hits > 1); shove(hero, -.9, 0, x); at1.set(x, 1, z).applyMatrix4(hero.matrixWorld); pos.copy(at1); const b = drop(chips, pos, vel.copy(run).multiplyScalar(1.05).add(w.set(x * 8, 6, 0)), size.set(1.05, .28, .95), 5, '#2b7a86'); b.w = 9; }
    else if (Math.abs(tdx) < 2.6 && gap > 1 && gap < 4) { sev = Math.min(1, .45 + Math.max(0, speed - S[69]) / 24); x = tdx * .4; z = -2.35; colors.push('#e8e4d9', '#cfcabd', '#e33b22'); bend(hero, p1.set(x, .75, z), d1.set(0, 0, 1), 1.4, .35 + sev * .4, true); const m = slots[0].obj; if (m) { bend(m, p1.set(-tdx, 1.15, .05), d1.set(0, .1, -1), 1.15, .16 + sev * .24, false); } shove(hero, -2 * sev, -tdx * .3, tdx * .3); bumper(at1.set(0, .5, z).applyMatrix4(hero.matrixWorld), run, '#c9ced2'); }
    else { const s = Math.abs(tdx) < 3.4 && gap < 1 ? side : Math.sign(S[5]) || 1; sev = .4; x = s * half; z = -.6; bend(hero, p1.set(x, .6, -1.5), d1.set(-s, 0, 0), 1, .16, false); bend(hero, p1.set(x, .6, .4), d1.set(-s, 0, 0), 1.3, .1, false); shove(hero, 0, s * .4, -s); colors.push('#a7a39a'); }
    spray(at1.set(x, .65, z).applyMatrix4(hero.matrixWorld), run, sev, colors); return sev;
  }

  function lay(f, dt, streak) {
    let busy = false; f.p.forEach((o, i) => {
      if (o.life <= 0) { if (o.on) { f.im.setMatrixAt(i, M.makeScale(0, 0, 0)); o.on = false; busy = true; } return; } busy = o.on = true; o.life -= dt; o.v.y -= 9.8 * 1.25 * dt; const air = 1 - .25 * dt; o.v.x *= air; o.v.z *= air; o.x.addScaledVector(o.v, dt);
      const floor = streak ? .02 : .03; if (o.x.y < floor) { o.x.y = floor; o.v.y *= -.36; if (Math.abs(o.v.y) < .7) o.v.y = 0; const g = streak ? .8 : Math.max(0, 1 - (o.v.y ? 5 : 3) * Math.max(dt, .008)); o.v.x *= g; o.v.z *= g; o.w *= .7; }
      const fade = Math.min(1, o.life / (streak ? o.max : .5));
      if (streak) { const l = o.v.length(); q.setFromUnitVectors(FWD, v.copy(o.v).divideScalar(l || 1)); M.compose(o.x, q, size.set(o.s.x * (.4 + fade), o.s.y * (.4 + fade), Math.min(.6, l * .016) * (.3 + .7 * fade))); }
      else { spin.setFromAxisAngle(o.ax, o.w * dt * Math.min(1, o.v.length() * .4)); o.q.premultiply(spin); M.compose(o.x, o.q, size.copy(o.s).multiplyScalar(fade)); }
      f.im.setMatrixAt(i, M);
    }); f.im.visible = warmN > 0 || f.p.some(o => o.life > 0); if (busy) f.im.instanceMatrix.needsUpdate = true;
  }
  // The safe grinds along the road and throws police cars
  let drag = [{}, {}];
  function police(S) {
    const safe = slots[0].obj; if (!safe) return; const u = Math.hypot(S[68], S[69]);
    safe.updateMatrixWorld(); [-1.1, 1.1].forEach((x, i) => { v.set(x, .05, 1.3).applyMatrix4(safe.matrixWorld); const p = drag[i]; if (u > 3 && Math.random() < .55) scrape(v.x, .06, v.z, (v.x - (p.lx ?? v.x)) * 20, S[69] * -.25, 2); p.lx = v.x; if (p.x !== undefined && Math.hypot(v.x - p.x, v.z - p.z) < 1) return; const n = { x: v.x, z: v.z, lx: v.x }; if (p.x !== undefined && u > 1) mark(p, n, .13); drag[i] = n; });
    for (let i = 4; i < 48; i++) {
      const o = 64 + i * 12, m = slots[i].obj; if (S[o] !== 5 || !m) continue; const st = S[o + 7]; if (st !== 9) { if (m.air) repair(m); m.blob.visible = true; continue; }
      if (!m.air) { // hit since the last frame
        const from = m.by || safe.position, dir = Math.sign(S[o + 4]) || 1, h = at(S[o + 3], 0, 0, {}).h; batter(m, from, .8, 1.75); m.by = null; m.lampL.material.emissiveIntensity = m.lampR.material.emissiveIntensity = .1;
        m.air = { t: S[o + 8], q: m.quaternion.clone(), w: new T.Vector3(rnd(1.1), rnd(2.4), -dir * (3.6 + Math.random() * 2.2)).applyAxisAngle(v.set(0, 1, 0), -h) };
        run.set(Math.sin(h), 0, -Math.cos(h)).multiplyScalar(S[8]); at1.copy(from).lerp(m.position, .55); at1.y = .9; spray(at1, run, 1, ['#14181b', '#14181b', '#f2f4f5', '#c9ced2', '#b01c12', '#1c4fc0']); bumper(at1, run, '#14181b');
      }
      tumble(m, S, o);
    }
  }
  // Runs every frame of both jobs, after the cars are placed
  function step(S, dt) {
    if (!glass) setup(); hurtT += dt; const speed = S[8], h = hero.rotation.y, fx_ = -Math.sin(h), fz = -Math.cos(h), over = S[2] === 3 && S[3] === 1;
    if (hero.bent && (S[18] < 72 || over)) { // a broken radiator steams, then a broken engine smokes
      const bad = 1 - S[18] / 72; if (Math.random() < (over ? .34 : .35 + bad * .4) * Math.min(1, dt * 60)) { v.set(rnd(.4), .95, -1.5).applyMatrix4(hero.matrixWorld); smoke(v.x, v.y, v.z, fx_ * speed * .72 + rnd(.5) + (over ? 1.6 : 0), 1.3 + Math.random(), fz * speed * .72 + rnd(.5), over ? any(['#4a4644', '#5e5854', '#393636']) : S[18] < 25 ? '#55524f' : bad > .4 ? '#85827f' : '#d7dadb', .45, over ? 4.4 : 2.6, over ? 2.4 : 1, over ? .42 : .2 + bad * .22); }
      if (over && Math.random() < .8) { v.set(rnd(.45), .95, -1.55 + rnd(.3)).applyMatrix4(hero.matrixWorld); smoke(v.x, v.y, v.z, fx_ * speed * .9 + rnd(.3), 1.8 + Math.random() * 1.6, fz * speed * .9 + rnd(.3), any(['#ffb347', '#ff8426', '#ff5a14']), .42, .35, .28 + Math.random() * .3, .95, 1.55); }
    }
    if (speed > 4 && (over || hurtT < .45 || (last_i.brake && speed > 9))) skid(hero, .35, fx_ * speed, fz * speed); else hero.trail = null;
    for (let i = 4; i < 48; i++) { const o = 64 + i * 12, m = slots[i].obj; if (S[o] !== 2 || !m) continue; if (!S[o + 7]) { if (m.bent) repair(m); continue; } const u = Math.hypot(S[o + 5], S[o + 4]); if (u > 1.5) skid(m, .4, 0, -S[o + 5]); else m.trail = null; if (S[o + 8] > .4 && Math.random() < .25 * Math.min(1, dt * 60)) { v.set(rnd(.4), 1, 1.8).applyMatrix4(m.matrixWorld); smoke(v.x, v.y, v.z, rnd(.4), 1.1, -S[o + 5] * .8, '#8f9092', .5, 2.8, 1.5, .3); } }
    if (level === 3) police(S);
    lay(glass, dt); lay(chips, dt); lay(sparks, dt, true);
    const g = puffs.geometry.attributes, U = puffs.material.uniforms; U.h.value = gl.domElement.height * .9; U.lin.value = post ? 1 : 0; let live = false;
    puff.forEach((o, i) => { if (o.life <= 0) { if (o.on) { g.form.setXY(i, 0, 0); g.tint.setW(i, 0); o.on = false; } return; } live = o.on = true; o.life -= dt; const k = 1 - 1.5 * dt; o.vx *= k; o.vz *= k; o.vy *= 1 - .5 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const u = 1 - Math.max(0, o.life) / o.max; g.position.setXYZ(i, o.x, o.y, o.z); g.tint.setXYZW(i, o.r, o.g, o.b, o.a * Math.min(1, u * 9) * (1 - u) ** 1.2); g.form.setXY(i, o.s + o.grow * Math.sqrt(u), o.t + o.dt * u * 2); }); puffs.visible = live || warmN > 0; if (warm && --warmN < 0) { scene.remove(warm); warm.children.forEach(b => b.geometry.dispose()); warm = null; } for (const k in g) g[k].needsUpdate = true;
    for (let i = 4; i < 48; i++) { const o = 64 + i * 12; last[i] = S[o] === 4 || S[o] === 5 ? { x: S[o + 1], z: S[o + 3], st: S[o + 7] } : null; } was = speed;
  }
  function reset() { // a new run starts with clean cars and a clean road
    fleet.forEach(repair); for (const k in pool) pool[k].forEach(repair); was = 0; hurtT = 9; last.length = 0; drag = [{}, {}]; if (!glass) { if (level === 1 || level === 3) setup(); return; }
    for (const f of [glass, chips, sparks]) { f.p.forEach(o => { o.life = 0; o.on = false; }); for (let i = 0; i < f.n; i++) f.im.setMatrixAt(i, M.makeScale(0, 0, 0)); f.im.instanceMatrix.needsUpdate = true; f.im.visible = false; }
    for (let i = 0; i < 800; i++) marks.setMatrixAt(i, M.makeScale(0, 0, 0)); marks.instanceMatrix.needsUpdate = true; puff.forEach((o, i) => { o.life = 0; o.on = false; puffs.geometry.attributes.form.setXY(i, 0, 0); }); marks.visible = level === 1 || level === 3; puffs.visible = false;
  }
  return { hit, step, reset, repair, rock };
})();
