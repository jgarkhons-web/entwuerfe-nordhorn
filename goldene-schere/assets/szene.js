// Spiegelwelt: Lichtflächen mit Verlauf, dazwischen Dunkel. Erst dadurch bekommt Gold helle und dunkle Zonen
window.Spiegelwelt = r => {
  const T = THREE, s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(10, 64, 32), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 v;
    float fl(vec3 d,vec3 n,float w,float h,float k,float g){ n=normalize(n); float c=dot(d,n); if(c<.05) return 0.; vec3 r=normalize(cross(vec3(0.,1.,.001),n)),u=cross(n,r); vec2 p=vec2(dot(d,r),dot(d,u))/c; return (1.-smoothstep(w-k,w+k,abs(p.x)))*(1.-smoothstep(h-k,h+k,abs(p.y)))*mix(1.-g,1.,clamp(p.y/h*.5+.5,0.,1.)); }
    void main(){ vec3 d=normalize(v); vec3 c=mix(vec3(.010,.022,.016),vec3(.085,.105,.085),smoothstep(-.6,.9,d.y)); c=mix(c,vec3(.02,.075,.05),.6*smoothstep(.1,-.8,d.z));
      c+=vec3(1.,.93,.82)*7.*fl(d,vec3(-.55,.72,.55),.85,.42,.10,.75);
      c+=vec3(1.,.95,.86)*9.*fl(d,vec3(.94,.12,.30),.11,1.05,.05,.35);
      c+=vec3(1.,.97,.92)*9.*fl(d,vec3(-.96,.02,.16),.09,1.2,.05,.2);
      c+=vec3(1.,.92,.80)*2.1*fl(d,vec3(.12,.20,1.),1.35,.20,.10,.8);
      c+=vec3(1.,.90,.76)*1.1*fl(d,vec3(-.2,-.12,1.),.9,.07,.06,.0);
      c+=vec3(1.,.66,.36)*1.5*fl(d,vec3(.35,-.52,.78),.9,.09,.07,.0);
      c+=vec3(.86,1.,.94)*7.*fl(d,vec3(-.35,.5,-.8),1.2,.2,.08,.5);
      c+=vec3(1.,.97,.9)*10.*fl(d,vec3(.42,.78,.46),.05,.55,.03,.0);
      gl_FragColor=vec4(c,1.); }` })));
    const p = new T.PMREMGenerator(r); const t = p.fromScene(s, .012, .1, 30).texture; p.dispose(); return t;
};

// Das Besteck: stellt Schere, Kamm, Maschine, Messer, Pinsel, Haare, Wand und Licht als reine Funktion der Scrollstelle t.
// Einheit 20 mm, y oben, z zum Betrachter. Lagen sind Kurven [t, x, y, z, rx, ry, rz (Grad), Zusatz]; außerhalb ihrer Zeit sind Teile unsichtbar.
window.Besteck = async (canvas, { klein = false } = {}) => {
  const T = THREE, { PI, sin, cos, tan, min, max, abs, exp, sqrt, floor, hypot } = Math, G = PI / 180, I = MODELL.info, LK = I.LK;
  const klemm = (x, a = 0, e = 1) => max(a, min(e, x)), weich = (a, e, x) => { x = klemm((x - a) / (e - a)); return x * x * x * (x * (x * 6 - 15) + 10); }, misch = (a, b, f) => a + (b - a) * f;
  const b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const { szene, kamera, r } = b; r.toneMapping = T.ACESFilmicToneMapping;
  await document.fonts.load('500 40px CSC').catch(() => {});
  const m = await Modell(b, MODELL, { gravur: Gravur(I, klein) }); m.U.uLos.value = 1;

  szene.environment = Spiegelwelt(r);

  // ---- Licht
  const haupt = new T.DirectionalLight(0xfff0dc, 2.6), kante = new T.DirectionalLight(0xd6f2e6, 1.2), fuell = new T.HemisphereLight(0xf4efe0, 0x2b3a33, .5);
  haupt.castShadow = true; haupt.shadow.mapSize.setScalar(klein ? 1024 : 2048); haupt.shadow.bias = -.0005; haupt.shadow.normalBias = .02; haupt.shadow.radius = 4; szene.add(haupt, haupt.target, kante, kante.target, fuell);

  // ---- Wand: gekehlte Strahlen mit feinen Goldlinien und Bogenrand, Farbe wechselt mit dem Raum
  const W = { uWand: { value: new T.Color() }, uM: { value: new T.Vector4(0, 0, 4, 1) }, uZahl: { value: new T.Vector2(40, 1) }, uDunkel: { value: 0 }, uFeld: { value: new T.Vector3(1, 1, 0) }, uKornW: m.U.uKorn };
  const wandStoff = new T.MeshStandardMaterial({ roughness: .95, envMapIntensity: .12 });
  wandStoff.onBeforeCompile = s => { Object.assign(s.uniforms, W);
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vW; uniform vec3 uWand; uniform vec4 uM; uniform vec2 uZahl; uniform float uDunkel; uniform vec3 uFeld; uniform highp sampler3D uKornW;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `vec2 wd=vW.xy-uM.xy; float wr=length(wd), wa=atan(wd.x,wd.y)/6.2831853*uZahl.x, wi=fract(wa)-.5, aa=fwidth(wr)*1.2, rand=uM.z+uM.z*.075*(cos(wi*3.14159)-1.)*1.6;
        float strich=(.5-abs(wi))*6.2831853/uZahl.x*wr, linie=(1.-smoothstep(.009,.009+aa,strich))*step(wr,rand)*smoothstep(uM.z*.16,uM.z*.2,wr);
        linie=max(linie,1.-smoothstep(.016,.016+aa,abs(wr-rand))); linie=max(linie,(1.-smoothstep(.009,.009+aa,abs(wr-rand-.11)))); linie=max(linie,(1.-smoothstep(.009,.009+aa,abs(wr-uM.z*.18)))); vec2 bild=gl_FragCoord.xy/uFeld.xy; float ruhe=uFeld.z>.5?smoothstep(.36,.50,bild.y):smoothstep(.40,.60,bild.x); linie*=uZahl.y*ruhe; // hinter der Schrift bleibt die Wand glatt
        float putz=texture(uKornW,vW*.11).r-.5; diffuseColor.rgb=uWand*(1.+putz*.05)*mix(1.,1.-uDunkel,smoothstep(uM.z*.8,uM.z*3.2,wr)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.50,.185),linie);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.3,linie);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=linie;')
      .replace('#include <normal_fragment_maps>', `float kehl=ruhe*wi*2.*uM.w*(1.-smoothstep(rand-.02,rand+.02,wr))*smoothstep(uM.z*.18,uM.z*.2,wr); vec2 quer=vec2(wd.y,-wd.x)/max(wr,.001); normal=normalize(normal+(viewMatrix*vec4(quer*kehl,0.,0.)).xyz);`); };
  const wand = new T.Mesh(new T.PlaneGeometry(160, 110), wandStoff); wand.receiveShadow = true; szene.add(wand);

  // ---- Bewegliche Teile
  const teil = Object.fromEntries(m.liste.map(t => [t.name, Object.assign(t, { r: new T.Matrix4().compose(t.p, t.q, t.s) })])), M4 = () => new T.Matrix4(), E4 = new T.Euler(), Q4 = new T.Quaternion(), V4 = new T.Vector3(), EINS = new T.Vector3(1, 1, 1);
  const setz = (name, M) => { const t = teil[name]; t.m.visible = !!M; if (M) { t.m.setMatrixAt(t.i, h1.multiplyMatrices(M, t.r)); t.m.instanceMatrix.needsUpdate = true; } }, h1 = M4(), h2 = M4(), h3 = M4();
  const lage = ([x, y, z, rx, ry, rz], M = M4()) => M.compose(V4.set(x, y, z), Q4.setFromEuler(E4.set(rx * G, ry * G, rz * G, 'YXZ')), EINS);
  const kurven = L => { const F = L.map(p => ({ a: p[0][0], e: p[p.length - 1][0], f: Fahrt(p) })); return t => { for (const k of F) if (t >= k.a && t <= k.e) return k.f(t); return null; }; };

  // ---- Lagen der Werkzeuge
  const TN = 28, HX = -62; // Neigung der Schnittebene zum Betrachter
  const SCHERE = kurven([
    [[-1, 0, .6, 0, -6, -26, 90, 17], [0, 0, .6, 0, -6, -26, 90, 17], [.045, 0, .6, 0, -6, -24, 90, 17], [.1, 0, .6, 0, -4, -14, 90, 15], [.16, 0, .6, 0, -3, -8, 90, 8], [.178, 2.6, .9, 1.2, -30, -4, 128, 9], [.205, 10.5, 0, 0, HX, 0, 180, 10],
      [.216, 6.2, 0, 0, HX, 0, 180, 21], [.226, 5.1, 0, 0, HX, 0, 180, 21], [.236, 4.9, 0, 0, HX, 0, 180, 0], [.245, 5, 0, 0, HX, 0, 180, 20], [.254, 3.9, 0, 0, HX, 0, 180, 21], [.264, 3.7, 0, 0, HX, 0, 180, 0], [.273, 3.8, 0, 0, HX, 0, 180, 20], [.282, 2.8, 0, 0, HX, 0, 180, 21], [.292, 2.6, 0, 0, HX, 0, 180, 0], [.302, 3.1, 0, 0, HX, 0, 180, 9], [.334, 15, .4, 0, HX, 0, 180, 13]],
    [[.584, 0, 13, 0, 0, 26, -90, 9], [.624, 0, -4.1, 0, -4, 18, -90, 9], [.654, 0, -4.1, 0, -4, 16, -90, 8], [.674, 0, -4.1, 0, -3, 10, -90, .2], [.7, 0, -4.1, 0, -3, 6, -90, .2], [.746, 0, 14, 0, 0, 0, -90, 5]],
    [[.876, 0, -17, 0, 0, 0, 90, 3], [.93, 0, 0, 0, -5, -10, 90, 14], [1, 0, 0, 0, -5, -4, 90, 14], [2, 0, 0, 0, -5, -4, 90, 14]]]);
  const ueber = l => misch(I.ueber[0], I.ueber[1], klemm(l / LK));
  const KAMM = kurven([[[.342, 12, 5.4, .55, 58, 0, -6], [.376, .4, 4.5, .55, 62, 0, -2], [.392, .4, 4.1, .55, 62, 0, -2], [.452, .4, -2.9, .55, 60, 0, -2], [.464, .4, -3.6, .7, 56, 0, -3], [.49, 2, -11, 1.5, 30, 0, -12]],
    [[.878, -4, -16, .1, 0, 0, -58], [.936, -4.45, 1.5, .1, 0, 0, -58], [1, -4.45, 1.5, .1, 0, 0, -58], [2, -4.45, 1.5, .1, 0, 0, -58]]]);
  const MESSER = kurven([[[.678, 14, -2, 0, 0, -20, -10, 60], [.714, 5.2, -1.2, 0, 0, -4, -20, 150], [.744, 4.9, -1.2, 0, 0, 0, -20, 196], [.804, 4.9, -1.2, 0, 0, 4, -20, 196], [.85, 17, -2.6, 0, 0, 14, -30, 150]],
    [[.878, 4, -16, .1, 0, 0, 70, 12], [.936, 3, -2.8, .1, 0, 0, 74, 20], [1, 3, -2.8, .1, 0, 0, 74, 20], [2, 3, -2.8, .1, 0, 0, 74, 20]]]);

  // ================= Haare 1: eine Strähne, die wirklich an der Schneide getrennt wird
  const z1 = Zufall(11), proben = Array.from({ length: 1201 }, (_, i) => { const t = .206 + .1 * i / 1200, s = SCHERE(t); return [t, s[0], tan(s[6] * G)]; });
  const N1 = klein ? 1200 : 4200, A1 = new Float32Array(N1 * 8), B1 = new Float32Array(N1 * 6);
  for (let i = 0; i < N1; i++) {
    const u = z1(), x = -1.75 + 5.1 * u, z = (z1() - .5) * 1.15 * (1 - .35 * (2 * u - 1) ** 2), sa = z1(), l = 9.9 + .9 * z1() + .15 * sin(u * 9), st = z1(); let tc = 9;
    for (const [t, sx, ta] of proben) { const lx = sx - x; if (lx > .45 && lx < LK - .03 && lx * ta <= ueber(lx)) { tc = t; break; } }
    for (const j of [0, 1]) { A1.set([x, z, sa, l], (2 * i + j) * 4); B1.set([tc, j, st], (2 * i + j) * 3); }
  }
  const H1 = { uT: { value: 0 }, uUhr: { value: 0 }, uS: { value: new T.Vector4(20, 0, 0, 0) }, uAb: { value: 0 } };
  const haar1 = Faden(N1 * 2, { seg: klein ? 10 : 14, attribute: { aO: [A1, 4], aC: [B1, 3] }, uniforms: H1, rau: .34, glsl: `uniform float uT,uUhr,uAb; uniform vec4 uS;
    const float OBEN=6.8, CT=${cos(TN * G).toFixed(4)}, TT=${tan(TN * G).toFixed(4)};
    float zuf(float a){ return fract(sin(a*91.7+aO.z*337.1)*4375.5); }
    vec3 ort(float s){ float tau=max(0.,uT-aC.x), lx=uS.x-aO.x, yc=uS.y-aO.y*TT*0., unten=OBEN-aO.w, y=aC.y<.5?mix(OBEN,yc,s):mix(yc,unten,s), k=(OBEN-y)/aO.w;
      float w=aO.z*6.283; vec3 p=vec3(aO.x+.045*sin(y*1.7+w)+.022*sin(y*4.1+w*3.)+(.035*sin(uUhr*.9+aO.x*.7+w*.2))*k*k, y, aO.y+.05*cos(y*1.4+w*2.)+.03*sin(uUhr*.7+w)*k*k);
      if(aC.y>.5) p.x=mix(p.x,aO.x*.93+.05,smoothstep(.75,1.,k)*.8);
      if(tau<=0.){ float e=lx*uS.z-mix(${I.ueber[0].toFixed(3)},${I.ueber[1].toFixed(3)},clamp(lx/${LK.toFixed(2)},0.,1.)); if(lx>.2&&lx<${LK.toFixed(2)}) { float g=max(0.,e)*CT; p.z+=(clamp(p.z,-g,g)-p.z)*exp(-sq((y-yc)/.55)); } }
      else if(aC.y<.5) p.z-=p.z*exp(-tau*150.)*cos(tau*520.)*exp(-sq((y-yc)/.55));
      else { float q=tau*52., f=aC.z; vec3 mi=vec3(aO.x,(yc+unten)*.5,aO.y); vec3 l=p-mi; float wi=(zuf(1.)-.5)*1.5*q, wj=(zuf(2.)-.5)*2.2*q, c1=cos(wi), s1=sin(wi), c2=cos(wj), s2=sin(wj);
        l=vec3(l.x*c1-l.y*s1,l.x*s1+l.y*c1,l.z); l=vec3(l.x,l.y*c2-l.z*s2,l.y*s2+l.z*c2); l.x+=.25*q*sin(s*3.1416)*(zuf(5.)-.5);
        p=mi+l+vec3((zuf(3.)-.5)*1.1*q,-(3.1+1.5*f)*q*q-.12*q,(zuf(4.)-.35)*1.5*q); }
      p.y+=uAb; return p; }
    float breite(float s){ float k=aC.y<.5?0.:s; return ${klein ? '.0125' : '.0080'}*(.65+.7*aO.z)*(1.-.85*k*k*k); }
    vec3 farbe(float s){ float t=fract(aO.z*7.31), tief=smoothstep(-.6,.5,aO.y); return mix(mix(vec3(.034,.014,.0065),vec3(.095,.039,.016),t),vec3(.19,.088,.038),.7*step(.9,fract(aO.z*3.77)))*mix(.45,1.15,tief)*(.88+.24*sin(aO.x*3.7+aO.y*5.)*.5+.12*s); }` });
  szene.add(haar1);

  // ================= Haare 2: langes Haar, der Kamm legt es glatt
  const z2 = Zufall(23), N2 = klein ? 1500 : 5200, A2 = new Float32Array(N2 * 4);
  for (let i = 0; i < N2; i++) { const u = z2(); A2.set([-2.5 + 5.8 * u, (z2() - .5) * .95, z2(), 9.3 + .55 * z2() - .7 * (2 * u - 1) ** 2], i * 4); }
  const H2 = { uUhr: H1.uUhr, uK: { value: new T.Vector3(9, 0, 0) }, uAb: { value: 0 } };
  const haar2 = Faden(N2, { seg: klein ? 22 : 30, attribute: { aO: [A2, 4] }, uniforms: H2, rau: .3, glsl: `uniform float uUhr,uAb; uniform vec3 uK; const float OBEN=6.4;
    vec3 ort(float s){ float y=OBEN-aO.w*s, d=y-uK.x, w=aO.z*6.283, wild=(1.-smoothstep(-.10,.55,d))*smoothstep(.0,.25,s), nah=exp(-d*d*9.)*uK.z, glatt=smoothstep(0.,.3,d)*uK.z;
      float g=uK.y+${I.ZT.toFixed(4)}*floor((aO.x-uK.y)/${I.ZT.toFixed(4)}+.5)+(fract(aO.z*13.7)-.5)*.045, x=mix(aO.x,g,max(nah,glatt*.62*exp(-max(0.,d)*.10)));
      vec3 p=vec3(x,y,aO.y*(1.-.45*nah-.35*glatt));
      float lo=floor(aO.x*3.1+sin(aO.y*5.)*.6), lw=fract(sin(lo*12.9898)*43758.5)*6.283+.45*w*.3, mi=(lo+.5)/3.1; // Haare einer Locke schwingen gemeinsam
      p.x+=wild*(mix(0.,mi-aO.x,.35+.35*s)+(.15+.10*s)*sin(y*2.0+lw)+.035*sin(y*4.3+w)+.08*sin(y*.9+aO.x)); p.z+=wild*((.20+.10*s)*cos(y*2.0+lw)+.03*sin(y*5.1+w*3.));
      p.x+=glatt*.018*sin(y*1.3+w); p.z+=.16*nah+.10*exp(-sq(d+.5)*3.)*uK.z; float e=smoothstep(.86,1.,s); p.z+=e*e*.35; p.x+=e*e*.16*(fract(aO.z*5.1)-.5);
      p.x+=.05*s*s*sin(uUhr*.8+aO.x*.8); p.z+=.05*s*s*sin(uUhr*.6+aO.x*.5+1.); p.y+=uAb; return p; }
    float breite(float s){ return ${klein ? '.0118' : '.0077'}*(.65+.7*aO.z)*(1.-.85*pow(s,5.)); }
    vec3 farbe(float s){ float t=fract(aO.z*7.31); return mix(mix(vec3(.040,.0155,.0065),vec3(.125,.048,.018),t),vec3(.23,.105,.044),.7*step(.9,fract(aO.z*3.77)))*(.9+.25*s)*mix(.5,1.15,smoothstep(-.5,.4,aO.y)); }` });
  szene.add(haar2);

  // ================= Nacken: kurzes Haar in zwei Bahnen, davor Fallendes
  const R1 = 4.7, R2 = 15, BAHN = [[.512, .548, -1.02], [.553, .589, 1.04]], HB = 1.05, vorn = (j, t) => misch(-7.2, 7.4, (t - BAHN[j][0]) / (BAHN[j][1] - BAHN[j][0])), tiefe = (u, v) => -u * u / (2 * R1) - v * v / (2 * R2);
  const nacken = new T.Group(); szene.add(nacken);
  { const g = new T.PlaneGeometry(13, 26, 60, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, tiefe(p.getX(i), p.getY(i))); g.computeVertexNormals(); const h = new T.Mesh(g, new T.MeshStandardMaterial({ color: new T.Color(.17, .078, .042), roughness: .62 })); h.receiveShadow = true; nacken.add(h); }
  const z3 = Zufall(31), N3 = klein ? 12000 : 29000, A3 = new Float32Array(N3 * 4), S3 = [];
  for (let i = 0; i < N3; i++) { const u = -6.45 + 11.05 * z3(), v = -5.6 + 11.2 * z3(); A3.set([u, v, z3(), .84 + .26 * z3()], i * 4); for (const j of [0, 1]) if (abs(u - BAHN[j][2]) < HB && S3.length < (klein ? 260 : 800) && z3() < .4) S3.push([u, v, z3(), BAHN[j][0] + (v + 7.2) / 14.6 * (BAHN[j][1] - BAHN[j][0])]); }
  const H3 = { uT: H1.uT, uUhr: H1.uUhr, uV: { value: new T.Vector2(-9, -9) } };
  const feldGlsl = `const float R1=${R1.toFixed(2)},R2=${R2.toFixed(2)}; vec3 flaeche(vec2 a){ return vec3(a,-a.x*a.x/(2.*R1)-a.y*a.y/(2.*R2)); } vec3 lot(vec2 a){ return normalize(vec3(a.x/R1,a.y/R2,1.)); }
    float bahn(float u,float v,float m,float f){ return (1.-smoothstep(${(HB - .03).toFixed(2)},${(HB + .02).toFixed(2)},abs(u-m)))*smoothstep(-.02,.05,f-v); }`;
  const haar3 = Faden(N3, { seg: 5, attribute: { aO: [A3, 4] }, uniforms: H3, rau: .42, glsl: `uniform float uUhr; uniform vec2 uV; ${feldGlsl}
    float kurz(){ return max(bahn(aO.x,aO.y,${BAHN[0][2].toFixed(2)},uV.x),bahn(aO.x,aO.y,${BAHN[1][2].toFixed(2)},uV.y)); }
    vec3 ort(float s){ float k=kurz(), L=mix(aO.w,.235+.02*aO.z,k), w=aO.z*6.283; vec3 n=lot(aO.xy), d=normalize(n*mix(.50,.85,k)+vec3(.20*sin(w)+.16*sin(aO.x*2.1+aO.y*1.3),-.80+.18*cos(w*3.),0.)); return flaeche(aO.xy)+d*L*s+(vec3(0.,-.32,0.)-n*.17)*L*s*s*mix(1.,.3,k); }
    float breite(float s){ return ${klein ? '.0140' : '.0112'}*(.75+.5*aO.z)*(1.-.8*s*s); }
    vec3 farbe(float s){ float t=fract(aO.z*7.31), k=kurz(); return mix(mix(vec3(.040,.018,.009),vec3(.125,.054,.023),t),vec3(.21,.10,.044),.6*step(.92,fract(aO.z*3.77)))*mix(mix(.45,1.15,s),mix(.7,1.2,s),k); }` });
  nacken.add(haar3);
  const N4 = S3.length, haar4 = Faden(N4, { seg: 4, attribute: { aO: [new Float32Array(S3.flat()), 4] }, uniforms: H3, rau: .42, glsl: `uniform float uT; ${feldGlsl} float zuf(float a){ return fract(sin(a*91.7+aO.z*337.1)*4375.5); }
    vec3 ort(float s){ float q=max(0.,uT-aO.w)*95., an=step(aO.w,uT); vec3 n=lot(aO.xy), l=vec3(.18*(zuf(1.)-.5),(s-.5)*.62,.12*sin(s*3.)); float a=(zuf(2.)-.5)*5.*q+zuf(6.)*3., c=cos(a), e=sin(a); l=vec3(l.x*c-l.y*e,l.x*e+l.y*c,l.z); float f=(zuf(3.)-.5)*4.*q; l=vec3(l.x*cos(f)-l.z*sin(f),l.y,l.x*sin(f)+l.z*cos(f));
      return flaeche(aO.xy)+n*.55+l*an+vec3((zuf(4.)-.5)*2.4*q,(1.6+1.6*zuf(7.))*q-3.4*q*q,(.8+1.6*zuf(5.))*q)-vec3(0.,0.,(1.-an)*40.); }
    float breite(float s){ return .0165*(1.-.6*s)*step(aO.w,uT); } vec3 farbe(float s){ return mix(vec3(.05,.02,.01),vec3(.20,.09,.035),aO.z); }` });
  nacken.add(haar4);

  // ================= Haarprobe: einzelne Haare fallen auf die Schneide des Messers und teilen sich
  const z5 = Zufall(5), N5 = 9, A5 = new Float32Array(N5 * 8), B5 = new Float32Array(N5 * 4); for (let i = 0; i < N5; i++) { const x = (i / (N5 - 1) - .5) * 4.2 + (z5() - .5) * .25, sa = z5(), tc = .765 + .024 * ((i * 5) % N5) / N5; for (const j of [0, 1]) { A5.set([x, sa, tc, j], (2 * i + j) * 4); B5.set([z5(), z5()], (2 * i + j) * 2); } }
  const H5 = { uT: H1.uT, uEcke: { value: new T.Vector3() } };
  const haar5 = Faden(N5 * 2, { seg: 22, seiten: 6, attribute: { aO: [A5, 4], aC: [B5, 2] }, uniforms: H5, rau: .3, glsl: `uniform float uT; uniform vec3 uEcke;
    vec3 ort(float s){ float vor=max(0.,aO.z-uT), q=max(0.,uT-aO.z)*70., h=(aO.w<.5?s:-s), w=aO.y*6.283; vec3 ri=normalize(vec3(.62*sin(w),.0,1.));
      vec3 p=ri*h*1.25+vec3(.10*sin(h*3.+w),-.22*h*h+.05*sin(h*4.+w*2.),0.); float a=min(1.35,q*1.5)*(aO.w<.5?1.:-1.); p=vec3(p.x,p.y*cos(a)-p.z*sin(a)*1.,p.y*sin(a)*.2+p.z*cos(a));
      return uEcke+vec3(aO.x,.02,0.)+p+vec3((aC.x-.5)*.8*q,vor*150.-2.6*q*q-.3*q,(aO.w<.5?1.:-1.)*.42*q+.25*sin(vor*90.+w)); }
    float breite(float s){ return .0155*(1.-.55*s); } vec3 farbe(float s){ return mix(vec3(.06,.022,.010),vec3(.24,.10,.035),aO.y); }` });
  szene.add(haar5);

  // ================= Rasierpinsel: Borsten mit dunklem Band und hellen Spitzen
  const z6 = Zufall(41), N6 = klein ? 1500 : 3600, A6 = new Float32Array(N6 * 4); for (let i = 0; i < N6; i++) { const q = .53 * sqrt((i + .5) / N6), w = i * 2.39996; A6.set([q * cos(w), q * sin(w), z6(), z6()], i * 4); }
  const H6 = { uDruck: { value: 0 }, uBieg: { value: new T.Vector3() } };
  const borsten = Faden(N6, { seg: 9, attribute: { aO: [A6, 4] }, uniforms: H6, rau: .5, glsl: `uniform float uDruck; uniform vec3 uBieg;
    vec3 ort(float s){ float q=dot(aO.xy,aO.xy)/.281, L=2.62-.46*q-.10*aO.z*aO.z; vec3 a=vec3(aO.x,0.,aO.y), d=normalize(vec3(aO.x*.62,1.,aO.y*.62)); vec3 p=a+d*L*s+a*.34*sin(min(s,1.)*2.6)*q; p.xz+=(aO.zw-.5)*.10*s*s;
      p.xz+=a.xz*uDruck*1.35*s*s; p+=uBieg*s*s*(.75+.5*aO.w); p.y-=(dot(uBieg,uBieg)*.16+uDruck*.34)*s*s*L*.5; return p; }
    float breite(float s){ return ${klein ? '.0165' : '.0115'}*(1.-.72*s*s); }
    vec3 farbe(float s){ float v=s+.05*(aO.z-.5); vec3 c=mix(vec3(.62,.50,.34),vec3(.035,.022,.014),smoothstep(.30,.42,v)); c=mix(c,vec3(.88,.80,.66),smoothstep(.62,.74,v)); return c*mix(.32,1.,smoothstep(0.,.5,s+dot(aO.xy,aO.xy)*1.6))*(.8+.35*aO.w); }` });
  borsten.matrixAutoUpdate = false; szene.add(borsten);

  // ================= Schaumspur auf der Wand, in einem Zug als S gezogen
  const spur = new T.CatmullRomCurve3([[-1.7, -2.35], [.4, -2.75], [2.7, -2.6], [3.9, -1.5], [3.0, -.35], [.9, .05], [-.6, .85], [-.35, 2.1], [1.6, 2.65], [4.1, 2.3]].map(p => new T.Vector3(...p, 0)), false, 'centripetal');
  const H7 = { uWeg: { value: new T.Vector2(0, 0) }, uKornW: m.U.uKorn };
  const schaum = (() => {
    const N = klein ? 260 : 520, Q = klein ? 26 : 44, p = [], u = [], ix = [], z = Zufall(77), gitter = Array.from({ length: 4096 }, z), rau = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, w = v => v * v * (3 - 2 * v), h = (a, b) => gitter[((a * 57 + b * 131) % 4096 + 4096) % 4096]; return misch(misch(h(i, j), h(i + 1, j), w(f)), misch(h(i, j + 1), h(i + 1, j + 1), w(f)), w(g)) - .5; };
    const O = spur.getSpacedPoints(N), lang = spur.getLength(), spitzen = Array.from({ length: 26 }, () => [z() * lang, (z() * 2 - 1) * .8, .20 + .16 * z(), .14 + .26 * z() ** 2, (z() - .5) * .34]);
    for (let i = 0; i <= N; i++) { const a = O[max(0, i - 1)], c = O[min(N, i + 1)], l = a.distanceTo(c), nx = -(c.y - a.y) / l, ny = (c.x - a.x) / l, s = i / N * lang;
      for (let j = 0; j <= Q; j++) { const v = j / Q * 2 - 1, br = .74 + .10 * rau(s * 1.1, 3) + .26 * rau(s * 2.4, 9 + sign(v) * 6) + .06 * rau(s * 6, 29 + sign(v) * 6), d = max(0, 1 - v * v);
        const rund = sqrt(max(0, 1 - v * v)), h = rund * (.34 + .46 * rau(s * 1.5, v * 1.3 + 20) + .30 * rau(s * 3.2, v * 2.4 + 60) + .07 * rau(s * 7, v * 5 + 90)); let tx = 0, tz = 0; // aufgezogene Spitzen, leicht gekippt
        for (const [ps, pv, r, hh, kipp] of spitzen) { const e = hypot(s - ps, (v - pv) * .74) / r; if (e < 1) { const w = (1 - e) ** 2 * (1 + 2 * e) * (1 - .35 * e); tz += hh * w; tx += kipp * w * w; } }
        p.push(O[i].x + nx * v * br + tx, O[i].y + ny * v * br + abs(tx) * .6, max(0, h + tz * min(1, d * 2)) - .03 * (1 - d)); u.push(i / N); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < Q; j++) { const a = i * (Q + 1) + j; ix.push(a, a + Q + 1, a + 1, a + 1, a + Q + 1, a + Q + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(u, 1)); g.setIndex(ix); g.computeVertexNormals();
    const st = new T.MeshPhysicalMaterial({ color: new T.Color(.60, .565, .50), roughness: .55, sheen: .6, sheenRoughness: .5, sheenColor: new T.Color(.5, .45, .36), side: T.DoubleSide, emissive: new T.Color(.085, .08, .07) }); // Licht dringt in Schaum ein
    const vor = s => { Object.assign(s.uniforms, H7); s.vertexShader = 'attribute float aU; varying float vU; varying vec3 vS; uniform vec2 uWeg;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vU=aU; vS=position; vec3 transformed=position; transformed.z=mix(-.06,transformed.z,smoothstep(uWeg.y,uWeg.y-.03,aU)*smoothstep(uWeg.x,uWeg.x+.05,aU));'); };
    st.onBeforeCompile = s => { vor(s); s.fragmentShader = `varying float vU; varying vec3 vS; uniform vec2 uWeg; uniform highp sampler3D uKornW;
      vec3 blasen(vec2 p){ vec2 g=floor(p); vec3 o=vec3(0.); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=g+vec2(float(i),float(j)), z=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5); float r=.16+.40*z.x*z.y; vec2 d=p-c-.5-(z-.5)*.7; float e=length(d)/r; if(e<1.15){ o.xy+=d/r*(1.-smoothstep(.85,1.1,e)); o.z=max(o.z,smoothstep(.7,1.,e)*(1.-smoothstep(1.,1.15,e))); } } return o; } // Kuppeln xy, Rand z
` + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(vU>uWeg.y||vU<uWeg.x) discard;')
      .replace('#include <normal_fragment_maps>', 'vec3 sq=vS*1.35; float se=.012, sh=texture(uKornW,sq).r; vec2 sg=vec2(texture(uKornW,sq+vec3(se,0.,0.)).r,texture(uKornW,sq+vec3(0.,se,0.)).r)-sh; vec2 bp=vS.xy+vS.z*.6; vec3 b1=blasen(bp*8.), b2=blasen(bp*17.+3.), b3=blasen(bp*33.+7.); normal=normalize(normal-vec3(sg,0.)*.12+(viewMatrix*vec4(b1.xy*.34+b2.xy*.42+b3.xy*.34,0.,0.)).xyz); diffuseColor.rgb*=(1.-.16*b1.z)*(1.-.17*b2.z)*(1.-.15*b3.z);'); };
    const n = new T.Mesh(g, st); n.castShadow = n.receiveShadow = true; n.frustumCulled = false; n.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); n.customDepthMaterial.onBeforeCompile = s => { vor(s); s.fragmentShader = 'varying float vU; uniform vec2 uWeg;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(vU>uWeg.y||vU<uWeg.x) discard;'); };
    szene.add(n); return n; })();
  function sign(v) { return v < 0 ? -1 : 1; }

  // ================= Tuch der Eröffnung: wird von der Schere aufgeschnitten
  const H8 = { uFront: { value: -99 }, uWeg8: { value: 0 }, uSt: { value: 0 }, uUhr: H1.uUhr, uKornW: m.U.uKorn };
  const tuch = (() => {
    const g = new T.PlaneGeometry(2, 2, klein ? 110 : 200, klein ? 80 : 140), st = new T.MeshStandardMaterial({ color: new T.Color(.68, .54, .33), roughness: .82, side: T.DoubleSide });
    st.onBeforeCompile = s => { Object.assign(s.uniforms, H8);
      s.vertexShader = `uniform float uFront,uWeg8,uSt,uUhr; varying vec2 vT; varying float vO8, vS8;
        vec3 falte(vec2 p,float seite){ float o=max(0.,uFront-p.x), q=p.y, auf=.020*o+.055*o*o/(1.+.16*o); auf=min(auf,2.6)*smoothstep(0.,.35,o)+uWeg8*(9.5+1.2*sin(p.x*.8)); float nah=exp(-abs(q)*.55);
          float z=.10*sin(p.x*.9+q*.35)*sin(q*.7+1.)+ (1.-exp(-o*.55))*nah*(1.15+.35*sin(p.x*1.7+seite))*(1.+uWeg8)+.10*sin(p.x*3.1+q*.6)*min(1.,o*.4); return vec3(p.x+uWeg8*seite*.8*sin(q*.4),q+seite*auf,z); }\n` + s.vertexShader
        .replace('#include <beginnormal_vertex>', `vec2 tp=position.xy; float seite=uv.y<.5?-1.:1.; vec3 f0=falte(tp,seite), f1=falte(tp+vec2(.05,0.),seite), f2=falte(tp+vec2(0.,.05),seite); vec3 objectNormal=normalize(cross(f1-f0,f2-f0)); vT=tp; vO8=max(0.,uFront-tp.x); vS8=seite;`)
        .replace('#include <begin_vertex>', 'vec3 transformed=f0;');
      s.fragmentShader = 'varying vec2 vT; varying float vO8, vS8; uniform highp sampler3D uKornW;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(abs(vS8)<.999&&vO8>.02) discard; // Dreiecke zwischen den Hälften').replace('#include <color_fragment>', `float web=sin(vT.x*95.)*sin(vT.y*95.); diffuseColor.rgb*=1.+web*.03+(texture(uKornW,vec3(vT*.3,0.)).r-.5)*.05; float saum=(1.-smoothstep(.05,.062,abs(vT.y)))*step(.001,vO8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.50,.185),saum);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.22,saum);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=saum;'); };
    const n = new T.Mesh(g, st); n.receiveShadow = true; n.frustumCulled = false; n.matrixAutoUpdate = false; n.visible = false; szene.add(n); return n; })();

  // ================= Kamerafahrten: t, Ziel x y z, Abstand, Drehung, Höhe, Neigung, Versatz des Bildes x y
  const FAHRT = {
    quer: Fahrt([[-1, 0, -.6, 0, 26, 7, 3, 0, .225, 0], [0, 0, -.6, 0, 26, 7, 3, 0, .225, 0], [.045, 0, -.4, 0, 24, 5, 3, 0, .22, 0], [.088, -.9, 4.6, .1, 3.5, 26, 40, 9, .02, 0], [.122, -.45, 2.7, .15, 2.5, 34, 44, 12, 0, 0], [.154, 0, .62, .4, 2.35, 22, 20, 0, 0, 0], [.168, 0, .6, .4, 2.9, 8, 10, 0, .02, 0],
      [.21, 1.3, -.5, 0, 17.5, -16, 25, 0, .2, 0], [.32, 1.1, -.5, 0, 16, -6, 21, 0, .2, 0], [.378, .4, 0, 0, 16.4, 16, 9, 0, .21, 0], [.465, .4, -.5, 0, 14.4, -9, 13, 0, .21, 0], [.51, -1.1, .2, -.4, 14.6, 2, 10, 0, .33, 0], [.546, -1.1, .2, -.4, 14.4, 2, 10, 0, .33, 0], [.59, .7, .5, -.4, 12.6, 13, 13, 0, .23, 0],
      [.638, 0, 0, 0, 9.6, -16, 9, 0, .23, 0], [.7, 0, 0, 0, 7.6, 8, 4, 0, .23, 0], [.735, 2.3, -.1, 0, 12.5, -20, 10, 0, .16, 0], [.8, 1.9, .3, 0, 9.4, -30, 19, 0, .17, 0], [.836, 1.8, 0, -.8, 18, 20, 4, 0, .2, 0], [.89, 1.8, .3, -.8, 16.6, -8, 7, 0, .2, 0], [.945, 0, -.4, 0, 34, -7, 3, 0, .185, 0], [1, 0, -.4, 0, 32.5, 4, 2, 0, .185, 0], [2, 0, -.4, 0, 32.5, 4, 2, 0, .185, 0]]),
    hoch: Fahrt([[-1, 0, -.8, 0, 36, 7, 3, 0, 0, -.18], [0, 0, -.8, 0, 36, 7, 3, 0, 0, -.18], [.045, 0, -.6, 0, 34, 5, 3, 0, 0, -.18], [.088, -.9, 4.6, .1, 4.4, 26, 40, 9, 0, 0], [.122, -.45, 2.7, .15, 3.2, 34, 44, 12, 0, 0], [.154, 0, .62, .4, 3.3, 22, 20, 0, 0, 0], [.168, 0, .6, .4, 4, 8, 10, 0, 0, 0],
      [.21, 1.2, -.3, 0, 23, -24, 26, 0, 0, -.18], [.32, 1.2, -.3, 0, 21, -12, 22, 0, 0, -.16], [.378, .4, .2, 0, 20, 16, 9, 0, 0, -.16], [.465, .4, -.4, 0, 18.5, -9, 13, 0, 0, -.16], [.512, .1, .2, -.4, 19, 32, 8, 0, 0, -.17], [.59, .1, .4, -.4, 17.5, 20, 13, 0, 0, -.17],
      [.638, 0, 0, 0, 15.5, -16, 9, 0, 0, -.2], [.7, 0, 0, 0, 13.6, 8, 4, 0, 0, -.2], [.735, 2.4, -.1, 0, 22, -24, 12, 0, 0, -.17], [.8, 2.2, .2, 0, 19, -36, 20, 0, 0, -.17], [.836, 1.5, 0, -.8, 31, 20, 4, 0, 0, -.17], [.89, 1.5, .2, -.8, 29, -8, 7, 0, 0, -.17], [.945, 0, .2, 0, 45, -7, 3, 0, 0, -.15], [1, 0, .2, 0, 45.5, 4, 2, 0, 0, -.165], [2, 0, .2, 0, 45.5, 4, 2, 0, 0, -.165]]) };
  // Wand: z, Mitte x y, Halbmesser, Kehlung, Strahlenzahl
  const WAND = Fahrt([[-1, -1.75, 0, .6, 4.5, .20, 44], [.05, -1.75, 0, .6, 4.5, .20, 44], [.16, -1.75, 0, .6, 4.5, .20, 44], [.21, -6, 1.5, -1, 6.2, .16, 44], [.32, -6, 1.5, -1, 6.2, .16, 44], [.37, -3, .4, 0, 4.4, .15, 44], [.46, -3, .4, 0, 4.4, .15, 44], [.51, -8, 1, 1, 7.5, .16, 44], [.6, -8, 1, 1, 7.5, .16, 44], [.635, -1.7, 0, 0, 2.7, .2, 44], [.7, -1.7, 0, 0, 2.7, .2, 44], [.735, -3.4, 2, 0, 4.4, .15, 44], [.8, -3.4, 2, 0, 4.4, .15, 44], [.83, -1.6, 1.3, 0, 4.4, .16, 44], [.895, -1.6, 1.3, 0, 4.4, .16, 44], [.945, -1.7, 0, -4.5, 10.2, .2, 44], [2, -1.7, 0, -4.5, 10.2, .2, 44]]);
  b.creme = t => weich(.336, .366, t) * (1 - weich(.474, .502, t)) + weich(.700, .728, t) * (1 - weich(.802, .828, t));
  const GRUEN = new T.Color(.0020, .0190, .0115), CREME = new T.Color(.72, .58, .36);

  // ---- Eröffnung: Uhr tau in Sekunden. Fünf Schnitte, dann fliegt die Schere an ihren Platz
  const TAKT = .27, SCHNITTE = 5, kreuz = a => { const k = tan(max(a, .02) * G); return klemm(ueber(2) / k, .3, LK); };
  const auftaktLage = (tau, breite) => { const D = breite / SCHNITTE, j = min(SCHNITTE - 1, floor(tau / TAKT)), f = klemm(tau / TAKT - j), an = -breite / 2 - LK + .2; const vor = weich(0, .55, f), p = an + D * (j + vor), a = f < .5 ? 17 * weich(0, .5, f) : 17 * (1 - weich(.5, 1, f)); return { p, a, front: f < .55 ? an + D * j + LK : max(an + D * j + LK, p + kreuz(a)) }; };

  let vw = canvas.clientWidth || 1, vh = canvas.clientHeight || 1; b.beiGroesse = (w, h) => { vw = w; vh = h; b.beiRahmen?.(); };
  const mS = M4(), mH = M4(), mP = M4(), mM = M4(), mK = M4(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), farbe = new T.Color();
  const dreh = (M, a) => h2.copy(M).multiply(h3.makeRotationZ(a * G));
  const zeigeSchere = (M, a) => {
    if (!M) return ['KlingeA', 'KlingeB', 'Schraube', 'Mutter', 'Daempfer', 'Puffer'].forEach(n => setz(n, null));
    dreh(M, -a); setz('KlingeB', h2); setz('Mutter', h2); dreh(M, a); setz('KlingeA', h2); setz('Schraube', h2); setz('Daempfer', h2);
    const luft = .0475 + abs(I.DX) * sin(2 * a * G), k = klemm((luft + .03) / .17, .3, 1), br = 1 + (1 - k) * .28; setz('Puffer', h2.multiply(h3.makeTranslation(I.DX, -.03, 0)).multiply(h3.makeScale(br, k, br)).multiply(h3.makeTranslation(-I.DX, .03, 0)));
  };
  const zeigePinsel = M => { setz('Pinselgriff', M); borsten.visible = !!M; if (M) { borsten.matrix.copy(M); borsten.matrixWorldNeedsUpdate = true; } };
  const zeigeMaschine = (M, zittern = 0) => { setz('Maschine', M); setz('Aufsatz', M); setz('Scherblatt', M && h2.copy(M).multiply(h3.makeTranslation(0, 0, zittern))); };

  // Am Handy kommen die Werkzeuge zum Schluss von oben, sonst fahren sie durch die Schrift; e ist die Ruhehöhe
  const vonOben = (L, e, hoch, t) => { if (L && hoch && t > .87) { L = L.slice(); L[1] = 2 * e - L[1]; } return L; };

  // t Scrollstelle, uhr Sekunden, blick [-1..1] Maus, tau Eröffnung in Sekunden (9 = vorbei), schnapp 0..1 Antippen
  b.stelle = (t, uhr = 0, blick = [0, 0], tau = 9, schnapp = 0) => {
    const hoch = vw / vh < 1.05, zeit = klemm(t, 0, 1), c = (hoch ? FAHRT.hoch : FAHRT.quer)(zeit).slice(), frei = 1 - weich(.05, .09, zeit) * (1 - weich(.17, .2, zeit)) * .7;
    c[3] *= hoch ? max(1, .47 / (vw / vh)) : max(1, 1.5 / (vw / vh)); c[4] += blick[0] * 3 * frei; c[5] += blick[1] * 2 * frei; stelleKamera(kamera, c, vw, vh); kamera.near = max(.2, c[3] - 16); kamera.far = c[3] + 60; kamera.updateMatrixWorld();
    H1.uT.value = zeit; H1.uUhr.value = uhr; W.uFeld.value.set(r.domElement.width, r.domElement.height, hoch ? 1 : 0);

    // Wand und Licht
    const w = WAND(zeit), hell = b.creme(zeit); wand.position.set(c[0], 0, w[0]); W.uM.value.set(w[1], w[2], w[3], w[4]); W.uZahl.value.set(w[5], 1); W.uWand.value.copy(GRUEN).lerp(CREME, hell); W.uDunkel.value = misch(.30, .10, hell);
    const weit = klemm(c[3] * .40, 2.4, 13); haupt.target.position.set(c[0], c[1], c[2]); haupt.position.set(c[0] - 6.5, c[1] + 9, c[2] + 11); const sc = haupt.shadow.camera; sc.left = sc.bottom = -weit; sc.right = sc.top = weit; sc.near = 1; sc.far = 44; sc.updateProjectionMatrix();
    kante.position.set(c[0] + 7, c[1] + 3, c[2] - 5); kante.target.position.set(c[0], c[1], c[2]); haupt.intensity = misch(2.9, 2.5, hell); kante.intensity = 1.4; fuell.intensity = misch(.55, .9, hell); szene.environmentIntensity = misch(1, 1.12, hell);
    szene.environmentRotation.set(0, (sin(uhr * .22) * 5 + blick[0] * 14 + zeit * 26) * G, 0); r.toneMappingExposure = 1.02;

    // Schere
    let s = vonOben(SCHERE(zeit), 0, hoch, zeit); tuch.visible = tau < 2.7 && zeit < .02;
    if (s) {
      const ruhe = zeit < .05 || zeit > .94 ? 1 : 0, atem = ruhe * 2.6 * sin(uhr * .9), a = max(.0, (s[6] + atem) * (1 - schnapp * (zeit < .2 || zeit > .6 ? 1 : 0)) + (zeit > .6 && zeit < .72 ? .15 : 0)); lage(s, mS); if (ruhe) mS.multiply(h1.makeRotationX(sin(uhr * .5) * 3 * G));
      if (tuch.visible) {
        const H = (c[3] - 1.9) * tan(13 * G), B = H * vw / vh, bw = 2.5 * B, bh = 3.2 * H, winkel = (hoch ? 16 : 11) * G, l = auftaktLage(min(tau, SCHNITTE * TAKT - .001), 2 * B * 1.12);
        mK.copy(kamera.matrixWorld).multiply(h1.makeTranslation(-c[7] * 2 * B, c[8] * 2 * H, -(c[3] - 1.9))).multiply(h1.makeRotationZ(winkel));
        tuch.matrix.copy(mK); tuch.matrixWorldNeedsUpdate = true; const pos = tuch.geometry; if (pos.userData.b !== bw || pos.userData.h !== bh) { const p = pos.attributes.position, uv = pos.attributes.uv; for (let i = 0; i < p.count; i++) p.setXY(i, (uv.getX(i) - .5) * bw, (uv.getY(i) - .5) * bh); p.needsUpdate = true; pos.userData.b = bw; pos.userData.h = bh; }
        H8.uFront.value = tau >= SCHNITTE * TAKT ? 99 : l.front; const weg = weich(1.0, 2.5, tau); H8.uWeg8.value = weg * 1.3;
        mH.copy(mK).multiply(h1.makeTranslation(l.p, 0, 0)).multiply(h1.makeRotationX(-32 * G)); const f = weich(SCHNITTE * TAKT - .12, 2.35, tau);
        mH.decompose(v1, q1, v3); mS.decompose(v2, q2, v3); v1.lerp(v2, f); v1.z += sin(f * PI) * 1.2; q1.slerp(q2, f); mS.compose(v1, q1, EINS); zeigeSchere(mS, misch(l.a, a, f));
      } else zeigeSchere(mS, a);
      H1.uS.value.set(s[0], s[1], tan(s[6] * G), 0);
    } else { zeigeSchere(null); H1.uS.value.set(zeit < .3 ? 30 : 30, 0, 0, 0); }

    // Strähne
    haar1.visible = zeit > .156 && zeit < .358; H1.uAb.value = 9.5 * (1 - weich(.156, .19, zeit)) + 9.5 * weich(.322, .358, zeit);
    // Kamm
    const k = vonOben(KAMM(zeit), 1.5, hoch, zeit); setz('Kamm', k && lage(k, mM)); haar2.visible = zeit > .3 && zeit < .52; H2.uAb.value = 11 * (1 - weich(.3, .336, zeit)) + 11 * weich(.48, .52, zeit);
    if (k && zeit < .6) H2.uK.value.set(k[1] - .26 - H2.uAb.value, k[0], weich(.366, .38, zeit) * (1 - .15 * weich(.46, .49, zeit))); else H2.uK.value.set(zeit < .4 ? 20 : -20, 0, zeit < .4 ? 0 : 1);

    // Nacken und Maschine
    nacken.visible = zeit > .452 && zeit < .644; const nx = 15 * (1 - weich(.452, .498, zeit)) + 17 * weich(.594, .644, zeit); nacken.position.set(nx, 0, -.6); H3.uV.value.set(vorn(0, zeit), vorn(1, zeit));
    const j = zeit < .5505 ? 0 : 1, v = vorn(j, zeit);
    if (nacken.visible && v > -9 && v < 13) {
      const u = BAHN[j][2], steil = 17 + 3 * sin(v * .5); v1.set(u / R1, v / R2, 1).normalize(); // Lot des Nackens
      v2.set(0, 1, 0).addScaledVector(v1, -v1.y).normalize(); const cs = cos(steil * G), sn = sin(steil * G); // Fahrtrichtung
      const ax = v3.copy(v2).multiplyScalar(cs).addScaledVector(v1, -sn).clone(), ay = v1.clone().multiplyScalar(cs).addScaledVector(v2, sn), az = new T.Vector3().crossVectors(ax, ay);
      mM.makeBasis(ax, ay, az).setPosition(nx + u, v + .15, tiefe(u, v) - .6); mM.multiply(h1.makeTranslation(-3.95, .80, 0)); zeigeMaschine(mM, sin(uhr * 95) * .05);
    } else if (zeit > .885) { const f = weich(.885, .94, zeit); zeigeMaschine(lage(hoch ? [6.6, misch(26, 5, f), .3, 0, 0, 172] : [6.8, misch(-16, -.8, f), .3, 0, 0, 106], mM).multiply(h1.makeRotationX(-90 * G)), 0); } else zeigeMaschine(null);

    // Messer und Haarprobe
    const me = vonOben(MESSER(zeit), -2.8, hoch, zeit); if (me) { lage(me, mM); setz('Schalen', mM); setz('Messer', dreh(mM, me[6])); H5.uEcke.value.set(3.3, -.785, 0).applyMatrix4(h2); } else { setz('Schalen', null); setz('Messer', null); }
    haar5.visible = zeit > .735 && zeit < .815;

    // Pinsel und Schaum
    const pin = zeit > .784 && zeit < .908, zug = weich(.814, .87, zeit) * .985; schaum.visible = zeit > .812 && zeit < .945; schaum.position.set(0, 0, w[0] + .01); H7.uWeg.value.set(weich(.904, .938, zeit) * 1.1 - .06, zug);
    if (pin) {
      const p = spur.getPointAt(klemm(zug, .001, .999)), ta = spur.getTangentAt(klemm(zug, .001, .999)), ab = 1 - weich(.784, .816, zeit), weg = weich(.886, .908, zeit), auf = max(ab, weg), lauf = weich(.814, .822, zeit) * (1 - weich(.862, .874, zeit));
      v1.set(.56 - ta.x * .22, .16 - ta.y * .22 + .05 * sin(uhr * .8), .80).normalize(); q1.setFromUnitVectors(v2.set(0, -1, 0), v1); // Griff zeigt schräg zum Betrachter
      const druck = 1 - weich(0, .12, auf), tief = 2.62 - .62 * druck; mP.compose(v2.set(p.x, p.y, w[0] + .12).addScaledVector(v1, tief).add(v3.set(auf * 9, auf * 3.5, auf * 5)), q1, EINS); zeigePinsel(mP);
      H6.uDruck.value = .8 * druck; v3.copy(ta).multiplyScalar(-1.15 * lauf * druck).applyQuaternion(q2.copy(q1).invert()); H6.uBieg.value.copy(v3);
    } else if (zeit > .9) { const f = weich(.908, .952, zeit); lage(hoch ? [-4.4, misch(24, 3.9, f), .2, 0, 0, -50] : [-8.4, misch(18, 2.1, f), .2, 0, 0, 62], mP); zeigePinsel(mP); H6.uDruck.value = .04; H6.uBieg.value.set(0, 0, 0); } else zeigePinsel(null);
  };
  // Einmal alles zeichnen, damit beim Scrollen kein Programm mehr übersetzt werden muss
  b.stelle(0); szene.traverse(o => { o.visible = true; }); r.render(szene, kamera); b.stelle(0); return b;
};
