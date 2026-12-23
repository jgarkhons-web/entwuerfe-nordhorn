// Windkanal: Föhn, Buchstaben, Haar, Bürste, Kaltstufe. stelle(t, zeit, lage) ist eine reine Funktion von Scrollweg t und Uhr.
window.Szene = async (b, klein) => {
  const T = window.THREE, { szene, kamera, r } = b, G = Math.PI / 180, V3 = (...a) => new T.Vector3(...a);
  const klemm = x => Math.max(0, Math.min(1, x)), w = (a, c, t) => { const x = klemm((t - a) / (c - a)); return x * x * (3 - 2 * x); }, mix = (a, c, x) => a + (c - a) * x, rund = (a, c, d, e, t) => w(a, c, t) * (1 - w(d, e, t));
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
  b.studio([[[0, 9, 3], [9, 5], 6.5], [[-8, 3, 4], [1.6, 8], 8], [[9, 2, 4], [2.4, 7], 5.5], [[0, -7, 3], [10, 3], 1.1], [[2, 2, -9], [12, 2], 3]], 0x3a4a56);

  // ---------- Werkstoffe
  const uAchse = { value: V3(1, 0, 0) }, uNull = { value: V3() }, uTemp = { value: new T.Vector2(2.4, 5.6) }, uFrost = { value: 0 };
  const brief = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 });
  brief.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uAchse, uNull, uTemp, uFrost }); s.vertexShader = 'varying vec3 vWelt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWelt=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vWelt; uniform vec3 uAchse,uNull; uniform vec2 uTemp; uniform float uFrost;\n' + s.fragmentShader.replace('#include <color_fragment>', `float kalt=max(uFrost,smoothstep(uTemp.x,uTemp.y,dot(vWelt-uNull,uAchse)));
      diffuseColor.rgb=kalt<.5?mix(vec3(.87,.05,.036),vec3(.95,.36,.27),smoothstep(0.,1.,kalt*2.)):mix(vec3(.95,.36,.27),vec3(.035,.27,.72),smoothstep(0.,1.,kalt*2.-1.));`);
  };
  const glut = new T.MeshStandardMaterial({ color: 0x7a2c14, roughness: .45, metalness: .8, emissive: 0xff2a06, emissiveIntensity: 0 });
  glut.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=mix(.16,1.25,pow(saturate(dot(normal,normalize(vViewPosition))),1.6));'); };
  const m = await Modell(b, window.MODELL, { eigene: { Glut: glut, Brief: brief } });
  const stoffNr = n => m.stoffe.findIndex(s => s.name === n), farbe = (n, r_, g, b_, rau) => { const f = m.U.uF.value[stoffNr(n)]; f.set(r_, g, b_, rau ?? f.w); };
  farbe('Koralle', .87, .058, .043, .3); farbe('Innen', .5, .76, .88); farbe('Eis', .5, .8, .94, .26);

  // ---------- Teile nach Gruppen, Zubehör zurück in den Ursprung
  const gruppen = {}, ab = m.info.ab, q0 = new T.Quaternion(), e1 = V3(1, 1, 1), M0 = new T.Matrix4().makeScale(0, 0, 0), Mx = new T.Matrix4();
  for (const e of m.liste) { const g = e.name.split('-')[0]; e.basis = new T.Matrix4().compose(e.p.clone().add(V3(0, 0, ab[g] || 0)), e.q, e.s); (gruppen[g] ||= []).push(e); }
  const foehn = Object.keys(gruppen).filter(g => !(g in ab)), setze = (g, M) => { for (const e of gruppen[g]) e.m.setMatrixAt(e.i, M ? Mx.multiplyMatrices(M, e.basis) : M0); };

  // ---------- Buchstaben als eigene Körper (einige Ziffern kommen doppelt vor)
  const zeichen = [...new Set('TOPHAIR0594316')]; const form = Object.fromEntries(zeichen.map(z => [z, gruppen['zeichen' + z][0].m.geometry]));
  zeichen.forEach(z => { gruppen['zeichen' + z][0].m.visible = false; });
  const zuf = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
  const setzerei = (zeilen, k, x0, y0, dy, mitte) => zeilen.flatMap((zeile, j) => {
    let x = 0; const o = [...zeile].map(z => { const br = m.info.zeichen[z][0] * k, p = V3(x + br / 2, y0 - j * dy, 0); x += br - .07 * k; return { z, p, k }; }); const l = x + .07 * k; o.forEach(e => { e.p.x += x0 - (mitte ? l / 2 : 0); }); return o;
  });
  const koerper = text => [...text].map(z => { const o = new T.Mesh(form[z], brief); o.castShadow = o.receiveShadow = true; szene.add(o); return o; });
  const name = koerper('TOPHAIR'), nummer = koerper('059431566');

  // ---------- Luft, Haar, Papier, Stoff, Nebel
  const rig = new T.Group(); szene.add(rig);
  // Das Kabel im Modell endet im Bild, deshalb läuft es hier weiter
  const kabelEnde = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-7.17, -3.06, -.13], [-7.6, -3, -.1], [-8.6, -3, 0], [-11, -3.5, .1], [-20, -6, .2], [-45, -12, .3]].map(p => new T.Vector3(...p))), 140, .027, 10), new T.MeshStandardMaterial({ color: 0x0b1a30, roughness: .6 })); rig.add(kabelEnde);
  const luft = Luft(klein ? 90 : 170), papier = Papier(klein ? 20 : 28, klein ? 44 : 64); papier.position.x = 1.64; rig.add(luft, papier);
  const haar = Haar({ anzahl: klein ? 1500 : 3400, stuecke: klein ? 44 : 64, modus: 'wind', dick: klein ? .0082 : .0062 }), wickel = Haar({ anzahl: klein ? 1300 : 2800, stuecke: klein ? 110 : 170, modus: 'wickel', saat: 31, dick: klein ? .0066 : .0048 }); szene.add(haar, wickel);
  wickel.u.uA.value.set(0xb8361c); wickel.u.uB.value.set(0xf0603f); wickel.u.uC.value.set(0xf8b8a2); wickel.u.uHell.value = 1.18;
  const stoff = Stoff(klein ? 90 : 170, klein ? 28 : 50); kamera.add(stoff); szene.add(kamera); stoff.position.z = -.4; stoff.castShadow = false;
  const nebel = Nebel(klein ? 800 : 2400); szene.add(nebel);

  // ---------- Licht, Schattenwand, Boden
  const sonne = new T.DirectionalLight(0xfff6f1, 2.5), kante = new T.DirectionalLight(0xbfe2ff, .9), glimmen = new T.PointLight(0xff4a18, 0, 9, 1.6); szene.add(sonne, sonne.target, kante, kante.target, glimmen);
  sonne.castShadow = true; sonne.shadow.mapSize.setScalar(klein ? 1024 : 2048); sonne.shadow.normalBias = .02; sonne.shadow.bias = -.0004; sonne.shadow.radius = 5; const sc = sonne.shadow.camera; sc.near = 1; sc.far = 30;
  const schattenflaeche = f => { const o = new T.Mesh(new T.PlaneGeometry(60, 40), new T.ShadowMaterial({ color: f, opacity: .2 })); o.receiveShadow = true; szene.add(o); return o; };
  const wand = schattenflaeche(0x24405c), boden = schattenflaeche(0x2a3a55); boden.rotation.x = -Math.PI / 2; boden.position.y = -1.3;

  // ---------- Kamerafahrten: [t, Ziel xyz, Abstand, Drehung, Höhe, Neigung, Versatz x, y, Blickwinkel]
  const BX = 11, KX = 30;
  const QUER = [
    [[0, 2.75, -.28, 0, 11.4, 7, 3, 0, 0, 0, 26], [.03, 2.75, -.28, 0, 11.4, 7, 3, 0, 0, 0, 26], [.13, 4.95, .1, 0, 6.8, 24, 5, -5, 0, .17, 26], [.165, 5.4, .1, 0, 6.8, 18, 4, -5, 0, .17, 26],
      [.265, .95, -.32, 0, 14.8, 34, 13, -15, .05, .03, 26], [.325, 1, -.32, 0, 14.2, 27, 11, -15, .05, .03, 26], [.375, -3.2, .22, 0, 2.6, -84, 4, 0, 0, 0, 44], [.4, -1.9, .27, 0, 1.4, -90, 0, 0, 0, 0, 54], [.43, 2.3, .0, 0, 1.2, -90, 0, 0, 0, 0, 58], [.465, 2.85, 0, 0, 1.2, -90, 0, 0, 0, 0, 58], [.51, 8.5, .2, 0, 1.6, -88, 2, 0, 0, 0, 50],
      [.565, BX + .1, .1, 0, 7.6, -58, 7, 0, .2, 0, 26], [.625, BX + .2, .08, 0, 7.3, -34, 8, 0, .18, 0, 26], [.68, BX + .2, .08, 0, 7.5, -20, 8, 0, .18, 0, 26]],
    [[.68, KX + 1.7, .55, 0, 10, -16, 3, 0, 0, 0, 26], [.82, KX + 2.1, .5, 0, 9, 10, 4, 0, 0, 0, 26]],
    [[.82, 1.3, -.45, 0, 8.8, 54, 9, 0, .22, 0, 26], [.89, 1.4, -.45, 0, 8.6, 42, 7, 0, .22, 0, 26], [.975, .2, 1.5, 0, 13.2, 6, 3, 0, 0, 0, 26], [1, .2, 1.5, 0, 13, 4, 3, 0, 0, 0, 26]]];
  const HOCH = [
    [[0, .75, .55, 0, 19, 6, 3, 0, 0, 0, 26], [.03, .75, .55, 0, 19, 6, 3, 0, 0, 0, 26], [.13, 4.9, .1, 0, 9.2, 34, 5, -16, 0, .16, 26], [.165, 5.2, .1, 0, 9.2, 26, 4, -16, 0, .16, 26],
      [.265, 1, -.3, 0, 23.5, 30, 12, -60, 0, .14, 26], [.325, 1, -.3, 0, 22.5, 24, 10, -60, 0, .14, 26], [.375, -3.2, .22, 0, 2.6, -84, 4, 0, 0, 0, 58], [.4, -1.9, .27, 0, 1.4, -90, 0, 0, 0, 0, 68], [.43, 2.3, 0, 0, 1.2, -90, 0, 0, 0, 0, 74], [.465, 2.85, 0, 0, 1.2, -90, 0, 0, 0, 0, 74], [.51, 8.5, .2, 0, 1.8, -88, 2, 0, 0, 0, 60],
      [.565, BX + .3, 0, 0, 9, -58, 7, 0, 0, .17, 26], [.625, BX + .35, 0, 0, 8.8, -40, 8, 0, 0, .17, 26], [.68, BX + .35, 0, 0, 9, -28, 8, 0, 0, .17, 26]],
    [[.68, KX + .9, .1, 0, 13, -10, 4, 0, 0, 0, 26], [.82, KX + 1.2, .1, 0, 12, 10, 5, 0, 0, 0, 26]],
    [[.82, 1.2, -.5, 0, 14.4, 58, 9, 0, 0, .06, 26], [.89, 1.25, -.5, 0, 14, 50, 7, 0, 0, .06, 26], [.975, .2, 1.1, 0, 19, 5, 3, 0, 0, .06, 26], [1, .2, 1.1, 0, 19, 4, 3, 0, 0, .06, 26]]];
  let hoch = false, F = []; const S = [.68, .82];
  // Explosion: Versatz je Gruppe [x, y, z]
  const EX = { kappe: [-2.5, 0, 0], turbine: [-1.8, 0, 0], leitrad: [-1.2, 0, 0], motor: [-.7, 0, 0], platine: [-.2, 0, 0], kreuz: [.35, 0, 0], wendel: [1.3, 0, 0], huelle: [2.35, 0, 0], austritt: [3, 0, 0], ring: [3.2, 0, 0], duese: [3.35, 0, 0], schaleA: [.2, -1.35, 1.5], schaleB: [2.5, -1.75, -1.2], griff: [1.35, -.75, .5], strom: [1.35, -.75, .5], kabel: [1.35, -.85, .5], schraube: [.5, -1.0, 2.7] };
  const qA = new T.Quaternion(), eu = new T.Euler(), M = new T.Matrix4(), R = new T.Matrix4(), L = new T.Matrix4(), P = V3(), Q = V3(), D = V3(), O = V3(), D2 = V3();

  let platzName, platzNr, tiefe = -1.3;
  const aufbau = (br, h) => {
    hoch = br / h < .8; tiefe = hoch ? -1.12 : -1.3; F = (hoch ? HOCH : QUER).map(f => Fahrt(f));
    platzName = hoch ? setzerei(['TOP', 'HAIR'], 1.12, -1.02, 3.3, 1.28) : setzerei(['TOP', 'HAIR'], 1.4, 2.05, .93, 1.54);
    platzNr = hoch ? setzerei(['05943', '1566'], .98, .2, 3.35, 1.2, true) : setzerei(['05943', '1566'], 1.24, .2, 3.5, 1.42, true);
  };

  // Farbe des Raums: [t, Rand, Mitte, dunkel?]
  const RAUM = [[0, 0xe3ecf1, 0xffffff, 0], [.05, 0xe3ecf1, 0xffffff, 0], [.13, 0xf6d3ca, 0xfff6f2, 0], [.175, 0xf6d3ca, 0xfff6f2, 0], [.25, 0xb4d9ea, 0xe9f6fc, 0], [.33, 0xb4d9ea, 0xe9f6fc, 0], [.385, 0x2a0906, 0x5a1a0e, 1], [.475, 0x3a0b05, 0x6b1a0b, 1], [.515, 0xffe9e0, 0xffffff, 0], [.56, 0xe9e6e6, 0xffffff, 0], [.679, 0xe9e6e6, 0xffffff, 0], [.681, 0x020d1c, 0x0a3560, 1], [.819, 0x020d1c, 0x0a3560, 1], [.821, 0xa9d3e8, 0xe6f5fb, 0], [.9, 0xa9d3e8, 0xe6f5fb, 0], [.965, 0xe3ecf1, 0xffffff, 0], [1, 0xe3ecf1, 0xffffff, 0]].map(z => [z[0], new T.Color(z[1]), new T.Color(z[2]), z[3]]);
  const c1 = new T.Color(), c2 = new T.Color(), raum = t => { let i = 0; while (i < RAUM.length - 2 && t > RAUM[i + 1][0]) i++; const a = RAUM[i], c = RAUM[i + 1], x = klemm((t - a[0]) / (c[0] - a[0])); return { rand: '#' + c1.lerpColors(a[1], c[1], x).getHexString(), mitte: '#' + c2.lerpColors(a[2], c[2], x).getHexString(), dunkel: mix(a[3], c[3], x) }; };

  // lage: { an: Auftakt 0..1, boe: Windstoß 0..1, kalt: 0..1 Kaltstufe, blick: [x,y], winkel: Laufwinkel der Turbine }
  const stelle = (t, zeit, { an = 1, boe = 0, kalt = 0, blick = [0, 0], winkel = zeit * 9 } = {}) => {
    const teil = t < S[0] ? 0 : t < S[1] ? 1 : 2, kam = F[teil](t), br = b.r.domElement.clientWidth, h = b.r.domElement.clientHeight;
    const los = teil ? 0 : w(.185, .265, t), flug = teil ? 0 : w(.335, .385, t), tunnel = teil ? 0 : rund(.375, .415, .475, .505, t), ende = w(.905, .975, t), montag = teil === 2 ? 1 - w(.895, .935, t) : 0;
    const kraft = (teil === 2 ? mix(.34, 1, w(.89, .95, t)) : 1) * (.35 + .65 * w(.1, .5, an)) * (1 + boe * .5);

    // ---- Föhn
    const auf = hoch && teil === 0 ? 52 * (1 - w(.04, .13, t)) : 0, el = (teil === 2 ? ende * 90 : auf) + Math.sin(zeit * 1.3) * .5 * (1 - tunnel);
    O.set(teil === 1 ? KX : 0, 0, 0); if (hoch && teil === 0) O.set(.3 * auf / 52, -2.3 * auf / 52, 0); if (teil === 1) O.set(KX - .4, .1, 0); if (teil === 2) O.set(mix(0, .2, ende), mix(0, hoch ? -.75 : -.55, ende), 0);
    const ruettel = .004 * kraft * (1 - los) * (1 + boe * 2);
    qA.setFromEuler(eu.set(Math.sin(zeit * .9) * .02 * (1 - los), 0, el * G, 'ZYX')); R.compose(P.copy(O).add(Q.set(0, Math.sin(zeit * 71) * ruettel, Math.sin(zeit * 57) * ruettel)), qA, e1);
    const daF = teil !== 0 || t < .53, daHeiz = daF;
    D.set(1, 0, 0).applyQuaternion(qA); uAchse.value.copy(D); uNull.value.copy(O); rig.position.copy(O); rig.quaternion.copy(qA);
    for (const g of foehn) {
      const k = g.replace(/\d+$/, ''), v = EX[k]; if (!daF || !v || (flug > .9 && /^(duese|ring|austritt)/.test(g)) || (tunnel > .5 && /^(schale|griff|strom|kabel|schraube)/.test(g)) || (g === 'kreuz' && t > .4 && teil === 0)) { setze(g, null); continue; }
      let e = los; const st = { schraube: 0, schaleA: .1, schaleB: .1 }[k] ?? .25; if (los > 0 && los < 1) e = w(st, st + .72, (t - .185) / .08);
      P.set(v[0] * e, v[1] * e, v[2] * e); let dreh = 0, sx = 1;
      if (k === 'schraube') { const n = +g.slice(-1); P.x += (n - 2) * .3 * e; P.y += (n % 2 ? .5 : -.3) * e; dreh = 0; }
      if (k === 'turbine') dreh = winkel;
      if (k === 'duese') { P.y += flug * 6; P.x += flug; } if (k === 'ring' || k === 'austritt') P.y += flug * 6;
      if (k === 'motor' || k === 'platine') P.y -= tunnel * .1;
      if (k === 'wendel') { const n = +g.slice(-1); P.x += n * .34 * los * mix(.25, 1, flug) + flug * .1; dreh = n * .5 * los; }
      if (k === 'huelle') { P.x = mix(P.x, 1.35, flug); sx = mix(1, 4.6, flug); }
      if (k === 'schaleA') P.y -= flug * 4; if (k === 'schaleB') P.y -= flug * 4; if (/griff|strom|kabel|schraube/.test(k)) P.y -= flug * 5;
      L.makeRotationX(dreh); L.setPosition(P); if (sx !== 1) L.multiply(M.makeScale(sx, 1, 1)); M.multiplyMatrices(R, L); setze(g, M);
    }
    kabelEnde.visible = daF && !los && teil !== 1;
    m.U.uLos.value = Math.max(los, teil === 0 && t > .53 ? 1 : 0);
    const hitze = daHeiz ? (teil === 1 ? .15 : mix(.5, 1.0, los) + tunnel * .9 + boe * .8) * (1 - kalt) * kraft : 0; glut.emissiveIntensity = hitze * (1.75 + Math.sin(zeit * 7) * .06); m.U.uG.value[stoffNr('Glimmer')].z = .3 * (1 - flug);
    glimmen.intensity = tunnel * 1.7 + (1 - los) * (teil === 0 && t < .3 ? 1.1 : 0) * (1 - kalt); if (tunnel > 0) glimmen.position.set(kam[0] + 1.5, .05, .05); else glimmen.position.copy(P.set(1.2, 0, 0).applyMatrix4(R)); glimmen.color.set(0xff4a18);

    // ---- Luft
    const lu = luft.u; lu.uZeit.value = zeit * (1 + boe * .0); luft.visible = teil === 1 || t < .5 || (teil === 2 && t > .88);
    if (tunnel > 0 || (los > 0 && teil === 0)) { lu.uVon.value = -4.4; lu.uBis.value = 9; lu.uR0.value.set(.27, .27); lu.uR1.value.set(mix(.4, .27, tunnel), mix(.4, .27, tunnel)); lu.uKaltAb.value = .5; lu.uDick.value = mix(.011, .0035, tunnel); lu.uStark.value = los * mix(.55, .8, tunnel); lu.uHeiss.value.set(tunnel > .4 ? 0xffb08a : 0x2d8fdd); lu.uKalt.value.set(tunnel > .4 ? 0xffe2cc : 0xff4a26); }
    else { lu.uVon.value = 1.72; lu.uBis.value = teil === 2 ? 7 : 10; lu.uR0.value.set(.36, .03); lu.uR1.value.set(teil === 1 ? 1.7 : 1.5, 1); lu.uKaltAb.value = teil === 1 || kalt > .5 ? 0 : .52; lu.uDick.value = hoch ? .02 : .013; lu.uStark.value = (teil === 1 ? .5 : .62) * w(.05, .3, an) * (teil === 2 ? w(.92, .97, t) : 1); lu.uHeiss.value.set(0xff4a26); lu.uKalt.value.set(teil === 1 ? 0xbfe6ff : 0x2d8fdd); }

    // ---- Buchstaben: fliegen aus der Düse, liegen im Wind, wehen davon
    const schreibe = (o, pl, i, ein, weg, skala) => {
      o.visible = ein > .001 && weg < .999; if (!o.visible) return;
      const z1 = zuf(i), z2 = zuf(i + 20), z3 = zuf(i + 40), e = 1 - Math.pow(1 - ein, 3), flat = .5 + .5 * kraft + boe * 1.4;
      P.copy(D).multiplyScalar(1.72).add(O); Q.copy(pl.p).lerpVectors(P, pl.p, e).addScaledVector(D, Math.sin(ein * Math.PI) * .55 + boe * (.16 + .12 * z1) + weg * weg * (9 + 5 * z2));
      Q.y += Math.sin(zeit * 2.3 + i * 1.3) * .022 * flat + weg * (z1 - .35) * 3.4 + Math.sin(ein * Math.PI) * (z1 - .5) * .9; Q.z += Math.sin(zeit * 1.7 + i * 2.1) * .05 * flat + weg * (z3 - .25) * 5 + Math.sin(ein * Math.PI) * 1.1 * z2;
      o.position.copy(Q); o.scale.setScalar(pl.k * mix(.04, 1, w(0, .75, ein)) * skala);
      const r1 = 1 - e; o.rotation.set((z1 - .5) * 9 * r1 + weg * (z2 - .3) * 7 + Math.sin(zeit * 2.9 + i) * .05 * flat, Math.sin(zeit * 2.1 + i * .9) * .13 * flat - .1 + r1 * 5 * (z2 - .3) + weg * (z1 - .5) * 9, Math.sin(zeit * 2.6 + i * 1.7) * .028 * flat + r1 * 4 * (z3 - .5) - weg * z3 * 4, 'YXZ');
    };
    uTemp.value.set(...(teil === 2 ? [2.5, 4.3] : hoch ? [3.1, 5.6] : [2.2, 6])); uFrost.value = teil === 0 ? kalt : 0;
    name.forEach((o, i) => schreibe(o, platzName[i], i, klemm((an - .22 - i * .062) / .36), teil ? 1 : klemm((t - .028 - (6 - i) * .0055) / .075), 1));
    nummer.forEach((o, i) => schreibe(o, platzNr[i], i + 9, teil === 2 ? klemm((t - .93 - i * .0032) / .036) : 0, 0, 1));

    // ---- Haarsträhne in der Klammer
    const hEin = w(.055, .13, t), hAus = teil ? 1 : w(.175, .235, t); haar.visible = hEin > 0 && hAus < 1;
    if (haar.visible) {
      const x = 2.75 + (1 - hEin) * -2.4 + hAus * hAus * 12, y = -.05 + Math.sin(zeit * 1.9) * .03 + (1 - hEin) * 2.2 + hAus * .9, u = haar.u; haar.position.set(x, y, .1); haar.rotation.set(1.2, 0, .03 + hAus * .2);
      u.uZeit.value = zeit; u.uLang.value = mix(1.4, 4.9, hEin); u.uWind.value = mix(.55, 1, hEin); u.uBoe.value = mix(1.5, 1, hEin) * (1 + boe * .5); u.uAuf.value = 1.25; u.uTon.value = kalt * .4;
      M.makeBasis(P.set(0, 1, 0), Q.set(0, 0, 1), D2.set(1, 0, 0)); L.makeRotationZ(.05 + hAus * .2); M.premultiply(L); M.scale(Q.set(1.3, 1.3, 1.3)); M.setPosition(x + .02, y - .5, .1); setze('klammer', M);
    } else if (t < .5 || teil) setze('klammer', null);

    // ---- Rundbürste, aufgewickeltes Haar, rollende Wickler
    const bEin = t > .5 && !teil; wickel.visible = bEin; boden.visible = bEin;
    if (bEin) {
      const wi = mix(3.2, 14.6, w(.525, .665, t)), u = wickel.u; u.uZeit.value = zeit; u.uWinkel.value = wi; u.uLang.value = 1.08 + wi * .292; u.uBreit.value = .33; wickel.position.set(BX, 0, 0);
      qA.setFromEuler(eu.set(wi + Math.sin(zeit * 1.1) * .02, 0, 0)); M.compose(P.set(BX, 0, 0), qA, e1); setze('buerste', M); eu.set(0, 0, 0); M.makeScale(1.05, 1.05, 1.05); M.setPosition(BX - .3, 1.06, .46); setze('klammer', M);
      [['wicklerA', .17, -3.6, .1, .5], ['wicklerB', .24, -4.9, .62, .62], ['wicklerC', .12, -3.2, 1.3, .74]].forEach(([g, ra, x0, z, s0], i) => {
        const roll = w(.53 + i * .008, .655 + i * .008, t), x = BX + x0 + roll * (5.2 + i * .9) + Math.sin(zeit * 1.1 + i * 2) * .035, sk = 1.25; L.makeRotationZ(-(x - BX) / (ra * sk)); M.makeRotationY(-.18 + i * .16); M.multiply(L); L.makeRotationY(Math.PI / 2); M.multiply(L); M.scale(Q.set(sk, sk, sk)); M.setPosition(x, tiefe + (ra + .022) * sk, z); setze(g, M);
      });
    } else ['buerste', 'wicklerA', 'wicklerB', 'wicklerC'].forEach(g => setze(g, null));

    // ---- Kaltstufe: Dose, Nebel
    nebel.visible = teil === 1;
    if (teil === 1) {
      const dx = KX + (hoch ? .15 : 2.15), dy = hoch ? -2.6 : -2.3, sk = hoch ? 1.25 : 1.3; M.compose(P.set(dx, dy, 1.3), qA.setFromEuler(eu.set(0, -.25, -.16)), Q.set(sk, sk, sk)); setze('dose', M);
      nebel.position.set(.086, 1.44, 0).applyMatrix4(M); nebel.rotation.set(0, -.12, hoch ? .5 : .3); nebel.u.uZeit.value = zeit + t * 14; nebel.u.uGross.value = h * r.getPixelRatio() * 1.55; nebel.u.uWeit.value = hoch ? 6 : 8.5; nebel.u.uStark.value = 2.2;
    } else setze('dose', null);

    // ---- Papierstreifen
    papier.visible = teil === 2 && t < .985; if (papier.visible) { const u = papier.u; u.uZeit.value = zeit; u.uWind.value = klemm(mix(.4, 1, w(.88, .94, t)) + boe * .35 + Math.sin(zeit * .8) * .05); u.uBoe.value = mix(.42, 1, w(.88, .94, t)) * (1 + boe * .4); u.uLang.value = 3.1 * (1 - w(.94, .985, t)); }

    // ---- Stoffbahn als Blende
    const s1 = klemm((t - .652) / .056), s2 = klemm((t - .79) / .06), sw = s1 > 0 && s1 < 1 ? s1 : s2 > 0 && s2 < 1 ? s2 : -1; stoff.visible = sw >= 0;
    if (stoff.visible) { const hh = Math.tan(kam[9] * G / 2) * .4, u = stoff.u; u.uZeit.value = zeit * .6 + t * 60; u.uWeg.value = sw * 2 - 1; u.uB.value = hh * br / h * (1.12 + Math.abs(kam[7] || 0) * 2) * (hoch ? 1.5 : 1); u.uH.value = hh * (1.18 + Math.abs(kam[8] || 0) * 2); if (s1 < 1) { u.uF1.value.set(0xf23c22); u.uMitte.value.set(0xffc7ba); u.uF2.value.set(0x0b4a96); } else { u.uF1.value.set(0xffffff); u.uMitte.value.set(0x8fd0f2); u.uF2.value.set(0x1467b8); } u.uHell.value = teil === 1 ? 2.6 : 1; }

    // ---- Kamera, Licht
    const ruhig = 1 - tunnel * .8, k = kam.slice(); k[4] += blick[0] * 4.5 * ruhig + Math.sin(zeit * .31) * .5 * ruhig; k[5] += blick[1] * 3 * ruhig; if (boe) { k[1] += Math.sin(zeit * 47) * .012 * boe; }
    kamera.fov = kam[9]; kamera.near = flug > 0 && t < .53 ? .03 : .12; stelleKamera(kamera, k, br, h); kamera.updateMatrixWorld();
    const pu = 1.1 * 2 * Math.tan(kam[9] * G / 2) / (h * r.getPixelRatio()); haar.u.uPunkt.value = wickel.u.uPunkt.value = pu * .55;
    const zx = teil === 2 ? mix(1.2, .2, ende) : t < .1 ? 2.6 : kam[0], weit = teil ? 5.4 : mix(mix(5.2, 6.6, los), 3.6, w(.5, .55, t)); sonne.target.position.set(zx, kam[1], 0); sonne.position.set(zx - 3.2, kam[1] + 7.5, 8.5); if (sc.right !== weit) { sc.left = -weit; sc.right = weit; sc.top = weit; sc.bottom = -weit; sc.updateProjectionMatrix(); }
    kante.target.position.copy(sonne.target.position); kante.position.set(zx + 5, kam[1] + 2, teil === 1 ? -5 : 3);
    const nacht = teil === 1 ? 1 : 0; sonne.intensity = mix(mix(2.5, .35, tunnel), .55, nacht); kante.intensity = mix(.8, 4.2, nacht) * (1 - tunnel); szene.environmentIntensity = mix(mix(.92, .16, tunnel), .3, nacht); r.toneMappingExposure = 1.02;
    wand.position.set(zx, 0, -2.3); wand.visible = !tunnel && !nacht; wand.material.opacity = .19 * (1 - w(.33, .37, t) * (1 - w(.54, .57, t))) * (t > .33 && t < .54 && !teil ? 0 : 1) * (bEin ? .0 : 1); boden.position.set(BX, tiefe, 0); boden.material.opacity = .26 * w(.52, .56, t);
    m.fertig(); return raum(t);
  };
  b.beiGroesse = aufbau; aufbau(b.r.domElement.clientWidth || 1, b.r.domElement.clientHeight || 1);
  return { stelle, m, haar, wickel, get hoch() { return hoch; } };
};
