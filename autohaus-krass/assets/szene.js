// Radaufhängung vorn: stellt alle Teile als reine Funktion von Scrollstelle t, Raddrehung und Federweg.
// Radachse = x (außen = +x), oben = y, 1 Einheit = 100 mm. Braucht three.klassisch.js, buehne.js, modell.js und rad.js.
window.weich = (a, e, x) => { x = Math.min(1, Math.max(0, (x - a) / (e - a))); return x * x * x * (x * (x * 6 - 15) + 10); };

window.Radszene = async (canvas, { klein = false } = {}) => {
  const T = THREE, { PI, sin, cos, asin, min, max } = Math, G = PI / 180, R = 3.17;
  const b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const { szene, kamera, r } = b, m = await Modell(b, window.MODELL), U = m.U, X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1);

  // ---- Zeitachse: was wann passiert (0..1 der Strecke)
  b.los = t => weich(.405, .475, t) * (1 - weich(.565, .63, t));                          // alles zerlegt
  const fort = t => weich(.24, .315, t) * (1 - weich(.695, .765, t));                      // Rad abgenommen
  const schraub = (t, i) => { const k = [0, 2, 4, 1, 3][i] * .006; return max(weich(.19 + k, .225 + k, t) * (1 - weich(.862 + k, .897 + k, t)), 0); }; // über Kreuz
  const biss = t => weich(.335, .352, t) * (1 - weich(.392, .41, t));                     // Beläge greifen
  b.glut = t => weich(.34, .366, t) * (1 - weich(.385, .425, t));
  b.taucht = t => { const x = (t - .632) / .072; return x <= 0 || x >= 1 ? 0 : .62 * sin(x * PI) ** 2; };  // Federweg beim Scrollen
  b.steht = t => max(1 - weich(.165, .21, t), weich(.855, .905, t));                      // Rad steht auf der Schrift
  // Drehung: [Rad, Nabe] in rad/s; sonst zieht es in die Ruhelage (Teilung, Versatz)
  b.tempo = t => t > .905 ? [-2.6, -2.6] : t > .09 && t < .178 ? [-1.5, -1.5] : t > .3 && t < .4 ? [0, -9 * (1 - weich(.334, .36, t))] : t > .45 && t < .57 ? [-.35, .3] : [0, 0];
  b.ruhe = t => t < .09 || t > .32 ? [PI, 0] : [PI * .4, PI * .2];

  // ---- Ziele der Zerlegung: x, y, z, Verzögerung 0..1
  const WEG = { Radschraube: [12.1, 0, 0, 0], Kappe: [10.6, 0, 0, .05], Felge: [8.9, 0, 0, .1], Reifen: [5.5, 0, 0, .16], Profil: [5.5, 0, 0, .16], Mutter: [2.75, 0, 0, .1], Sattel: [1.75, .62, -.55, .06], Belag: [1.75, .1, -.1, .14], Scheibe: [.75, 0, 0, .22],
    Nabe: [-1.15, 0, 0, .3], Lager: [-2.2, 0, 0, .36], Achsschenkel: [-3.0, -.35, 0, .4], Schlauch: [-.6, 1.5, -1.5, .1], Daempfer: [-4.75, -2.5, 0, .34], Kolbenstange: [-4.75, -1.75, 0, .3], Domlager: [-4.75, -1.0, 0, .22], Feder: [-6.75, -3.45, 0, .28],
    Kugelgelenk: [-5.1, -.75, 0, .42], Querlenker: [-7.3, -.95, 0, .38], Spurstange: [-7.6, -.9, .9, .34], Antriebswelle: [-8.3, .15, 0, .44] };
  const FEST = { Domlager: 1, Kolbenstange: 1, Feder: 1, Querlenker: 1, Antriebswelle: 1, Spurstange: 1 }, RAD = { Reifen: 1, Profil: 1, Felge: 1, Kappe: 1, Radschraube: 1 };
  m.liste.forEach(e => { e.w = WEG[e.art] || [0, 0, 0, 0]; e.rad = RAD[e.art]; e.dreh = e.rad || { Scheibe: 1, Nabe: 1, Mutter: 1, Antriebswelle: 1 }[e.art]; });

  // ---- Boden, Wand und Kontaktschatten
  const flaeche = (g, d) => { const f = new T.Mesh(new T.PlaneGeometry(g, g), new T.ShadowMaterial({ color: d, transparent: true, depthWrite: false })); f.receiveShadow = true; szene.add(f); return f; };
  const boden = flaeche(60, 0x1a1204), wand = flaeche(70, 0x0a0c08); boden.rotation.x = -PI / 2; boden.position.y = -R - .004;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const cx = cv.getContext('2d');
  cx.filter = 'blur(26px)'; cx.fillStyle = 'rgba(20,14,2,.62)'; cx.fillRect(74, 78, 108, 100); cx.filter = 'blur(7px)'; cx.fillStyle = 'rgba(12,8,0,.92)'; cx.fillRect(95, 112, 66, 32);
  const fleck = new T.Mesh(new T.PlaneGeometry(7.4, 7.4), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false })); fleck.rotation.x = -PI / 2; fleck.position.y = -R; szene.add(fleck);

  // ---- Studio: dreht sich mit der Kamera mit, damit Metall in jeder Ansicht Lichtkanten hat
  b.studio([[[0, 9, 2.5], [11, 6], 5], [[8.5, 2.6, -3.5], [4.4, 8], 3.6], [[-8, 2.5, 1.5], [1.6, 9], 8.5], [[3.2, 1.8, 9], [1.3, 8], 5], [[-3, 4.5, -8.5], [9, 2.6], 5.5], [[-9, -1, -5], [4, 5], 1.6], [[0, -8, 2], [12, 9], .95, 0xffe2a0]], 0x2c2e2a);
  r.toneMapping = T.ACESFilmicToneMapping;
  const haupt = new T.DirectionalLight(0xfff3e2, 2.6), kante = new T.DirectionalLight(0xdfeee8, 1.4), fuell = new T.HemisphereLight(0xffffff, 0x8a7430, .5), glut = new T.PointLight(0xff5a14, 0, 5, 1.6); haupt.castShadow = true;
  haupt.shadow.mapSize.setScalar(klein ? 1024 : 2048); haupt.shadow.bias = -.0004; haupt.shadow.normalBias = .02; haupt.shadow.radius = 4; glut.position.set(.55, .75, -.55); szene.add(haupt, haupt.target, kante, kante.target, fuell, glut);
  const RAUM = { gelb: [.95, .52, .06], schwarz: [.02, .03, .026], gruen: [.02, .075, .05], rot: [.55, .06, .02] }, bodenfarbe = new T.Color();

  // ---- Kamera: t, Ziel x y z, Abstand, Drehung, Höhe, Neigung (Grad), Versatz x y (Anteil des Bildes)
  const QUER = Fahrt([[0, -.35, .7, 0, 23.2, 55, 4.5, 0, 0, 0], [.055, -.35, .7, 0, 22.6, 51, 4.5, 0, 0, 0], [.13, 0, .4, 0, 19.5, 17, 5, 0, .2, 0], [.165, 0, .4, 0, 18.6, 25, 5, 0, .2, 0],
    [.215, .3, .35, 0, 11.5, 80, 4, 0, 0, 0], [.258, .5, .98, 0, 9.4, 90, 2.4, 0, 0, 0], [.292, .5, .98, 0, 7.6, 90, 3, 0, 0, 0], [.318, .2, .55, -.15, 8.6, 74, 7, 0, -.13, 0], [.345, .1, .42, -.1, 9.4, 62, 9, 0, -.21, .015], [.395, .1, .42, -.1, 8.9, 54, 7, 0, -.21, .015],
    [.48, 4, -.1, 0, 25, 45, 11, 0, 0, .19], [.55, 3.6, -.1, 0, 25, 39, 9, 0, 0, .19], [.625, -1.5, 1.75, 0, 16.8, 42, 5, 0, -.12, 0], [.695, -1.5, 1.75, 0, 16.2, 32, 3, 0, -.12, 0],
    [.77, -1.5, -.15, .1, 14.5, -42, 13, 0, .19, .07], [.83, -1.4, -.15, .1, 13.6, -54, 9, 0, .19, .07], [.885, .2, .1, 0, 15.5, 66, 5, 0, .06, 0], [.94, -.3, .5, 0, 21.4, 66, 4, 0, .13, 0], [1, -.3, .5, 0, 21, 62, 4, 0, .13, 0]]);
  const HOCH = Fahrt([[0, -.35, 1.2, 0, 26.5, 57, 5, 0, 0, 0], [.055, -.35, 1.2, 0, 26, 53, 5, 0, 0, 0], [.13, 0, .9, 0, 21.5, 20, 5, 0, .08, 0], [.165, 0, .9, 0, 20.5, 28, 5, 0, .08, 0],
    [.215, .3, .35, 0, 15.5, 82, 4, 0, 0, 0], [.258, .5, .98, 0, 10, 90, 2.4, 0, 0, 0], [.292, .5, .98, 0, 8.4, 90, 3, 0, 0, 0], [.32, .2, .5, -.15, 13, 72, 8, 0, 0, -.06], [.345, .1, .42, -.1, 15.4, 62, 10, 0, 0, -.1], [.395, .1, .42, -.1, 14.6, 54, 8, 0, 0, -.1],
    [.48, 4.5, 0, 0, 46, 52, 13, -77, .06, .09], [.55, 4.3, 0, 0, 46, 47, 11, -77, .06, .09], [.625, -1.6, 2.1, 0, 25, 40, 5, 0, -.13, .09], [.695, -1.6, 2.1, 0, 24.4, 30, 3, 0, -.13, .09],
    [.77, -1.6, -.2, .1, 20, -42, 14, 0, .02, -.185], [.83, -1.5, -.2, .1, 19, -54, 10, 0, .02, -.185], [.885, .2, .3, 0, 21, 66, 5, 0, 0, 0], [.94, -.3, .9, 0, 25.4, 68, 4, 0, 0, 0], [1, -.3, .9, 0, 25, 64, 4, 0, 0, 0]]);

  let vw = canvas.clientWidth || 1, vh = canvas.clientHeight || 1; b.beiGroesse = (w, h) => { vw = w; vh = h; b.beiRahmen?.(); };
  const p = new T.Vector3(), q = new T.Quaternion(), dq = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3(), AX = new T.Vector3(m.info.AX[0], m.info.AX[2], 0);

  // z: { t, rad, nabe, zeit, blick:[x,y], fuss: Pixel von oben, auf denen das Rad steht, raum:[von,nach,mischung], roll: Anfahrt des Rads in z, schub: Abstand der übrigen Teile entlang der Achse, bolz: Schrauben draußen 0..1, feder: Federweg, kam: feste Kamera, ohne: Teile weglassen }
  b.stelle = ({ t, rad = 0, nabe = rad, zeit = 0, blick = [0, 0], fuss = null, raum = ['gelb', 'gelb', 0], roll = 0, schub = 0, bolz = 0, feder = 0, kam = null, ohne = null }) => {
    const E = b.los(t), ab = fort(t), hoch = vw / vh < 1.05, bs = biss(t);
    const imFahrwerk = weich(.6, .635, t) * (1 - weich(.7, .73, t)), klapper = weich(.765, .79, t) * (1 - weich(.825, .85, t));
    const c = feder + b.taucht(t) + imFahrwerk * .05 * (1 + sin(zeit * 2.6)), d3 = v.copy(AX).multiplyScalar(c), dx = d3.x, dy = d3.y; b.hub = c;
    const wl = asin(min(.9, c / 3.27)), wa = asin(min(.9, c / 5.4)), ws = asin(min(.9, c / 2.86)), r1 = sin(zeit * 31) * klapper, r2 = sin(zeit * 37 + 1) * klapper;
    for (const e of m.liste) {
      const w = e.w, los = weich(w[3] * .55, w[3] * .55 + .55, E); p.copy(e.p); q.copy(e.q); s.copy(e.s);
      if (e.rad) {
        p.x += ab * (17 + (w[0] - 17) * los);
        if (e.art === 'Radschraube') { const a = schraub(t, e.nr), o = weich(0, 1, bolz * 1.6 - [0, 2, 4, 1, 3][e.nr] * .15); p.x += o * 7 + a * (1 - ab) * 1.15 + a * ab * (1 - los) * 4; q.premultiply(dq.setFromAxisAngle(X, -(a * (1 - ab) + o) * 19)); }
        p.z += roll;
      } else { p.x += w[0] * los - schub; p.y += w[1] * los; p.z += w[2] * los; }
      if (e.art === 'Belag') p.x += (e.nr ? 1 : -1) * (.016 - bs * .013) + (e.nr ? -.75 : .75) * los;
      if (!FEST[e.art]) { p.x += dx; p.y += dy; }
      else if (e.art === 'Feder') { s.y = 1 - c / 2.638; }
      else if (e.art === 'Querlenker') q.premultiply(dq.setFromAxisAngle(Z, wl + r1 * .004));
      else if (e.art === 'Antriebswelle') { p.x += -5.4 * (1 - cos(wa)); p.y += 5.4 * sin(wa); q.premultiply(dq.setFromAxisAngle(Z, wa)); }
      else if (e.art === 'Spurstange') { p.y += 2.86 * sin(ws) + r1 * .03; p.x += r2 * .012; q.premultiply(dq.setFromAxisAngle(Z, ws)); }
      if (e.art === 'Kugelgelenk') { p.y += r2 * .025; q.premultiply(dq.setFromAxisAngle(Z, r1 * .02)); }
      if (e.dreh) { const a = e.rad ? rad : nabe; if (e.rad && e.art === 'Radschraube') { p.y -= dy; const y = p.y, z0 = p.z - roll, co = cos(a), si = sin(a); p.y = y * co - z0 * si + dy; p.z = y * si + z0 * co + roll; } q.multiply(dq.setFromAxisAngle(X, a)); }
      if (ohne?.test(e.name)) s.setScalar(0);
      m.setze(e, p, q, s);
    }
    m.fertig();

    // ---- Kamera
    const k = kam ? [...kam] : (hoch ? HOCH : QUER)(t), eng = hoch ? max(1, .462 / (vw / vh)) : max(1, 1.6 / (vw / vh)); k[3] *= eng; k[4] += blick[0] * 2.6; k[5] += blick[1] * 1.6;
    if (hoch && !kam) { const kurz = min(1.6, max(0, (vw / vh - .48) / .116)) * (1 - b.steht(t)); k[3] *= 1 + .16 * kurz; k[8] += kurz * (E * .07 - .04 * (1 - E)); } // niedriges Handy, Tablet: Modell kleiner, weg von der Schrift
    stelleKamera(kamera, k, vw, vh); kamera.near = t > .2 && t < .33 ? .05 : max(.3, k[3] * .12); kamera.far = k[3] + 60; kamera.updateMatrixWorld();
    const st = b.steht(t);
    if (!kam && fuss !== null && st > 0) { // Aufstandspunkt genau auf die Oberkante der Buchstaben legen
      kamera.setViewOffset(vw, vh, -k[7] * vw, 0, vw, vh); p.set(0, -R + dy, 0).project(kamera); const soll = (fuss - (1 - p.y) / 2 * vh) / vh; kamera.setViewOffset(vw, vh, -k[7] * vw, -(k[8] + (soll - k[8]) * st) * vh, vw, vh);
    }
    kamera.updateProjectionMatrix();

    // ---- Licht läuft mit der Kamera, Farbe kommt vom Raum
    const az = k[4] * G, [von, nach, mi] = raum, A = RAUM[von], B = RAUM[nach], hell = (von === 'gelb' ? 1 - mi : 0) + (nach === 'gelb' ? mi : 0), weit = min(16, max(4.6, k[3] * .42));
    szene.environmentRotation.set(0, az, 0); const um = (o, a, h, l) => o.position.set(k[0] + l * cos(h) * sin(az + a), k[1] + l * sin(h), k[2] + l * cos(h) * cos(az + a));
    haupt.target.position.set(k[0], k[1], k[2]); um(haupt, -.62, .95, 26); const sc = haupt.shadow.camera; sc.left = sc.bottom = -weit; sc.right = sc.top = weit; sc.near = 2; sc.far = 60; sc.updateProjectionMatrix();
    kante.target.position.copy(haupt.target.position); um(kante, 2.5, .5, 20);
    bodenfarbe.setRGB(A[0] + (B[0] - A[0]) * mi, A[1] + (B[1] - A[1]) * mi, A[2] + (B[2] - A[2]) * mi); fuell.groundColor.copy(bodenfarbe); fuell.color.setRGB(1, 1, 1).lerp(bodenfarbe, .25);
    haupt.intensity = 1.9 + hell * .7; kante.intensity = 2.6 - hell * 1.5; fuell.intensity = .35 + hell * .75; szene.environmentIntensity = .72 + hell * .2; r.toneMappingExposure = .98;
    const g = b.glut(t) * (.94 + .06 * sin(zeit * 9)); U.uGlut.value = g; glut.intensity = g * 9;
    boden.material.opacity = st * .3; fleck.material.opacity = st; fleck.position.set(dx, dy - R, roll); boden.position.y = dy - R - .004; fleck.visible = boden.visible = st > 0;
    const wd = max(imFahrwerk, klapper) * .22; wand.visible = wd > 0; wand.material.opacity = wd; if (wd) { v.set(sin(az), 0, cos(az)); wand.position.set(k[0], k[1], k[2]).addScaledVector(v, -5.2); wand.quaternion.setFromAxisAngle(p.set(0, 1, 0), az); }
    U.uLos.value = max(weich(.25, .75, ab), E); U.uNebel.value.set(bodenfarbe.r ** .4545, bodenfarbe.g ** .4545, bodenfarbe.b ** .4545, .4 * E); U.uWeite.value.set(k[3] + 1, k[3] + 15);
  };
  b.R = R; b.r.compile(szene, kamera); return b;
};
