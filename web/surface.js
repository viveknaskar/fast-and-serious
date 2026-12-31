// ── Surfaces: every material gets fine bumps and uneven shine from one set of generated pictures ──
// Each kind: [layer, size of the picture in metres, bump, uneven shine]
const KINDS = {
  none: [0, 1, 0, 0], paint: [0, .5, .035, .06], metal: [1, .45, .14, .09], rubber: [2, .22, .5, .16], cloth: [3, .11, .55, .1], skin: [4, .16, .28, .16],
  stone: [5, 1.3, .5, .12], road: [6, .9, .75, .13], snow: [7, 2.4, .42, .22], leaf: [8, .8, .6, .2], plastic: [9, .3, .1, .16], hair: [10, .13, .7, .2],
};
const LAYERS = 11, surfaceOn = { value: 1 }; let surfaceT = null;
function surfaceMaps() {
  const N = 256, data = new Uint8Array(N * N * LAYERS * 4), h = new Float32Array(N * N), grid = {};
  // Smooth noise that repeats every `f` steps
  const noise = (x, y, f, s) => { const g = grid[f + '_' + s] ||= Float32Array.from({ length: f * f }, (_, i) => { const v = Math.sin(i * 12.9898 + s * 78.233 + f) * 43758.5453; return v - Math.floor(v); }); x *= f; y *= f; const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => g[((j % f) + f) % f * f + ((i % f) + f) % f]; return (q(X, Y) * (1 - a) + q(X + 1, Y) * a) * (1 - b) + (q(X, Y + 1) * (1 - a) + q(X + 1, Y + 1) * a) * b; };
  const fbm = (x, y, f, o, s) => { let v = 0, a = .5; for (; o--; f *= 2, a *= .5) v += a * noise(x, y, f, s + o); return v; };
  const line = (v, w) => Math.max(0, 1 - Math.abs(v - .5) / w), T2 = Math.PI * 2;
  const shape = [
    (x, y) => fbm(x, y, 24, 2, 1), // paint: the faint ripple of sprayed lacquer
    (x, y) => noise(x, y * .02, 128, 2) * .5 + fbm(x, y, 8, 3, 3) * .5 - line(noise(x, y, 5, 4), .012) * .7, // metal: brushed, with scratches
    (x, y) => fbm(x, y, 48, 2, 5) + noise(x, y, 6, 6) * .3, // rubber
    (x, y) => { const a = Math.sin(x * T2 * 24), b = Math.sin(y * T2 * 24); return (a * b > 0 ? Math.abs(a) : Math.abs(b)) * .6 + fbm(x, y, 16, 3, 7) * .4; }, // cloth: over and under
    (x, y) => fbm(x, y, 32, 3, 8) - line(noise(x, y, 20, 9), .06) * .35, // skin
    (x, y) => fbm(x, y, 8, 5, 10) + noise(x, y, 100, 11) * .2 - line(fbm(x, y, 4, 3, 12), .012) * .3, // stone: grains and hairline cracks
    (x, y) => { const v = noise(x, y, 60, 13), w = noise(x, y, 100, 14); return Math.min(.72, v * .75 + w * .35) + fbm(x, y, 6, 3, 15) * .25; }, // road: stones worn flat on top
    (x, y) => fbm(x, y, 6, 4, 16) * 1.2 + noise(x, y, 90, 17) * .1, // snow
    (x, y) => noise(x, y * .16, 60, 18) * .6 + fbm(x, y, 12, 4, 19) * .5, // leaves and bark
    (x, y) => fbm(x, y, 40, 2, 20) - line(noise(x, y, 7, 21), .01) * .4, // plastic
    (x, y) => noise(x, y * .04, 100, 22) + noise(x, y * .06, 40, 23) * .5, // hair
  ];
  shape.forEach((f, l) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = f(x / N, y / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const at_ = (i, j) => h[(j & N - 1) * N + (i & N - 1)], k = (l * N * N + y * N + x) * 4, c = v => Math.max(0, Math.min(255, v)); data[k] = c(128 - (at_(x + 1, y) - at_(x - 1, y)) * 230); data[k + 1] = c(128 - (at_(x, y + 1) - at_(x, y - 1)) * 230); data[k + 2] = c(at_(x, y) * 255); data[k + 3] = 255; }
  });
  const t = new T.DataArrayTexture(data, N, N, LAYERS); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// What a material is made of, unless it says so itself in userData.k
