// Blüten aus einzelnen Blättern. Jedes Blatt ist ein dünnes Netz, das der Vertex-Shader entlang der Mittelrippe biegt und um die Blütenachse wickelt.
// Winkel in Grad gegen die Achse: 0 = aufrecht, 90 = flach nach außen. Verlauf je Blatt: w0 + w1*v + w2*v*v, einmal für die Knospe (zu), einmal offen (auf).
window.Blumen = (T, { fein = 1 } = {}) => {
  const G = Math.PI / 180, GOLD = 137.50776 * G, mix = (a, b, x) => a + (b - a) * x;
  const zufall = n => { let s = n * 7919 + 13; return () => (s = s * 48271 % 2147483647) / 2147483647; };
  const U = { uZeit: { value: 0 }, uLicht: { value: [new T.Vector3(0, 1, 0), new T.Vector3(0, 1, 0)] }, uSatt: { value: 1.3 }, uWeiss: { value: 0 }, uGlut: { value: 0 } }, EINS = { value: 1 };

  // ---- Umrisse: Breite über die Länge (Stützpunkte) und Spitze über die Breite
  const kurve = (p, x) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const a = p[i], b = p[i + 1], v = p[i - 1] || a, n = p[i + 2] || b, h = b[0] - a[0], t = (x - a[0]) / h, m = (b[1] - v[1]) / (b[0] - v[0]) * h, k = (n[1] - a[1]) / (n[0] - a[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * k; };
  const FORM = {
    rund: [20, 16, [[0, .3], [.3, .72], [.62, 1], [.86, .97], [1, .78]], u => 1 - .2 * Math.abs(u) ** 2.4 + .025 * Math.exp(-u * u * 60)],
    wickel: [26, 18, [[0, .55], [.3, .85], [.62, 1], [.82, .99], [.94, .86], [1, .66]], u => 1 - .13 * Math.abs(u) ** 3 + .012 * Math.sin(u * 7)],
    herz: [22, 16, [[0, .26], [.3, .66], [.65, .98], [.88, 1], [1, .82]], u => 1 - .2 * Math.abs(u) ** 2.6 - .07 * Math.exp(-u * u * 26) + .03 * Math.sin(u * 11) + .018 * Math.sin(u * 17 + 1)],
    spitz: [16, 20, [[0, .3], [.2, .66], [.5, 1], [.75, .82], [.92, .4], [1, .1]], u => 1 - .03 * u * u],
    oval: [14, 14, [[0, .28], [.25, .7], [.55, 1], [.82, .86], [1, .42]], u => 1 - .1 * Math.abs(u) ** 2.2],
    zunge: [8, 12, [[0, .4], [.3, .82], [.62, 1], [.86, .74], [1, .18]], u => 1 - .04 * u * u],
    strahl: [6, 12, [[0, .5], [.3, .9], [.6, 1], [.88, .82], [1, .4]], u => 1 - .06 * u * u],
    rundlaub: [12, 12, [[0, .1], [.14, .62], [.42, 1], [.74, .86], [1, .3]], u => 1 - .1 * u * u],
    laub: [14, 26, [[0, .06], [.16, .56], [.4, 1], [.68, .74], [.88, .32], [1, .03]], u => 1, .07],
    lanze: [10, 20, [[0, .5], [.3, .92], [.55, 1], [.82, .6], [1, .05]], u => 1],
    klein: [4, 4, [[0, .3], [.5, 1], [1, .7]], u => 1 - .2 * u * u]
  }, netze = {};
  const netz = (art, fk = fein) => netze[art + fk] ||= (() => {
    let [nx, ny, w, e, zahn = 0] = FORM[art]; if (art !== 'klein') { nx = Math.max(4, Math.round(nx * fk / 2) * 2); ny = Math.max(6, Math.round(ny * fk)); }
    const p = [], uv = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = j / ny, u = i / nx * 2 - 1, z = 1 + zahn * ((v * 11 % 1) - .5) * Math.abs(u) ** 3; p.push(u * kurve(w, v) * z, v * e(u), 0); uv.push(u, v); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  })();
  // Faden mit Kopf (Staubgefäß, Röhrenblüte): Halbmesser über die Länge, 1 = halbe Breite aus aForm.y
  const faden = (name, prof) => netze[name] ||= (() => {
    const nx = fein < .8 ? 5 : 8, p = [], no = [], uv = [], ix = [];
    prof.forEach(([v, r], j) => { for (let i = 0; i <= nx; i++) { const a = i / nx * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = prof[Math.min(j + 1, prof.length - 1)], l = prof[Math.max(0, j - 1)], st = (l[1] - k[1]) * .06 / Math.max(.02, k[0] - l[0]); p.push(c * r, v, s * r); const n = Math.hypot(1, st); no.push(c / n, st / n, s / n); uv.push(i / nx * 2 - 1, v); } });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  })();
  const STAUB = [[0, 1], [.3, .9], [.6, .8], [.84, .75], [.86, 2.4], [.9, 3.3], [.95, 3.3], [.985, 2.2], [1, 0]], ROEHRE = [[0, .8], [.5, .9], [.75, 1.25], [.92, 1.3], [1, .5]], GRIFFEL = [[0, 1], [.5, .9], [.9, .9], [.95, 1.7], [1, .4]];

  const KOPF = `
    uniform float uOffen, uZeit, uWachs; attribute vec4 aZu, aAuf, aForm, aArt;
    varying vec2 vQ; varying vec3 vZ; varying float vMass;
    float gAuf; vec4 gW; vec2 gN;
    float winkel(float s){ float l=s*s*s; return gW.x+s*(gW.y+s*gW.z)+aArt.w*gAuf*1.7*l*l*s; }
    // Mittelrippe: Ort (radial, hoch) an der Stelle v
    vec2 rippe(float v){ vec2 m=vec2(aForm.z,0.); float ds=v/8.; for(int i=0;i<8;i++){ float s=(float(i)+.5)*ds, a=winkel(s); m+=vec2(sin(a),cos(a))*ds*aForm.x; } return m; }
    void vorab(){ float d=aForm.w; gAuf=smoothstep(d*.55,d*.55+.45,uOffen); gW=mix(aZu,aAuf,gAuf); gW.y+=sin(uZeit*1.3+aArt.y*6.28)*.018; }
    vec3 blatt(vec2 q){ // q.x quer (schon mit Umriss), q.y längs
      vec2 m=rippe(q.y); float a=winkel(q.y); gN=vec2(-cos(a),sin(a));
      float hb=aForm.y*.5, k=gW.w*max(cos(a),.0)/max(m.x,.012)+aArt.z/hb; k=clamp(k,-3.3/hb,3.3/hb); if(abs(k)<.001) k=.001;
      float s=q.x*hb, ph=s*k, x=sin(ph)/k, z=(1.-cos(ph))/k, h=0.;
      float w=smoothstep(.25,1.,q.y);
      h+=aArt.x*w*q.x*q.x*sin(q.x*5.5+aArt.y*40.+q.y*4.)*aForm.x + aArt.x*.5*w*sin(q.x*8.+aArt.y*77.)*aForm.x*abs(q.x)*q.y;
      h-=aArt.w*gAuf*aForm.x*pow(abs(q.x),5.)*w*.2; h+=q.x*.035*aForm.x*gW.w; x-=sin(ph)*h; z+=cos(ph)*h;      // Rand rollt zurück, jedes Blatt liegt mit einer Kante unter dem Nachbarn
      return vec3(x,m.y+gN.y*z,m.x+gN.x*z); }
    vec3 normale(vec2 q){ float e=.025; vec3 p=blatt(q); return normalize(cross(blatt(q+vec2(e,0.))-p,blatt(q+vec2(0.,e))-p)); }`;
  const FKOPF = `
    varying vec2 vQ; varying vec3 vZ; varying float vMass; uniform vec3 uC0,uC1,uC2,uCR; uniform vec4 uLage, uAder; uniform float uWeiss, uWeissAn, uTief; uniform vec3 uCW;
    float gAder=0., gAo=1., gNah=1.;
    float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float ra(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    float linie(float a,float b){ float f=abs(fract(a)-.5), w=fwidth(a); return (1.-smoothstep(b,b+max(w*1.2,.1),f))*(1.-smoothstep(.25,.6,w)); }
    // Adern: x Stärke, y Anzahl, z 0 = längs gefächert, 1 = gefiedert wie Laub, w Streifen
    float adern(vec2 q){ float n=ra(q*vec2(3.,5.)+vZ.x*37.)-.5, erg; if(uAder.z>.5){ float m=1.-smoothstep(.0,.035,abs(q.x)), s=linie(q.y*uAder.y-abs(q.x)*3.2+n*.5,.03)*(1.-abs(q.x)*.6), t=linie(q.y*uAder.y*4.+abs(q.x)*7.+n*3.,.05)*.35; erg=max(m,max(s,t)); } else {
      float x=q.x*uAder.y*.5+n*.45*q.y+vZ.x*3.; float a=linie(x,.035), b=linie(x*2.+n*.9+.3,.04)*smoothstep(.3,.7,q.y)*.75, c=linie(x*4.+n*1.8+q.y,.06)*smoothstep(.55,.95,q.y)*.45; erg=max(a,max(b,c)); } return erg; }`;
  const Fv = v => new T.Color(v);
  // Werkstoff einer Blattgruppe. c: [Grund, Mitte, Rand, Rückseite]
  const stoff = (o, offen, wachs = EINS) => {
    const { c, lage = [.05, .6, .8, .35], ader = [.5, 9, 0, 0], durch = .9, rau = .62, glanz = .4, weiss = 0, tief = .62, cw = '#f6f4ea', faden: f = false } = o;
    const u = { ...U, uOffen: offen, uWachs: wachs, uC0: { value: Fv(c[0]) }, uC1: { value: Fv(c[1]) }, uC2: { value: Fv(c[2]) }, uCR: { value: Fv(c[3] || c[1]) }, uCW: { value: Fv(cw) }, uLage: { value: new T.Vector4(...lage) }, uAder: { value: new T.Vector4(...ader) }, uDurch: { value: durch }, uWeissAn: { value: weiss }, uTief: { value: tief } };
    const m = new T.MeshPhysicalMaterial({ roughness: rau, specularIntensity: glanz, side: f ? T.FrontSide : T.DoubleSide });
    if (f) m.defines = { ...m.defines, FADEN: 1 };
    m.customProgramCacheKey = () => 'blatt' + f; m.userData.u = u;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = KOPF + '\nuniform vec3 uLicht[2];\n' + s.vertexShader
        .replace('#include <beginnormal_vertex>', `vorab(); vQ=uv; vZ=vec3(fract(aArt.y*7.31),aForm.w,gAuf); vMass=aForm.x;
          #ifdef FADEN
            vec2 fM=rippe(position.y); float fA=gW.x+position.y*(gW.y+position.y*gW.z); vec3 fN=vec3(0.,sin(fA),-cos(fA)), fT=vec3(0.,cos(fA),sin(fA)); vec3 objectNormal=normalize(vec3(1,0,0)*normal.x+fT*normal.y+fN*normal.z);
          #else
            vec3 objectNormal=normale(position.xy);
          #endif`)
        .replace('#include <begin_vertex>', `
          #ifdef FADEN
            vec3 transformed=vec3(0.,fM.y,fM.x)+(vec3(1,0,0)*position.x+fN*position.z)*aForm.y*.5;
          #else
            vec3 transformed=blatt(position.xy);
          #endif
          transformed*=uWachs;`)
        .replace('#include <shadowmap_vertex>', T.ShaderChunk.shadowmap_vertex.replaceAll('shadowWorldNormal * directionalLightShadows', 'uLicht[ i ] * directionalLightShadows'));
      s.fragmentShader = FKOPF + '\nuniform float uDurch, uSatt, uGlut;\n' + s.fragmentShader
        .replace('#include <color_fragment>', `
          float v=vQ.y, u=vQ.x; gNah=smoothstep(.03,.004,length(fwidth(vQ))); vec3 c=mix(uC0,uC1,smoothstep(uLage.x,uLage.y,v+(ra(vec2(u*5.,vZ.x*50.))-.5)*.16));
          c=mix(c,uC2,max(smoothstep(.5,1.,v),pow(abs(u),3.)*smoothstep(.15,.6,v))*uLage.z);
          #ifdef FADEN
            c=mix(uC0,uC2,smoothstep(uLage.x,uLage.y,v));
          #else
            c=mix(c,uC0,uAder.w*smoothstep(.34,.0,abs(u)+(ra(vec2(u*14.,v*4.))-.5)*.12)*smoothstep(1.,.35,v));
            if(gl_FrontFacing) c=mix(c,uCR,.65);
            gAder=adern(vQ)*uAder.x*mix(.35,1.,gNah); 
          #endif
          c=mix(c,mix(uCW*vec3(.86,.88,.62),mix(uCW,vec3(1.),.55),smoothstep(.0,.62,v)),uWeiss*uWeissAn);
          c*=1.+(vZ.x-.5)*.18+(ra(vQ*vec2(9.,7.)+vZ.x*91.)-.5)*.1;
          gAo=mix(uLage.w,1.,smoothstep(-.05,uTief,v+vZ.z*.1)); gAo=mix(gAo,1.,(1.-vZ.z)*(1.-vZ.y)*.7); c=pow(max(c,0.),vec3(1.+(1.-gAo)*.75))*(1.-gAder*.22);
          diffuseColor.rgb=c;`)
        .replace('#include <normal_fragment_maps>', `
          #ifndef FADEN
          { float h=(gAder*.0016+(ra(vQ*vec2(46.,38.)*(1.+vMass)+vZ.x*9.)-.5)*.0007+(ra(vQ*vec2(11.,5.)+vZ.x*70.)-.5)*.006)*vMass*gNah*mix(.28,1.,smoothstep(.0012,.005,length(fwidth(vQ)))); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float d=dot(sx,r1); normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)); }
          #endif`)
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
          void RE_Direct_Blatt(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial m,inout ReflectedLight r){
            RE_Direct_Physical(L,P,N,V,C,m,r); float d=dot(N,L.direction), o=mix(.55,1.,gAo);
            r.directDiffuse*=o; // Durchlicht: gefärbt durch das Blatt, Adern bleiben dunkler
            r.directDiffuse+=(smoothstep(.12,-.9,d)*(1.-gAder*.5)+.12*smoothstep(-.4,.4,d))*uDurch*L.color*RECIPROCAL_PI*pow(max(m.diffuseColor,vec3(.0001)),vec3(1.22))*1.15*mix(.35,1.,gAo); }
          #undef RE_Direct
          #define RE_Direct RE_Direct_Blatt`)
        .replace('#include <opaque_fragment>', 'outgoingLight+=uGlut*mix(vec3(1.,.62,.16),vec3(.9,.16,.1),smoothstep(0.,.75,vQ.y))*pow(1.-vQ.y*.85,1.6)*(1.-gAder*.6); outgoingLight=max(vec3(0.),mix(vec3(dot(outgoingLight,vec3(.27,.6,.13))),outgoingLight,uSatt));\n#include <opaque_fragment>')
        .replace('#include <aomap_fragment>', `vec3 zw=mix(vec3(1.),vec3(1.07,1.,.86),smoothstep(.45,.8,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)))); reflectedLight.indirectDiffuse*=gAo*zw*mix(1.,1.25,zw.r-1.>.01?1.:0.); reflectedLight.indirectSpecular*=gAo*gAo;
          { float rf=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); reflectedLight.indirectDiffuse+=rf*.10*diffuseColor.rgb*gAo; }`);
    };
    return m;
  };
  const tiefe = (m, f) => { const d = new T.MeshDepthMaterial({ side: T.DoubleSide }); if (f) d.defines = { ...d.defines, FADEN: 1 }; d.customProgramCacheKey = () => 'tief' + f; d.onBeforeCompile = s => { Object.assign(s.uniforms, m.userData.u); s.vertexShader = KOPF + '\n' + s.vertexShader.replace('#include <begin_vertex>', `vorab(); vQ=vec2(0.);vZ=vec3(0.);vMass=0.;
    #ifdef FADEN
      vec2 fM=rippe(position.y); vec3 transformed=vec3(position.x*aForm.y*.5,fM.y,fM.x+position.z*aForm.y*.5);
    #else
      vec3 transformed=blatt(position.xy);
    #endif
    transformed*=uWachs;`); }; return d; };

  // Gruppe gleicher Blätter. b: { az, y, r (Lage), zu:[w0,w1,w2,wickel], auf:[…], l, b, r0, spaet, welle, mulde, rolle, m (Matrix statt az/y) }
  const kern = (offen, r, y, h, farbe, weiss = 0) => { const m = new T.Mesh(new T.SphereGeometry(r, 24, 12), new T.MeshStandardMaterial({ color: farbe, roughness: .7 })); if (weiss) { m.material.onBeforeCompile = s => { s.uniforms.uWeiss = U.uWeiss; s.uniforms.uGlut = U.uGlut; s.uniforms.uOffen = offen; s.vertexShader = 'uniform float uOffen;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz*=mix(.3,1.,uOffen);'); s.fragmentShader = 'uniform float uWeiss,uGlut;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=uGlut*vec3(1.4,.85,.2);\n#include <opaque_fragment>').replace('#include <color_fragment>', 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.6,.42),uWeiss);'); }; m.material.customProgramCacheKey = () => 'kern'; } m.scale.y = h; m.position.y = y; return m; };
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
  const gruppe = (geo, blaetter, mat, schatten = true) => {
    const n = blaetter.length, g = geo.clone(), a = { aZu: [], aAuf: [], aForm: [], aArt: [] }, me = new T.InstancedMesh(g, mat, n), z = zufall(n + 3);
    blaetter.forEach((b, i) => {
      const zu = b.zu || b.auf, w = v => [v[0] * G, v[1] * G, v[2] * G, v[3] ?? 0]; a.aZu.push(...w(zu)); a.aAuf.push(...w(b.auf)); a.aForm.push(b.l, b.b, b.r0 || 0, b.spaet || 0); a.aArt.push(b.welle || 0, z(), b.mulde || 0, b.rolle || 0);
      me.setMatrixAt(i, b.m || M.compose(P.set(b.x || 0, b.y || 0, b.z || 0), Q.setFromEuler(E.set(b.kx || 0, b.az, b.kz || 0, 'YXZ')), S));
    });
    for (const k in a) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a[k]), 4));
    me.castShadow = schatten; me.receiveShadow = true; me.frustumCulled = false; me.customDepthMaterial = tiefe(mat, !!mat.defines.FADEN); return me;
  };
  const mach = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));
  const GRUEN = { c: ['#78894f', '#5b7747', '#688654', '#93a878'], ader: [.5, 6, 0, 0], durch: .7, rau: .5, lage: [.05, .6, .3, .7] };
  const kelch = (n, l, b, auf = [100, 25, 20, .2]) => ['spitz', mach(n, i => ({ az: i / n * 6.283 + .3, y: -.03, r0: .1, l, b, zu: [38, -52, 0, 1], auf, spaet: 0, mulde: .15 })), GRUEN];
  const F = { staub: () => faden('staub', STAUB), roehre: () => faden('roehre', ROEHRE), griffel: () => faden('griffel', GRIFFEL) };

  // ---- Die Arten. Jede liefert Gruppen [Umriss, Blätter, Werkstoff]; Halbmesser einer offenen Blüte rund 0,55 bis 0,9
  const ARTEN = {
    rose: ({ n = 34, c = ['#f7a13a', '#ee4a55', '#ff9a94', '#f0706c'] } = {}) => { const z = zufall(5), kernZ = 11, st = { c, lage: [.0, .55, .8, .2], tief: .9, weiss: 1, ader: [.22, 10, 0, 0] };
      // Mitte: breite Blätter, fest umeinander gewickelt, jede Lage etwas weiter. Außen: Schalenblätter, die sich öffnen und deren Rand zurückrollt
      const mitte = mach(kernZ, (i, f) => { const R = .018 + .0125 * i; return { az: i * GOLD * 1.02, y: .05, r0: R * .55, l: mix(.5, .53, f) - (i % 3) * .012, b: R * mix(5.2, 4.3, f), spaet: 1 - f * .25, zu: [mix(1, 3, f), mix(1, -4, f), mix(-2, -8, f), 1], auf: [mix(1.5, 5, f), mix(2, 3, f), mix(-4, 3, f), 1], welle: .004, rolle: mix(.1, .34, f) }; });
      const aussen = mach(n - kernZ, (i, f) => ({ az: (i + kernZ) * GOLD + z() * .22, y: .05 - f * .09, r0: mix(.075, .11, f), l: mix(.56, .74, f ** .8) * (.97 + z() * .06), b: mix(.66, 1.02, f ** .6), spaet: .72 * (1 - f),
        zu: [mix(6, 28, f), mix(-10, -40, f), mix(-6, -8, f), 1], auf: [mix(9, 60, f ** .92), mix(-4, -52, f), mix(2, 40, f ** 1.6), 1], welle: mix(.012, .03, f), rolle: mix(.36, .85, f ** .8) }));
      return [['rund', aussen, st], ['wickel', mitte, st], ['kern', [.1, .03, 1, c[1], 1]], ['kern', [.2, .02, .5, c[1], 1]], kelch(5, .46, .13, [112, 14, 24, .2])]; },
    pfingstrose: () => { const z = zufall(9); return [['herz', mach(74, (i, f) => ({
      az: i * GOLD + z() * .5, y: .1 - f * .1, r0: mix(.01, .1, f), l: mix(.4, .86, f ** .8) * (.92 + z() * .16), b: mix(.3, .9, f), spaet: 1 - f,
      zu: [mix(4, 26, f), mix(0, -40, f), -6, 1], auf: [mix(8, 74, f ** 1.1) + z() * 9, mix(-10, -30, f), mix(6, 10, f), mix(.9, .4, f)], welle: mix(.1, .05, f), rolle: .08, mulde: .12 })), { c: ['#dc3f76', '#f29ab8', '#fbd3df', '#f7b9cd'], lage: [0, .5, .8, .3], tief: .95 }], kelch(5, .4, .24)]; },
    ranunkel: ({ c = ['#ef7a08', '#fdb515', '#ffd94e', '#ffe07a'], n = 88 } = {}) => { const z = zufall(3); return [['rund', mach(n, (i, f) => ({
      az: i * GOLD + z() * .3, y: .03 - f * .05, r0: mix(.012, .11, f), l: mix(.2, .62, f ** .85), b: mix(.22, .8, f ** .8), spaet: (1 - f) * .9,
      zu: [mix(18, 62, f), mix(-40, -96, f), 0, 1], auf: [mix(18, 88, f ** 1.05), mix(-44, -78, f ** .7), mix(0, 26, f ** 3), mix(1, .85, f ** 2)], welle: mix(.0, .016, f) })), { c, lage: [0, .4, .6, .25], tief: .95, ader: [.35, 12, 0, 0], weiss: 1, durch: 1 }],
      [F.griffel(), mach(16, i => ({ az: i * GOLD, r0: .013 * Math.sqrt(i), y: .1, l: .1, b: .03, auf: [i * 1.5, 0, 0, 0] })), { c: ['#7f9a3a', '#7f9a3a', '#a9bf56'], faden: true, lage: [.3, .9, 0, 0] }], kelch(5, .3, .2, [120, 10, 0, .1])]; },
    dahlie: ({ c = ['#8d0f3f', '#d6246a', '#ee5f95', '#e98bb0'], n = 150 } = {}) => [['zunge', mach(n, (i, f) => ({
      az: i * GOLD, y: .34 * (1 - f ** 1.6), r0: .02 + .13 * f ** .7, l: mix(.12, .66, f ** .62), b: mix(.07, .25, f ** .6), spaet: 1 - f,
      zu: [mix(0, 30, f), mix(-10, -46, f), -8, .8], auf: [mix(4, 104, f ** .62), mix(-30, -30, f), mix(-6, 24, f), mix(.6, .06, f)], mulde: mix(.7, .42, f), rolle: -.04 })), { c, lage: [0, .5, .85, .25], tief: .9, weiss: 1, ader: [.4, 5, 0, 0], durch: .8 }], ['kern', [.14, .1, 1.3, c[0], 1]],
      ['spitz', mach(8, i => ({ az: i * .785, y: -.04, r0: .05, l: .34, b: .16, auf: [112, 10, 10, .1], zu: [40, -40, 0, 1] })), GRUEN]],
    amaryllis: ({ c = ['#e9efc2', '#cf1626', '#e02a30', '#c2202a'] } = {}) => [['spitz', mach(6, i => ({
      az: i * 60 * G, y: 0, r0: i % 2 ? .05 : .062, l: i % 2 ? 1.02 : 1.08, b: i % 2 ? .52 : .68, spaet: i % 2 ? .35 : .05,
      zu: [9, -4, -14, 1], auf: [22, 26, i % 2 ? 40 : 52, .55], welle: .035, mulde: -.1, rolle: .1 })), { c, lage: [.06, .4, .4, .6], ader: [.85, 15, 0, .5], weiss: 0, durch: 1.1, glanz: .6, rau: .5 }],
      [F.staub(), mach(6, i => ({ az: (i * 60 + 22) * G, r0: .03, l: .82 + (i % 2) * .07, b: .02, zu: [2, 0, 0, 0], auf: [13, 16, -46, 0] })), { c: ['#f0dcc0', '#d8404a', '#e8b83a'], faden: true, lage: [.8, .87, 0, 0] }],
      [F.griffel(), [{ az: 2.2, r0: .0, l: 1.0, b: .022, zu: [2, 0, 0, 0], auf: [10, 20, -30, 0] }], { c: ['#e8b0a0', '#d8404a', '#f3e6e0'], faden: true, lage: [.8, .95, 0, 0] }]],
    tulpe: ({ c = ['#f4d25a', '#e8431f', '#f0672f', '#ee7a4a'] } = {}) => [['oval', mach(6, i => ({
      az: i * 60 * G, y: 0, r0: i % 2 ? .055 : .07, l: i % 2 ? .82 : .86, b: i % 2 ? .62 : .66, spaet: i % 2 ? .4 : 0,
      zu: [50, -78, 14, 1], auf: [64, -88, i % 2 ? 26 : 44, .92], welle: .012, mulde: .05, rolle: .06 })), { c, lage: [.02, .26, .5, .5], ader: [.35, 22, 0, 0], durch: 1, glanz: .7, rau: .45, weiss: 1 }],
      [F.staub(), mach(6, i => ({ az: (i * 60 + 30) * G, r0: .05, l: .34, b: .017, auf: [14, -4, 0, 0] })), { c: ['#e8dd9a', '#e8dd9a', '#3a2a3a'], faden: true, lage: [.7, .85, 0, 0] }],
      [F.griffel(), [{ az: 0, r0: 0, l: .36, b: .07, auf: [0, 0, 0, 0] }], { c: ['#a9bf6a', '#a9bf6a', '#e8e29a'], faden: true, lage: [.8, .95, 0, 0] }]],
    anemone: ({ c = ['#e7e4ea', '#fbfaf6', '#ffffff', '#efeaf4'], n = 11 } = {}) => { const z = zufall(11); return [['oval', mach(n, (i, f) => ({
      az: i * GOLD * 1.0 + z() * .1, y: .0 - f * .015, r0: .07 + f * .02, l: mix(.66, .78, f), b: mix(.46, .58, f), spaet: 1 - f,
      zu: [44, -76, 10, 1], auf: [mix(58, 78, f), -14, 14, .35], welle: .03, mulde: .1, rolle: .05 })), { c, lage: [.02, .3, .5, .55], ader: [.45, 14, 0, 0], durch: .9, weiss: 0 }],
      [F.staub(), mach(84, i => { const k = i % 3; return { az: i * GOLD, r0: .085, y: .03, l: .2 + k * .045, b: .011, auf: [28 + k * 15 + (i % 7) * 2, 14, -20, 0], zu: [12, -10, 0, 0] }; }), { c: ['#2c2450', '#2c2450', '#15122c'], faden: true, lage: [.5, .84, 0, 0], durch: .1 }],
      [F.roehre(), mach(70, i => { const r = Math.sqrt(i / 70), w = r * 88; return { az: i * GOLD, r0: .1 * Math.sin(w * G), y: .02 + .085 * Math.cos(w * G), l: .045, b: .025, auf: [w, 0, 0, 0] }; }), { c: ['#14122a', '#14122a', '#39345e'], faden: true, lage: [.3, .9, 0, 0], durch: 0, rau: .35 }],
      ['kern', [.09, .0, .7, '#1b1836']], ['laub', mach(3, i => ({ az: i * 2.09, y: -.12, r0: .03, l: .5, b: .3, auf: [88, -10, 40, .1] })), GRUEN]]; },
    christrose: () => ARTEN.anemone({ n: 5, c: ['#dfe6b8', '#fbfaf0', '#f6e3e6', '#f3e4e2'] }).map((g, i) => i === 0 ? ['oval', mach(5, k => ({ az: k * 144 * G, y: -k * .006, r0: .07, l: .72, b: .74, spaet: k * .1, zu: [44, -76, 10, 1], auf: [66, -8, 6, .35], welle: .03, mulde: .12 })), g[2]] : i === 1 ? [g[0], g[1], { c: ['#eef0c4', '#eef0c4', '#f0cf5a'], faden: true, lage: [.7, .86, 0, 0] }] : i === 2 ? [g[0], g[1].slice(0, 20).map(b => ({ ...b, l: .12 })), { c: ['#9fb35a', '#9fb35a', '#c9d488'], faden: true, lage: [.3, .9, 0, 0] }] : g[0] === 'kern' ? ['kern', [.09, .0, .7, '#7f9a4a']] : g),
    narzisse: () => [['spitz', mach(6, i => ({ az: i * 60 * G, y: 0, r0: .06, l: .74, b: .5, spaet: i % 2 ? .3 : 0, zu: [12, -4, -14, 1], auf: [82, 6, i % 2 ? -8 : 10, .1], welle: .025, mulde: .1 })), { c: ['#f2dd6a', '#fbe98a', '#fdf2b0', '#f8e58c'], ader: [.4, 14, 0, 0] }],
      ['rund', mach(6, i => ({ az: (i * 60 + 30) * G, y: .0, r0: .15, l: .46, b: .3, zu: [0, -8, 0, 1], auf: [2, 4, 34, 1], spaet: .5, welle: .16 })), { c: ['#f0a21a', '#f28a14', '#ef6a10', '#f5a32a'], lage: [0, .6, .8, .4], ader: [.6, 9, 0, 0] }],
      [F.staub(), mach(6, i => ({ az: i * 60 * G, r0: .03, l: .3, b: .02, auf: [4, 2, 0, 0] })), { c: ['#f2dd6a', '#f2dd6a', '#f0b52a'], faden: true, lage: [.7, .86, 0, 0] }]],
    sonnenblume: () => [['strahl', mach(42, i => ({ az: i * GOLD, y: -.01 - (i % 3) * .012, r0: .33, l: .5 + (i % 5) * .025, b: .19, spaet: (i % 4) * .1, zu: [10, -60, -30, .4], auf: [84 - (i % 3) * 8, 8, (i % 4) * 9 - 12, 0], mulde: .3, welle: .02 })), { c: ['#e08a0a', '#f7b50e', '#fcc928', '#f3c04a'], lage: [0, .4, .7, .5], ader: [.6, 7, 0, 0] }],
      [F.roehre(), mach(fein < .8 ? 260 : 420, (i, f) => { const r = .345 * Math.sqrt(f); return { az: i * GOLD, r0: r, y: .05 - .5 * r * r - .02 * (1 - f), l: mix(.05, .1, f), b: .03, auf: [mix(-4, 26, f), 0, 0, 0], zu: [-10, 0, 0, 0] }; }), { c: ['#3a2210', '#3a2210', '#b06a18'], faden: true, lage: [.35, .95, 0, 0], durch: .1 }],
      ['spitz', mach(18, i => ({ az: i * GOLD, y: -.06, r0: .2, l: .42, b: .18, auf: [98, 0, -20, 0], zu: [80, -90, 0, 0] })), GRUEN]],
    aster: () => [['strahl', mach(64, i => ({ az: i * GOLD, y: -(i % 3) * .014, r0: .15, l: .5 + (i % 5) * .02, b: .085, spaet: (i % 4) * .12, zu: [6, -30, 0, .5], auf: [74 + (i % 3) * 7, 6, (i % 4) * 8 - 6, 0], mulde: .25 })), { c: ['#8a6fd0', '#7a58c8', '#a48be2', '#b8a6ea'], lage: [0, .4, .7, .5], ader: [.4, 4, 0, 0] }],
      [F.roehre(), mach(120, (i, f) => { const r = .165 * Math.sqrt(f); return { az: i * GOLD, r0: r, y: .05 - 1.2 * r * r, l: mix(.05, .085, f), b: .024, auf: [mix(0, 24, f), 0, 0, 0] }; }), { c: ['#c98a10', '#c98a10', '#f8cf3a'], faden: true, lage: [.2, .8, 0, 0], durch: .3 }],
      ['zunge', mach(16, i => ({ az: i * GOLD, y: -.05, r0: .07, l: .24, b: .07, auf: [104, -10, 0, 0] })), GRUEN]],
    chrysantheme: ({ c = ['#8a3a10', '#c9641a', '#e8963a', '#f0b86a'], ball = 0 } = {}) => [['zunge', mach(150, (i, f) => ({
      az: i * GOLD, y: .2 * (1 - f), r0: .02 + .1 * f, l: mix(.16, ball ? .72 : .74, f ** .6), b: mix(.07, ball ? .2 : .12, f), spaet: 1 - f,
      zu: [mix(0, 30, f), -30, -20, .8], auf: ball ? [mix(10, 108, f), mix(-40, -120, f), mix(-20, 20, f), .2] : [mix(4, 94, f ** .8), mix(-30, -16, f), mix(-10, 30, f) + (i % 5) * 6, .1], mulde: ball ? .5 : .6 })), { c, lage: [0, .5, .8, .3], ader: [.4, 4, 0, 0], durch: .8 }],
      ['zunge', mach(12, i => ({ az: i * GOLD, y: -.05, r0: .05, l: .3, b: .1, auf: [110, -10, 0, 0] })), GRUEN]]
  };
  const bau = (gruppen, o = {}) => {
    const g = new T.Group(), offen = { value: 1 }, wachs = o.wachs || EINS; g.userData.offen = offen; g.userData.stoffe = [];
    for (const [umriss, bl, st] of gruppen) { if (umriss === 'kern') { g.add(kern(offen, ...bl)); continue; } const m = stoff(st, offen, wachs); g.userData.stoffe.push(m); g.add(gruppe(typeof umriss === 'string' ? netz(umriss, o.fein) : umriss, bl, m, o.schatten !== false)); }
    return g;
  };
  return { T, U, G, GOLD, mix, zufall, mach, netz, stoff, gruppe, bau, ARTEN, GRUEN, F, KOPF, kurve, art: (name, o) => bau(ARTEN[name](o), o) };
};
