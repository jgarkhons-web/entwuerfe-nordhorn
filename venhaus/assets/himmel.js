// Die Szene: eine Wiese hängt von der Decke. Alles ist eine Funktion von t (0..1); nur Wind, Hand und Schwung laufen mit der Uhr.
// Dieselben Stücke bilden nacheinander Wiese, Kranz, Tafel und Strauß. Maße in Metern, Decke bei y=4, darunter ist viel Platz.
window.Himmel = (canvas, { klein = false } = {}) => {
  const T = window.THREE, b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 30 }); if (!b) return null;
  const V = T.Vector3, Q = T.Quaternion, M4 = T.Matrix4, PI = Math.PI, G = 2.399963, OBEN = new V(0, 1, 0);
  let saat = 77; const zu = () => (saat = saat * 48271 % 2147483647) / 2147483647, zz = (a, c) => a + zu() * (c - a);
  const klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); }, von = (t, a, c) => klemm((t - a) / (c - a)), mix = (a, c, x) => a + (c - a) * x;
  const hoch = () => canvas.clientHeight > canvas.clientWidth, breit = klein && hoch() ? 2.1 : 4.4;
  b.r.toneMapping = T.NeutralToneMapping;
  b.studio([[[-6, 5, 5], [5, 5], 6, 0xfff0d8], [[6, 2, 3], [2, 6], 2.4, 0xffe0d6], [[0, -6, 2], [9, 7], 2.2, 0xf3e4cf]], 0x9a9088);
  const nebel = b.szene.fog = new T.Fog(0xffffff, 50, 90);

  // Oberflächen aus Rechenvorschriften: GLSL liefert Höhe (hoehe) und Farbton (ton) an der Weltstelle p bzw. uv
  const RA = `float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float ra(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);} float fb(vec2 p){return ra(p)*.5+ra(p*2.1+7.)*.27+ra(p*4.3+3.)*.15+ra(p*8.7)*.08;}\n`;
  const grund = (o, code, u = {}, staerke = .012) => { const m = new T.MeshPhysicalMaterial(o); m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vP; varying vec2 vT;\n' + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vT=uv; vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wp=instanceMatrix*wp;
      #endif
      vP=(modelMatrix*wp).xyz;`);
    s.fragmentShader = 'varying vec3 vP; varying vec2 vT; uniform vec4 uFenster; uniform float uZeit;\n' + RA + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 p=vP; float hoehe=0.,ton=1.; ${code} diffuseColor.rgb*=ton;`)
      .replace('#include <normal_fragment_maps>', `{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); float dx=dFdx(hoehe),dy=dFdy(hoehe); vec3 r1=cross(py,normal),r2=cross(normal,px); float de=dot(px,r1); normal=normalize(max(abs(de),1e-9)*normal-${staerke.toFixed(4)}*sign(de)*(dx*r1+dy*r2)); }`); };
    m.customProgramCacheKey = () => code; return m; };
  const U = { uZeit: { value: 0 }, uDecke: { value: 3.74 }, uWind: { value: .035 }, uLoch: { value: new T.Vector4(0, 0, 0, 1) }, uHand: { value: new T.Vector4(0, 0, 0, 0) }, uZug: { value: new T.Vector2() }, uSonne: { value: new V() }, uSonneF: { value: new T.Color(3, 2.7, 2.2) }, uFenster: { value: new T.Vector4(0, 1, 1, 0) } };
  const flaeche = (g, m, x = 0, y = 0, z = 0, wirft = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = wirft; o.receiveShadow = wirft || y === 0; b.szene.add(o); return o; };

  // Wand mit Putz und Fensterlicht, Decke, Holzleisten
  const wandM = grund({ roughness: .95 }, `hoehe=fb(p.xy*3.1)+.35*fb(p.xy*17.)+.3*ra(vec2(p.x*2.+p.y,p.y*13.)); ton=.93+.14*fb(p.xy*1.3);
    { vec2 q=p.xy-uFenster.xy; q.x+=q.y*.32; q/=uFenster.z; vec2 f=q*vec2(1.,.72); vec2 z=abs(fract(f*1.35+.5)-.5)*2.; float w=.07; float scheibe=smoothstep(1.,1.-w*2.6,max(z.x,z.y)+.02)*smoothstep(1.55,1.38,abs(f.x)*1.0+.0)*smoothstep(1.56,1.4,abs(f.y));
      float laub=smoothstep(.36,.66,fb(q*2.3+vec2(uZeit*.03,sin(uZeit*.2)*.12))); ton*=mix(1.,.8+.42*scheibe*mix(.55,1.,laub),uFenster.w); }`, U);
  const wand = flaeche(new T.PlaneGeometry(50, 40), wandM, 0, 0, -2.75, false), deckeM = grund({ roughness: .95 }, `hoehe=fb(p.xz*3.)+.3*fb(p.xz*15.); ton=.95+.1*fb(p.xz*1.7);`, U), decke = flaeche(new T.PlaneGeometry(50, 14).rotateX(PI / 2), deckeM, 0, 4, 4.2, false);
  const holz = grund({ color: 0x8a6748, roughness: .72 }, `float r=ra(vec2(p.x*1.1+p.z*9.,(p.y+p.z)*46.)),k=fb(vec2(p.x*.9,(p.y*1.3+p.z)*17.)); hoehe=r*.6+k; ton=.55+.75*k+.22*r;`, U);
  const LZ = [-2.15, -1.7, -1.25, -.8, .85, 1.3, 1.75], kante = (l, h, t) => { const s = new T.Shape(), r = .012, x = t / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return new T.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -l / 2).rotateY(PI / 2); };
  LZ.forEach((z, i) => { const o = flaeche(kante(14, .075, .045), holz, zz(-.3, .3), 3.74, z); o.rotation.z = zz(-.004, .004); });
  const garn = new T.MeshStandardMaterial({ color: 0xc9ae7c, roughness: 1 });
  { const g = new T.CylinderGeometry(.006, .006, .3, 5), n = LZ.length * 6, o = new T.InstancedMesh(g, garn, n), m = new M4(); for (let i = 0; i < n; i++) o.setMatrixAt(i, m.makeTranslation((i % 6 - 2.5) * 1.75, 3.88, LZ[i / 6 | 0])); b.szene.add(o); }

  // Stücke
  const stoff = BlumenStoff(T, U), A = Blumen(T, klein ? .5 : .85), H = Blumen(T, klein ? 1 : 1.5);
  const ART = { strohblume: [15, 1.2, 1], rose: [15, 1.2, 1], pfingstrose: [10, .82, 1], hortensie: [7, .74, 1], rittersporn: [8, .78, 0], hase: [8, .95, 0], weizen: [9, .9, 0], mohn: [7, .82, 1], eukalyptus: [12, .62, 0], silberblatt: [4, .62, 0], schleier: [8, .72, 0], gras: [5, .7, 0] };
  const namen = Object.keys(ART), summe = namen.reduce((s, a) => s + ART[a][0], 0), wahl = () => { let w = zu() * summe; for (const a of namen) if ((w -= ART[a][0]) < 0) return a; return 'rose'; };
  const N = klein ? 196 : 350, AKTIV = klein ? 104 : 156, stuecke = [];
  { let art, farbe, rest = 0; const je = N / LZ.length; for (let r = 0; r < LZ.length; r++) for (let i = 0; i < je; i++) {
    if (rest-- <= 0) { art = wahl(); farbe = zu(); rest = zz(0, 3) | 0; }
    const x = ((i + .5 + zz(-.35, .35)) / je * 2 - 1) * breit * (1 - .035 * r), z = LZ[r] + (zu() < .5 ? -1 : 1) * .035; let L = 1.0 + (1.75 - LZ[r]) * .16 + zz(0, .62) + .28 * Math.sin(x * .9 + .2) + (ART[art][2] ? 0 : .1);
    if (!klein && z > 1.2 && x > .1 && x < 1.32) L = Math.min(L, zz(.95, 1.12)); // freie Sicht für die Nahaufnahme
    stuecke.push({ art, farbe: Math.min(FARBEN[art].length - 1, farbe * FARBEN[art].length | 0), g: ART[art][1] * zz(.85, 1.15), kopf: ART[art][2], x, z, L, r: zu(), dreh: zu() * 6.28, ph: zu() * 6.28 }); } }
  // Die mittleren vorderen Stücke wandern, der Rest bleibt hängen
  stuecke.sort((a, c) => Math.hypot(a.x - .4, (a.z - 1.2) * .8) - Math.hypot(c.x - .4, (c.z - 1.2) * .8)); stuecke.forEach((s, i) => s.aktiv = i < AKTIV);
  const akt = stuecke.slice(0, AKTIV), mische = [...akt].sort((a, c) => a.r - c.r);
  const lageAus = (p, d, roll, L, g) => ({ p, q: new Q().setFromUnitVectors(OBEN, d.clone().normalize()).multiply(new Q().setFromAxisAngle(OBEN, roll)), L, g });
  const KR = new V(.95, -1.35, -2.42), RAD = klein ? .8 : .92, TISCH = -2.75, TZ = -.2;
  stuecke.forEach(s => { s.h = lageAus(new V(s.x, 3.74 - s.L, s.z), new V(zz(-.1, .1), -1, zz(-.02, .14)), s.dreh, s.L + .09, s.g); });
  const teile = f => { const k = mische.filter(s => s.kopf), g = mische.filter(s => !s.kopf); k.forEach((s, i) => f(s, (i + .5) / k.length, i, true)); g.forEach((s, i) => f(s, (i + .5) / g.length, i, false)); };
  // Kranz: Grün läuft mit dem Ring, Köpfe schauen heraus; unten links ist er voller
  teile((s, k, i, kopf) => { const a = k * 2 * PI + zz(-.05, .05), voll = .9 + .2 * Math.cos(a - 3.9), e = new V(Math.cos(a), Math.sin(a), 0), ta = new V(-e.y, e.x, 0), phi = kopf ? [1.55, .6, 2.5, 1.15][i % 4] + zz(-.25, .25) : [-.1, 3.2, .5, 2.6, 1.4][i % 5] + zz(-.3, .3), n = e.clone().multiplyScalar(Math.cos(phi)).addScaledVector(new V(0, 0, 1), Math.sin(phi));
    s.k = lageAus(KR.clone().addScaledVector(e, RAD).addScaledVector(n, kopf ? .1 : .06), kopf ? n.clone().addScaledVector(ta, .22) : ta.clone().addScaledVector(n, zz(.35, .95)), s.dreh, .16, s.g * (kopf ? s.art === 'hortensie' ? .5 : .66 : .84) * voll); });
  // Tafel: Girlande längs über den Tisch
  const LT = klein && hoch() ? 1.75 : 2.3, mitte = x => TZ + .07 * Math.sin(x * 2.1);
  teile((s, k, i, kopf) => { const x = (k * 2 - 1) * LT, se = i % 2 ? 1 : -1, y = TISCH + (kopf ? zz(.06, .13) : .045), z = mitte(x) + (kopf ? [0, .1, -.1, .15, -.16][i % 5] : se * .07);
    s.t = lageAus(new V(x, y, z), kopf ? new V(zz(-.35, .35), 1, (z - mitte(x)) * 5 + .25) : new V(zz(.3, 1) * (i % 4 < 2 ? 1 : -1), zz(.12, .5), se * zz(.3, .9)), s.dreh, .15, s.g * (kopf ? s.art === 'hortensie' ? .5 : .64 : .78)); });
  // Strauß im eigenen Raum: Stiele kreuzen sich in der Bindestelle (0,0,0)
  teile((s, k, i, kopf) => { const th = Math.acos(1 - (1 - Math.cos(kopf ? .92 : 1.06)) * (kopf ? k : .15 + .85 * k)), w = i * G + (kopf ? 0 : .8), d = new V(Math.sin(th) * Math.sin(w), Math.cos(th), Math.sin(th) * Math.cos(w)), R = (kopf ? .66 : .62) + zz(-.05, .05) - .1 * th * th, ab = new V().crossVectors(d, OBEN).multiplyScalar(.05), g = s.g * (kopf ? s.art === 'hortensie' ? .6 : .74 : .72), L = R + .42;
    s.s = lageAus(ab.addScaledVector(d, R), d, s.dreh, L, g);
    // Stiele unter der Bindung enger führen: Ende liegt bei halbem Winkel
    const t2 = th * .42, ende = new V(Math.sin(t2) * Math.sin(w), Math.cos(t2), Math.sin(t2) * Math.cos(w)).multiplyScalar(-zz(.38, .5)).sub(s.s.p).addScaledVector(d, L).applyQuaternion(s.s.q.clone().invert()).multiplyScalar(1 / g); s.s.b = [ende.x * g / L, ende.z * g / L]; });

  // Je Art ein Netz mit allen Stücken, wandernde zuerst
  const netze = [], c0 = new T.Color(), eintragen = (geo, liste) => { const n = liste.length, m = new T.InstancedMesh(geo, stoff.stoff, n); m.customDepthMaterial = stoff.tief; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    const at = (x, z) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * z), z); geo.setAttribute(x, a); return a; }, iS = at('iS', 4), iZ = at('iZ', 2), F = ['iA', 'iB', 'iC'].map(x => at(x, 3)); iS.setUsage(T.DynamicDrawUsage); iZ.setUsage(T.DynamicDrawUsage); m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    liste.forEach((s, i) => { s.i = i; iZ.setXY(i, 1, s.alt ?? zz(.1, .9)); const f = FARBEN[s.art][s.farbe], h = zz(.9, 1.12); F.forEach((a, k) => { c0.set(f[k]).multiplyScalar(h); a.setXYZ(i, c0.r, c0.g, c0.b); }); s.netz = m; s.iS = iS; s.iZ = iZ; });
    b.szene.add(m); const o = { m, iS, iZ, liste, aktiv: liste.filter(s => s.aktiv).length }; netze.push(o); return o; };
  namen.forEach(a => { const l = stuecke.filter(s => s.art === a); if (l.length) eintragen(A[a](), l); });
  // Drei Hauptdarsteller vorn für die Nahaufnahme, feiner gerechnet
  const HX = klein && hoch() ? .5 : 1.7, helden = [['strohblume', 1, 1.5, 0, 1.93, 0, [.05, -1, .75], .35], ['mohn', 0, 1.05, -.27, 1.72, -.1, [-.12, -1, .22], .2], ['hase', 0, 1, .27, 1.83, -.12, [.15, -1, .1], .2], ['rose', 1, 1.25, .13, 2.16, -.12, [.3, -1, .5], .5]].map(([art, farbe, g, x, y, z, d, alt]) => { const s = { art, farbe, g, ph: zu() * 6, L: 3.74 - y, r: 0, alt }; s.h = lageAus(new V(HX + x, y, 2.05 + z), new V(...d), 1, s.L + .08, g); eintragen(H[art](), [s]); return s; });
  const m = new M4(), sk = new V(), p = new V(), q = new Q(), q2 = new Q();
  const setze = (s, p, q, L, g, haengt) => { m.compose(p, q, sk.set(g, g, g)); s.netz.setMatrixAt(s.i, m); const kr = haengt * .16; s.iS.setXYZW(s.i, L / g, kr * Math.sin(s.ph) , kr * Math.cos(s.ph) - haengt * .0, s.ph); s.iZ.setX(s.i, haengt); };
  // hängende Stücke: Kopf schaut etwas nach vorn, der Stiel biegt sich zur Leiste zurück
  [...stuecke, ...helden].forEach(s => { setze(s, s.h.p, s.h.q, s.h.L, s.h.g, 1); const lok = new V(s.h.p.x, 3.8, (s.z ?? 1.75)).sub(s.h.p).applyQuaternion(s.h.q.clone().invert()).multiplyScalar(1 / s.h.g); s.bieg = [lok.x, lok.z, -lok.y]; s.iS.setXYZW(s.i, s.bieg[2], s.bieg[0] / s.bieg[2], s.bieg[1] / s.bieg[2], s.ph); });

  // Bänder: Streifen längs einer Kurve; Wachstum über den Zeichenbereich
  const satin = grund({ color: 0x7a1233, roughness: .38, sheen: .5, sheenRoughness: .35, sheenColor: new T.Color(0xc06a7c), side: T.DoubleSide }, `hoehe=ra(vec2(vT.x*14.,vT.y*2.)); ton=mix(.72,1.,smoothstep(0.,.07,min(vT.y,1.-vT.y)))*(.92+.12*ra(vec2(vT.x*40.,vT.y*30.)));`, U, .003);
  const band = (f, n, eltern = b.szene) => { const po = [], uv = [], ix = [], quer = 4, c = new V(), w = new V(); for (let i = 0; i <= n; i++) { const br = f(i / n, c, w); w.normalize(); for (let j = 0; j <= quer; j++) { const v = j / quer - .5; po.push(c.x + w.x * v * br, c.y + w.y * v * br, c.z + w.z * v * br); uv.push(i / n, j / quer); } } for (let i = 0; i < n; i++) for (let j = 0; j < quer; j++) { const a = i * (quer + 1) + j, e = a + quer + 1; ix.push(a, a + 1, e, a + 1, e + 1, e); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(po, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const o = new T.Mesh(g, satin); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; eltern.add(o);
    o.zeig = (a, e) => { const A = Math.round(klemm(a) * n) * quer * 6, E = Math.round(klemm(e) * n) * quer * 6; o.visible = E > A; g.setDrawRange(A, E - A); }; return o; };
  const wickel = (ort, tang, norm, um, rad, br, lang) => (u, c, w) => { const a = u * um * 2 * PI; const ce = ort(u), ta = tang(u), n1 = norm(u), n2 = new V().crossVectors(ta, n1), n = n1.multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a)), quer = new V().crossVectors(n, ta); c.copy(ce).addScaledVector(n, rad); w.copy(ta).multiplyScalar(um * 2 * PI * rad / lang).addScaledVector(quer, -1).normalize(); w.cross(n); w.cross(n).cross(n); return br; };
  // Schleife: zwei Schlaufen, zwei Enden, Knoten
  const schleife = (gr, eltern) => { const g = new T.Group(); eltern.add(g); g.scale.setScalar(gr); g.gr = gr;
    const weg = (pk, br, qr, n = 60) => { const k = new T.CatmullRomCurve3(pk.map(x => new V(...x)), false, 'centripetal'), w1 = new T.CatmullRomCurve3(qr.map(x => new V(...x))); return band((u, c, w) => { k.getPointAt(u, c); w1.getPoint(u, w); return br(u); }, n, g); };
    for (const s of [-1, 1]) { weg([[0, 0, .05], [s * .16, .07, .17], [s * .38, .15, .2], [s * .53, .17, .08], [s * .46, .13, -.05], [s * .2, .04, -.03], [0, 0, .02]], u => .07 + .16 * Math.sin(PI * u) ** .8, [[0, 1, 0], [-.12 * s, 1, .1], [-.3 * s, 1, .15], [-.1 * s, 1, -.2], [0, 1, 0]]);
      weg([[0, 0, .03], [s * .07, -.16, .1], [s * .15, -.42, .06], [s * .16, -.66, .12], [s * .27, -.98 - .12 * s, .05]], u => .06 + .11 * weich(u * 2.5), [[1, 0, 0], [1, s * .25, .3], [1, s * .3, -.35], [1, s * .3, .4], [1, s * .55, -.2]]); }
    const kn = band((u, c, w) => { const a = u * 2 * PI; c.set(Math.sin(a) * .058, 0, Math.cos(a) * .05 + .04); w.set(0, 1, 0); return .1 + .02 * Math.cos(a * 3); }, 24, g); kn.rotation.z = .06; return g; };
  const wachse = (g, x) => { g.visible = x > .01; g.scale.set(g.gr * mix(.25, 1, weich(x)), g.gr * mix(.1, 1, weich(x * 1.2 - .2)), g.gr * mix(.4, 1, x)); };
  // Kranz: Reif aus Zweigen, Band von der Decke, Wicklung, Schleife
  const kranz = new T.Group(); b.szene.add(kranz); const rinde = grund({ color: 0x6e4b35, roughness: .9 }, `hoehe=ra(vec2(vT.x*300.,vT.y*9.)); ton=.7+.5*ra(vec2(vT.x*120.,vT.y*7.));`, U);
  const reif = []; for (let k = 0; k < (klein ? 4 : 7); k++) { const pk = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 2 * PI + k, z = a * (3 + k % 3) + k * 2; pk.push(new V(KR.x + Math.cos(a) * (RAD + .06 * Math.cos(z)), KR.y + Math.sin(a) * (RAD + .06 * Math.cos(z)), KR.z + .05 * Math.sin(z))); } const g = new T.TubeGeometry(new T.CatmullRomCurve3(pk), 200, .011, 5), o = new T.Mesh(g, rinde); o.castShadow = o.receiveShadow = true; o.zeig = x => { o.visible = x > .005; g.setDrawRange(0, Math.round(200 * klemm(x)) * 30); }; kranz.add(o); reif.push(o); }
  const START = 2.18, ring = u => START - u * 2 * PI, ort = u => { const a = ring(u); return new V(KR.x + Math.cos(a) * RAD, KR.y + Math.sin(a) * RAD, KR.z + .03); }, kB = band(wickel(ort, u => { const a = ring(u); return new V(Math.sin(a), -Math.cos(a), 0); }, u => { const a = ring(u); return new V(Math.cos(a), Math.sin(a), 0); }, 7, .165, .1, 2 * PI * RAD), 640, kranz);
  const oben = KR.y + RAD, kH = band((u, c, w) => { c.set(KR.x - .02 + .012 * Math.sin(u * 9), mix(4, oben - .22, u), KR.z + .12 * weich(u * 8 - 6.6)); w.set(1, 0, .15 * Math.sin(u * 7)); return .1; }, 80, kranz), kS = schleife(.9, kranz); kS.position.set(KR.x + Math.cos(3.95) * RAD, KR.y + Math.sin(3.95) * RAD, KR.z + .27); kS.rotation.set(-.1, -.15, .1);

  // Tisch: Leinen mit Falten, Teller, Leuchter, Kerzen
  const tisch = new T.Group(); b.szene.add(tisch); const TL = LT + .55, TB = .74;
  { const nx = klein ? 120 : 260, nz = 40, po = [], uv = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const s = (j / nz * 2 - 1) * 2.3, x = (i / nx * 2 - 1) * TL, fall = Math.max(0, Math.abs(s) - TB), vz = Math.sign(s), k = weich(fall / .45), f = Math.sin(x * 9 + Math.sin(x * 2.7) * 1.6) * .045 + Math.sin(x * 17 + 1) * .016; const r = .05, bog = Math.min(1, fall / r); po.push(x, TISCH - (fall < r ? r * (1 - Math.cos(bog * PI / 2)) : fall - r * .43), TZ + vz * (Math.min(Math.abs(s), TB) + r * Math.sin(bog * PI / 2) + k * (f + .05))); uv.push(x, s); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, e = a + nx + 1; ix.push(a, e, a + 1, a + 1, e, e + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(po, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const o = new T.Mesh(g, grund({ color: 0xd8c4ac, roughness: .95, side: T.DoubleSide }, `float nah=1.-smoothstep(.05,.45,fwidth(vT.x)*260.); hoehe=nah*(.5*sin(vT.x*900.)*sin(vT.y*900.)+ra(vT*vec2(40.,420.))*.6+ra(vT*vec2(420.,40.))*.6)+2.*fb(vT*vec2(2.4,5.)); ton=.9+.16*fb(vT*vec2(60.,9.));`, U, .004)); o.receiveShadow = o.castShadow = true; tisch.add(o); }
  const messing = new T.MeshStandardMaterial({ color: 0xc39a58, metalness: 1, roughness: .3 }), wachs = new T.MeshPhysicalMaterial({ color: 0xf3e2cc, roughness: .5, emissive: 0xff9a50, emissiveIntensity: 0 }), ton = new T.MeshPhysicalMaterial({ color: 0x8f5a5c, roughness: .32, clearcoat: .5, clearcoatRoughness: .35 });
  const drehteil = (pr, mat, n = klein ? 28 : 48) => new T.Mesh(new T.LatheGeometry(pr.map(x => new T.Vector2(...x)), n), mat), rein = (o, x, y, z) => { o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; tisch.add(o); return o; };
  const fl = document.createElement('canvas'); fl.width = 64; fl.height = 128; { const c = fl.getContext('2d'); for (const [x, y, r, sy, f] of [[32, 74, 30, 1.7, 'rgba(255,140,50,'], [32, 80, 19, 2.3, 'rgba(255,214,130,'], [32, 88, 12, 2, 'rgba(255,250,225,']]) { c.save(); c.translate(x, y); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, f + '1)'); g.addColorStop(.45, f + '.55)'); g.addColorStop(1, f + '0)'); c.fillStyle = g; c.fillRect(-32, -r, 64, 2 * r); c.restore(); } }
  const flM = new T.SpriteMaterial({ map: new T.CanvasTexture(fl), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }), flammen = [], kerzen = [];
  for (let i = 0; i < 5; i++) { const x = (i - 2) / 2 * LT * .8, z = mitte(x) + (i % 2 ? .2 : -.2), h = [.42, .58, .5, .62, .4][i]; rein(drehteil([[0, 0], [.075, 0], [.08, .008], [.07, .016], [.02, .024], [.013, .05], [.02, .062], [.013, .075], [.013, .11], [.03, .125], [.031, .132], [.02, .134], [.02, .165], [.0, .165]], messing), x, TISCH, z); const k = rein(drehteil([[0, 0], [.0165, 0], [.0125, h], [.009, h + .008], [.004, h + .004], [0, h + .004]], wachs, 20), x, TISCH + .15, z); rein(new T.Mesh(new T.CylinderGeometry(.0016, .002, .022, 5), garn), x, TISCH + .165 + h, z); const f = new T.Sprite(flM); f.position.set(x, TISCH + .2 + h, z); tisch.add(f); flammen.push(f); kerzen.push(k); }
  const lichter = (klein ? [0] : [-1, 0, 1]).map(k => { const l = new T.PointLight(0xffbe86, 0, 6, 1.6); l.position.set(k * LT * .62, TISCH + .8, TZ + .12); b.szene.add(l); return l; }); // immer in der Szene: sonst übersetzt die Grafikkarte beim Einblenden alles neu
  for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * LT * .66, z = TZ + (i < 3 ? .5 : -.5); rein(drehteil([[0, .006], [.09, .006], [.1, .012], [.155, .026], [.16, .03], [.155, .031], [.1, .019], [.088, .014], [0, .013]], ton), x, TISCH, z); }
  const kante2 = u => mix(-LT, LT, u), tB = band(wickel(u => new V(kante2(u), TISCH + .1, mitte(kante2(u))), () => new V(1, 0, 0), () => new V(0, 0, 1), 9, .15, .07, 2 * LT), 540, tisch);

  // Strauß: Bindung, Schleife, Schnur zur Decke
  const strauss = new T.Group(); b.szene.add(strauss);
  const sB = band(wickel(u => new V(0, .07 - .15 * u, 0), () => new V(0, 1, 0), () => new V(0, 0, 1), 5, .125, .06, .15), 160, strauss), sS = schleife(.5, strauss); sS.position.set(.0, -.01, .13);
  const seil = flaeche(new T.CylinderGeometry(.006, .006, 1, 6).translate(0, .5, 0), garn);

  // Licht
  const sonne = new T.DirectionalLight(0xffffff, 3); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(klein ? 1024 : 2048); Object.assign(sonne.shadow.camera, { near: .5, far: 22 }); sonne.shadow.radius = 3; sonne.shadow.bias = -.0008; sonne.shadow.normalBias = .012; b.szene.add(sonne, sonne.target);

  // Fahrplan: je Halt Kamera quer/hoch [Ort, Blickziel, Oben, Sichtwinkel], Farben und Licht
  const Z = -1, F2 = klein && hoch() ? new V(.45, 2.35, 1.6) : new V(.8, 2.3, 2.3), HALT = [
    { t: 0, a: .04, q: [[0, 1.35, 7.6], [0, 2.02, 0], 30], h: [[.35, 1.2, 7.4], [.35, 1.78, 0], 33], wand: 0xe9d9bd, sonne: 0xfff4e4, s: 3.1, u: .74, bel: 1, l: [-3.2, 1.5, 5], f: [-.3, 1.0, 1.5, 1], nebel: [30, 60] },
    { t: .15, a: .035, q: [[0, -.95, .02], [0, 4, .02], 42], h: [[0, -1.35, .02], [0, 4, .02], 46], auf: 1, wand: 0xf0d3c8, sonne: 0xffeee6, s: 2.9, u: .95, bel: 1.03, l: [-3.6, -1.4, 3], f: [0, 1, 1.5, .4], nebel: [30, 60] },
    { t: .3, a: .035, q: [[HX - .5, 1.7, 3.3], [HX - .3, 1.86, 2.05], 35], h: [[HX - .09, 1.5, 3.8], [HX - .04, 1.52, 2.05], 40], wand: 0x4a1022, sonne: 0xffdcc4, s: 3.4, u: .42, bel: 1, l: [-3.4, 1.1, 2.6], f: [0, 1, 1.5, 0], nebel: [1.05, 2.7] },
    { t: .46, a: .035, q: [[.02, -1.42, 3.95], [.02, -1.45, -2.4], 29], h: [[.9, -1.65, 5.7], [.9, -2.16, -2.4], 31], wand: 0xb3c0b2, sonne: 0xfff6ea, s: 3.1, u: .7, bel: 1, l: [-3.4, 2.6, 4.4], f: [.9, -1.2, 1.35, 1], nebel: [30, 60] },
    { t: .62, a: .035, q: [[-1.5, -1.62, 3.55], [.15, -2.28, -.2], 33], h: [[1.5, -1.25, 3.7], [.15, -2.35, -.2], 40], wand: 0x4c1f2c, sonne: 0xe8b8b0, s: 1.1, u: .3, bel: 1.1, l: [-3, 3, 3], f: [0, -1, 1.5, .5], nebel: [30, 60], kerzen: 1 },
    { t: .79, a: .035, q: [[.1, -1.0, 4.4], [.1, -1.22, 0], 27], h: [[.95, -1.25, 5.2], [.95, -1.62, 0], 31], wand: 0xf4e4dc, sonne: 0xfff6ee, s: 2.9, u: .8, bel: 1.02, l: [-3.4, 2.4, 4.6], f: [1.1, -1, 1.2, .8], nebel: [30, 60] },
    { t: 1, a: .05, q: [[0, 1.35, 7.0], [0, 1.95, 0], 30], h: [[F2.x - .1, 1.2, 7.2], [F2.x - .1, 1.72, 0], 33], wand: 0xeddec4, sonne: 0xfff5e4, s: 3.1, u: .76, bel: 1.02, l: [-3.2, 1.5, 5], f: [-.3, 1.0, 1.5, 1], nebel: [30, 60] }];
  const hm = new M4(); for (const h of HALT) { for (const k of ['q', 'h']) { const [o, z, w] = h[k], P = new V(...o); hm.lookAt(P, new V(...z), h.auf ? new V(0, 0, Z) : OBEN); h[k] = { p: P, q: new Q().setFromRotationMatrix(hm), w }; } for (const k of ['wand', 'sonne']) h[k] = new T.Color(h[k]); h.l = new V(...h.l).normalize(); h.kerzen ??= 0; h.auf ??= 0; }
  const F = { p: new V(), q: new Q(), m: new M4() }, F1 = new V(.86, -1.42, .1), acht = new V(0, 0, 1), eins = new V(1, 1, 1), kq = new Q(), kp = new V(), gp = new V(), gq = new Q(), ck = new V(), rolle = new Q(), sonneV = new V(), dreh = new Q();
  const phase = (s, x) => weich(x * 1.55 - s.r * .55);
  // Zustand der wandernden Stücke an der Stelle t
  let letzt = -1; const wandern = t => { if (t === letzt) return; letzt = t;
    const A1 = von(t, .345, .452), A2 = von(t, .5, .603), A3 = von(t, .66, .772), fl = weich(von(t, .835, .945));
    F.p.lerpVectors(F1, F2, fl); F.p.z += Math.sin(fl * PI) * .7; F.q.setFromAxisAngle(acht, fl * PI).multiply(dreh.setFromAxisAngle(OBEN, mix(-.5, .25, von(t, .74, 1)))); F.m.compose(F.p, F.q, eins); strauss.position.copy(F.p); strauss.quaternion.copy(F.q); sS.rotation.z = fl * PI;
    for (const s of akt) { const a = phase(s, A1), c = phase(s, A2), d = phase(s, A3); let L, g, X, Y, x;
      if (d > 0) { X = s.t; Y = s.s; x = d; gp.copy(Y.p).applyMatrix4(F.m); gq.multiplyQuaternions(F.q, Y.q); } else if (c > 0) { X = s.k; Y = s.t; x = c; gp.copy(Y.p); gq.copy(Y.q); } else { X = s.h; Y = s.k; x = a; gp.copy(Y.p); gq.copy(Y.q); }
      const bo = Math.sin(x * PI); p.lerpVectors(X.p, gp, x); p.x += bo * .5 * Math.sin(s.ph + x * 3); p.y += bo * (d > 0 ? .35 : c > 0 ? .3 : -.1) * (.5 + s.r); p.z += bo * (.55 + .7 * s.r);
      q.slerpQuaternions(X.q, gq, x); if (bo > .001) q.multiply(q2.setFromAxisAngle(OBEN, bo * 2.4 * (s.r > .5 ? 1 : -1))); L = mix(X.L, Y.L, x); g = mix(X.g, Y.g, x); const hg = d > 0 || c > 0 ? 0 : 1 - klemm(a * 3);
      m.compose(p, q, sk.set(g, g, g)); s.netz.setMatrixAt(s.i, m); s.iS.setXYZW(s.i, mix(L / g, s.bieg[2], hg), s.bieg[0] / s.bieg[2] * hg + s.s.b[0] * d, s.bieg[1] / s.bieg[2] * hg + s.s.b[1] * d, s.ph); s.iZ.setX(s.i, hg); }
    for (const n of netze) { n.m.instanceMatrix.needsUpdate = n.iS.needsUpdate = n.iZ.needsUpdate = true; }
    // Bänder, Reif, Tisch
    const kw = von(t, .39, .47), ko = von(t, .497, .54); reif.forEach((o, i) => o.zeig(von(t, .37 + i * .004, .43) * (1 - von(t, .5, .55)))); kH.zeig(0, t < .5 ? von(t, .36, .41) : 1 - von(t, .5, .54)); kB.zeig(ko, kw); wachse(kS, von(t, .435, .468) * (1 - von(t, .495, .52)));
    const hebe = weich(von(t, .515, .59)) * (1 - weich(von(t, .665, .74))); tisch.visible = hebe > .002; tisch.position.y = (hebe - 1) * 1.9; tB.zeig(von(t, .655, .69), von(t, .575, .625));
    const an = von(t, .56, .61) * (1 - von(t, .65, .68)); tisch.an = an; wachs.emissiveIntensity = .22 * an;
    sB.zeig(0, von(t, .745, .785)); wachse(sS, von(t, .765, .81)); strauss.visible = t > .74;
    const sl = weich(von(t, .87, .95)); seil.visible = sl > .01; seil.position.copy(F.p); seil.scale.y = Math.max(.01, 3.74 - F.p.y); if (sl < 1) { seil.position.y = mix(3.74, F.p.y, sl); seil.scale.y = Math.max(.01, 3.74 - seil.position.y); }
    // außer Sicht hängende Stücke nicht rechnen
    const unten = t > .43 && t < .86; for (const n of netze) n.m.count = unten ? n.aktiv : n.liste.length, n.m.visible = n.m.count > 0; };

  const zug = new T.Vector2(), zugV = new T.Vector2(), hand = new V(), handZ = new V(), strahl = new V(); let handK = 0, handZiel = 0;
  b.schubs = (x, y) => { zugV.x += x; zugV.y += y; };
  b.greif = (x, y) => { if (x === null) { handZiel = 0; return; } strahl.set(x, -y, .5).unproject(b.kamera).sub(b.kamera.position).normalize(); const k = Math.abs(strahl.y) > .6 ? (2.4 - b.kamera.position.y) / strahl.y : (1 - b.kamera.position.z) / strahl.z; if (k > 0 && k < 12) { handZ.copy(b.kamera.position).addScaledVector(strahl, k); handZiel = 1; } };
  // t Scrollstelle, sek Uhr, dt Schritt, blick Maus -1..1, roll Drehung der Welt im Auftakt
  b.farbe = new T.Color(); b.stelle = (t, sek, dt = .016, blick = [0, 0], roll = 0) => {
    let i = 0; while (i < HALT.length - 2 && t > HALT[i + 1].t - HALT[i + 1].a) i++; const A = HALT[i], B = HALT[i + 1], x = von(t, A.t + A.a, B.t - B.a), e = x * x * x * (x * (6 * x - 15) + 10), k = hoch() ? 'h' : 'q', a = A[k], c = B[k];
    kp.lerpVectors(a.p, c.p, e); kq.slerpQuaternions(a.q, c.q, e); b.kamera.fov = mix(a.w, c.w, e) * (k === 'q' ? Math.max(1, 1.5 / b.kamera.aspect) : Math.max(1, .5 / b.kamera.aspect)); b.kamera.updateProjectionMatrix();
    kp.addScaledVector(ck.set(1, 0, 0).applyQuaternion(kq), blick[0] * (i === 1 && x < .5 || i === 2 ? .06 : .16) + .02 * Math.sin(sek * .31)); kp.addScaledVector(ck.set(0, 1, 0).applyQuaternion(kq), -blick[1] * .07 + .015 * Math.sin(sek * .43));
    b.kamera.position.copy(kp); b.kamera.quaternion.copy(kq).multiply(rolle.setFromAxisAngle(acht, roll)); b.kamera.updateMatrixWorld();
    b.farbe.lerpColors(A.wand, B.wand, e); wandM.color.copy(b.farbe); deckeM.color.copy(b.farbe).lerp(c0.set(0xffffff), .12); nebel.color.copy(b.farbe).multiplyScalar(.85); nebel.near = mix(A.nebel[0], B.nebel[0], e ** (B.nebel[0] < 9 ? .3 : 3)); nebel.far = mix(A.nebel[1], B.nebel[1], e ** (B.nebel[0] < 9 ? .3 : 3)); if (k === 'h' && nebel.near < 9) { nebel.near += .65; nebel.far += .65; } b.szene.background = nebel.color;
    b.r.toneMappingExposure = mix(A.bel, B.bel, e); b.szene.environmentIntensity = mix(A.u, B.u, e); sonne.intensity = mix(A.s, B.s, e); sonne.color.lerpColors(A.sonne, B.sonne, e); U.uFenster.value.set(...A.f.map((v, j) => mix(v, B.f[j], e)));
    const oben = weich(von(kp.y, -.9, .1)), hy = mix(-1.5, 2.1, oben); sonne.target.position.set(0, hy, -.4); sonneV.lerpVectors(A.l, B.l, e).normalize(); sonne.position.copy(sonne.target.position).addScaledVector(sonneV, 11); const sc = sonne.shadow.camera, sw = klein ? 2.9 : 4.6; if (sc.right !== sw) { sc.left = -sw; sc.right = sw; sc.top = 3; sc.bottom = -3; sc.updateProjectionMatrix(); }
    U.uSonne.value.copy(sonneV).transformDirection(b.kamera.matrixWorldInverse); U.uSonneF.value.copy(sonne.color).multiplyScalar(sonne.intensity);
    wandern(t); U.uZeit.value = sek;
    // Loch im Blütenhimmel für die Schrift
    const loch = weich(von(t, .075, .135)) * (1 - weich(von(t, .175, .22))); const nah = weich(von(t, .235, .285)) * (1 - weich(von(t, .33, .37)));
    if (nah > 0) U.uLoch.value.set(k === 'h' ? .5 : .75, 1.35, nah * .25, 1); else U.uLoch.value.set(0, .02, loch * (k === 'h' ? .6 : .5), k === 'h' ? 1.5 : .45);
    // Schwung und Hand
    dt = Math.min(dt, .05); zugV.x += (-zug.x * 26 - zugV.x * 2.2) * dt; zugV.y += (-zug.y * 26 - zugV.y * 2.2) * dt; zug.addScaledVector(zugV, dt); U.uZug.value.copy(zug); hand.lerp(handZ, 1 - Math.exp(-dt * 9)); handK += (handZiel - handK) * (1 - Math.exp(-dt * 5)); U.uHand.value.set(hand.x, hand.y, hand.z, handK * .42);
    if (!tisch.visible) lichter.forEach(l => l.intensity = 0); else { flammen.forEach((f, i) => { const w = 1 + .1 * Math.sin(sek * 9 + i * 2) + .06 * Math.sin(sek * 17 + i); f.scale.set(.075, .15 * w, 1).multiplyScalar(Math.max(.001, tisch.an)); }); lichter.forEach((l, i) => l.intensity = tisch.an * (klein ? 2.6 : 1.05) * (1 + .06 * Math.sin(sek * 11 + i * 3) + .04 * Math.sin(sek * 19 + i))); }
  };
  b.r.compile(b.szene, b.kamera); b.halte = HALT.map(h => h.t); return b;
};
