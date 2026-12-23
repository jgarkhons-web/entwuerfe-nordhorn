// Die ganze Jeans, in Zentimetern gebaut (Bund 104, Schritt 76, Saum 0) und mit K in Szenen-Einheiten gebracht.
// Jede Hälfte ist ein Schlauch: unten Bein, über dem Schritt flacht die Innenseite zur Mittelnaht ab. kuerze(c): c Zentimeter kürzer, 8 passt.
window.Hose = (St, haus, { klein = false, schuhe = true } = {}) => {
  const { T, gitter, netz, denim, weich, klemm, stiche, stichForm, garn, faden } = St, { sin, cos, exp, abs, min, max, PI, hypot, sqrt, floor, ceil } = Math, K = .29, G = PI / 180;
  const g = new T.Group(), stoff = denim({ wasch: .16 }), GARN = garn(), v3 = (x, y, z) => new T.Vector3(x, y, z), glocke = (x, b) => exp(-x * x / b / b);
  //        y    a     vorn  hinten  cx    rx    vorn  hinten
  const F = [[0, 24, 12, 13, 15.6, 9.6, 10.6, 11.4], [12, 24, 12, 13, 15.2, 9.0, 9.8, 10.8], [28, 24, 12, 14, 14.5, 8.7, 9.3, 10.6], [44, 24, 12, 14, 13.6, 9.2, 10.4, 9.8], [58, 24, 12, 15, 12.9, 10.4, 11.6, 11.8], [70, 24.2, 12.4, 17, 12.4, 11.7, 12.6, 14.6], [78, 24.6, 12.6, 18, 12.2, 12.2, 12.8, 16.4], [86, 24.2, 12.4, 17.4, 12, 12.2, 12.6, 17], [95, 21.6, 11.8, 14.4, 11, 10.8, 12, 14.4], [104, 19.4, 11.4, 12.2, 10, 9.4, 11.4, 12.2]];
  const form = y => { let i = 0; while (i < F.length - 2 && y > F[i + 1][0]) i++; const a = F[i], c = F[i + 1], p = F[i - 1] || a, n = F[i + 2] || c, h = c[0] - a[0], x = klemm((y - a[0]) / h), x2 = x * x, x3 = x2 * x; return a.map((_, k) => { const m0 = p === a ? (c[k] - a[k]) : (c[k] - p[k]) / (c[0] - p[0]) * h, m1 = n === c ? (c[k] - a[k]) : (n[k] - a[k]) / (n[0] - a[0]) * h; return (2 * x3 - 3 * x2 + 1) * a[k] + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * c[k] + (x3 - x2) * m1; }); };
  let saum = 3, zuviel = 0; const fo = {}; const holform = y => fo[(y * 50 | 0)] ||= form(y);
  // Punkt auf dem Stoff: sd Seite, w Winkel (0 außen, 90° vorn, 180° innen), y Höhe, d Abstand nach außen
  const punkt = (sd, w, y, d, o) => {
    const f = holform(y), c = cos(w), s = sin(w), vorn = s > 0, u = weich(69, 80, y), bz = vorn ? f[2] : f[3], lz = vorn ? f[6] : f[7]; let x = f[4] + f[5] * c, z = lz * s;
    x += ((c > 0 ? f[1] * c : 0) - x) * u; z += (bz * s - z) * u; const ph = sd * 1.7;
    let r = d; const fr = weich(-.1, .8, s), rest = y - saum;
    r += .75 * glocke(y - 79, 9) * fr * sin((y - 79 + abs(x - 3) * .42) * .92 + ph) * weich(2, 8, x); // Sitzfalten strahlen vom Schritt
    r += .55 * glocke(y - 45, 9) * (1 - fr * .75) * sin(y * .78 + 1.6 * sin(w * 1 + ph)) + .45 * glocke(y - 47, 6) * fr; // Knie
    r += .42 * sin(w * 2 + y * .11 + ph) * weich(72, 55, y) + .30 * sin(w * 3 - y * .19 + ph * 2) * weich(74, 50, y);
    r += .5 * glocke(y - 66, 6) * weich(.2, -.9, c) * sin(y * .95 + s * 2); // innen am Schritt
    if (rest < 34) { const t = .30 * exp(-rest / 9) + .12 * exp(-rest / 16), q = sin(rest * .98 + 1.15 * sin(w + ph) + .5 * sin(2 * w)); r += (zuviel * t * 1.1 + .30 * exp(-rest / 14)) * (q > 0 ? q ** .8 : -1.15 * (-q) ** 1.4) + zuviel * .10 * exp(-rest / 7); }
    r += .16 * (glocke(w, .10) - .8 * glocke(w - .19, .05)) * (y < 99 ? 1 : 0); // Kappnaht außen
    const n = hypot(c, s * .9) || 1; x += c / n * r * (1 - u * (c < 0 ? 1 : 0)); z += s / n * r; return o.set(sd * x * K, y * K, z * K);
  };
  // ---- Beine
  const NU = klein ? 57 : 97, NV = klein ? 100 : 176, OBEN = 100, p = v3(), beine = [-1, 1].map(sd => { const t = gitter(NU, NV, { ring: true, um: sd < 0 }), hell = [];
    const ix = t.g.index.array, neu = []; // Innenwand über dem Schritt weglassen
    const wi = u => u / (NU - 1) * 2 * PI, reihe = v => { const a = v / (NV - 1); return a < .45 ? OBEN - (OBEN - 44) * a / .45 : 44 - (44 - saum) * (a - .45) / .55; };
    for (let i = 0; i < ix.length; i += 6) { const q = i / 6, v = floor(q / (NU - 1)), u = q % (NU - 1), w = wi(u + .5) / G; if (reihe(v) > 81.5 && w > 92 && w < 268) continue; for (let k = 0; k < 6; k++) neu.push(ix[i + k]); } t.g.setIndex(neu); g.add(netz(t, stoff)); return Object.assign(t, { sd, wi, reihe }); });
  const legeBein = t => { let k = 0; for (let v = 0; v < NV; v++) { const y = t.reihe(v), a = v / (NV - 1), mat = a < .45 ? y : 44 - (44 + 5 - zuviel * 0) * (a - .45) / .55; for (let u = 0; u < NU; u++, k += 3) { const w = t.wi(u), s = sin(w); punkt(t.sd, w, y, 0, p); t.P[k] = p.x; t.P[k + 1] = p.y; t.P[k + 2] = p.z; t.W[k] = t.sd * w * 6.2; t.W[k + 1] = mat * .62; t.W[k + 2] = .50 * weich(.25, .95, s) * glocke(y - 64, 19) + .42 * glocke(y - 46, 8) * weich(.2, .9, s) + .8 * glocke(w, .05) + .5 * glocke(w - .19, .03); } } t.fertig(); };
  // ---- Bänder rundum: Bund und Säume als Profil (Abstand, Höhe)
  const ring = (nu, profil, um) => { const t = gitter(nu, profil.length, { ring: true, um }); g.add(netz(t, stoff)); return Object.assign(t, { profil }); };
  const bundF = (w, y, d, o) => { const f = holform(min(104, y)), s = sin(w), c = cos(w); return o.set((f[1] + d) * c * K, y * K, ((s > 0 ? f[2] : f[3]) + d) * s * K); };
  { const t = ring(klein ? 73 : 121, [[-.1, 98.7], [.42, 98.9], [.55, 99.2], [.6, 101.4], [.55, 103.5], [.40, 104], [0, 104.15], [-.3, 103.9], [-.4, 101], [-.4, 98.6]], true); let k = 0; t.profil.forEach(([d, y], j) => { for (let u = 0; u < t.nu; u++, k += 3) { const w = u / (t.nu - 1) * 2 * PI; bundF(w, y, d + (j > 1 && j < 5 ? .09 * sin(w * 9) : 0), p); t.P[k] = p.x; t.P[k + 1] = p.y; t.P[k + 2] = p.z; t.W[k] = y * .62; t.W[k + 1] = w * 11; t.W[k + 2] = j === 5 || j === 6 ? 1 : j < 2 ? .7 : .12; } }); t.fertig(); }
  const saeume = [-1, 1].map(sd => Object.assign(ring(NU, [[.02, 3.7], [.26, 3.45], [.34, 2.9], [.36, .6], [.18, .02], [-.12, .1], [-.3, .6], [-.3, 3.4]], sd > 0), { sd }));
  const legeSaum = t => { let k = 0; t.profil.forEach(([d, h], j) => { for (let u = 0; u < NU; u++, k += 3) { const w = u / (NU - 1) * 2 * PI; punkt(t.sd, w, saum + h, d, p); t.P[k] = p.x; t.P[k + 1] = p.y; t.P[k + 2] = p.z; t.W[k] = t.sd * w * 6.2; t.W[k + 1] = h * .62; t.W[k + 2] = j === 4 ? 1.2 : j === 3 || j === 1 ? .8 : .3; } }); t.fertig(); };

  // ---- Nähte als einzelne Stiche
  const form1 = stichForm(1, .17, .62), LS = .34, stich = stiche(klein ? 900 : 1500, form1, GARN), a = v3(), c = v3(), d = v3(), m = v3(), ri = v3(), no = v3(); g.add(stich); let n = 0;
  const linie = (ort, von, bis, schritt) => { for (let q = von; q < bis - schritt * .4 && n < stich.instanceMatrix.count; q += schritt) { ort(q, 0, a); ort(q + schritt, 0, c); ort(q + schritt / 2, .8, d); m.addVectors(a, c).multiplyScalar(.5); stich.setze(n++, m, ri.subVectors(c, a), no.subVectors(d, m), LS); } }; let fest = 0;
  const tasche = (q, e) => { const w = q * PI / 2; return [(63 - 54 * (1 - cos(w))) * G + e * .022 * sin(w), 98.8 - 12.4 * sin(w) + e * .8 * (1 - cos(w)) - e * .35 * sin(w)]; };
  for (const h of [99.75, 103.1]) linie((q, e, o) => bundF(q, h, .60 + e, o), 0, 2 * PI, .072);
  for (const sd of [-1, 1]) for (const e of [0, -1.35]) linie((q, u, o) => { const [w, y] = tasche(q, e); return punkt(sd, w, y, .12 + u, o); }, 0, 1, .056);
  for (const e of [0, .85]) linie((q, u, o) => { const y = 98.6 - q, x = (3.7 - e) * (y > 84 ? 1 : sqrt(max(0, 1 - ((84 - y) / (7.4 - e * .8)) ** 2))); return punkt(1, Math.acos(klemm(max(.004, x) / 24)), y, .10 + u, o); }, 0, 21.4 - e, 1.2);
  { const E = [[66, 98], [66, 91.6], [40, 91.2], [40, 97.4]]; for (let i = 0; i < 3; i++) linie((q, u, o) => punkt(-1, (E[i][0] + (E[i + 1][0] - E[i][0]) * q) * G, E[i][1] + (E[i + 1][1] - E[i][1]) * q, .1 + u, o), 0, 1, [.19, .13, .19][i]); }
  // Gürtelschlaufen
  const SCHL = [[-1, 52], [1, 52], [-1, 3], [1, 3], [-1, -52], [1, -52]], schl = SCHL.map(([sd, w]) => { const t = gitter(5, 13), W0 = w * G; let k = 0; for (let j = 0; j < 13; j++) for (let u = 0; u < 5; u++, k += 3) { const q = j / 12, y = 97.6 + 6.9 * q, e = 1.15 * sin(PI * klemm(q * 1.02)) ** .32 + (u === 0 || u === 4 ? -.28 : 0); bundF(W0 + (u - 2) * .042 * (sd < 0 ? -1 : 1) + (sd < 0 ? PI - 2 * W0 : 0), y, .28 + e, p); t.P[k] = p.x; t.P[k + 1] = p.y; t.P[k + 2] = p.z; t.W[k] = u * .5; t.W[k + 1] = y * .62; t.W[k + 2] = u === 0 || u === 4 ? 1 : .25; } t.fertig(); g.add(netz(t, stoff)); return t; });
  SCHL.forEach(([sd, w]) => { for (const e of [-1, 1]) linie((q, u, o) => bundF(sd < 0 ? PI - w * G + e * .045 : w * G + e * .045, 97.9 + q, 1.38 + u, o), 0, 6.2, 1.2); });
  // Taschenkante als wulstige Lippe, dahinter der dunkle Beutel
  for (const sd of [-1, 1]) { const t = faden(30, .20, { seg: 8, drall: 0 }), pt = []; for (let i = 0; i < 30; i++) { const [w, y] = tasche(i / 29, .9); pt.push(punkt(sd, w, y, .12, v3())); } t.lege(pt, .13); for (let i = 0; i < t.W.length; i += 3) { t.W[i] = i % 27 * .05; t.W[i + 1] = floor(i / 27) * .6; t.W[i + 2] = 1; } t.g.attributes.web.needsUpdate = true; g.add(netz(t, stoff)); }
  fest = n;
  // Knopf und Nieten
  const setzAuf = (o, ort, gr) => { ort(0, a); ort(1, c); o.position.copy(a); o.quaternion.setFromUnitVectors(v3(0, 0, 1), c.sub(a).normalize()); o.scale.setScalar(gr); g.add(o); };
  setzAuf(haus.teil('Jeansknopf'), (u, o) => bundF(86 * G, 101.45, .95 + u, o), .185);
  for (const sd of [-1, 1]) for (const q of [.02, .985]) setzAuf(haus.teil('Niete'), (u, o) => { const [w, y] = tasche(q, .1); return punkt(sd, w, y - (q < .5 ? .7 : 0), .30 + u, o); }, .20);
  for (const [w, y] of [[66, 97.2], [40, 96.6]]) setzAuf(haus.teil('Niete'), (u, o) => punkt(-1, w * G, y, .30 + u, o), .16);

  // ---- Schuhe: helle Turnschuhe ohne Zeichen
  if (schuhe) { const weiss = new T.MeshPhysicalMaterial({ color: 0xf1ece0, roughness: .62 }), gummi = new T.MeshPhysicalMaterial({ color: 0xfaf8f2, roughness: .38, clearcoat: .3 }), rot = new T.MeshStandardMaterial({ color: 0xff6a00, roughness: .5 }); weiss.side = T.DoubleSide;
    const hw = z => z < 0 ? 3.5 * sqrt(max(0, 1 - (z / 4.4) ** 2)) ** .75 : z < 17 ? 3.5 + 1.65 * weich(0, 15, z) - .3 * glocke(z - 7, 4) : 5.15 * sqrt(max(0, 1 - ((z - 17) / 8.6) ** 2)) ** .82, hh = z => z < 0 ? 8.5 * sqrt(max(0, 1 - (z / 4.6) ** 4)) : z < 9 ? 8.5 + .8 * weich(0, 5, z) : 9.3 - 4.7 * weich(8, 19, z) - 4.4 * weich(19, 25.8, z) ** 1.6;
    for (const sd of [-1, 1]) { const s = new T.Group(); g.add(s); s.position.set(sd * 15.9 * K, 0, -3.4 * K); s.rotation.y = sd * 7 * G; s.scale.setScalar(K);
      const NZ = 46, NB = 25, t = gitter(NB, NZ); let k = 0; for (let j = 0; j < NZ; j++) { const z = -4.38 + 29.9 * j / (NZ - 1); for (let i = 0; i < NB; i++, k += 3) { const w = PI * i / (NB - 1), cw = cos(w), sw = sin(w); t.P[k] = -hw(z) * Math.sign(cw) * abs(cw) ** .72 * 1.0; t.P[k + 1] = 2.2 + hh(z) * sw ** .62; t.P[k + 2] = z; } } t.fertig(); t.g.deleteAttribute('web'); s.add(netz(t, weiss));
      const o = new T.Shape(); for (let i = 0; i <= 80; i++) { const q = i / 80, z = -4.4 + 30 * (1 - cos(q * PI)) / 2; i ? o.lineTo(hw(z) + .3, -z) : o.moveTo(hw(z), -z); } for (let i = 80; i >= 0; i--) { const z = -4.4 + 30 * (1 - cos(i / 80 * PI)) / 2; o.lineTo(-hw(z) - .3, -z); }
      for (const [y0, y1, st, f] of [[0, 2.9, gummi, .35], [1.35, 1.75, rot, .1]]) { const e = new T.ExtrudeGeometry(o, { depth: y1 - y0 - 2 * f, bevelThickness: f, bevelSize: f - (st === rot ? .02 : .35), bevelSegments: 3, curveSegments: 4 }); e.rotateX(-PI / 2); e.translate(0, y0 + f, 0); if (st === rot) e.scale(1.012, 1, 1.004); const mm = new T.Mesh(e, st); mm.castShadow = mm.receiveShadow = true; s.add(mm); }
      // Schnürung
      for (let i = 0; i < 5; i++) { const z = 9.2 + i * 1.75, q = faden(16, .30, { seg: 7, drall: 0 }), pt = []; for (let j = 0; j < 16; j++) { const u = j / 15 * 2 - 1, w = PI / 2 - u * .62, cw = cos(w); pt.push(v3(-hw(z) * Math.sign(cw) * abs(cw) ** .72, 2.2 + hh(z + u * .5) * sin(w) ** .62 + .16, z + u * .5)); } q.lege(pt); q.g.deleteAttribute('web'); s.add(netz(q, gummi)); } } }

  // ---- Kreidestrich 8 cm über dem alten Saum
  const kreide = stiche(80, stichForm(1, .13, .5), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x666666 })); g.add(kreide);
  const kuerze = x => {
    zuviel = max(0, 8 - x); saum = x <= 8 ? 1.2 + 1.8 * x / 8 : 3 + (x - 8) * 1.15; beine.forEach(legeBein); saeume.forEach(legeSaum);
    n = fest; for (const sd of [-1, 1]) { linie((q, u, o) => punkt(sd, q, saum + 2.55, .36 + u, o), 0, 2 * PI, klein ? .15 : .125); for (const w of [.055, .165]) linie((q, u, o) => punkt(sd, w, 98.4 - q, .10 + u, o), 0, 98.4 - saum - 3.8, 1.25); } stich.fertig(n);
    let i = 0; if (x < 7.5) for (const sd of [-1, 1]) for (let q = 0; q < 2 * PI && i < 80; q += .165) { const y = saum + (8 - x) * .92 + 1.2; punkt(sd, q, y, .14, a); punkt(sd, q + .09, y, .14, c); punkt(sd, q + .045, y, 1, d); m.addVectors(a, c).multiplyScalar(.5); kreide.setze(i++, m, ri.subVectors(c, a), no.subVectors(d, m), .30); } kreide.fertig(i);
  };
  kuerze(8); return { g, kuerze, K, stoff };
};
