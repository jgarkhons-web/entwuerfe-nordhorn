// Zeichnet die Gravur der Schere als Textur: Rot = Relief, Grün = Emaille, Blau = gestochene Linie.
// Feld 132 x 33 mm um den Drehpunkt, Klinge nach rechts. I.feld = [x, Grat, Rücken] und I.stiel = [x, Mitte] kommen aus besteck.py.
window.Gravur = (I, klein) => {
  const T = window.THREE, B = klein ? 2048 : 4096, H = B / 4, k = B / 132, c = document.createElement('canvas'), { PI, sin, cos } = Math; c.width = B; c.height = H;
  const x = c.getContext('2d'), X = v => (v + 66) * k, Y = v => (16.5 - v) * k, GOLD = '#f00', EMAIL = '#0f0', STICH = '#30f';
  const zwischen = (L, i, v) => { let j = 0; while (j < L.length - 2 && (L[j + 1][0] - v) * (L[1][0] - L[0][0]) < 0) j++; const f = (v - L[j][0]) / (L[j + 1][0] - L[j][0]); return L[j][i] + (L[j + 1][i] - L[j][i]) * f; };
  x.fillStyle = GOLD; x.fillRect(0, 0, B, H); x.lineCap = x.lineJoin = 'round';
  const weg = (p, breite, farbe) => { for (let i = 1; i < p.length; i++) { x.beginPath(); x.moveTo(X(p[i - 1][0]), Y(p[i - 1][1])); x.lineTo(X(p[i][0]), Y(p[i][1])); x.lineWidth = breite(i / p.length) * k; x.strokeStyle = farbe; x.stroke(); } };
  const flaeche = (p, farbe) => { x.beginPath(); p.forEach(([a, e], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(e))); x.closePath(); x.fillStyle = farbe; x.fill(); };
  const punkt = (a, e, r, farbe) => { x.beginPath(); x.arc(X(a), Y(e), r * k, 0, 2 * PI); x.fillStyle = farbe; x.fill(); };
  // Blatt: Tropfen mit Mittelrippe
  const blatt = (a, e, w, l) => { const p = []; for (let i = 0; i <= 20; i++) { const s = i / 20, b = l * .30 * sin(PI * s ** .7); p.push([s * l, b]); } const q = [...p, ...p.slice().reverse().map(([u, v]) => [u, -v])].map(([u, v]) => [a + u * cos(w) - v * sin(w), e + u * sin(w) + v * cos(w)]); flaeche(q, GOLD); weg([[a, e], [a + l * .8 * cos(w), e + l * .8 * sin(w)]], () => .045, STICH); };

  // ---- Emaillefeld auf dem Klingenrücken mit goldener Ranke
  const L = I.feld, unten = v => zwischen(L, 1, v) + .62, oben = v => zwischen(L, 2, v) - .8, A = 14.2, E = 79, rand = (v, d) => { const h = oben(v) - unten(v), m = (oben(v) + unten(v)) / 2, s = Math.min(1, Math.sqrt(Math.max(0, (v - A - d) / 3.2)), Math.max(0, (E - d - v) / 16) ** .7); return [m - (h / 2 - d) * s, m + (h / 2 - d) * s, h * s]; };
  const umriss = d => { const u = [], o = []; for (let v = A + d; v <= E - d; v += .4) { const [a, e] = rand(v, d); u.push([v, a]); o.unshift([v, e]); } return [...u, ...o]; };
  flaeche(umriss(0), EMAIL); { const p = umriss(.34); weg([...p, p[0]], () => .11, GOLD); }
  let v = A + 3.6, s = 1; const ranke = [];
  while (v < E - 11) {
    const h = rand(v, .34)[2] - .7, l = h * 1.02, m = (oben(v + l / 2) + unten(v + l / 2)) / 2, cx = v + l * .5, cy = m - s * h * .06, r = h * .36, p = [];
    for (let i = 0; i <= 46; i++) { const f = i / 46, w = s * (PI * .95 - f * PI * 3.1), q = r * (1 - f * .82); p.push([cx + q * cos(w), cy + q * sin(w)]); }
    weg(p, f => h * (.085 - .045 * f), GOLD); punkt(...p[46], h * .085, GOLD);
    blatt(cx + r * .75, cy + s * r * .72, s * .75, h * .42); blatt(cx - r * .2, cy - s * r * 1.02, -s * .35, h * .34); blatt(cx + r * .1, cy + s * r * 1.0, s * 2.5, h * .26);
    for (let i = 0; i <= 12; i++) { const f = i / 12; ranke.push([v + l * f, m + s * h * .40 * sin(PI * f)]); }
    v += l; s = -s;
  }
  weg(ranke, f => .26 - .14 * f, GOLD); for (let q = v; q < E - 2; q += .9) punkt(q, (oben(q) + unten(q)) / 2, .17 * (1 - (q - v) / 14), GOLD);

  // ---- Name im Hohlschliff, darunter eine Haarlinie bis zur Spitze
  x.save(); x.translate(X(19), Y(.62)); x.fillStyle = STICH; x.font = `500 ${3.5 * k}px CSC, serif`; x.letterSpacing = `${.42 * k}px`; x.textBaseline = 'alphabetic'; x.fillText('Goldene Schere', 0, 0); x.restore();

  // ---- Strahlenkranz auf der Drehscheibe
  for (let i = 0; i < 40; i++) { const w = i * PI / 20, a = i % 2 ? .034 : .05, r0 = i % 2 ? 9.7 : 9.1, r1 = 10.55; flaeche([[r0 * cos(w - a * .55), r0 * sin(w - a * .55)], [r1 * cos(w - a), r1 * sin(w - a)], [r1 * cos(w + a), r1 * sin(w + a)], [r0 * cos(w + a * .55), r0 * sin(w + a * .55)]], EMAIL); }

  // ---- Lanzettfeld mit Perlen auf dem Griff
  const S = I.stiel, mitte = a => zwischen(S, 1, a), dick = f => 1.75 * sin(PI * f) ** .62, zug = (a0, a1, d, vor) => { const p = []; for (let i = 0; i <= 60; i++) { const a = a0 + (a1 - a0) * i / 60; p.push([a, mitte(a) + vor * (dick(i / 60) - d)]); } return p; };
  flaeche([...zug(-22.4, -42, 0, 1), ...zug(-22.4, -42, 0, -1).reverse()], EMAIL); weg([...zug(-23, -41.4, .3, 1), ...zug(-23, -41.4, .3, -1).reverse()], () => .1, GOLD);
  for (let i = 0; i < 13; i++) { const f = (i + 1) / 14, a = -22.4 - 19.6 * f, q = .62 * sin(PI * f) ** .7; flaeche([[a - .55, mitte(a)], [a, mitte(a) + q], [a + .55, mitte(a)], [a, mitte(a) - q]], GOLD); if (i < 12) punkt(a - .7, mitte(a - .7), .13, GOLD); }

  // Kanten leicht brechen, damit das Relief weich ansetzt
  const w = document.createElement('canvas'); w.width = B; w.height = H; const y = w.getContext('2d'); y.filter = `blur(${B / 4096 * 1.1}px)`; y.drawImage(c, 0, 0);
  const t = new T.CanvasTexture(w); t.anisotropy = 8; t.colorSpace = T.NoColorSpace; return t;
};
