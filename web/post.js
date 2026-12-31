// ── The picture pipeline ────────────────────────────────────────────────────────────────────────
// Quality 2, computers: everything. 1, phones: fewer samples. 0: glow, reflections and tone only.
let post = null, quality = 2;
const DEPTH = `uniform highp sampler2D depthT;uniform vec4 lens;
  float zOf(float d){return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));}
  float far_(vec2 p){return zOf(texture2D(depthT,p).x);}
  vec3 spot(vec2 p){float z=far_(p);return vec3((p*2.-1.)*lens.zw*z,-z);}
  float dith(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
function initPost(gl) {
  if (!gl.capabilities.isWebGL2 || !gl.extensions.has('EXT_color_buffer_float')) return; // old hardware keeps the plain look
  surfaceT = surfaceMaps();
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(); quad.frustumCulled = false; sc.add(quad);
  const target = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o }), near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  const pass = (uniforms, fragmentShader, extra) => { for (const k in uniforms) uniforms[k] = { value: uniforms[k] }; return new T.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false, toneMapped: false, ...extra }); };
  let main, wide = 4, high = 4;
  const back = target({ depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), mir = target({ depthBuffer: true, samples: 2 }), chain = Array.from({ length: 6 }, () => target());
  const move = target({ depthBuffer: true, ...near }), shade = target(), shade2 = target(), lit = target(), past = [target(), target()], speed = target(near), tile = target(near), tile2 = target(near), blurred = target();
  const lens = new T.Vector4(), size = new T.Vector2(), toPast = new T.Matrix4(), V2 = () => new T.Vector2(), V3_ = () => new T.Vector3(), M = () => new T.Matrix4();

  const down = pass({ t: null, px: V2(), cut: 0 }, 'uniform sampler2D t;uniform vec2 px;uniform float cut;varying vec2 u;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.));if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(cut,cut*2.2,l)/(1.+l*.12);}return c;}void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1.);}');
  const up = pass({ t: null, px: V2() }, 'uniform sampler2D t;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);c+=texture2D(t,u+d*px).rgb*2.;}c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*.85,1.);}', { blending: T.AdditiveBlending, transparent: true });

  // Where things nearly touch, less sky light gets in (red). Small shadows towards the sun that the big shadow map misses (green).
  const touch_ = pass({ depthT: null, lens, sun: V3_(), px: V2(), seed: 0, n: 12 }, DEPTH + `uniform vec3 sun;uniform vec2 px;uniform float seed,n;varying vec2 u;
    void main(){float z=far_(u);if(z>120.){gl_FragColor=vec4(1.,1.,z,1.);return;}vec3 p=spot(u);
      vec3 r=spot(u+vec2(px.x,0.))-p,l=p-spot(u-vec2(px.x,0.)),t=spot(u+vec2(0.,px.y))-p,b=p-spot(u-vec2(0.,px.y));vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float j=dith(gl_FragCoord.xy+seed*5.588),R=.85,s=0.;vec2 rad=min(R/(lens.zw*z)*.5,vec2(.16));
      for(float i=0.;i<n;i++){float a=(i+j)*2.39996,q=(i+.5)/n;vec3 v=spot(u+vec2(cos(a),sin(a))*rad*q)-p;float d2=dot(v,v);s+=max(0.,dot(v,N)-.2*sqrt(d2)-.008-.0015*z)/(d2+.03)*smoothstep(R*R*2.2,R*R*.4,d2);}
      float ao=pow(clamp(1.-s*.62/n*2.,0.,1.),1.5);
      float c=1.;if(z<45.){float len=.42+z*.006;for(float i=0.;i<n;i++){vec3 q=p+N*(.03+z*.0015)+sun*len*(i+j)/n;vec2 e=q.xy/(-q.z*lens.zw)*.5+.5;if(e.x<0.||e.y<0.||e.x>1.||e.y>1.)break;float g=-q.z-far_(e);if(g>.03+z*.002&&g<.38){c=(i+j)/n*.6;break;}}c=mix(c,1.,smoothstep(25.,45.,z));}
      gl_FragColor=vec4(mix(ao,1.,smoothstep(70.,120.,z)),c,z,1.);}`);
  const soften = pass({ t: null, px: V2() }, 'uniform highp sampler2D t;uniform vec2 px;varying vec2 u;void main(){vec4 c=texture2D(t,u);vec2 s=c.xy;float w=1.;for(int i=-2;i<3;i++){if(i==0)continue;vec4 q=texture2D(t,u+px*float(i));float k=max(0.,1.-abs(q.z-c.z)/(.04*c.z+.02));s+=q.xy*k;w+=k;}gl_FragColor=vec4(s/w,c.z,1.);}');

  // Shadows from above go on, then air: thicker with distance and near the ground, warmer towards the sun
  const air = pass({ t: null, s: null, depthT: null, lens, inv: M(), eye: V3_(), sunW: V3_(), sunC: new T.Color(), fogC: new T.Color(), mist: V3_(), full: 1 }, DEPTH + `uniform highp sampler2D t,s;uniform mat4 inv;uniform vec3 eye,sunW,sunC,fogC,mist;uniform float full;varying vec2 u;
    void main(){vec3 c=min(texture2D(t,u).rgb,vec3(60.));float d=texture2D(depthT,u).x,z=zOf(d);vec4 q=texture2D(s,u);if(abs(q.z-z)>.06*z){vec2 o=.75/vec2(textureSize(s,0));for(int i=0;i<4;i++){vec4 k=texture2D(s,u+o*vec2(i<2?-1.:1.,i%2==0?-1.:1.));if(abs(k.z-z)<abs(q.z-z))q=k;}}
      if(full>0.){float l=dot(c,vec3(.3,.6,.1)),keep=smoothstep(1.4,4.,l);c*=mix(mix(vec3(q.x),vec3(1.),.35*(1.-q.x)*c/(l+.01)*.5),vec3(1.),keep)*mix(mix(.52,1.,q.y),1.,keep);}
      vec4 w=inv*vec4(u*2.-1.,.5,1.);vec3 v=normalize(w.xyz/w.w-eye);float len=d>=1.?1600.:z*length(vec3((u*2.-1.)*lens.zw,1.));
      float a=mist.x*exp(-max(0.,eye.y-mist.z)/mist.y),k=v.y/mist.y;float depth=a*(abs(k*len)<.001?len:(1.-exp(-clamp(k*len,-12.,40.)))/k);
      float g=1.-exp(-min(depth,d>=1.?.12:.8)),m=max(dot(v,sunW),0.);c=mix(c,fogC*.9+sunC*(pow(m,6.)*.1+pow(m,48.)*.16),g);gl_FragColor=vec4(c,1.);}`);

  // Each frame is drawn a fraction of a pixel to one side and mixed with the frames before it, which smooths every edge
  const steady = pass({ t: null, h: null, move: null, depthT: null, lens, toPast, px: V2(), fresh: 1 }, DEPTH + `uniform highp sampler2D t,h,move;uniform mat4 toPast;uniform vec2 px;uniform float fresh;varying vec2 u;
    vec3 a(vec3 c){c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
    vec3 b(vec3 c){vec3 r=vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);r=max(r,0.);return r/max(1.-max(r.r,max(r.g,r.b)),.004);}
    vec3 old(vec2 p){vec2 s=1./px,q=p*s,c=floor(q-.5)+.5,f=q-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(c+w2/w)*px,l=(c-1.)*px,r=(c+2.)*px;
      vec4 k=vec4(texture2D(h,vec2(m.x,l.y)).rgb,1.)*w.x*w0.y+vec4(texture2D(h,vec2(l.x,m.y)).rgb,1.)*w0.x*w.y+vec4(texture2D(h,m).rgb,1.)*w.x*w.y+vec4(texture2D(h,vec2(r.x,m.y)).rgb,1.)*w3.x*w.y+vec4(texture2D(h,vec2(m.x,r.y)).rgb,1.)*w.x*w3.y;return max(k.rgb/k.a,0.);}
    void main(){vec3 c0=a(texture2D(t,u).rgb),m1=c0,m2=c0*c0;vec2 at=u;float dn=texture2D(depthT,u).x;
      for(int i=0;i<8;i++){vec2 o=(i<4?vec2(i<2?-1.:1.,i%2==0?-1.:1.):i<6?vec2(i==4?-1.:1.,0.):vec2(0.,i==6?-1.:1.))*px;vec3 c=a(texture2D(t,u+o).rgb);m1+=c;m2+=c*c;float d=texture2D(depthT,u+o).x;if(d<dn){dn=d;at=u+o;}}
      m1/=9.;vec3 sd=sqrt(max(m2/9.-m1*m1,0.));vec4 p=toPast*vec4(at*2.-1.,dn*2.-1.,1.);vec2 v=at-(p.xy/p.w*.5+.5);vec4 mv=texture2D(move,at);if(mv.z>.5)v=mv.xy;vec2 q=u-v;
      if(fresh>.5||q.x<0.||q.y<0.||q.x>1.||q.y>1.){gl_FragColor=vec4(b(c0),1.);return;}
      vec3 o=a(old(q)),e=sd*1.15+.002,g=(o-m1)/e;float k=max(abs(g.x),max(abs(g.y),abs(g.z)));if(k>1.)o=m1+(o-m1)/k;
      float px_=length(v/px);gl_FragColor=vec4(b(mix(o,c0,clamp(.075+min(px_*.006,.12)+.05*smoothstep(1.,4.,k),0.,1.))),1.);}`);

  // Motion blur along each point's own path across the screen
  const speeds = pass({ move: null, depthT: null, lens, toPast, open: .5, top: .04, asp: 1 }, DEPTH + `uniform highp sampler2D move;uniform mat4 toPast;uniform float open,top,asp;varying vec2 u;void main(){float d=texture2D(depthT,u).x;vec4 p=toPast*vec4(u*2.-1.,d*2.-1.,1.);vec2 v=u-(p.xy/p.w*.5+.5);vec4 m=texture2D(move,u);if(m.z>.5)v=m.xy;v*=open;float l=length(v*vec2(asp,1.));v*=min(1.,top/max(l,1e-6));gl_FragColor=vec4(v,zOf(d),1.);}`);
  const most = pass({ t: null, px: V2(), n: 4, asp: 1 }, 'uniform highp sampler2D t;uniform vec2 px;uniform float n,asp;varying vec2 u;void main(){vec2 b=vec2(0.);float l=-1.;for(float y=0.;y<n;y++)for(float x=0.;x<n;x++){vec2 v=texture2D(t,u+(vec2(x,y)-(n-1.)*.5)*px).xy;float k=length(v*vec2(asp,1.));if(k>l){l=k;b=v;}}gl_FragColor=vec4(b,0.,1.);}');
  const smear = pass({ t: null, v: null, w: null, n: 11, size, seed: 0 }, `uniform highp sampler2D t,v,w;uniform float n,seed;uniform vec2 size;varying vec2 u;float dith(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){vec3 c=texture2D(t,u).rgb;float j=dith(gl_FragCoord.xy+seed*5.588)-.5;vec2 V=texture2D(w,u+vec2(j,.5-fract(j*7.))*.35/vec2(textureSize(w,0))).xy;float L=length(V*size);if(L<1.){gl_FragColor=vec4(c,1.);return;}
      vec3 me=texture2D(v,u).xyz;float l0=length(me.xy*size),wt=1.4/max(l0,1.);vec3 s=c*wt;
      for(float i=0.;i<n;i++){float k=(i+.5+j)/n*2.-1.;vec2 p=u+V*k*.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)continue;vec3 q=texture2D(v,p).xyz;float d=abs(k)*.5*L,lq=length(q.xy*size),soft=.05*me.z+.05;
        float f=clamp(1.-(q.z-me.z)/soft,0.,1.),g=clamp(1.-(me.z-q.z)/soft,0.,1.);
        float x=f*clamp(1.-d*2./max(lq,.5),0.,1.)+g*clamp(1.-d*2./max(l0,.5),0.,1.)+smoothstep(.95,1.05,min(lq,l0)*.5/max(d,.01))*2.;x*=1./max(lq,1.)*2.;s+=texture2D(t,p).rgb*x;wt+=x;}
      gl_FragColor=vec4(s/wt,1.);}`);

  const last = pass({ t: null, b: null, ex: 1, glow: 0, rush: 0, vig: 0, crisp: 0, grain: 0, seed: 0, px: V2() }, `uniform sampler2D t,b;uniform float ex,glow,rush,vig,crisp,grain,seed;uniform vec2 px;varying vec2 u;
    vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;return a/(v*(.983729*v+.432951)+.238081);}
    vec3 aces(vec3 c){c*=ex/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
    vec3 k(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
    void main(){vec2 d=u-vec2(.5,.54);float far=smoothstep(.12,.7,length(d*vec2(1.25,1.)));vec3 c=texture2D(t,u).rgb;
      if(crisp>0.){vec3 a=k(c),n=k(texture2D(t,u+vec2(0.,px.y)).rgb),s=k(texture2D(t,u-vec2(0.,px.y)).rgb),e=k(texture2D(t,u+vec2(px.x,0.)).rgb),w=k(texture2D(t,u-vec2(px.x,0.)).rgb);vec3 lo=min(a,min(min(n,s),min(e,w))),hi=max(a,max(max(n,s),max(e,w)));a=clamp(a+(a*4.-n-s-e-w)*crisp,lo*.92,min(hi*1.06,vec3(.99)));c=a/max(1.-max(a.r,max(a.g,a.b)),.004);}
      if(rush>.01){for(int i=1;i<8;i++)c+=texture2D(t,u-d*far*rush*.11*float(i)/7.).rgb;c/=8.;}
      c+=texture2D(b,u).rgb*glow;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c*=1.-vig*smoothstep(.35,.95,length((u-.5)*vec2(1.15,1.)));
      float r=fract(sin(dot(gl_FragCoord.xy+seed*17.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=r*(grain*(1.-.6*l)+.004*step(.0001,grain));gl_FragColor=vec4(c,1.);}`);

  // How far each moving thing travelled since the last frame. The still world needs none of this: its movement follows from the camera's.
  const nowVP = new T.Matrix4(), wasVP = new T.Matrix4(), I = new T.Matrix4(), depthU = { value: null }, sizeU = { value: V2() };
  const mover = (body, head = '') => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { was: { value: new T.Matrix4() }, is: { value: new T.Matrix4() }, a: { value: nowVP }, b: { value: wasVP }, depthT: depthU, lens: { value: lens }, res: sizeU, now, then: before }, vertexShader: `uniform mat4 was,is,a,b;uniform float now,then;varying vec4 p,q;\n${head}\nvoid main(){vec4 x,y;${body}p=a*x;q=b*y;gl_Position=projectionMatrix*viewMatrix*x;}`, fragmentShader: DEPTH + 'uniform vec2 res;varying vec4 p,q;void main(){float z=1./gl_FragCoord.w;if(z>far_(gl_FragCoord.xy/res)*1.012+.06)discard;gl_FragColor=vec4((p.xy/p.w-q.xy/q.w)*.5,1.,1.);}' });
  const before = { value: 0 }, solid = mover('x=is*vec4(position,1.);y=was*vec4(position,1.);'), loose = mover('x=instanceMatrix*vec4(position,1.);y=past*vec4(position,1.);', 'attribute mat4 past;'), walks = {}; for (const m of [solid, loose]) m.uniforms.then = before;
  let tick = 0, odd = [];
  function track(o) { // a car, or anything else that moves as solid pieces
    if (o.tracked === o.children.length) return; o.tracked = o.children.length;
    o.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.traced || m.material.isMeshBasicMaterial) return; m.traced = new T.Matrix4(); m.tracedAt = -9; m.layers.enable(3); m.onBeforeRender = (g, s, c, geo, mat) => { if (mat !== solid) return; solid.uniforms.is.value = m.matrixWorld; solid.uniforms.was.value = m.tracedAt === tick - 1 ? m.traced : m.matrixWorld; solid.uniformsNeedUpdate = true; }; m.onAfterRender = (g, s, c, geo, mat) => { if (mat === solid) { m.traced.copy(m.matrixWorld); m.tracedAt = tick; } }; });
  }
  const draw = (mat, to) => { quad.material = mat; gl.setRenderTarget(to); gl.render(sc, flat); };
  const rcam = new T.PerspectiveCamera(), look = new T.Vector3(), clear = gl.autoClear, seenEye = new T.Vector3(1e9, 0, 0), seenLook = new T.Vector3(), clean = new T.Matrix4(); let fresh = 1, side = 0;
  const halton = (i, b) => { let f = 1, r = 0; for (; i; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r - .5; };
  gl.toneMapping = T.NoToneMapping;
  const bloom = src => {
    const night = W.night, C = quality ? chain : chain.slice(0, 5);
    C.forEach((r, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(.5 / src.width, .5 / src.height); if (!i) down.uniforms.px.value.multiplyScalar(2); down.uniforms.cut.value = i ? 0 : night ? 1.5 : 2.4; draw(down, r); src = r; });
    gl.autoClear = false; for (let i = C.length - 1; i > 0; i--) { up.uniforms.t.value = C[i].texture; up.uniforms.px.value.set(1 / C[i].width, 1 / C[i].height); draw(up, C[i - 1]); } gl.autoClear = clear;
  };
  post = {
    back, matrix: new T.Matrix4(), track,
    build() { main?.depthTexture?.dispose(); main?.dispose(); main = target({ depthBuffer: true, samples: [4, 0, 2][quality] }); if (quality) main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); surfaceOn.value = quality ? 1 : 0; if (mats.blob) mats.blob.opacity = quality ? .55 : .78; post.size(wide, high); },
    size(w, h) {
      wide = w; high = h; fresh = 1; const H = [w >> 1, h >> 1], one = q => quality ? q : [4, 4], s = (t, q) => t.setSize(...q.map(x => Math.max(2, x))), full = one([w, h]), half = one(H), T1 = one([Math.ceil(H[0] / 12), Math.ceil(H[1] / 12)]);
      s(main, [w, h]); s(back, H); chain.forEach((r, i) => s(r, [w >> i + 1, h >> i + 1])); for (const t of [lit, blurred, ...past]) s(t, full); for (const t of [shade, shade2, speed]) s(t, half); s(move, quality > 1 ? full : half); s(tile, T1); s(tile2, T1); size.set(w, h);
    },
    cut() { fresh = 1; },
    // The world as seen in flat wet ground at height 0
    reflect(scene, cam) {
      if (!shiny.length) return; cam.updateMatrixWorld(); cam.getWorldDirection(look); rcam.projectionMatrix.copy(cam.projectionMatrix); rcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); rcam.lookAt(rcam.position.x + look.x, rcam.position.y - look.y, rcam.position.z + look.z); rcam.updateMatrixWorld(); post.matrix.multiplyMatrices(rcam.projectionMatrix, rcam.matrixWorldInverse);
      for (const m of shiny) m.visible = false; gl.setRenderTarget(back); gl.render(scene, rcam); for (const m of shiny) m.visible = true; gl.shadowMap.autoUpdate = false;
    },
    render(scene, cam, rush, night, dt, still) {
      post.reflect(scene, cam); const q = last.uniforms, full = quality > 1; let out = main; tick++;
      if (!quality) { gl.setRenderTarget(main); gl.render(scene, cam); gl.shadowMap.autoUpdate = true; }
      else {
        cam.updateMatrixWorld(); clean.copy(cam.projectionMatrix); nowVP.multiplyMatrices(clean, cam.matrixWorldInverse); cam.getWorldDirection(look); if (seenEye.distanceTo(cam.position) > 6 || look.dot(seenLook) < .9) fresh = 1; seenEye.copy(cam.position); seenLook.copy(look); if (fresh) wasVP.copy(nowVP);
        toPast.copy(nowVP).invert().premultiply(wasVP); const e = cam.projectionMatrix.elements, n = tick % 8 + 1; e[8] += halton(n, 2) * 2 / wide; e[9] += halton(n, 3) * 2 / high; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        gl.setRenderTarget(main); gl.render(scene, cam); gl.shadowMap.autoUpdate = false;
        lens.set(cam.near, cam.far, 1 / e[0], 1 / e[5]); depthU.value = main.depthTexture; sizeU.value.set(move.width, move.height);
        // moving things
        const mask = cam.layers.mask; cam.layers.set(3); scene.overrideMaterial = solid; gl.setRenderTarget(move); gl.render(scene, cam); scene.overrideMaterial = null;
        odd = world.walkers || []; const swap = [...odd, ...wreckage.loose()].filter(o => o.visible); if (swap.length) { cam.layers.set(4); const keep = swap.map(o => o.material); for (const o of swap) { o.layers.enable(4); if (o.steps) o.material = walks[o.steps] ||= Object.assign(mover('x=instanceMatrix*vec4(go(now),1.);y=instanceMatrix*vec4(go(then),1.);', `vec3 go(float now){vec3 transformed=position;${PH}${o.steps}return transformed;}`)); else { o.material = loose; const g = o.geometry; if (!g.attributes.past) { g.setAttribute('past', new T.InstancedBufferAttribute(o.instanceMatrix.array.slice(), 16)); g.attributes.past.setUsage(T.DynamicDrawUsage); } } } gl.autoClear = false; gl.render(scene, cam); gl.autoClear = clear; swap.forEach((o, i) => { o.material = keep[i]; o.layers.disable(4); if (!o.steps) { const p = o.geometry.attributes.past; p.array.set(o.instanceMatrix.array); p.needsUpdate = true; } }); }
        cam.layers.mask = mask; before.value = now.value;
        const put = (m, o) => { for (const k in o) { const v = m.uniforms[k]; v.value?.isVector2 ? v.value.set(...o[k]) : v.value = o[k]; } }, depthT = main.depthTexture, asp = wide / high, seed = tick % 64;
        if (full) { put(touch_, { depthT, seed, n: 12, px: [2 / wide, 2 / high] }); touch_.uniforms.sun.value.copy(W.dir).transformDirection(cam.matrixWorldInverse); draw(touch_, shade); put(soften, { t: shade.texture, px: [2 / wide, 0] }); draw(soften, shade2); put(soften, { t: shade2.texture, px: [0, 2 / high] }); draw(soften, shade); }
        put(air, { t: main.texture, s: shade.texture, depthT, full: full ? 1 : 0 }); const a = air.uniforms; a.inv.value.copy(nowVP).invert(); a.eye.value.copy(cam.position); a.sunW.value.copy(W.dir); a.sunC.value.set(W.sunC).multiplyScalar(night ? .3 : 1.3); a.fogC.value.copy(scene.fog.color); a.mist.value.set(...W.mist); draw(air, lit);
        const was = past[side], is = past[side ^= 1]; put(steady, { t: lit.texture, h: was.texture, move: move.texture, depthT, fresh, px: [1 / wide, 1 / high] }); draw(steady, is); out = is;
        if (!still && !fresh) { put(speeds, { move: move.texture, depthT, asp, open: .3 * Math.min(1.5, 1 / 60 / Math.max(dt, .004)), top: .026 }); draw(speeds, speed); put(most, { t: speed.texture, asp, n: 6, px: [2 / speed.width, 2 / speed.height] }); draw(most, tile); put(most, { t: tile.texture, n: 3, px: [1 / tile.width, 1 / tile.height] }); draw(most, tile2); put(smear, { t: is.texture, v: speed.texture, w: tile2.texture, n: full ? 11 : 6, seed }); draw(smear, blurred); out = blurred; }
        wasVP.copy(nowVP); fresh = 0; cam.projectionMatrix.copy(clean); cam.projectionMatrixInverse.copy(clean).invert(); gl.shadowMap.autoUpdate = true;
      }
      bloom(out); q.t.value = out.texture; q.b.value = chain[0].texture; q.ex.value = gl.toneMappingExposure; q.glow.value = night ? .34 : .16; q.rush.value = quality ? rush * .3 : rush; q.vig.value = .34; q.crisp.value = quality ? .16 : 0; q.grain.value = quality ? .022 : 0; q.seed.value = still ? 1 : tick % 50; q.px.value.set(1 / wide, 1 / high); draw(last, null);
    },
    inset(scene, cam, w, h) { const p = gl.getPixelRatio(), W = Math.round(w * p), H = Math.round(h * p); if (mir.width !== W || mir.height !== H) mir.setSize(W, H); gl.setRenderTarget(mir); gl.render(scene, cam); gl.setRenderTarget(null); },
    showInset() { const q = last.uniforms; q.t.value = mir.texture; q.glow.value = q.rush.value = q.vig.value = q.crisp.value = q.grain.value = 0; draw(last, null); },
  };
  post.build();
}

// Flat ground that mirrors the world. `wet` is how much of it is puddle. Rough parts mirror a softer picture.
let shiny = [];
function wetGround(mat, strength, wet) {
  if (!post) return mat;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { mirrorT: { value: post.back.texture }, mirrorM: { value: post.matrix }, wetK: { value: new T.Vector2(1 - wet, strength) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mirrorM;varying vec4 vMir;varying vec3 vWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWet=(modelMatrix*vec4(position,1.)).xyz;vMir=mirrorM*vec4(vWet,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler2D mirrorT;uniform vec2 wetK;varying vec4 vMir;varying vec3 vWet;float pud;
      float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <normal_fragment_maps>', `float n1=ns(vWet.xz*vec2(.42,.16))*.65+ns(vWet.xz*vec2(1.3,.6))*.35;pud=smoothstep(wetK.x-.12,wetK.x+.12,n1);
      vec3 dryN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,dryN,pud*.94));roughnessFactor=mix(roughnessFactor,.07,pud*.85);`)
      .replace('#include <output_fragment>', `vec3 bump=(vec4(normal-dryN,0.)*viewMatrix).xyz;vec2 mu=vMir.xy/vMir.w*.5+.5+vec2(bump.x,bump.z)*.045;float ry=mix(.035,.004,pud),lod=mix(3.2,.25,pud);vec3 rf=vec3(0.);
      for(int i=0;i<5;i++){float k=(float(i)-2.)*.25;rf+=min(textureLod(mirrorT,mu+vec2(0.,k*ry*2.),lod).rgb,vec3(6.))*(1.-abs(k)*.9);}rf/=3.65;
      float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight=outgoingLight*mix(1.,.62,pud)+rf*(.06+.94*fr)*mix(.4,1.,pud)*wetK.y;\n#include <output_fragment>`);
    surfaced(mat, s);
  }; return mat;
}
function mirrorRibbon(...a) { const m = ribbon(...a); if (post) shiny.push(m); return m; }
