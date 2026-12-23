// Die Tür in der Lackierkabine: Kamerafahrt, Licht, Werkzeuge, Nebel. Alles hängt nur von t (0..1) ab, dazu eine Uhr für ruhige Eigenbewegung.
window.Szene = async (canvas, { klein = false } = {}) => {
  const T = window.THREE, L = window.Lack, b = window.Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const klemm = x => Math.max(0, Math.min(1, x)), weg = (a, e, t) => { t = klemm((t - a) / (e - a)); return t * t * (3 - 2 * t); }, lin = (a, e, t) => klemm((t - a) / (e - a)), G = Math.PI / 180;
  b.r.toneMapping = T.NeutralToneMapping; b.r.toneMappingExposure = .95;
  b.studio([[[0, 9, 3], [14, 1.6], 9], [[0, 9, -3], [14, 1.2], 6], [[0, 3, 12], [16, 1], 9], [[0, 7, 12], [16, 1], 9], [[-12, 4, 2], [1.4, 9], 9], [[12, 4, 3], [1.4, 9], 8]], 0x6d747c);

  const U = L.uniforms(), eigene = { Lack: L.stoff(U), Glas: L.stoff(U, 'glas'), Farbe: L.stoff(U, 'farbe'), Klar: L.stoff(U, 'klar') };
  const m = await window.Modell(b, window.MODELL, { eigene }), teil = n => m.liste.find(t => t.name === n);
  const haut = new T.Mesh(L.haut(klein ? 130 : 200, klein ? 110 : 170), L.stoff(U, 'haut')); haut.castShadow = haut.receiveShadow = true; m.alles.add(haut);
  m.U.uLos.value = 0; m.stoff.envMapIntensity = 1;
  const O = new T.Vector3(), Q0 = new T.Quaternion(), NIX = new T.Vector3(1e-5, 1e-5, 1e-5), EINS = new T.Vector3(1, 1, 1);

  // Licht und Boden
  const sonne = new T.DirectionalLight(0xffffff, 2.1); sonne.position.set(-6, 17, 15); sonne.target.position.set(0, 3, -1); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(klein ? 1024 : 2048); sonne.shadow.radius = 5; sonne.shadow.normalBias = .03; sonne.shadow.bias = -.0005;
  Object.assign(sonne.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45 }); b.szene.add(sonne, sonne.target);
  const boden = new T.Mesh(new T.PlaneGeometry(90, 60), new T.ShadowMaterial({ color: 0x0a1c3d, opacity: .26 })); boden.rotation.x = -Math.PI / 2; boden.position.y = -1.8; boden.receiveShadow = true; b.szene.add(boden);
  const c2 = document.createElement('canvas'); c2.width = 256; c2.height = 128; const x2 = c2.getContext('2d'); x2.filter = 'blur(13px)'; x2.fillStyle = '#04102a'; x2.fillRect(40, 45, 176, 34); x2.fillRect(56, 34, 6, 62); x2.fillRect(194, 34, 6, 62);
  const fleck = new T.Mesh(new T.PlaneGeometry(17, 9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c2), transparent: true, opacity: .5, depthWrite: false })); fleck.rotation.x = -Math.PI / 2; fleck.position.set(0, -1.785, -.6); b.szene.add(fleck);

  // Sprühnebel
  const N = klein ? 700 : 2000, hz = new Float32Array(N * 4), po = new Float32Array(N * 3); let saat = 11; for (let i = 0; i < hz.length; i++) { saat = saat * 48271 % 2147483647; hz[i] = saat / 2147483647; }
  const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(po, 3)); ng.setAttribute('hz', new T.BufferAttribute(hz, 4));
  const NU = { uVon: { value: new T.Vector3() }, uZu: { value: new T.Vector3() }, uM: { value: 0 }, uUhr: { value: 0 }, uFa: { value: new T.Color() }, uPx: { value: 1 } };
  const nebel = new T.Points(ng, new T.ShaderMaterial({ uniforms: NU, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 hz; uniform vec3 uVon,uZu; uniform float uM,uUhr,uPx; varying float vA;
      void main(){ float s=fract(hz.x+uUhr*(.5+.6*hz.w)); bool grob=hz.w>.72; float an=hz.y*6.2832, r=sqrt(hz.z)*(.03+s*.62)*(grob?1.5:1.); vec3 p=mix(uVon,uZu,min(s,.97))+vec3(cos(an)*r*.62,sin(an)*r*1.1,0.); float ab=smoothstep(.8,1.,s); p.xy+=vec2(cos(an),sin(an)+.3)*ab*.5*hz.z; p.z+=ab*.35*hz.x;
        vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float g=grob?.55+.9*s:.018+.05*s*hz.y; gl_PointSize=min(uPx*g/-v.z,420.); vA=uM*(grob?.055:.5*(1.-.5*s))*smoothstep(0.,.05,s)*(1.-smoothstep(.93,1.,s)); }`,
    fragmentShader: `uniform vec3 uFa; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vA*exp(-d*d*3.2)*smoothstep(1.,.7,d); if(a<.002)discard; gl_FragColor=vec4(uFa,a);
#include <colorspace_fragment>
      }` })); nebel.frustumCulled = false; b.szene.add(nebel);

  // Kamera: t, Ziel x y z, Abstand, Drehung, Höhe, Neigung, Bildversatz x y
  const F = { quer: [[0, 0, 4.55, -.8, 33.5, 29, 4, 0, .2, .03], [.045, 0, 4.55, -.8, 32.5, 25, 4, 0, .2, .03], [.125, -1.9, 3.05, -.25, 4.2, -40, 10, -6, .14, .02], [.215, -.35, 3.6, -.2, 4.4, -30, 7, -4, .14, .02], [.26, -1.15, 3.3, -.2, 8.4, -17, 3, 0, .17, 0], [.35, -1.15, 3.3, -.2, 8.0, -9, 3, 0, .17, 0],
      [.395, -1.1, 3.35, -.1, 8.6, -18, 9, 0, .17, 0], [.455, -.6, 3.35, 0, 8.8, -30, 9, 0, .17, 0], [.525, -.1, 3.45, .5, 10, -40, 8, 0, .14, 0], [.565, -1.6, 3.2, 1.2, 12.4, 52, 9, 0, .22, 0], [.675, -1.6, 3.2, 1.2, 12.4, 42, 9, 0, .29, 0], [.728, -.75, 3.35, 1.0, 9.0, -41, 21, 0, .19, 0], [.80, -.75, 3.35, 1.0, 8.6, -32, 18, 0, .19, 0],
      [.85, -.9, 3.7, .4, 9.6, -32, 6, 0, .18, .02], [.90, -.9, 3.7, .4, 9.2, -24, 6, 0, .18, .02], [.94, 1.9, 5.5, 0, 9.5, -30, 6, -3, .1, 0], [.98, 0, 4.55, -.8, 33, -25, 4, 0, .2, .03], [1, 0, 4.55, -.8, 32.5, -23, 4, 0, .2, .03]],
    hoch: [[0, 0, 4.6, -.8, 56, 24, 4, 0, 0, -.15], [.045, 0, 4.6, -.8, 54, 21, 4, 0, 0, -.15], [.125, -2.0, 3.05, -.25, 6.5, -40, 9, -14, 0, -.1], [.215, -.5, 3.55, -.2, 6.5, -30, 6, -12, 0, -.1], [.26, -1.2, 3.3, -.2, 14, -15, 3, 0, 0, -.13], [.35, -1.2, 3.3, -.2, 13.5, -7, 3, 0, 0, -.13],
      [.395, -1.2, 3.4, -.1, 13.5, -18, 9, 0, 0, -.13], [.455, -1.1, 3.4, 0, 13.5, -30, 9, 0, 0, -.13], [.525, -.6, 3.4, .4, 14.5, -42, 8, 0, 0, -.13], [.565, -1.9, 3.3, 1.6, 21, 50, 10, 0, 0, -.13], [.675, -1.9, 3.3, 1.6, 20.5, 40, 9, 0, 0, -.13], [.728, -1.4, 3.35, 1.1, 13, -40, 24, 0, 0, -.12], [.80, -1.4, 3.35, 1.1, 12.6, -31, 22, 0, 0, -.12],
      [.85, -1.0, 3.9, .5, 15.5, -33, 7, 0, 0, -.12], [.90, -1.0, 3.9, .5, 15, -24, 7, 0, 0, -.12], [.94, 1.9, 5.4, 0, 13, -28, 6, 0, 0, -.1], [.98, 0, 4.6, -.8, 55.5, -22, 4, 0, 0, -.15], [1, 0, 4.6, -.8, 55, -21, 4, 0, 0, -.15]] };
  const fahrt = { quer: Fahrt(F.quer), hoch: Fahrt(F.hoch) };
  let vw = 1, vh = 1; b.beiGroesse = (w, h) => { vw = w; vh = h; b.r.getDrawingBufferSize(U.uBild.value); }; b.beiGroesse(canvas.clientWidth, canvas.clientHeight);

  const n = new T.Vector3(), p = new T.Vector3(), q = new T.Quaternion(), dq = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), gr = new T.Vector3();
  // Werkzeug auf die Fläche setzen: Abstand h, Drehung um die eigene Achse, da = 0..1 (schwebt sonst weit weg)
  const werk = (namen, x, y, h, dreh, da, von, kipp = 0) => { const an = da > 0; n.copy(L.senk(x, y, .3)); p.set(x, y, L.flaeche(x, y)).addScaledVector(n, h); p.addScaledVector(von, (1 - da) ** 2); q.setFromUnitVectors(Z, n); q.multiply(dq.setFromAxisAngle(Z, dreh)); if (kipp) q.multiply(dq.setFromAxisAngle(O.set(1, 0, 0), kipp));
    for (const [k, w] of namen) m.setze(teil(k), p, w ? dq.setFromAxisAngle(Z, w).premultiply(q) : q, an ? EINS : NIX); };
  const VR = new T.Vector3(3, 2, 9), VO = new T.Vector3(1, 3, 10), VP = new T.Vector3(6, 1, 9), VM = new T.Vector3(-3, 5, 9), VH = new T.Vector3(0, 24, -1); // VH: nach oben weg, sonst streift die Pistole die Kamera

  b.nacht = t => weg(.685, .725, t) * (1 - weg(.805, .84, t));
  b.nah = t => weg(.055, .10, t) * (1 - weg(.925, .97, t)); // Schrift steht auf Lack
  const SG = [.375, .445], GG = [.468, .52], FG = [.55, .605], KG = [.625, .675], PG = [.835, .892];
  b.stelle = (t, uhr, blick, an = 1) => {
    const hoch = vw / vh < 1.05, na = b.nacht(t);
    // schmale und breite Schirme zeigen denselben Ausschnitt
    const k = fahrt[hoch ? 'hoch' : 'quer'](t); if (vw / vh > 1.72) k[3] *= t > .06 && t < .93 ? 1.72 * vh / vw : 1; else if (hoch) k[3] *= Math.min(1.1, Math.max(.66, .462 * vh / vw)); k[4] += blick[0] * 3; k[5] += blick[1] * 1.6; stelleKamera(b.kamera, k, vw, vh);
    // Kabinenlicht: Röhren zünden nacheinander
    const zuend = i => { const x = klemm(an * 5.2 - i * .9); return x <= 0 ? 0 : x >= 1 ? 1 : x < .25 ? 1 : x < .4 ? .15 : x < .55 ? .9 : .35 + .65 * x; };
    const he = (1 - .86 * na) * (.12 + .88 * weg(.2, 1, an)); U.uHell.value = he; U.uWand.value = (1 - .93 * na) * (.1 + .9 * weg(.3, 1, an)); U.uAn.value.set(zuend(0), zuend(1), zuend(2), zuend(3)).multiplyScalar(1 + 1.6 * na);
    b.szene.environmentIntensity = .95 * (1 - .62 * na) * (.08 + .92 * weg(.2, 1, an)); sonne.intensity = 2.1 * (1 - .3 * na) * weg(.3, 1, an); boden.material.opacity = .26 * (1 - na) * weg(.4, 1, an); fleck.material.opacity = .5 * weg(.2, 1, an);
    U.uZug.value.set(blick[0] * 2.2, Math.sin(uhr * .45) * .28 - blick[1] * 1.3 + 26 * (t - .17) * (t > .08 && t < .24 ? weg(.08, .12, t) * (1 - weg(.2, .24, t)) : 0));
    U.uZeit.value = uhr; U.uLinie.value = weg(.235, .262, t) * (1 - weg(.352, .375, t));
    const z = lin(.285, .335, t); U.uDelle.value = z <= 0 ? 1 : z >= 1 ? 0 : 1 - z * z * (3 - 2 * z) + .10 * Math.sin(z * 9.4) * (1 - z) * z * 4; U.uKratz.value = t < .46 ? 1 : 0;
    U.uGang.value.set(lin(...SG, t), lin(...GG, t), lin(...FG, t), lin(...KG, t)); if (t > .93) U.uGang.value.set(0, 0, 0, 0); U.uPol.value = lin(...PG, t); U.uNass.value = weg(.905, .955, t);
    U.uRuheS.value = .97 * b.nah(t); if (hoch) U.uRuhe.value.set(0, 1, .33, .55); else U.uRuhe.value.set(1, 0, .32, .76); // im Hochformat steht die Schrift unten
    // Werkzeuge
    U.uWerk.value.set(0, 0, 0, 0); const merk = (x, y, r, s) => { if (s > U.uWerk.value.w) U.uWerk.value.set(x, y, r, s); };
    let d = weg(.262, .285, t) * (1 - weg(.338, .358, t)); { const zieh = Math.sin(lin(.285, .325, t) * Math.PI) * .10; werk([['Heber']], -1.3, 3.32, -.02 + zieh + .9 * (weg(.338, .35, t)), .35, d, VR); merk(-1.3, 3.32, .75, weg(.7, 1, d)); }
    d = weg(.352, .374, t) * (1 - weg(.447, .465, t)); { const [x, y] = L.bahn(lin(...SG, t)), rt = Math.sin(uhr * 40) * .012 * (t > SG[0] && t < SG[1]); werk([['Schleifer', uhr * 9 * 0]], x + rt, y + rt, .0, -.5, d, VM); merk(x, y, .75, weg(.75, 1, d)); }
    // Pistole: drei Gänge (Grundierung, Farbe, Klarlack)
    const gang = t < .535 ? GG : t < .615 ? FG : KG, gt = lin(...gang, t); d = t < .535 ? weg(.447, .468, t) * (1 - weg(.52, .535, t)) : weg(.532, .55, t) * (1 - weg(.676, .695, t)); { const [x, y] = L.bahn(gt), h = 2.5; werk([['Pistole']], x, y, h, 0, d, t > .65 ? VH : VP); NU.uVon.value.copy(p); NU.uZu.value.set(x, y, L.flaeche(x, y)); }
    const sp = weg(gang[0] - .003, gang[0] + .004, t) * (1 - weg(gang[1] - .003, gang[1] + .006, t)); NU.uM.value = sp; nebel.visible = sp > 0; NU.uUhr.value = uhr * 2.2 + t * 60; NU.uPx.value = U.uBild.value.y / .4617; NU.uFa.value.set(gang === GG ? 0xc4c9ce : gang === FG ? 0x2f6bff : 0xf4f8ff);
    d = weg(.798, .822, t) * (1 - weg(.895, .915, t)); { const [x, y] = L.bahn(lin(...PG, t)), lauf = t * 900 + uhr * 14 * weg(.8, 1, d); werk([['Schwamm', lauf], ['Maschine']], x, y, .01, -.55, d, VP); merk(x, y, .85, weg(.75, 1, d)); }
    // Lackprobe: vier Schichten steigen aus der Fläche
    const pr = weg(.700, .738, t) * (1 - weg(.80, .822, t)), of = weg(.722, .762, t) * (1 - weg(.788, .81, t)), mx = -1.25, my = 3.35; U.uLoch.value.set(mx, my, .8, klemm(pr * 6)); n.copy(L.senk(mx, my, .5)); q.setFromUnitVectors(Z, n); q.multiply(dq.setFromAxisAngle(Z, Math.sin(uhr * .5) * .012));
    b.lagen = [0, 1, 2, 3].map(i => { const h = -.62 + [0, .215, .345, .495][i] + pr * 1.05 + of * (i * .62) + Math.sin(uhr * .8 + i) * .012 * of; p.set(mx, my, L.flaeche(mx, my)).addScaledVector(n, h); m.setze(teil('Lage' + i), p, q, pr > 0 ? EINS : NIX); return p.clone(); }); b.offen = of;
    m.fertig();
  };
  // Bildschirmort der rechten bzw. linken Kante einer Schicht (für die Beschriftung)
  b.ort = (v, dx = 0, dy = 0) => { p.copy(v); p.x += dx; p.y += dy; p.project(b.kamera); return [(p.x + 1) / 2 * vw, (1 - p.y) / 2 * vh]; };
  b.U = U; b.m = m; b.haut = haut; return b;
};
