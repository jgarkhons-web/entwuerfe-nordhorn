// Szenenleitung: mehrere Räume, je Raum eine Kamerafahrt. Alles ist eine reine Funktion von t (Scrollweg), auf (Eröffnung) und uhr (kleine Eigenbewegung).
// Haus: Fotostudio-Licht, Stoffe und Metallteile. Wird von der großen Szene und vom Kürzen-Regler benutzt.
window.Haus = async (b, { klein = false } = {}) => {
  const T = THREE, { r } = b; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
  // große Fläche oben, zwei Streifen, dunkle Fahnen für Kontrast im Metall
  const luft = b.studio([[[1, 9, 4], [9, 5], 6.5], [[-8, 2, 4], [1.6, 8], 8], [[8, 1.5, 3], [2.4, 7], 6], [[2, -1, 9], [5, 2.2], 2.2, 0xffe6c4], [[-3.4, 3, 7], [1.2, 6], 0], [[4.6, 0, 6.5], [.9, 7], 0], [[0, -8, 2], [9, 4], .9, 0xffc27a]], 0x6d6a66);
  const St = Stoff(b, { klein }), M = await Modell(b, window.MODELL), form = {}; b.szene.remove(M.alles); M.liste.forEach(l => form[l.name] = l.m.geometry);
  return { St,
    raum({ licht = [-6, 30, 34], kraft = 3.3, fuell = .55 } = {}) {
      const s = new T.Scene(), l = new T.DirectionalLight(0xfff0dc, kraft), f = new T.DirectionalLight(0xa9c8ff, fuell); s.environment = luft; s.environmentIntensity = .85;
      l.castShadow = true; l.shadow.mapSize.setScalar(klein ? 1024 : 2048); l.shadow.normalBias = .05; l.shadow.bias = -.0004; l.shadow.radius = 3; s.add(l, l.target, f, f.target); s.visible = false;
      return { s, l, f, k: new T.PerspectiveCamera(26, 1, .1, 500), ziele(x, y, z, halb) { const c = l.shadow.camera; l.target.position.set(x, y, z); l.position.set(x + licht[0], y + licht[1], z + licht[2]); f.target.position.set(x, y, z); f.position.set(x + 20, y - 6, z + 14); if (c.right !== halb) { c.left = c.bottom = -halb; c.right = c.top = halb; c.near = 1; c.far = 160; c.updateProjectionMatrix(); } } };
    },
    teil(n) { const m = new T.Mesh(form[n], M.stoff); m.castShadow = m.receiveShadow = true; return m; },
    viele(n, z) { const m = new T.InstancedMesh(form[n], M.stoff, z); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); return m; }
  };
};

