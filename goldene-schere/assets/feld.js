// Haarfeld zum Millimeter-Regler: Kopfhaut mit Haarwirbel, daran eine goldene Messlehre, deren Ring auf der Haarlänge steht. 20 mm = 1 Einheit.
window.Haarfeld = (canvas, { klein = false, ruhig = false } = {}) => {
  const T = THREE, { PI, sin, cos, asin, sqrt, max, min, exp } = Math, b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 24 }); if (!b) return null;
  const { szene, kamera, r } = b; r.toneMapping = T.ACESFilmicToneMapping; szene.environment = Spiegelwelt(r);
  const P = 2.05, R = 4.2, RAND = sqrt(R * R - P * P) - R, FUSS = -2.05; // Halbmesser des Haarfelds, der Kopfkugel, Höhe des Randes, Standfläche

  // ---- Stoffe und Licht
  const gold = new T.MeshPhysicalMaterial({ color: new T.Color(.86, .50, .185), metalness: 1, roughness: .2 }), email = new T.MeshPhysicalMaterial({ color: new T.Color(.004, .06, .038), roughness: .3, clearcoat: 1, clearcoatRoughness: .06 }), haut = new T.MeshStandardMaterial({ roughness: .6 });
  const licht = new T.DirectionalLight(0xfff0dc, 2.7); licht.position.set(-4.5, 8, 5.5); licht.castShadow = true; licht.shadow.mapSize.setScalar(klein ? 1024 : 2048); Object.assign(licht.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); licht.shadow.bias = -.0005; licht.shadow.normalBias = .02; licht.shadow.radius = 4; szene.add(licht, new T.HemisphereLight(0xfff6e4, 0x8a7a58, .8));
  const netz = (g, m, eltern = szene) => { const n = new T.Mesh(g, m); n.castShadow = n.receiveShadow = true; eltern.add(n); return n; };

  // ---- Sockel: Profil mit gerundeten Kanten, einmal um die Achse gedreht
  const dreh = (ecken, m, eltern) => { const p = []; ecken.forEach(([x, y, k = 0], i) => { const v = ecken[i - 1], n = ecken[i + 1]; if (!k || !v || !n) return p.push(new T.Vector2(x, y)); const zu = q => { const l = Math.hypot(q[0] - x, q[1] - y); return [x + (q[0] - x) * k / l, y + (q[1] - y) * k / l]; }, a = zu(v), e = zu(n); for (let j = 0; j <= 6; j++) { const f = j / 6, g = 1 - f; p.push(new T.Vector2(g * g * a[0] + 2 * g * f * x + f * f * e[0], g * g * a[1] + 2 * g * f * y + f * f * e[1])); } }); return netz(new T.LatheGeometry(p.reverse(), klein ? 96 : 180), m, eltern); };
  dreh([[P - .06, RAND - .05], [P - .03, RAND + .07, .03], [P + .16, RAND + .07, .05], [P + .24, RAND - .02, .04], [P + .24, RAND - .16, .04], [P + .14, RAND - .22, .03], [P + .14, RAND - .3]], gold);
  dreh([[P + .13, RAND - .24], [P + .13, FUSS + .5]], email);
  dreh([[P + .1, FUSS + .56], [P + .22, FUSS + .54, .03], [P + .3, FUSS + .44, .05], [P + .3, FUSS + .36, .03], [P + .24, FUSS + .32]], gold);
  dreh([[P + .22, FUSS + .34], [P + .52, FUSS + .3, .05], [P + .52, FUSS + .1, .03], [P + .5, FUSS + .08]], email); dreh([[P + .48, FUSS + .11], [P + .64, FUSS + .11, .05], [P + .64, FUSS, .02], [P, FUSS]], gold);
  { const n = 60, g = new T.CapsuleGeometry(.035, FUSS * -1 + RAND - .86, 6, 12), m = new T.InstancedMesh(g, gold, n), q = new T.Matrix4(); for (let i = 0; i < n; i++) { const w = 2 * PI * i / n; m.setMatrixAt(i, q.makeTranslation(sin(w) * (P + .135), (RAND - .24 + FUSS + .54) / 2, cos(w) * (P + .135))); } m.castShadow = m.receiveShadow = true; szene.add(m); }
  { const s = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({ opacity: .3 })); s.rotation.x = -PI / 2; s.position.y = FUSS; s.receiveShadow = true; szene.add(s);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), v = x.createRadialGradient(64, 64, 38, 64, 64, 64); v.addColorStop(0, 'rgba(40,24,6,.62)'); v.addColorStop(.35, 'rgba(40,24,6,.24)'); v.addColorStop(1, 'rgba(40,24,6,0)'); x.fillStyle = v; x.fillRect(0, 0, 128, 128);
    const k = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); k.rotation.x = -PI / 2; k.position.y = FUSS + .002; szene.add(k); }

  // ---- Kopfhaut
  const kuppe = new T.SphereGeometry(R, klein ? 64 : 110, 28, 0, 2 * PI, 0, asin(P / R)); kuppe.translate(0, -R, 0); netz(kuppe, haut).castShadow = false;

  // ---- Messlehre: zwei Säulen, Ring mit Hülsen, Skala mit Zeiger
  const saeule = (w, h = 1.72) => { const g = new T.Group(); g.position.set(sin(w) * (P + .42), RAND - .1, cos(w) * (P + .42)); szene.add(g); dreh([[0, h + .1], [.05, h + .09, .02], [.085, h + .02, .03], [.05, h - .06, .02], [.036, h - .1], [.036, .1], [.07, .06, .02], [.09, -.02, .03], [.05, -.1, .02], [0, -.12]].reverse(), gold, g); const a = netz(new T.CapsuleGeometry(.045, .3, 6, 14), gold, g); a.rotation.x = PI / 2; a.position.z = -.16; g.rotation.y = w; return g; };
  const WS = .62, orte = [WS, WS + 2.2, WS - 2.0]; orte.forEach(w => saeule(w));
  const ring = new T.Group(); szene.add(ring); { const t = netz(new T.TorusGeometry(P + .42, .028, 14, klein ? 120 : 220), gold, ring); t.rotation.x = PI / 2; for (const w of orte) dreh([[.04, -.1], [.085, -.1, .02], [.1, 0, .06], [.085, .1, .02], [.04, .1]], gold, ring).position.set(sin(w) * (P + .42), 0, cos(w) * (P + .42)); }
  const tafel = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d'), Y = v => 1024 * (1 - (v / 20 + .13) / 1.51); x.fillStyle = '#052a1d'; x.fillRect(0, 0, 256, 1024); x.fillStyle = '#ffe2a6'; x.font = '500 104px CSC, serif'; x.textAlign = 'right'; x.textBaseline = 'middle';
    for (let v = 0; v <= 25; v++) { const g = v % 5 ? 34 : 70; x.fillRect(12, Y(v) - (v % 5 ? 3 : 5), g, v % 5 ? 6 : 10); if (v % 5 === 0) x.fillText(v, 238, Y(v) + (v ? 4 : -2)); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; })();
  { const g = new T.Group(); g.position.set(sin(WS) * (P + .42), RAND + .62, cos(WS) * (P + .42)); g.rotation.y = .28; szene.add(g); const rahmen = new T.Shape(), a = .235, h = .80, k = .05; rahmen.moveTo(-a + k, -h); rahmen.lineTo(a - k, -h); rahmen.lineTo(a, -h + k); rahmen.lineTo(a, h - k); rahmen.lineTo(a - k, h); rahmen.lineTo(-a + k, h); rahmen.lineTo(-a, h - k); rahmen.lineTo(-a, -h + k);
    netz(new T.ExtrudeGeometry(rahmen, { depth: .05, bevelThickness: .015, bevelSize: .015, bevelSegments: 4 }), gold, g).position.set(.34, .005, -.03); const f = netz(new T.PlaneGeometry(.4, 1.51), new T.MeshPhysicalMaterial({ map: tafel, roughness: .35, clearcoat: 1, clearcoatRoughness: .08 }), g); f.position.set(.34, .005, .037); f.castShadow = false; }
  const zeiger = netz(new T.ConeGeometry(.05, .16, 4), gold, ring); zeiger.rotation.z = -PI / 2; zeiger.position.set(sin(WS) * (P + .42) + .12, 0, cos(WS) * (P + .42) + .05);

  // ---- Haare: Wirbel etwas hinter der Mitte, die Hand streicht sie zur Seite
  const z = Zufall(19), N = klein ? 6500 : 17000, A = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const q = (P - .06) * sqrt((i + .5) / N), w = i * 2.399963; A.set([q * cos(w) + (z() - .5) * .05, q * sin(w) + (z() - .5) * .05, z(), z()], i * 4); }
  const U = { uL: { value: .45 }, uUhr: { value: 0 }, uHand: { value: new T.Vector4(0, 9, 0, 0) }, uStrich: { value: new T.Vector3() } };
  const farbe = 'vec3 farbe(float s){ float t=fract(aO.z*7.31); return mix(vec3(.050,.022,.010),vec3(.22,.098,.040),t)*mix(.40,1.18,s); }';
  szene.add(Faden(N, { seg: klein ? 6 : 8, attribute: { aO: [A, 4] }, uniforms: U, rau: .36, glsl: `uniform float uL,uUhr; uniform vec4 uHand; uniform vec3 uStrich; const float R=${R.toFixed(2)};
    vec3 ort(float s){ vec3 n=vec3(aO.x,sqrt(R*R-dot(aO.xy,aO.xy)),aO.y)/R, p=n*R-vec3(0.,R,0.); vec2 q=aO.xy-vec2(-.25,-.55); float l=length(q)+.001, w=aO.z*6.283; q/=l;
      vec3 kamm=vec3(q.x*.8-q.y*.75,0.,q.y*.8+q.x*.75)*smoothstep(0.,.5,l); float L=uL*(.95+.10*aO.w), fall=smoothstep(.15,1.25,uL);
      vec3 d=n+kamm*mix(.34,.52,fall)+vec3(sin(w),0.,cos(w))*.16; vec3 weg=p-uHand.xyz; float h=exp(-dot(weg,weg)*3.2)*uHand.w; d+=(uStrich*1.5+vec3(weg.x,0.,weg.z)*1.1)*h; d=normalize(d);
      vec3 k=p+d*L*s+(kamm*.36-n*.20-vec3(0.,.10,0.))*L*L*s*s; k.xz+=.035*L*s*s*sin(uUhr*1.1+aO.xy*2.+w*.3); return k; }
    float breite(float s){ return step(.012,uL)*.0102*(1.-.7*s*s); } ${farbe}` }));

  // ---- Schnipsel: jeder Schnitt gibt einer von vier Gruppen einen neuen Start
  const n2 = klein ? 240 : 560, B = new Float32Array(n2 * 4), Z = [9, 9, 9, 9], S = { uZeit: { value: new T.Vector4(9, 9, 9, 9) }, uHoch: { value: new T.Vector4() }, uStueck: { value: new T.Vector4() } }; for (let i = 0; i < n2; i++) { const q = (P - .2) * sqrt(z()), w = 2 * PI * z(); B.set([q * cos(w), q * sin(w), z(), i % 4], i * 4); }
  szene.add(Faden(n2, { seg: 4, attribute: { aO: [B, 4] }, uniforms: S, rau: .36, schatten: !klein, glsl: `uniform vec4 uZeit,uHoch,uStueck; const float R=${R.toFixed(2)}; float zuf(float a){ return fract(sin(a*91.7+aO.z*337.1)*4375.5); }
    vec3 ort(float s){ int g=int(aO.w+.5); float t=uZeit[g]; vec3 n=vec3(aO.x,sqrt(R*R-dot(aO.xy,aO.xy)),aO.y)/R, p=n*(R+uHoch[g])-vec3(0.,R,0.); vec2 q=normalize(aO.xy+.01); vec3 l=vec3((zuf(1.)-.5)*.1,(s-.5)*uStueck[g],.05*sin(s*3.)); float a=(zuf(2.)-.5)*9.*t+zuf(3.)*.8, c=cos(a), e=sin(a); l=vec3(l.x*c-l.y*e,l.x*e+l.y*c,l.z); a=(zuf(4.)-.5)*7.*t+aO.z*6.; c=cos(a); e=sin(a); l=vec3(l.x*c-l.z*e,l.y,l.x*e+l.z*c);
      return p+l+vec3(q.x*(.9+1.3*zuf(5.))*t,(.5+.8*zuf(6.))*t-3.6*t*t,q.y*(.9+1.3*zuf(7.))*t); }
    float breite(float s){ int g=int(aO.w+.5); return .0125*(1.-smoothstep(.95,1.15,uZeit[g])); } ${farbe}` }));

  // ---- Hand: Zeiger trifft die Kopfkugel
  const strahl = new T.Raycaster(), kugel = new T.Sphere(new T.Vector3(0, -R, 0), R + .25), treff = new T.Vector3(), alt = new T.Vector3(), v = new T.Vector3(); let nah = 0;
  canvas.addEventListener('pointermove', e => { const q = canvas.getBoundingClientRect(); strahl.setFromCamera({ x: (e.clientX - q.left) / q.width * 2 - 1, y: 1 - (e.clientY - q.top) / q.height * 2 }, kamera); nah = strahl.ray.intersectSphere(kugel, treff) && Math.hypot(treff.x, treff.z) < P + .3 ? 1 : 0; b.wecke(); });
  for (const e of ['pointerleave', 'pointerup', 'pointercancel']) canvas.addEventListener(e, () => { nah = 0; b.wecke(); });

  let mm = 9, ist = 9, vor = 0, uhr = 0, gr = 0, w = 1, h = 1; b.beiGroesse = (a, c) => { w = a; h = c; };
  const hell = new T.Color(.60, .325, .195), dunkel = new T.Color(.17, .075, .042), weich = x => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
  const stelle = () => {
    const L = ist / 20; U.uL.value = L; ring.position.y = RAND + L; haut.color.copy(hell).lerp(dunkel, .12 * min(1, ist / 1.5) + .74 * weich(ist / 11));
    stelleKamera(kamera, [.12, -.42, 0, w / h < 1.02 ? 16.4 * 1.02 / (w / h) : 15.6, -3 + sin(uhr * .32) * 7, 27 + sin(uhr * .23) * 2.5, 0, 0, 0], w, h);
  };
  b.zeichne = t => {
    const dt = min(.05, (t - (vor || t)) / 1000); vor = t; if (!ruhig) uhr += dt; U.uUhr.value = uhr;
    const ziel = ist + (mm - ist) * (1 - exp(-dt * 16)); ist = Math.abs(mm - ist) < .01 || ruhig ? mm : ziel;
    const H = U.uHand.value; alt.set(H.x, H.y, H.z); if (H.w < .02) alt.copy(treff); v.copy(alt).lerp(treff, 1 - exp(-dt * 14)); U.uStrich.value.lerp(v.clone().sub(alt).multiplyScalar(dt ? .16 / dt : 0).clampLength(0, .9), 1 - exp(-dt * 7)); H.set(v.x, v.y, v.z, H.w + (nah - H.w) * (1 - exp(-dt * 5)));
    for (let i = 0; i < 4; i++) Z[i] += dt; S.uZeit.value.set(...Z); stelle(); return !ruhig || Math.abs(mm - ist) > .005 || H.w > .02 || Z.some(x => x < 1.3);
  };
  let schnittL = 9;
  return Object.assign(b, { laenge: x => { if (x > schnittL) schnittL = x; if (!ruhig && schnittL - x > .9) { const i = gr++ % 4; Z[i] = 0; S.uHoch.value.setComponent(i, (x + schnittL) / 40); S.uStueck.value.setComponent(i, max(.09, (schnittL - x) / 20)); schnittL = x; } mm = x; b.wecke(); }, foto: x => { mm = ist = x; stelle(); r.render(szene, kamera); } });
};