function kindOf(m) {
  if (m.userData.k) return m.userData.k; const c = m.color, l = c.r * .3 + c.g * .6 + c.b * .1;
  if (m.transparent || m.emissiveMap && !m.map || l < .001 || m.metalness < .7 && m.roughness < .12) return 'none';
  if (m.clearcoat) return 'paint'; if (m.metalness >= .45) return 'metal'; if (l < .02 && m.roughness > .85) return 'rubber'; if (m.roughness > .85 && c.g > c.r * 1.25 && c.g > c.b * 1.15) return 'leaf';
  return m.roughness >= (m.map ? .78 : .88) || m.vertexColors ? 'stone' : 'plastic'; // painted panels are smoother than stone and leaves
}
// Adds the detail to a standard material as three.js prepares it. Works on top of any other changes to the material.
function surfaced(m, s) {
  if (!surfaceT) return; const k = KINDS[kindOf(m)];
  s.uniforms.surfT = { value: surfaceT }; s.uniforms.surf = { value: new T.Vector4(k[0], 1 / k[1], k[2], k[3]) }; s.uniforms.surfOn = surfaceOn;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurf,vSurfN;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec4 sp=vec4(position,1.); vSurfN=objectNormal;
    #ifdef USE_INSTANCING
      sp=instanceMatrix*sp; vSurfN=mat3(instanceMatrix)*objectNormal;
    #endif
      vSurf=sp.xyz*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat3 normalMatrix;uniform highp sampler2DArray surfT;uniform vec4 surf;uniform float surfOn;varying vec3 vSurf,vSurfN;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    if(surf.z*surfOn>0.){ vec3 sw=pow(abs(normalize(vSurfN))+1e-4,vec3(5.)); sw/=sw.x+sw.y+sw.z; vec3 sp=vSurf*surf.y;
      vec3 a=texture(surfT,vec3(sp.zy,surf.x)).xyz,b=texture(surfT,vec3(sp.xz,surf.x)).xyz,c=texture(surfT,vec3(sp.xy,surf.x)).xyz;
      float wide=texture(surfT,vec3((sw.y>.5?sp.xz:sw.x>.5?sp.zy:sp.xy)*.137,7.)).z;
      vec3 d=vec3(0.,a.y-.502,a.x-.502)*sw.x+vec3(b.x-.502,0.,b.y-.502)*sw.y+vec3(c.x-.502,c.y-.502,0.)*sw.z; float dl=length(d);
      if(dl>1e-4)normal=normalize(normal+normalize(normalMatrix*d)*dl*2.*surf.z);
      float hv=a.z*sw.x+b.z*sw.y+c.z*sw.z; roughnessFactor=clamp(roughnessFactor+((hv-.5)*.6+(wide-.5))*surf.w*2.,.03,1.); diffuseColor.rgb*=1.+((hv-.5)*.5+(wide-.5)*.5)*surf.w; }`);
}
T.MeshStandardMaterial.prototype.onBeforeCompile = function (s) { surfaced(this, s); };
// The dark parts of a picture sit lower, by up to `depth` metres
const raised = (mat, depth) => { if (surfaceT) { mat.bumpMap = mat.map; mat.bumpScale = depth; } return mat; };
const made = (k, mat) => { mat.userData.k = k; return mat; };

// ── A bright-range sky: colour bands, haze around the sun, its disc and lit clouds ──────────────
const skyDisc = { value: 1 };
function brightSky(stops, dir, sunC, sunSize, night, cloud) {
  const n = 256, d = new Float32Array(n * 4), a = new T.Color(), b = new T.Color();
  for (let i = 0; i < n; i++) { const y = i / (n - 1) * 2 - 1; let k = 0; while (k < stops.length - 2 && y > stops[k + 1][0]) k++; let t = Math.min(1, Math.max(0, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))); a.set(stops[k][1]).lerp(b.set(stops[k + 1][1]), t); d.set([a.r, a.g, a.b, 1], i * 4); }
  const ramp = new T.DataTexture(d.map ? Uint16Array.from(d, T.DataUtils.toHalfFloat) : d, n, 1, T.RGBAFormat, T.HalfFloatType); ramp.minFilter = ramp.magFilter = T.LinearFilter; ramp.needsUpdate = true;
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { map: { value: ramp }, sun: { value: dir }, sunC: { value: new T.Color(sunC) }, disc: skyDisc, size: { value: sunSize ? sunSize * .085 / 1300 : 0 }, night: { value: night ? 1 : 0 }, lit: { value: new T.Color(cloud?.[0] || '#000') }, shade: { value: new T.Color(cloud?.[1] || '#000') }, cover: { value: cloud ? cloud[3] : 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform highp sampler2D map;uniform vec3 sun,sunC,lit,shade;uniform float disc,size,night,cover;varying vec3 d;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float f(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
      void main(){vec3 v=normalize(d);vec3 c=texture2D(map,vec2(v.y*.498+.5,.5)).rgb;float m=max(dot(v,sun),0.);
        float halo=(pow(m,8.)*.045+pow(m,60.)*.2+pow(m,500.)*1.1)*mix(1.,.3,night)*step(.0001,size)*smoothstep(-.12,.05,v.y);
        float k=0.;if(cover>0.&&v.y>.015){vec2 q=v.xz/(v.y+.16)*1.25+7.;float a=f(q+f(q*.6)*.7),b=f(q+normalize(sun.xz+1e-3)*.16+f(q*.6)*.7);k=smoothstep(.5,.78,a)*smoothstep(.015,.16,v.y)*cover;float l=clamp(.55+(a-b)*3.2,0.,1.);vec3 cc=mix(shade,lit,l)*(1.+.45*l)+sunC*pow(m,10.)*(1.-k*.7)*.7;c=mix(c,cc,k);}
        c+=sunC*halo*(1.-k*.6);if(size>0.&&disc>0.){float e=acos(min(m,1.));c+=sunC*smoothstep(size*1.06,size*.94,e)*mix(26.,5.,night)*(1.-k);}
        gl_FragColor=vec4(c,1.);}` });
  const dome = new T.Mesh(new T.SphereGeometry(1, 32, 24), m); dome.scale.setScalar(1500); dome.renderOrder = 9; dome.frustumCulled = false; const g = new T.Group(); g.add(dome); g.dome = dome; return g;
}