window.Naehstube = async (canvas, { klein = false } = {}) => {
  const T = THREE, b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const { r } = b, { sin, cos, PI, min, max, exp } = Math, haus = await Haus(b, { klein }), { St } = haus; r.autoClear = false;
  const A = Reiss(St, haus, { klein }), { B, C, D } = Raeume(St, haus, { klein }), E = haus.raum({ licht: [-20, 40, 30] }), raeume = { A, B, C, D, E }, { weich, klemm } = St, hose = Hose(St, haus, { klein });
  { const boden = new T.Mesh(new T.PlaneGeometry(600, 600), new T.ShadowMaterial({ color: 0x5a3a00, opacity: .42 })); boden.rotation.x = -PI / 2; boden.receiveShadow = true; E.s.add(hose.g, boden); }
  const ease = x => { x = klemm(x); return x * x * x * (x * (x * 6 - 15) + 10); };

  // Kamera je Raum: [t, zielX, zielY, zielZ, Abstand, Drehung, Höhe, Neigung, versatzX, versatzY, Brennweite als Bildwinkel]
  const WEGE = {
    A: { quer: [[0, 0, 0, 0, 56, -7, -9, -35, .125, .262, 26], [.05, 0, 0, 0, 55, -6, -8, -35, .125, .262, 26], [.115, 0, .4, .5, 36, -16, 4, -12, .14, .08, 26], [.175, 0, .2, 1.6, 34, -42, 13, 9, .225, -.03, 26], [.255, 0, .2, 1.6, 33, -50, 17, 7, .225, -.03, 26], [.288, 0, 3, .9, 13, -24, 58, 2, .03, 0, 40], [.308, 0, 1.2, .35, 6.5, 0, 82, 0, 0, 0, 60], [.332, 0, -6, .35, 6, 0, 84, 0, 0, 0, 64], [.352, 0, -17, .1, 8, 6, 70, 8, 0, 0, 52], [.385, 0, -29.5, .2, 17, 32, 20, 50, .22, .06, 30], [.43, 0, -29.5, .2, 17.5, 38, 17, 48, .22, .06, 30], [.468, 0, -66, 0, 56, 0, 0, -14, 0, 0, 26], [1, 0, -66, 0, 56, 0, 0, -14, 0, 0, 26]],
      hoch: [[0, 0, 0, 0, 76, -5, -8, -29, .17, .12, 26], [.05, 0, 0, 0, 75, -5, -8, -29, .17, .12, 26], [.115, 0, .4, .5, 50, -14, 4, -14, .0, .16, 26], [.175, 0, .2, 1.6, 53, -40, 13, 4, -.08, .19, 26], [.255, 0, .2, 1.6, 52, -48, 17, 3, -.08, .19, 26], [.288, 0, 3, .9, 16, -24, 58, 2, 0, 0, 46], [.308, 0, 1.2, .35, 6.5, 0, 82, 0, 0, 0, 74], [.332, 0, -6, .35, 6, 0, 84, 0, 0, 0, 78], [.352, 0, -17, .1, 8, 6, 70, 8, 0, 0, 62], [.385, 0, -29.5, .2, 23, 32, 20, 62, .04, .16, 32], [.43, 0, -29.5, .2, 23.5, 38, 17, 60, .04, .16, 32], [.468, 0, -66, 0, 74, 0, 0, -14, 0, 0, 26], [1, 0, -66, 0, 74, 0, 0, -14, 0, 0, 26]] },
    B: { quer: [[.47, 1, 2.5, 0, 47, -34, 30, 0, .16, .10, 26], [.55, 0, 2, 0, 33, -30, 24, 0, .16, .12, 26], [.62, -1, 1.8, 0, 28, -22, 19, 0, .15, .12, 26], [.665, -1, 1.8, 0, 30, -20, 18, 0, -1.3, .12, 26]], hoch: [[.47, 1, 2.5, 0, 66, -34, 30, 0, .34, .2, 26], [.55, 0, 2, 0, 59, -30, 24, 0, .35, .2, 26], [.62, -1, 1.8, 0, 55, -22, 19, 0, .37, .2, 26], [.665, -1, 1.8, 0, 55, -20, 18, 0, -1.6, .2, 26]] },
    C: { quer: [[.62, 0, 1.5, 0, 54, -16, 24, 0, 1.2, .24, 26], [.67, 2, 1.8, 0, 52, -20, 25, 0, .06, .24, 26], [.735, 5, 1.8, 0, 46, -32, 20, 0, .10, .22, 26], [.785, 6, 1.8, 0, 46, -38, 20, 0, .1, -1.3, 26]], hoch: [[.62, 0, 1.5, 0, 60, -16, 26, 0, 1.4, .2, 26], [.67, 6, 1.8, 0, 60, -26, 28, 0, .12, .2, 26], [.74, 9, 1.8, 0, 56, -40, 24, 0, .1, .2, 26], [.785, 9, 1.8, 0, 52, -44, 24, 0, 0, -1.4, 26]] },
    D: { quer: [[.735, 0, 0, 0, 44, 30, 46, -14, .18, 1.4, 26], [.78, 0, .6, 0, 40, 26, 40, -8, .18, .24, 26], [.83, 0, .8, 0, 34, 14, 33, -5, .18, .24, 26], [.87, 0, .8, 0, 34, 12, 33, -5, .18, .24, 26]], hoch: [[.735, 0, 0, 0, 52, 34, 46, -14, 0, 1.3, 26], [.78, 0, .6, 0, 48, 30, 44, -12, 0, .16, 26], [.83, 0, .8, 0, 43, 14, 38, -9, 0, .16, 26], [.87, 0, .8, 0, 43, 12, 38, -9, 0, .16, 26]] },
    E: { quer: [[.87, 0, 25, 0, 50, 24, 4, 0, .27, .02, 26], [.93, 0, 22, 0, 54, 14, 6, 0, .27, .02, 26], [1, 0, 15.6, 0, 82, -22, 8, 0, .24, .01, 26]], hoch: [[.87, 0, 25, 0, 66, 24, 4, 0, 0, .23, 26], [.93, 0, 22, 0, 72, 14, 6, 0, 0, .23, 26], [1, 0, 16, 0, 126, -22, 8, 0, 0, .185, 26]] }
  };
  let W = 1, H = 1, quer = true, fahrt = {};
  b.beiGroesse = (w, h) => { W = w; H = h; quer = w > h * .95; fahrt = Object.fromEntries(Object.entries(WEGE).map(([n, x]) => [n, Fahrt(x[quer ? 'quer' : 'hoch'])])); for (const n in raeume) { raeume[n].k.aspect = w / h; } b.beiRahmen?.(); };
  const kamera = (n, t, blick, schatten) => { const R = raeume[n], c = fahrt[n](t), k = R.k; k.fov = c[9]; k.aspect = W / H; c[4] += blick[0] * 3.2; c[5] = max(-89, min(88, c[5] - blick[1] * 2.2)); stelleKamera(k, c, W, H); const sicht = c[3] * Math.tan(c[9] * PI / 360) * (quer ? 1 : 1); R.ziele(c[0], c[1], c[2], schatten || max(9, min(40, sicht * (quer ? 1.75 : 1.25)))); return { c, sicht }; };

  // Schieberweg des Vorhangs: t0..t1 öffnet (von über dem Bild bis weit darunter), vorher zu
  let bilder = [];
  b.stelle = (t, { auf = 1, uhr = 0, blick = [0, 0], tempo = 0, zug = 0 } = {}) => {
    bilder = []; const { c, sicht } = kamera('A', t, blick), halb = sicht * (quer ? max(1.95, .95 + .6 * W / H) : 1.3);
    const weg = t < .3 ? ease((t - .052) / .10) : 1 - ease((t - .425) / .04), naht = t < .3 ? klemm((t - .04) / .075) : 1 - klemm((t - .438) / .03), los = ease((t - .135) / .05) * (1 - .52 * ease((t - .262) / .03)) * (1 - ease((t - .34) / .02));
    let ms = 0, yc = c[1], weit = 50, wucht = 1;
    if (t < .05) ms = (1 - auf) ** 2.2 * (quer ? 62 : 76) + zug;
    else if (t > .4) { const oben = -66 + halb + 6, unten = -66 - halb * 2.6 - 10, auf1 = weich(.47, .545, t), zu = weich(.825, .865, t), auf2 = weich(.872, .925, t); ms = t < .45 ? 0 : oben + (unten - oben) * (t < .7 ? auf1 : t < .87 ? 1 - zu : auf2); weit = 46; }
    else { weit = 50 + (quer ? -12 : 34) * weich(.1, .17, t); wucht = 1 - weich(.08, .15, t); }
    if (t < .45 || t > .45) A.stelle({ ms, yc, sicht: halb + 3 + (t > .27 && t < .425 ? 60 : 0), weit, wucht, weg: klemm(weg), naht: klemm(naht), los, rollen: c[6], hauch: sin(uhr * 1.1) * los, schwung: sin(uhr * 1.5) * .035 * (1 - los) + tempo, zahn: t < .47 ? klemm((t - .368) / .09) : 0 });
    // ---- Räume hinter dem Vorhang
    if (t > .465 && t < .665) { kamera('B', t, blick); const n = max(0, t - .555) / .0042; B.stelle({ xf: -44 + 54 * weich(.487, .55, t), tief: weich(.545, .56, t), n: n + (n > 0 ? uhr * .8 : 0) }); bilder.push(B); }
    if (t > .62 && t < .785) { kamera('C', t, blick); C.stelle({ weit: -16 + 30 * weich(.625, .745, t) + sin(uhr * .9) * .12, uhr }); bilder.push(C); }
    if (t > .735 && t < .875) { kamera('D', t, blick); D.stelle({ zug: klemm((t - .762) / .066) * 6 }); bilder.push(D); }
    if (t > .865) { kamera('E', t, blick, 30); bilder.push(E); }
    [B, C, D, E].forEach(R => R.s.visible = bilder.includes(R)); if (A.s.visible) bilder.push(A);
  };
  b.male = () => { r.clear(); bilder.forEach((R, i) => { if (i) r.clearDepth(); r.render(R.s, R.k); }); };
  b.beiGroesse(canvas.clientWidth, canvas.clientHeight); b.A = A;
  // Griff des Schiebers in Bildschirm-Punkten; Mausweg in Schieberweg umrechnen (Achse ist im Bild geneigt)
  const gp = new T.Vector3(); b.griffort = () => { A.schieber.updateMatrixWorld(); gp.set(-1.2, -2, 1).applyMatrix4(A.schieber.matrixWorld).project(A.k); return [(gp.x + 1) * W / 2, (1 - gp.y) * H / 2]; };
  b.zugweg = (x, y) => { const c = fahrt.A(0), g = c[5] * PI / 180, e = H / (2 * c[3] * Math.tan(c[9] * PI / 360)); return (x * sin(g) - y * cos(g)) / e; };
  return b;
};
