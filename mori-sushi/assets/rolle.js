// Sushirolle als reine Funktion der Scrollstelle t. Alles entsteht hier: Reiskörner, Noriblatt, Fisch, Matte, Messer, Rogen, Sojaschale.
// Einheit: fertige Rolle hat Radius 1, Achse = x, Boden = y 0. Blattkoordinaten: s (Rollrichtung), v (= x), d (Höhe über dem Blatt).
window.Rolle = (canvas, { klein = false } = {}) => {
  const T = THREE, b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const { szene, kamera, r } = b, { PI, sin, cos, min, max, floor, abs, sqrt, hypot, atan2 } = Math;
  const N = 8, L = 2 * PI + .55, H = .42, klemm = x => max(0, min(1, x)), ab = (x, a, e) => { x = klemm((x - a) / (e - a)); return x * x * (3 - 2 * x); }, misch = (a, c, x) => a + (c - a) * x;
  let saat = 11; const zf = () => (saat = saat * 48271 % 2147483647) / 2147483647, zz = (a, c) => a + (c - a) * zf();
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
  b.studio([[[2, 9, 3], [8, 5], 5.2], [[-8, 3, 3], [1.6, 8], 7], [[9, 3, 1], [2, 7], 5], [[0, 2.5, -9], [12, 1.6], 4.5]], 0x6d6a66);
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), farbe = h => new T.Color(h);

  // ---- Licht
  const sonne = new T.DirectionalLight(0xfff4e8, 2.9); sonne.castShadow = true; sonne.shadow.mapSize.set(klein ? 1024 : 2048, klein ? 1024 : 2048); sonne.shadow.radius = 3; sonne.shadow.bias = -.0006; sonne.shadow.normalBias = .02;
  Object.assign(sonne.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); szene.add(sonne, sonne.target);
  const boden = new T.HemisphereLight(0xffffff, 0xff7a4d, .75); szene.add(boden);

  // ---- Gemeinsames Rauschen und Rollformel
  const K = 32, korn = new Uint8Array(K ** 3); for (let i = 0; i < korn.length; i++) korn[i] = zf() * 256;
  const tex = new T.Data3DTexture(korn, K, K, K); tex.format = T.RedFormat; tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const stuecke = Array.from({ length: N }, () => new T.Matrix4());
  const U = { uF: { value: L }, uK: { value: 1 }, uB: { value: 0 }, uOrd: { value: 0 }, uWo: { value: 0 }, uZeit: { value: 0 }, uCut: { value: 1 }, uP: { value: stuecke }, uKorn: { value: tex }, uMaus: { value: new T.Vector4(0, 0, 0, 0) }, uGegen: { value: V3(-.4, .5, -.8).normalize() }, uDurch: { value: .5 }, uBett: { value: 1 }, uFM: { value: L }, uKM: { value: 0 }, uMz: { value: 0 }, uRog: { value: 0 }, uGlut: { value: 0 } };
  const GEMEIN = `uniform float uF,uK,uB,uOrd,uWo,uZeit,uCut,uBett,uFM,uKM,uMz,uRog; uniform mat4 uP[${N}]; uniform vec4 uMaus;
    vec3 dreh(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
    vec4 achse(vec3 a,float w){ return vec4(normalize(a)*sin(w*.5),cos(w*.5)); }
    vec3 bogen(float s,float f,float k,out vec3 up,out vec3 ta){ float th=max(0.,f-s)*k; up=vec3(0.,cos(th),sin(th)); ta=vec3(0.,-sin(th),cos(th)); if(s>f||k<.0005) return vec3(0.,0.,s-${L.toFixed(5)}); return vec3(0.,(1.-cos(th))/k,f-sin(th)/k-${L.toFixed(5)}); }\n`;
  // form(P,No): Lage und Normale eines Punktes in der Welt. Schattenbild und Bild benutzen dieselbe Formel.
  const formen = {
    korn: `attribute vec4 aH; attribute vec4 aQ; attribute vec3 aC; attribute vec3 aW; attribute float aI; varying float vAo; varying float vTon;
    void form(out vec3 P,out vec3 No){
      float zuf=fract(aH.w*7.31), e=mix(zuf,clamp(aH.x/${L.toFixed(3)}*.72+fract(aH.w*3.7)*.28,0.,1.),uOrd), a=clamp(uB*2.6-e*1.6,0.,1.); a=a*a*(3.-2.*a);
      vec3 lp=dreh(aQ,position), ln=dreh(aQ,normal), up, ta, c=bogen(aH.x,uF,uK,up,ta);
      float pc=aI-${((N - 1) / 2).toFixed(1)}, x=aH.y+lp.x, xk=clamp(x,pc-.5,pc+.5), kl=step(.0001,abs(x-xk))*uCut*(1.-a); ln=mix(ln,vec3(sign(x-xk),0.,0.),kl); x=mix(x,xk,uCut*(1.-a));
      float d=max(aH.z+lp.y,.012); vec3 mitte=c+up*aH.z+vec3(aH.y,0.,0.), off=vec3(x,0.,0.)+c+up*d+ta*lp.z-mitte, n0=vec3(ln.x,0.,0.)+up*ln.y+ta*ln.z;
      mat4 M=uP[int(aI+.5)]; mitte=(M*vec4(mitte,1.)).xyz; off=mat3(M)*off; n0=mat3(M)*n0;
      float s6=aH.w*6.283; vec3 ax=vec3(sin(s6*5.),cos(s6*9.),sin(s6*13.)+.01); vec4 tq=achse(ax,a*(3.+zuf*6.)+uZeit*(.25+zuf*.5)*(1.-uWo)*a);
      vec3 luft=aC+vec3(sin(uZeit*.4+s6*4.),sin(uZeit*.33+s6*7.),cos(uZeit*.37+s6*2.))*.22;
      float w=clamp(uWo*1.5-zuf*.5,0.,1.); w=w*w*(3.-2.*w); luft=mix(luft,aW+vec3(0.,sin(uZeit*.8+aW.x*1.3)*.035,sin(uZeit*.6+s6)*.03),w);
      vec3 weg=mix(mitte+(mitte-vec3(0.,1.,0.))*1.1, mitte+vec3(0.,2.6,0.), uOrd);
      P=mix(mix(mitte,weg,a),mix(weg,luft,a),a); vec3 dl=P-uMaus.xyz; P+=normalize(dl+vec3(0.,0.,.001))*uMaus.w*exp(-dot(dl,dl)*1.1)*a;
      P+=mix(off,dreh(tq,lp),a); No=normalize(mix(n0,dreh(tq,ln),a)+1e-4);
      float unten=smoothstep(-.09,.08,lp.y+aH.z*.12); vAo=mix(mix(.42,1.,unten)*mix(1.,.86,kl),1.,a*.7); vTon=zuf; }`,
    blatt: `attribute float aI; varying vec3 vO; varying float vAo; varying float vTon;
    void form(out vec3 P,out vec3 No){ vec3 up,ta; float s=position.z; vec3 c=bogen(s,uF,uK,up,ta); float d=position.y;
      #ifdef BETT
        d*=uBett; d+=(uBett-.99)*.013;
      #else
        d-=.024*smoothstep(${(L - .62).toFixed(3)},${(L - .45).toFixed(3)},s)*smoothstep(.8,1.,uK); d+=sin(s*2.3+position.x*1.7)*sin(position.x*2.9-s)*.02*(1.-smoothstep(0.,.5,uK))*step(.001,uB);
      #endif
      float vx=position.x;
      #ifdef BETT
        float mx=aI-3.5; vx=mix(vx,mx+(vx-mx)*.84,uCut);
      #endif
      vec3 p=c+up*d+vec3(vx,0.,0.), n=vec3(normal.x,0.,0.)+up*normal.y+ta*normal.z; mat4 M=uP[int(aI+.5)]; P=(M*vec4(p,1.)).xyz; No=normalize(mat3(M)*n); vO=position; vAo=1.; vTon=0.; }`,
    matte: `attribute vec4 aH; varying vec3 vO; varying float vAo; varying float vTon;
    void form(out vec3 P,out vec3 No){ vec3 up,ta; float k=uKM/(1.+.03*uKM); vec3 c=bogen(aH.x,uFM,k,up,ta); vec3 lp=position;
      P=c+up*(lp.y-.075)+ta*lp.z+vec3(lp.x+aH.y,0.,uMz); No=normalize(vec3(normal.x,0.,0.)+up*normal.y+ta*normal.z); vO=vec3(lp.x,lp.y+aH.w*9.,lp.z+aH.x*3.); vAo=.62+.38*smoothstep(-.06,.05,abs(lp.y)-abs(lp.z)*.6); vTon=aH.w; }`,
    rogen: `attribute vec4 aH; attribute float aI; varying float vAo; varying float vTon; varying vec3 vO;
    void form(out vec3 P,out vec3 No){ mat4 M=uP[int(aI+.5)]; float a=clamp(uRog*2.-aH.w,0.,1.); float pc=aI-${((N - 1) / 2).toFixed(1)}; vec3 h=(M*vec4(pc+.5+aH.x,1.+aH.y,aH.z,1.)).xyz;
      P=h+vec3(sin(aH.w*40.)*.5,4.6,cos(aH.w*40.)*.5)*(1.-a)*(1.-a)+position*step(.002,a); No=normal; vO=position; vAo=smoothstep(-.1,.16,aH.x); vTon=fract(aH.w*17.3); }`,
  };
  // Baut Werkstoff + Schattenwerkstoff aus einer Form und einem Farbstück (GLSL, setzt F = Farbe, Ra = Rauheit, Du = Durchlicht)
  const werkstoff = (form, glsl, { def = {}, ...o } = {}) => {
    const kopf = GEMEIN + formen[form] + '\n', m = new T.MeshStandardMaterial({ roughness: .4, metalness: 0, defines: def, ...o });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = kopf + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 fP,fN; form(fP,fN); vec3 objectNormal=fN;').replace('#include <begin_vertex>', 'vec3 transformed=fP;'); farbteil(s, glsl, formen[form]);
    };
    m.customProgramCacheKey = () => form + glsl; const t = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); t.defines = { ...def };
    t.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = kopf + s.vertexShader.replace('#include <begin_vertex>', 'vec3 fP,fN; form(fP,fN); vec3 transformed=fP;'); }; t.customProgramCacheKey = () => 't' + form + JSON.stringify(def);
    return [m, t];
  };
  const farbteil = (s, glsl, form) => {
    const v = [...form.matchAll(/varying [^;]+;/g)].map(x => x[0]).join(' ');
    s.fragmentShader = v + 'uniform highp sampler3D uKorn; uniform vec3 uGegen; uniform float uDurch,uGlut; float ra(vec3 p){ return texture(uKorn,p).r; } vec3 beule(vec3 n,vec3 p,float st){ vec3 q=p; float e=.02,h=ra(q); vec3 g=vec3(ra(q+vec3(e,0,0)),ra(q+vec3(0,e,0)),ra(q+vec3(0,0,e)))-h; g=mat3(viewMatrix)*g; return normalize(n-st*(g-dot(g,n)*n)); }\n' + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 F=vec3(1.),Bp=vec3(0.),Gl=vec3(0.); float Ra=.4,Du=0.,Bs=0.,Sp=1.; ${glsl} diffuseColor.rgb=F;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(Ra,.05,1.);')
      .replace('#include <normal_fragment_maps>', 'if(Bs>0.) normal=beule(normal,Bp,Bs);')
      .replace('#include <emissivemap_fragment>', `{ vec3 g=normalize((viewMatrix*vec4(uGegen,0.)).xyz), v=normalize(vViewPosition); float d=pow(saturate(dot(v,-normalize(g+normal*.35))),2.5)*1.4+saturate(dot(normal,g)*.5+.5)*.35+.12; totalEmissiveRadiance+=F*F*d*Du*uDurch*vAo+Gl; }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vAo; reflectedLight.indirectSpecular*=vAo*vAo*Sp; reflectedLight.directDiffuse*=mix(1.,vAo,.6); reflectedLight.directSpecular*=vAo;');
  };
  const netz = (g, [m, t], sch = true) => { const o = new T.Mesh(g, m); o.customDepthMaterial = t; o.castShadow = sch; o.receiveShadow = true; o.frustumCulled = false; szene.add(o); return o; };
  const vielfach = (g, n, felder) => { const i = new T.InstancedBufferGeometry(); i.index = g.index; for (const k of ['position', 'normal']) i.setAttribute(k, g.attributes[k]); for (const [k, a, w] of felder) i.setAttribute(k, new T.InstancedBufferAttribute(a, w)); i.instanceCount = n; return i; };

  // ---- Wort aus Reis: Punkte aus einer gemalten Schrift
  const wort = (n, hoch) => {
    const c = document.createElement('canvas'), W = c.width = 640, Ho = c.height = hoch ? 560 : 260, x = c.getContext('2d', { willReadFrequently: true }); x.font = `800 ${hoch ? 300 : 268}px Jakarta, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    if (hoch) { x.fillText('MO', W / 2, 250); x.fillText('RI', W / 2, 520); } else x.fillText('MORI', W / 2, 226);
    const d = x.getImageData(0, 0, W, Ho).data, p = []; for (let j = 0; j < Ho; j += 2) for (let i = 0; i < W; i += 2) if (d[(j * W + i) * 4 + 3] > 128) p.push([i, j]);
    const sk = hoch ? 3.95 / W : 8.6 / W, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const q = p[floor(zf() * p.length)] || [0, 0]; a.set([(q[0] + zz(-1, 1) - W / 2) * sk, (Ho / 2 - q[1] + zz(-1, 1)) * sk + (hoch ? 3.6 : 3.1), -3.2 + zz(-.2, .2)], k * 3); } return a;
  };

  // ---- Reiskorn: länglich, ein Ende schmaler, kleine Kerbe am Keim
  const kornform = (a, c) => { const g = new T.SphereGeometry(1, a, c), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let [x, y, z] = [p.getY(i), -p.getX(i), p.getZ(i)]; const d = 1 - .16 * x - .1 * x * x, kerbe = Math.exp(-((x - .82) ** 2) / .03 - (z * z) / .12) * (y > 0 ? .3 : 0); p.setXYZ(i, x * .135, (y * d - kerbe) * .058, z * d * .066); } g.computeVertexNormals(); return g; };
  const reisGlsl = 'float g=ra(vec3(vTon*9.,gl_FragCoord.xy*.0)); F=mix(vec3(.90,.865,.79),vec3(.955,.94,.90),vTon); Ra=.25+vTon*.12; Du=.62;';
  const reis = werkstoff('korn', reisGlsl);
  const koerner = (n, g, nah) => {
    const h = new Float32Array(n * 4), q = new Float32Array(n * 4), c = new Float32Array(n * 3), ix = new Float32Array(n), e = new T.Euler(), Q = new T.Quaternion(), lagen = klein ? 2 : 3;
    // Lagen als leicht verwackeltes Raster, damit keine Löcher und keine Haufen entstehen
    const proLage = Math.ceil(n / lagen), sp = Math.ceil(sqrt(proLage * N / (2 * PI) / 2)), ze = Math.ceil(proLage / sp);
    for (let i = 0; i < n; i++) {
      const l = i % lagen, k = floor(i / lagen), v = nah ? zz(-4, 4) : ((k % sp + zf()) / sp - .5) * N, s = nah ? zz(0, 2 * PI) : (floor(k / sp) + zf()) / ze * 2 * PI;
      h.set([klemm(s / 6.283) * 6.283, max(-3.999, min(3.999, v)), misch(.065, H - .075, lagen === 1 ? .5 : l / (lagen - 1)) + zz(-.025, .025), zf()], i * 4);
      e.set(zz(-.3, .3), zz(0, PI * 2), zz(-.38, .38)); Q.setFromEuler(e); q.set([Q.x, Q.y, Q.z, Q.w], i * 4); ix[i] = floor(max(-3.999, min(3.999, v)) + 4);
      const f = zf(); if (nah) c.set([zz(-3.4, 3.4), zz(1, 5.6), zz(-1.5, 6)], i * 3); else c.set([zz(-1, 1) * 9, .3 + f * 8, zz(-11, 5)], i * 3);
    }
    return vielfach(g, n, [['aH', h, 4], ['aQ', q, 4], ['aC', c, 3], ['aW', wort(n, false), 3], ['aI', ix, 1]]);
  };
  const reisMenge = klein ? 3400 : 7200, reisG = koerner(reisMenge, klein ? kornform(6, 5) : kornform(8, 6)), nahG = koerner(klein ? 160 : 420, kornform(20, 14), true); netz(reisG, reis); netz(nahG, reis);
  let hochkant = null; const wortFuer = hoch => { if (hoch === hochkant) return; hochkant = hoch; for (const g of [reisG, nahG]) { g.attributes.aW.array.set(wort(g.instanceCount, hoch)); g.attributes.aW.needsUpdate = true; } };

  // ---- Reisbett und Noriblatt, je Stück ein Streifen
  const streifen = (dicke, lang, y, seg) => { const gs = []; for (let i = 0; i < N; i++) { const g = new T.BoxGeometry(1, dicke, lang, i ? 2 : 2, 1, seg); g.translate(i - (N - 1) / 2, y, lang / 2); gs.push(g); } const n = gs[0].attributes.position.count, p = new Float32Array(n * N * 3), no = new Float32Array(n * N * 3), a = new Float32Array(n * N), ix = []; gs.forEach((g, i) => { p.set(g.attributes.position.array, i * n * 3); no.set(g.attributes.normal.array, i * n * 3); a.fill(i, i * n, (i + 1) * n); for (const k of g.index.array) ix.push(k + i * n); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 3)); g.setAttribute('aI', new T.BufferAttribute(a, 1)); g.setIndex(ix); return g; };
  const bett = netz(streifen(H - .1, 2 * PI, (H - .1) / 2 + .01, 72), werkstoff('blatt', 'float g=ra(vO*vec3(1.1,1.4,1.1)),h=ra(vO*.37); F=vec3(.86,.83,.76)*(.80+.2*g); Ra=.5; Du=.5; Bp=vO*.9; Bs=1.2;', { def: { BETT: 1 } }));
  netz(streifen(.026, L, -.013, 110), werkstoff('blatt', 'float f=ra(vO*vec3(.22,1.,2.6)),g=ra(vO*vec3(2.1,1.,.3)),h=ra(vO*.16),l=ra(vO*3.1); F=mix(vec3(.003,.0085,.011),vec3(.011,.024,.023),f*.6+g*.4)*(.75+.7*h); Ra=.34+.34*l*f; Du=.6; Bp=vO*vec3(1.6,1.,1.6); Bs=.6; Sp=.42;', { side: T.DoubleSide }));

  // ---- Füllung: Kreis in fünf Zellen geteilt, jede Zelle ein Strang, dadurch passt der Querschnitt immer
  const RI = 1 - H - .012, orte = [[-.2, .24, .02], [.27, .2, .01], [-.31, -.21, 0], [.33, -.25, 0], [.0, -.3, -.03]];
  const zellen = orte.map(([y, z, w], i) => { let p = Array.from({ length: 96 }, (_, k) => { const a = k / 96 * 2 * PI; return [cos(a) * RI, sin(a) * RI]; });
    orte.forEach(([y2, z2, w2], j) => { if (i === j) return; const nx = y2 - y, ny = z2 - z, l = hypot(nx, ny), m = ((y2 * y2 + z2 * z2 - w2) - (y * y + z * z - w)) / 2 / l - .011, q = []; for (let k = 0; k < p.length; k++) { const A = p[k], B = p[(k + 1) % p.length], da = (A[0] * nx + A[1] * ny) / l - m, db = (B[0] * nx + B[1] * ny) / l - m; if (da <= 0) q.push(A); if (da * db < 0) { const u = da / (da - db); q.push([misch(A[0], B[0], u), misch(A[1], B[1], u)]); } } p = q; });
    // gleichmäßig abtasten, dann Ecken glätten
    let lg = [0]; p.forEach((A, k) => { const B = p[(k + 1) % p.length]; lg.push(lg[k] + hypot(B[0] - A[0], B[1] - A[1])); }); const M = 64; let o = Array.from({ length: M }, (_, n) => { const z = n / M * lg.at(-1); let k = 0; while (lg[k + 1] < z) k++; const A = p[k], B = p[(k + 1) % p.length], u = (z - lg[k]) / (lg[k + 1] - lg[k] || 1); return [misch(A[0], B[0], u), misch(A[1], B[1], u)]; });
    for (let n = 0; n < 9; n++) o = o.map((A, k) => { const B = o[(k + 1) % M], C = o[(k + M - 1) % M]; return [A[0] * .5 + (B[0] + C[0]) * .25, A[1] * .5 + (B[1] + C[1]) * .25]; });
    const mi = o.reduce((s, A) => [s[0] + A[0] / M, s[1] + A[1] / M], [0, 0]); return { o, mi, tief: min(...o.map(A => A[0])) - mi[0], hoch: max(...o.map(A => A[0])) - mi[0] }; });
  const strang = ({ o, mi }, seg = 6) => { const M = o.length, p = [], n = [], ix = []; for (let j = 0; j <= seg; j++) for (let k = 0; k < M; k++) { const A = o[(k + M - 1) % M], B = o[(k + 1) % M], l = hypot(B[0] - A[0], B[1] - A[1]); p.push(j / seg - .5, o[k][0], o[k][1]); n.push(0, (B[1] - A[1]) / l, -(B[0] - A[0]) / l); }
    for (let j = 0; j < seg; j++) for (let k = 0; k < M; k++) { const a = j * M + k, c = j * M + (k + 1) % M; ix.push(a, c, a + M, c, c + M, a + M); }
    for (const sx of [-1, 1]) { const z = p.length / 3; p.push(sx / 2, ...mi); n.push(sx, 0, 0); for (const A of o) { p.push(sx / 2, ...A); n.push(sx, 0, 0); } for (let k = 0; k < M; k++) { const a = z + 1 + k, c = z + 1 + (k + 1) % M; sx > 0 ? ix.push(z, a, c) : ix.push(z, c, a); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; };
  const ARTEN = [
    // Lachs: helle Fettlinien im Bogen, unterschiedlich breit
    `float n=ra(vec3(p.x*.09,p.yz*.22))-.5, y=p.z*.8-p.y*.75; float u=y*7.6+p.x*1.5+sin(p.x*1.3)*.35+abs(p.y+p.z*.5)*1.9+n*1.0; float l=abs(fract(u)-.5)*2.; float br=.10+.12*ra(vec3(floor(u)*.17,p.x*.05,.3)); float fett=1.-smoothstep(br,br+.2,l); float fein=ra(p*vec3(1.2,4.,4.)); F=mix(vec3(.93,.165,.045),vec3(.98,.30,.11),fein*.6+n*.5+.2); F=mix(F,vec3(1.,.66,.45),fett*.82); Ra=.24+.12*fein-fett*.04; Du=.62; Bp=p*vec3(.7,2.,2.); Bs=.35;`,
    // Thunfisch
    `float n=ra(vec3(p.x*.1,p.yz*.3))-.5, u=(p.z+p.y*.6)*6.+p.x*1.1+n*1.2, l=abs(fract(u)-.5)*2.; float fein=ra(p*vec3(.8,5.,5.)); F=mix(vec3(.25,.008,.02),vec3(.43,.02,.035),fein*.8+n*.4+.1); F=mix(F,vec3(.62,.11,.11),(1.-smoothstep(.03,.2,l))*.5); Ra=.26+.14*fein; Du=.7; Bp=p*vec3(.7,2.4,2.4); Bs=.35;`,
    // Avocado: Kern hell, Rand grün
    `float r=length(p.yz), n=ra(p*vec3(.4,1.,1.))-.5; F=mix(vec3(.76,.68,.28),vec3(.50,.55,.15),smoothstep(.12,.42,r+n*.06)); F=mix(F,vec3(.12,.25,.035),smoothstep(.45,.575,r+n*.05)); Ra=.4+.15*n; Du=.3; Bp=p*1.5; Bs=.35;`,
    // Gurke: Schale, helles Fleisch, Kerne
    `float r=length(p.yz), w=atan(p.z,p.y), n=ra(p*vec3(.5,1.,1.))-.5; F=mix(vec3(.66,.76,.42),vec3(.40,.56,.20),smoothstep(.3,.53,r+n*.05)); vec2 q=vec2(w*7.,r*9.-p.x*.0), z=fract(q+vec2(floor(q.y)*.5,0.))-.5; float kern=(1.-smoothstep(.16,.24,length(z*vec2(1.,.75))))*(1.-smoothstep(.28,.36,r)); F=mix(F,vec3(.90,.93,.66),kern*.75); F*=1.-.16*(1.-kern)*(1.-smoothstep(.27,.36,r)); float s=smoothstep(.543,.552,r+n*.006); F=mix(F,mix(vec3(.012,.075,.02),vec3(.035,.12,.03),smoothstep(.45,.75,ra(vec3(p.x*.03,w*.9,.2)))),s); Ra=mix(.2,.34,s)+n*.1; Du=.5*(1.-s); Bp=p*1.7; Bs=.3;`,
    // Omelett: gerollte Schichten
    `float n=ra(p*vec3(.3,.6,.6))-.5, u=(p.y*.95+p.z*.2)*9.5+n*.32, l=abs(fract(u)-.5)*2.; float po=ra(p*2.6); F=mix(vec3(.95,.62,.08),vec3(1.,.74,.20),po); F=mix(F,vec3(.72,.33,.03),(1.-smoothstep(.02,.16,l))*.6); Ra=.42+.2*po; Du=.6; Bp=p*2.1; Bs=.7;`];
  const straenge = zellen.map((z, i) => {
    const m = new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: i < 2 ? .4 : .2, clearcoatRoughness: .16 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); const F = 'varying vec3 vO; varying float vAo;'; s.vertexShader = F + '\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; vO=position+vec3(float(gl_InstanceID),0.,0.); vAo=1.;`); farbteil(s, 'vec3 p=vO; float vTon=0.;' + ARTEN[i], F); }; m.customProgramCacheKey = () => 'strang' + i;
    const o = new T.InstancedMesh(strang(z), m, N); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); szene.add(o); return o;
  });

  // ---- Bambusmatte
  const STAB = 44, stabG = new T.CylinderGeometry(.062, .062, 9.4, 10, 1); stabG.rotateZ(PI / 2); stabG.scale(1, .8, 1.12);
  const matteS = (i) => -1.05 + i * .2; { }
  const matte = [netz(vielfach(stabG, STAB, [['aH', new Float32Array([...Array(STAB)].flatMap((_, i) => [matteS(i), 0, 0, zf()])), 4]]), werkstoff('matte', 'float g=ra(vec3(vO.x*.035,vO.yz*2.2)),k=ra(vec3(vO.x*.02+vTon*7.,vTon*3.,.4)); F=mix(vec3(.62,.44,.20),vec3(.80,.66,.38),g*.7+vTon*.35); F*=1.-.35*smoothstep(.72,.78,k); Ra=.42+.2*g; Du=.18; Bp=vO*vec3(.2,2.,2.); Bs=.5;')),
    netz(vielfach(new T.TorusGeometry(.075, .02, 6, 12).rotateY(PI / 2), STAB * 5, [['aH', new Float32Array([...Array(STAB * 5)].flatMap((_, i) => [matteS(floor(i / 5)), (i % 5 - 2) * 2.05 + (floor(i / 5) % 2) * .035, 0, zf()])), 4]]), werkstoff('matte', 'F=vec3(.86,.82,.72); Ra=.8;'))];

  // ---- Rogen: Kügelchen als kleiner Berg, der erste Berg ist der große
  const rog = []; for (let i = 0; i < N; i++) { const gr = i === N - 1, R = gr ? .56 : .24, ho = gr ? .3 : .14, d = .078; for (let l = 0; l * d * .8 < ho; l++) for (let a = -8; a <= 8; a++) for (let c = -8; c <= 8; c++) { const y = (a + (c % 2) / 2 + (l % 2) * .5) * d, z = (c * .866 + (l % 2) * .4) * d, q = hypot(y, z) / R; if (q > 1) continue; const g = sqrt(1 - q * q) * ho; if (l * d * .8 > g) continue; rog.push([l * d * .8 + .03 + zz(-.008, .008), y + zz(-.012, .012), z + zz(-.012, .012), zf(), i]); } }
  const rogM = werkstoff('rogen', `vec3 v=normalize(vViewPosition), nn=normalize(vNormal), g=normalize((viewMatrix*vec4(uGegen,0.)).xyz); float ndv=saturate(dot(nn,v)); vec3 br=refract(-v,nn,.75); float linse=pow(saturate(dot(br,g)*.5+.55),3.); float punkt=1.-smoothstep(.10,.2,length(nn.xy-vec2(.22*sin(vTon*30.),-.18)));
    F=mix(vec3(.95,.16,.015),vec3(1.,.36,.03),vTon); Ra=.09; Du=.5; Gl=(vec3(1.,.30,.02)*linse*1.7+vec3(1.,.55,.12)*pow(linse,3.)*1.6+vec3(1.,.16,.01)*pow(1.-ndv,2.)*.5)*(.10+uGlut*.34)*mix(.25,1.,vAo); F=mix(F,vec3(.75,.05,.005),punkt*.7);`);
  const rogen = netz(vielfach(new T.SphereGeometry(.046, klein ? 12 : 20, klein ? 8 : 14), rog.length, [['aH', new Float32Array(rog.flatMap(x => x.slice(0, 4))), 4], ['aI', new Float32Array(rog.map(x => x[4])), 1]]), rogM);
  const glutlicht = new T.PointLight(0xff6a1a, 0, 6, 1.6); szene.add(glutlicht);

  // ---- Messer: Yanagiba, einseitig geschliffen
  const messer = new T.Group(); {
    const n = 60, p = [], ix = [], ix2 = [], lang = 6.6; for (let i = 0; i <= n; i++) { const u = i / n, z = -u * lang, spitz = 1 - max(0, (u - .72) / .28) ** 2.1, ob = .98 - .05 * u, un = .98 - (.98 - .05 * u * u) * (spitz * .985 + .015), sch = un + (ob - un) * .36, d = .042 * (1 - .55 * u); p.push(d, ob, z, d, sch, z, 0, un, z, -d * .35, sch, z, -d, ob, z); }
    const g = new T.BufferGeometry(); for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const a = i * 5 + k, c = i * 5 + (k + 1) % 5, q = [a, a + 5, c, c, a + 5, c + 5]; (k === 1 || k === 2 ? ix2 : ix).push(...q); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex([...ix, ...ix2]); const f = g.toNonIndexed(); f.computeVertexNormals(); f.addGroup(0, ix.length, 0); f.addGroup(ix.length, ix2.length, 1);
    const stahl = (rau, ton, art) => { const m = new T.MeshStandardMaterial({ color: ton, metalness: .35, roughness: rau, side: T.DoubleSide, envMapIntensity: 2.4 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = 'varying vec3 vO; uniform highp sampler3D uKorn;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `float st=texture(uKorn,vec3(vO.y*${art ? '9.' : '.4'},vO.z*${art ? '.12' : '6.'},.5)).r; float roughnessFactor=roughness*(.7+.7*st); diffuseColor.rgb*=.9+.14*st;`); }; m.customProgramCacheKey = () => 'stahl' + art; return m; };
    const kl = new T.Mesh(f, [stahl(.3, 0xc9ced2, 1), stahl(.13, 0xf1f4f6, 0)]); kl.castShadow = true;
    const griff = new T.Mesh(new T.CylinderGeometry(.2, .175, 2.9, 8, 1), new T.MeshStandardMaterial({ color: 0xc99a62, roughness: .55, flatShading: true })), zw = new T.Mesh(new T.CylinderGeometry(.205, .203, .62, 8, 1), new T.MeshPhysicalMaterial({ color: 0x0d0f12, roughness: .25, clearcoat: 1, flatShading: true })), hals = new T.Mesh(new T.CylinderGeometry(.07, .09, .3, 12), stahl(.3, 0xc9ced2, 1));
    griff.geometry.rotateX(PI / 2); zw.geometry.rotateX(PI / 2); hals.geometry.rotateX(PI / 2); griff.position.set(0, .72, 2.35); zw.position.set(0, .72, .62); hals.position.set(0, .72, .2); [griff, zw, hals].forEach(o => o.castShadow = true); messer.add(kl, griff, zw, hals); szene.add(messer);
  }

  // ---- Sojaschale mit Ringen auf der Oberfläche, Tropfen, Stäbchen
  const schale = new T.Group(), profil = [[0, .02], [.62, .02], [.66, 0], [.72, 0], [.74, .05], [1.02, .2], [1.24, .46], [1.31, .7], [1.33, .74], [1.30, .765], [1.255, .74], [1.18, .5], [.95, .27], [.6, .16], [0, .14]];
  const sch = new T.Mesh(new T.LatheGeometry(new T.SplineCurve(profil.map(p => new T.Vector2(...p))).getPoints(90), 96), new T.MeshPhysicalMaterial({ color: 0x0f1c22, roughness: .3, clearcoat: 1, clearcoatRoughness: .07, side: T.DoubleSide })); sch.castShadow = sch.receiveShadow = true;
  const UR = { uRing: { value: 0 }, uUhr: U.uZeit }, sojaM = new T.MeshPhysicalMaterial({ color: 0x1b0703, roughness: .06, clearcoat: 1, clearcoatRoughness: .03 });
  sojaM.onBeforeCompile = s => { Object.assign(s.uniforms, UR); s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = 'varying vec3 vO; uniform float uRing,uUhr;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `vec2 q=vO.xz-vec2(.12,.1); float R=length(q), fr=uRing*1.7, w=sin((R-fr)*26.)*exp(-pow((R-fr)*2.6,2.))*smoothstep(0.,.05,uRing)*(1.-smoothstep(.55,1.,uRing))*.55; w+=sin(R*17.-uUhr*2.6)*.03*exp(-R*1.4); vec2 g=q/max(R,.02)*w; g+=.012*vec2(sin(vO.x*5.+uUhr*.9),cos(vO.z*6.-uUhr*.7)); normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n').replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normal;').replace('#include <color_fragment>', 'float ra0=length(vO.xz); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.075,.01),smoothstep(1.02,1.2,ra0)*.9);'); };
  const soja = new T.Mesh(new T.CircleGeometry(1.215, 72).rotateX(-PI / 2), sojaM); soja.position.y = .585; soja.receiveShadow = true; schale.add(sch, soja); szene.add(schale);
  const tropfen = new T.Mesh(new T.SphereGeometry(.05, 20, 14), new T.MeshPhysicalMaterial({ color: 0x3a0e03, roughness: .05, clearcoat: 1 })); szene.add(tropfen);
  const staebe = new T.Group(), stabG2 = new T.CylinderGeometry(.115, .05, 8.4, 20, 1).translate(0, 4.2, 0), lack = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .34, clearcoat: 1, clearcoatRoughness: .1 });
  lack.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = 'varying vec3 vO;\n' + s.fragmentShader.replace('#include <color_fragment>', 'float a=smoothstep(5.2,5.21,vO.y), c=smoothstep(5.05,5.06,vO.y)-a; diffuseColor.rgb=mix(mix(vec3(.012,.026,.032),vec3(.93,.16,.045),a),vec3(.93,.90,.83),c);'); };
  const stab = [0, 1].map(() => { const m = new T.Mesh(stabG2, lack); m.castShadow = true; staebe.add(m); return m; }); szene.add(staebe);

  // ---- Boden: nur Schatten, die Farbe kommt von der Seite
  const flaeche = new T.Mesh(new T.PlaneGeometry(80, 80).rotateX(-PI / 2), new T.ShadowMaterial({ opacity: .3, color: 0x1a0d08 })); flaeche.receiveShadow = true; flaeche.position.y = -.03; szene.add(flaeche);

  // ---- Zeitlicher Ablauf
  const Rm = new T.Matrix4(), Tm = new T.Matrix4(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(), P = V3(), EINS = V3(1, 1, 1), Y = V3(0, 1, 0);
  const schnitt = i => .728 + i * .0085; // Augenblick, in dem Schnitt i sitzt
  const quer = [ // t, Ziel x y z, Abstand, Drehung, Höhe, Neigung, Versatz x y
    [0, 3.2, 1.0, 0, 8.6, 73, 13, 0, .2, .01], [.045, 2.9, 1.05, 0, 9.4, 62, 15, 0, .13, 0], [.12, 0, 2.7, -3.2, 15, 6, 3, 0, 0, -.05], [.19, 0, 2.9, -3.2, 14.2, -4, 2, 0, 0, -.09], [.25, 0, 1.2, -3.2, 14.5, -14, 24, 0, 0, .04], [.315, 0, .3, -3.4, 13.5, -30, 38, 0, 0, .02],
    [.36, 2.4, 2.35, -4.2, 9.6, 46, 13, 0, .12, .23], [.40, 2.0, 2.35, -4.2, 8.6, 38, 11, 0, .12, .23], [.452, .6, .7, -3.6, 12, 30, 34, 0, -.1, .2], [.505, .2, .6, -3.6, 11, 40, 31, 0, -.1, .2],
    [.54, 6.0, 1.7, -2.4, 5.2, 78, 10, 0, 0, 0], [.563, 4.4, 1.98, -.62, 1.7, 90, 4, 0, 0, 0], [.594, -5.2, 1.95, -.3, 1.7, 95, 2, 0, 0, 0], [.622, -3.6, 1.1, 0, 8.6, 236, 9, 0, .06, .05], [.655, -1.2, .95, 0, 13.6, 302, 22, 0, .12, .13], [.70, -.6, .9, 0, 13, 316, 24, 0, .12, .13],
    [.735, .4, .95, 0, 12.4, 398, 19, 0, .11, -.07], [.795, .7, .9, 0, 12.4, 410, 23, 0, .11, -.07], [.85, 0, .5, 0, 14, 380, 52, 0, 0, 0], [.885, 1.05, 1.05, 2.54, 4.9, 388, 30, 0, .19, -.03], [.912, 1.05, 1.05, 2.54, 4.4, 402, 25, 0, .19, -.03], [.955, 0, 1.0, .2, 19.5, 372, 37, 0, .21, .02], [1, 0, 1.1, .1, 18.4, 364, 33, 0, .215, .04]];
  const hoch = [
    [0, 3.2, 1.0, 0, 14.6, 62, 15, 0, .03, .28], [.045, 2.6, 1.05, 0, 12.4, 52, 16, 0, 0, .14], [.12, 0, 3.4, -3.2, 19, 5, 3, 0, 0, .06], [.19, 0, 3.4, -3.2, 18, -4, 2, 0, 0, .06], [.25, 0, 1.4, -3.2, 19, -30, 30, 0, 0, .06], [.315, 0, .3, -3.4, 18, -62, 44, 0, 0, .05],
    [.36, 1.6, 2.35, -4.2, 9.4, 58, 10, 0, 0, .12], [.40, .8, 2.35, -4.2, 8.2, 48, 8, 0, 0, .12], [.452, 1.2, .8, -3.6, 15.5, 64, 38, 0, 0, .25], [.505, .8, .7, -3.6, 14.5, 70, 36, 0, 0, .25],
    [.54, 6.0, 1.7, -2.4, 6, 80, 10, 0, 0, 0], [.563, 4.4, 1.98, -.62, 1.7, 90, 4, 0, 0, 0], [.594, -5.2, 1.95, -.3, 1.7, 95, 2, 0, 0, 0], [.622, -3.6, 1.1, 0, 12, 236, 9, 0, 0, .08], [.655, -1.6, .95, 0, 18, 298, 22, 0, 0, .13], [.70, -.8, .9, 0, 18, 305, 24, 0, 0, .13],
    [.735, .8, .95, 0, 15, 414, 22, 0, 0, .18], [.795, 1.4, .9, 0, 14.6, 422, 26, 0, 0, .18], [.85, 0, .5, 0, 23, 380, 58, 0, 0, .02], [.885, 1.05, 1.05, 2.54, 7.2, 388, 32, 0, 0, .17], [.912, 1.05, 1.05, 2.54, 6.6, 400, 28, 0, 0, .17], [.955, 0, 1.0, .2, 24, 372, 40, 0, 0, .16], [1, 0, 1.1, .1, 23, 364, 37, 0, 0, .16]];
  const fahrt = [Fahrt(quer), Fahrt(hoch)], auftaktUeber = 1;
  const Kbau = .68; // lockere Krümmung im Flug: Tunnelradius 1,47
  let auf = 0;
  const stelle = (t, { uhr = 0, blick = [0, 0], auftakt = 1, maus = null } = {}) => {
    auf = 1 - ab(auftakt, 0, 1); U.uZeit.value = uhr;
    // Körner in der Luft
    U.uB.value = max(t < .2 ? ab(t, .03, .125) : 1 - klemm((t - .222) / .105), auf); U.uOrd.value = t > .2 ? 1 : 0; U.uWo.value = ab(t, .085, .15) * (1 - ab(t, .205, .24)); U.uBett.value = t < .2 ? 1 - ab(max(auf, klemm(t / .06)), .0, .35) : ab(t, .27, .33); bett.visible = U.uBett.value > .01; U.uCut.value = t < .3 ? 1 - ab(t, .02, .06) : ab(t, .625, .655);
    // Blatt: auf, rollen, festziehen
    const rollt = .9 * ab(t, .515, .562) + .1 * klemm((t - .562) / .045), f = t < .3 ? L : rollt * L, fest = ab(t, .605, .65), k = t < .3 ? 1 - ab(t, .04, .115) * 1 : misch(Kbau, 1, fest); U.uF.value = f; U.uK.value = t < .3 ? k * (1 - auf * .75) : f > .001 ? k : 0;
    // Matte: kommt unter das Blatt, rollt mit, öffnet sich, zieht nach hinten weg
    const mo = ab(t, .672, .70), mw = ab(t, .695, .722); U.uFM.value = max(f, .0001); U.uKM.value = t < .3 ? 0 : (f > .001 ? k : 0) * (1 - mo); U.uMz.value = -16 * (1 - ab(t, .25, .335)) - 18 * mw; matte.forEach(m => m.visible = t > .25 && t < .722);
    // Stücke
    const fl = ab(t, .8, .858), mz = f - L;
    for (let i = 0; i < N; i++) {
      const x = i - (N - 1) / 2; // Messer kommt von +x
      P.set(x - (() => { let g = 0; for (let j = 0; j < N - 1 - i; j++) g += .25 * ab(t, schnitt(j), schnitt(j) + .01); return g; })(), 1, 0); P.x += .9 * ab(t, .728, .8);
      const w = (N - .5 - i) / N * 2 * PI, e = ab(fl, i * .05, .65 + i * .05), rr = 2.75, neig = 1.02; // Blüte: Schnittfläche oben, leicht nach außen gelehnt
      const zx = sin(w) * rr, zz2 = cos(w) * rr, zy = .5 * sin(neig) + cos(neig) + .0; Q1.identity(); E.set(0, -PI / 2 + w, neig, 'YXZ'); Q2.setFromEuler(E); Q1.slerp(Q2, e);
      P.set(misch(P.x, zx, e), misch(1, zy, e) + sin(e * PI) * 1.3, misch(0, zz2, e));
      if (i === 5) { const h = ab(t, .925, .965); P.lerp(ZIEL, h); P.y += sin(h * PI) * 1.2; E.set(.0, -PI / 2 + .15, .42, 'YXZ'); Q2.setFromEuler(E); Q1.slerp(Q2, h); P.y += sin(uhr * 1.1) * .03 * h; stueckP.copy(P); stueckQ.copy(Q1); }
      stuecke[i].compose(P, Q1, EINS).multiply(Tm.makeTranslation(-x, -1, 0));
    }
    // Füllung
    straenge.forEach((o, j) => {
      const z = zellen[j], g = t < .3 ? 1 : ab(f, 2.0, 3.6), lage = LAGE[j], z0 = lage[0], y0 = H - .02 - z.tief * 1 + lage[1];
      const an = t < .3 ? 0 : 1 - ab(t, lage[3], lage[4]), weg = max(t < .3 ? ab(t, .025, .10) : 0, auf);
      const schweb = t < .3 ? 0 : ab(t, lage[7], lage[7] + .032), ho = an * lage[5] + (1 - schweb) * (t < .3 ? 0 : 7);
      E.set(misch(lage[2], 0, g) + an * .22 + weg * (j - 2) * .5, 0, 0); Q1.setFromEuler(E);
      const cy = misch(y0, 1 + z.mi[0], g) + ho + weg * (z.mi[0] * 5 + weg * 7), cz = misch(z0 - L, mz + z.mi[1], g) + an * lage[6] + weg * z.mi[1] * 9;
      const sicht = t < .3 ? weg < .999 : t > lage[7]; o.visible = sicht; if (!sicht) return;
      for (let i = 0; i < N; i++) { P.set(i - (N - 1) / 2, cy, cz); Rm.compose(P, Q1, EINS).multiply(Tm.makeTranslation(0, -z.mi[0], -z.mi[1])).premultiply(stuecke[i]); o.setMatrixAt(i, Rm); } o.instanceMatrix.needsUpdate = true;
    });
    // Messer: sieben Schnitte in einer Bewegung
    messer.visible = t > .705 && t < .83; if (messer.visible) { const u = (t - schnitt(0)) / .0085, i = max(0, min(N - 2, Math.round(u))), ein = ab(t, .705, schnitt(0) - .004), aus = ab(t, schnitt(6) + .006, .825), xs = klemm(u / (N - 2)) * (N - 2), sprung = u < 0 || u > N - 2 ? 0 : abs(sin(PI * (u + 0))); messer.position.set(3 - xs - .25 * max(0, xs) + .9 * ab(t, .728, .8) - .12, misch(4.6, 0, ein) + sprung * 1.35 + aus * 5 - .02, 2.9 - (1 - sprung) * .5 * ein + (1 - ein) * 2 + aus * 2); messer.rotation.set(misch(-.35, 0, ein) - sprung * .1 - aus * .3, 0, 0); }
    // Rogen, Schale, Stäbchen, Tropfen
    U.uRog.value = klemm((t - .845) / .035); rogen.visible = t > .845; const gl = ab(t, .862, .89) * (1 - ab(t, .918, .95)); U.uGlut.value = gl * (1 + .08 * sin(uhr * 1.7)); glutlicht.intensity = gl * 2.2; glutlicht.position.set(1.05, 2.1, 2.54);
    const sk = ab(t, .80, .85); schale.visible = sk > .001; schale.position.set(0, -.02 - (1 - sk) * 1.4, 0); schale.scale.setScalar(.25 + .75 * sk);
    const st = ab(t, .925, .95), hz = 1 - st; staebe.visible = t > .925; if (staebe.visible) { P.set(1, 0, 0).applyQuaternion(stueckQ); stab.forEach((m, n) => { const sg = n ? 1 : -1, fuss = V3().copy(stueckP).addScaledVector(P, 0); const seit = V3(0, .25, 1).applyQuaternion(stueckQ).normalize(); fuss.addScaledVector(seit, sg * 1.045); const kopf = (hochkant ? V3(6.6, 3.4, .4) : V3(6.8, 4.2, .4)).addScaledVector(seit, sg * .3).add(stueckP); const ri = kopf.sub(fuss).normalize(); m.position.copy(fuss).addScaledVector(ri, -.55 + hz * 6); m.quaternion.setFromUnitVectors(Y, ri); }); }
    const zy = t > .965 ? (uhr * .24) % 1 : 0, da = t > .965; tropfen.visible = da && zy < .22; const fall = zy / .22; tropfen.position.set(.12, misch(stueckP.y - .98, .58, fall * fall), .1); tropfen.scale.set(1, 1.15 + fall * .3, 1); UR.uRing.value = da ? klemm((zy - .22) / .78) : 0;
    // Licht
    const w = canvas.clientWidth, he = canvas.clientHeight, ho = w / he < 1.05, tief = ab(t, .85, .885) * (1 - ab(t, .92, .95)), gegen = ab(t, .33, .36) * (1 - ab(t, .43, .455)), tun = ab(t, .535, .56) * (1 - ab(t, .598, .622)), nah = tief;
    wortFuer(ho); const zx = t < .1 ? 1.2 : 0, zzz = t < .1 ? 0 : t < .5 ? -3.4 : misch(-3.4, 0, rollt); sonne.target.position.set(zx, .6, zzz); sonne.position.set(zx + 5.5, 11, zzz + 5.5); sonne.intensity = 2.9 * (1 - .8 * tief) * (1 - .45 * gegen) * (1 - .3 * tun);
    szene.environmentIntensity = .62 * (1 - .72 * tief) * (1 + .5 * tun); boden.intensity = .95 * (1 - .8 * tief); U.uDurch.value = .34 + 1.1 * gegen + .5 * tun; flaeche.material.opacity = .3 * (1 - .4 * tief);
    const m = fahrt[+ho](t), rh = misch(1, .35, tun); m[4] += blick[0] * 5 * rh; m[5] += -blick[1] * 3 * rh; const we = kamera.fov, fo = 26 + 40 * tun; if (abs(we - fo) > .01) { kamera.fov = fo; kamera.updateProjectionMatrix(); } stelleKamera(kamera, m, w, he);
    if (maus) U.uMaus.value.copy(maus); else U.uMaus.value.w = 0;
  };
  const ZIEL = V3(.12, 2.75, .1), stueckP = V3(), stueckQ = new T.Quaternion();
  // [s auf dem Reis, Höhe, Drehung, Fall von, bis, Flughöhe, Versatz z]
  const LAGE = [[2.62, 0, .3, .405, .435, 1.75, -.35, .322], [3.28, 0, -.25, .41, .44, 1.45, .55, .33], [2.42, .42, .2, .45, .475, 2.2, 0, .422], [3.62, .05, .5, .455, .48, 2.4, .5, .428], [3.02, .46, 1.3, .46, .485, 2.6, 0, .434]];
  const strahl = new T.Raycaster(), eb = new T.Plane(V3(0, 0, 1), 3.2), tr = V3();
  // Punkt unter Maus oder Finger auf der Ebene des Reiswortes
  const treffer = (x, y) => { strahl.setFromCamera({ x, y }, kamera); return strahl.ray.intersectPlane(eb, tr) ? tr : null; };
  const weiss = new T.Color(0xffffff), faerbe = c => boden.groundColor.set(c).lerp(weiss, .4);
  return { b, stelle, treffer, faerbe, kern: { reis: reisMenge, rogen: rog.length } };
};
