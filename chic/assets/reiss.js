// Raum A: die Jeans-Wand mit Messing-Reißverschluss. Alles hängt an einer Kurve: unter dem Schieber gerade (zu), im Schieber laufen
// die Reihen auseinander, darüber öffnet sich das V. Zähne sitzen in gleichem Abstand AUF der Kurve, darum greifen sie wirklich ineinander.
window.Reiss = (St, haus, { klein = false } = {}) => {
  const { T, gitter, netz, denim, weich, klemm, stiche, stichForm, garn } = St, { sin, cos, exp, sqrt, floor, ceil, min, max, abs, asinh, sinh, PI } = Math, G = PI / 180;
  const R = haus.raum(), welt = R.s, P = .76, DS = .1, S0 = -1.6, NT = 1200, kx = new Float32Array(NT), ky = new Float32Array(NT), kw = new Float32Array(NT);
  let w2 = 0;
  const kurveBauen = a => { if (a === w2) return; w2 = a; let x = 0, y = S0; for (let i = 0; i < NT; i++) { const s = S0 + i * DS, w = 30 * G * weich(-1.5, .6, s) + (a - 30 * G) * weich(1.3, 9, s); kw[i] = w; kx[i] = x; ky[i] = y; x += sin(w) * DS; y += cos(w) * DS; } };
  const k = { x: 0, y: 0, w: 0 }, kurve = s => { if (s <= S0) { k.x = k.w = 0; k.y = s; return; } const q = min(NT - 1.001, (s - S0) / DS), i = q | 0, f = q - i; k.x = kx[i] + (kx[i + 1] - kx[i]) * f; k.y = ky[i] + (ky[i + 1] - ky[i]) * f; k.w = kw[i] + (kw[i + 1] - kw[i]) * f; };
  const glocke = (x, b) => exp(-x * x / b / b);
  // Oberseite der Stoffbahn quer zum Reißverschluss: Bruchkante, zwei Steppnähte, Kappnaht
  const profil = u => u < 2 ? .28 + .24 * sqrt(max(0, 1 - (1 - (u - 1.75) / .25) ** 2)) : .52 - .10 * weich(4.4, 7, u) - .09 * (glocke(u - 2.7, .16) + glocke(u - 3.9, .16)) + .30 * (weich(12.25, 12.6, u) - weich(14.75, 15.1, u)) - .09 * (glocke(u - 13, .16) + glocke(u - 14.3, .16));
  const g = u => u < 2.5 ? 1 : .2 + .8 * exp(-(u - 2.5) / 3.4);
  let ms = 0, wucht = 0;
  const falte = (sd, u, s, m) => { const o = weich(1, 13, s) * wucht, z = weich(4.5, 9, u); return o * (2.1 * exp(-u / 5) + 1.5 * sin(.40 * u + .20 * s + sd) * (1 - exp(-u / 7)) * exp(-u / 46)) + z * (.34 * sin(.19 * u + .13 * m + sd * 2) * sin(.10 * m - .08 * u) + .10 * sin(.7 * u - .31 * m)); };
  const winkel = (u, w, s) => { const a = weich(1.2, 3.6, u); return (w * (1 - a) + (a ? w2 * weich(-4 - .55 * u, 8 + .75 * u, s) * a : 0)) * g(u); }; // außen biegt sich der Stoff weicher
  // Ort eines Stoffpunkts (Seite, Abstand quer, Meter längs)
  const ort = (sd, u, m, z, o) => { const s = m - ms; kurve(s); const w = k.w; let x = sd * k.x, y = ms + k.y, v = 0; const n = ceil(u / 1.4), d = u / n; for (let i = 0; i < n; i++) { v = (i + .5) * d; const a = winkel(v, w, s); x += sd * cos(a) * d; y -= sin(a) * d; } return o.set(x, y, z + falte(sd, u, s, m)); };

  // ---- Stoffbahnen und Band
  const unten = [[3.4, .06], [2.4, .06], [1.95, .08], [1.8, .16], [1.75, .27]], oben = [1.78, 1.86, 2, 2.2, 2.45, 2.58, 2.7, 2.82, 3, 3.3, 3.6, 3.78, 3.9, 4.02, 4.2, 4.6, 5.2, 6, 7, 8, 9, 10, 11, 11.8, 12.2, 12.4, 12.6, 12.85, 13, 13.15, 13.6, 14.1, 14.3, 14.5, 14.75, 14.95, 15.15, 15.7, 16.6, 18, 19.6, 21.4, 23.4, 25.6, 28, 31, 35, 40, 46, 54, 64, 76];
  const spalten = [...unten, ...oben.map(u => [u, profil(u)])], knoten = [...new Set(spalten.map(e => e[0]))].sort((a, c) => a - c), wo = spalten.map(e => knoten.indexOf(e[0]));
  const ab = spalten.map(([u], i) => i < 5 ? 1 : max(1.15 * glocke(u - 1.9, .28), .55 * glocke(u - 3.3, .5), .95 * glocke(u - 12.5, .22), .95 * glocke(u - 14.9, .22), .45 * glocke(u - 13.65, .5), .06));
  const NV = klein ? 96 : 156, stoff = denim(), bandstoff = denim({ dunkel: 0x0f1c38, hell: 0x223a68, weiss: 0x34507f, wasch: .3, mass: 2.4, fisch: .65, abrieb: .2, tiefe: .7 }), bu = [0, .12, .5, 1, 1.5, 2, 2.6];
  const bahn = [-1, 1].map(sd => { const t = gitter(spalten.length, NV, { um: sd < 0 }), h = new T.Group(); h.add(netz(t, stoff)); welt.add(h); return Object.assign(t, { sd, h }); });
  const band = [-1, 1].map(sd => { const t = gitter(bu.length, NV, { um: sd < 0 }); welt.add(netz(t, bandstoff)); return Object.assign(t, { sd }); });
  const dx = new Float32Array(knoten.length), dy = new Float32Array(knoten.length);
  const legeBahnen = (lo, hi) => {
    const a = asinh(lo / 6), e = asinh(hi / 6);
    for (let v = 0; v < NV; v++) {
      const s = 6 * sinh(a + (e - a) * v / (NV - 1)), m = ms + s; kurve(s); const w = k.w, X = k.x, Y = ms + k.y;
      let x = 0, y = 0, vor = 0; for (let j = 0; j < knoten.length; j++) { const n = max(1, ceil((knoten[j] - vor) / 1.4)), d = (knoten[j] - vor) / n; for (let i = 0; i < n; i++) { const q = winkel(vor + (i + .5) * d, w, s); x += cos(q) * d; y -= sin(q) * d; } dx[j] = x; dy[j] = y; vor = knoten[j]; }
      for (const t of bahn) for (let c = 0, i = v * t.nu * 3; c < t.nu; c++, i += 3) { const j = wo[c], u = spalten[c][0]; t.P[i] = t.sd * (X + dx[j]); t.P[i + 1] = Y + dy[j]; t.P[i + 2] = spalten[c][1] + falte(t.sd, u, s, m); t.W[i] = t.sd * u; t.W[i + 1] = m; t.W[i + 2] = ab[c]; }
      for (const t of band) for (let c = 0, i = v * t.nu * 3; c < t.nu; c++, i += 3) { const u = bu[c]; t.P[i] = t.sd * (X + cos(w) * u); t.P[i + 1] = Y - sin(w) * u; t.P[i + 2] = falte(t.sd, u, s, m) * (u < 1.3 ? 1 : 1); t.W[i] = t.sd * u; t.W[i + 1] = m; t.W[i + 2] = u < .2 ? .6 : 0; }
    }
    bahn.forEach(t => t.fertig()); band.forEach(t => t.fertig());
  };

  // ---- Zähne, Stiche, Nieten
  const NZ = 420, zahn = haus.viele('Zahn', NZ), ZL = -39; welt.add(zahn); // ZL: dieser rechte Zahn fehlt später
  const NS = 1300, naht = stiche(NS, stichForm(), garn()); welt.add(naht);
  const niete = haus.viele('Niete', 4); welt.add(niete); const NIETEN = [[-1, 13.65, -10], [1, 13.65, -10], [-1, 13.65, 15], [1, 13.65, 15]];
  const M4 = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), p = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3(), p3 = new T.Vector3(), eins = new T.Vector3(1, 1, 1), Z = new T.Vector3(0, 0, 1), Y = new T.Vector3(0, 1, 0), t1 = new T.Vector3(), n1 = new T.Vector3();
  const zahnlage = (sd, m, pos, qu) => { const s = m - ms; kurve(s); pos.set(sd * k.x, ms + k.y, falte(sd, 0, s, m)); qu.setFromAxisAngle(Z, -sd * k.w); if (sd > 0) qu.multiply(q2.setFromAxisAngle(Y, PI)); };
  const zufall = i => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  const legeTeile = (lo, hi, auf) => {
    let n = 0; for (const sd of [-1, 1]) for (let i = ceil((ms + lo) / P); i * P < ms + hi && n < NZ; i++) { if (sd > 0 && i === ZL) continue; zahnlage(sd, (i + (sd > 0 ? .5 : 0)) * P, p, q); zahn.setMatrixAt(n++, M4.compose(p, q, eins)); }
    zahn.count = n; zahn.instanceMatrix.needsUpdate = true; n = 0;
    const setz = (sd, u, m, du, dm, los, nr) => { if (n >= NS) return; const z = profil(u); ort(sd, u - du, m - dm, z, p1); ort(sd, u + du, m + dm, z, p2); ort(sd, u + .25, m, z, p3); p.addVectors(p1, p2).multiplyScalar(.5); t1.subVectors(p2, p1); n1.subVectors(p3, p).cross(t1); if (n1.z < 0) n1.negate(); const h = bahn[sd < 0 ? 0 : 1].h;
      if (los > 0) { const f = klemm(los * 1.9 - zufall(nr) * .9); if (f >= 1) return; if (f > 0) { const e = f * f; p.x += (zufall(nr + 1) - .5) * 16 * e + sd * 5 * e; p.y += (zufall(nr + 2) - .3) * 14 * e; p.z += (3 + 20 * zufall(nr + 3)) * f * (1.2 - .2 * f); q.setFromAxisAngle(n1.normalize(), f * 9 * (zufall(nr + 4) - .5)); t1.applyQuaternion(q); n1.applyAxisAngle(Y, f * 7 * zufall(nr + 5)); } naht.setze(n++, p, t1, n1, 1 - f ** 5); return; }
      p.applyMatrix4(h.matrix); naht.setze(n++, p, t1, n1); };
    const T1 = 1.12, a = ceil((ms + lo) / T1), e = floor((ms + hi) / T1);
    for (const sd of [-1, 1]) for (const [u, frei] of [[2.7, 1], [3.9, 1], [13, 0], [14.3, 0]]) for (let i = a; i <= e; i++) { if (frei && auf >= 1) break; setz(sd, u, i * T1, 0, .3, frei ? auf : 0, i * 13 + u * 100 + sd * 7); }
    // Tascheneingriff: zwei Bogennähte von der Niete nach außen
    if (ms + lo < 6) for (const sd of [-1, 1]) for (const v of [0, 1.25]) for (let i = 0; i < 26; i++) { const c = i / 26, u = 15.9 + 22 * c, m = -10.4 - v - 9 * c ** 1.7; setz(sd, u, m, .3 * .92, -.3 * .55 * c ** .7, 0, i); }
    naht.fertig(n);
    NIETEN.forEach(([sd, u, m], i) => { ort(sd, u, m, .82, p).applyMatrix4(bahn[sd < 0 ? 0 : 1].h.matrix); const da = m > ms + lo - 3 && m < ms + hi; niete.setMatrixAt(i, M4.compose(p, q.identity(), da ? eins : p1.set(0, 0, 0))); }); niete.instanceMatrix.needsUpdate = true;
  };

  // ---- Schieber
  const schieber = new T.Group(), teile = {}; welt.add(schieber); for (const n of ['Boden', 'Steg', 'Deck', 'Buegel', 'Griff']) schieber.add(teile[n] = haus.teil(n));
  const alt = haus.teil('Zahn'); welt.add(alt);
  const grund = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ color: 0x0a1430, opacity: .38 })); grund.position.z = -7; grund.receiveShadow = true; welt.add(grund);

  let merk = '';
  // z: { ms Schieberort, yc Bildmitte, sicht halbe Bildhöhe, weit V-Winkel, weg Stoffbahnen 0..1, los Zerlegung 0..1, rollen Kameraneigung, schwung, zahn 0..1 }
  R.stelle = z => {
    ms = z.ms; kurveBauen((z.weit ?? 50) * G); wucht = z.wucht ?? 1;
    const lo = max(-190, z.yc - z.sicht - ms), hi = max(lo + 12, min(112, (z.yc + z.sicht - ms) / (z.yc + z.sicht > ms ? .62 : 1)));
    R.s.visible = z.yc - z.sicht * 1.75 < ms; if (!R.s.visible) return;
    const da = z.weg < 1; bahn.forEach(t => { t.h.visible = da; t.h.position.set(t.sd * 62 * z.weg ** 1.5, -6 * z.weg, 9 * sin(PI * z.weg)); t.h.rotation.y = t.sd * -.5 * z.weg; t.h.rotation.z = t.sd * -.16 * z.weg; t.h.updateMatrix(); });
    const s = [ms, lo, hi, w2, wucht].map(x => x.toFixed(3)).join(); if (s !== merk) { legeBahnen(lo, hi); } const s2 = s + z.weg.toFixed(4) + z.naht.toFixed(4); if (s2 !== R.merk2) legeTeile(lo, hi, z.naht); merk = s; R.merk2 = s2;
    naht.visible = z.naht < 1; grund.material.opacity = .38 - .26 * min(1, z.los); schieber.position.set(0, ms, 0); const e = z.los, t = teile, h = z.hauch || 0;
    t.Boden.position.set(0, 0, -2.5 * e); t.Steg.position.set(0, .5 * e, 1.75 * e + h * .1); t.Deck.position.set(0, 0, 3.9 * e - h * .1); t.Buegel.position.set(0, .3 * e, 6.0 * e + h * .15); t.Griff.position.set(0, -.35 - .4 * e, 1.02 + 7.3 * e - h * .2);
    t.Griff.rotation.set((-.05 + z.schwung * .5) * (1 - e) + .12 * e, .25 * e, (z.rollen * G * .96 + z.schwung) * (1 - e * .4));
    // ein Zahn fällt heraus, die Lücke bleibt
    const a = z.zahn; zahnlage(1, (ZL + .5) * P, p, q);
    alt.visible = a < 1; alt.position.copy(p).add(p1.set(-.3 * a, -8 * a * a, 9 * a * (1.15 - a * .4))); alt.quaternion.copy(q).multiply(q2.setFromAxisAngle(p2.set(.5, .6, .62).normalize(), a * 7));
  };
  R.schieber = schieber; R.stoff = stoff; R.ZAHNORT = (ZL + .5) * P; return R;
};
