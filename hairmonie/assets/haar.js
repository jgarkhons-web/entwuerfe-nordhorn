// Das Haar: tausende Bänder folgen Leitkurven (Locken) aus Texturen. Jede Form ist eine Funktion (Locke l, Stelle s, Zustand q) -> Mitte, Außenrichtung, Dicke.
// Zwei Formen sind gleichzeitig aktiv, uMisch blendet dazwischen (Wurzel zuerst, Spitze folgt). Braucht three.klassisch.js und buehne.js.
window.Haar = (b, { klein = false } = {}) => {
  const T = window.THREE, { r, szene } = b, L = 96, JE = klein ? 30 : 96, SEG = klein ? 88 : 112, N = L * JE, PI = Math.PI, TAU = 2 * PI;
  const zufall = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, klemm = x => Math.max(0, Math.min(1, x)), weich = (a, c, x) => { x = klemm((x - a) / (c - a)); return x * x * (3 - 2 * x); }, mix = (a, c, x) => a + (c - a) * x;
  // Catmull-Rom durch Punkte beliebiger Länge
  const kurve = (P, s) => { const x = klemm(s) * (P.length - 1), i = Math.min(P.length - 2, x | 0), f = x - i, h = k => P[Math.max(0, Math.min(P.length - 1, k))]; return P[0].map((_, c) => { const a = h(i - 1)[c], d = h(i)[c], e = h(i + 1)[c], g = h(i + 2)[c]; return d + .5 * f * (e - a + f * (2 * a - 5 * d + 4 * e - g + f * (3 * (d - e) + g - a))); }); };
  // Kubischer B-Spline: keine Ecken, läuft an den Punkten vorbei statt hindurch
  const weichkurve = (P, s) => { const n = P.length, x = klemm(s) * (n - 1), i = Math.min(n - 2, x | 0), f = x - i, h = (k, c) => k < 0 ? 2 * P[0][c] - P[1][c] : k > n - 1 ? 2 * P[n - 1][c] - P[n - 2][c] : P[k][c], g = 1 - f, a = g * g * g / 6, d = (3 * f * f * f - 6 * f * f + 4) / 6, e = (3 * g * g * g - 6 * g * g + 4) / 6, k = f * f * f / 6; return P[0].map((_, c) => a * h(i - 1, c) + d * h(i, c) + e * h(i + 1, c) + k * h(i + 2, c)); };
  // Sonnenblumen-Verteilung: Lage der Locke im Querschnitt
  const scheibe = (i, n) => { const w = i * 2.39996, d = Math.sqrt((i + .5) / n); return [Math.cos(w) * d, Math.sin(w) * d]; };
  // Strang: Bündel aus n Locken um eine Raumkurve [x,y,z,Radius]. dreh = Drehung der Locken im Strang, kipp(s) = Winkel des flachen Querschnitts, flach = Dicke zu Breite
  const strang = (o, P, s, i, n, dreh, flach = 1, kipp = 0) => {
    const m = weichkurve(P, s), v = weichkurve(P, Math.max(0, s - .008)), w = weichkurve(P, Math.min(1, s + .008)); let tx = w[0] - v[0], ty = w[1] - v[1], tz = w[2] - v[2]; let l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    let ex = -ty, ey = tx, el = Math.hypot(ex, ey) || 1; ex /= el; ey /= el; const fx = -tz * ey, fy = tz * ex, fz = tx * ey - ty * ex; // e quer in der Bildebene, f zur Kamera
    const [a, c] = scheibe(i, n), ph = Math.atan2(c, a) + dreh * s * TAU, d = Math.hypot(a, c), q = Math.cos(ph) * d, z = Math.sin(ph) * d, R = Math.max(.004, m[3]), ck = Math.cos(kipp), sk = Math.sin(kipp);
    const u = q * R * ck - z * R * flach * sk, k = q * R * sk + z * R * flach * ck, nu = q * ck - z / flach * sk, nk = q * sk + z / flach * ck;
    o.x = m[0] + ex * u + fx * k; o.y = m[1] + ey * u + fy * k; o.z = m[2] + fz * k; o.nx = ex * nu + fx * nk; o.ny = ey * nu + fy * nk; o.nz = fz * nk + .18; o.a = R * .17 * (.4 + .6 * flach) + .002; o.b = R * .3 + .003; o.d = .4 + .6 * d;
  };
  const WELLE = [[-9, 3.1, -1, 1.5], [-6.2, 2.5, -.4, 1.25], [-3.9, 1.15, .1, 1.0], [-1.7, -.55, .55, .92], [.6, -1.2, .85, .86], [2.9, -.75, .85, .8], [3.35, 1.3, .35, .72], [1.75, 2.75, -.3, .68], [-.15, 1.5, -.75, .7], [.7, -.45, -.9, .8], [2.6, -.75, -.7, .88], [4.2, -.35, -.35, .95], [6.6, .9, -.2, 1.15], [9, 2.4, -.6, 1.5]];
  const BART = [[-.04, .3, -.05, .2], [.42, .4, .12, .47], [1.1, .08, .26, .6], [1.85, -.34, .2, .47], [2.52, -.36, .1, .31], [3.12, .0, .02, .2], [3.2, .72, -.02, .13], [2.62, 1.05, 0, .085], [2.1, .7, .05, .055], [2.42, .22, .1, .02]];
  const HL = [[-3.0, .62, .1, .01], [-3.1, 1.3, .06, .07], [-2.7, 2.0, 0, .15], [-1.85, 2.25, 0, .24], [-1.3, 1.65, 0, .33], [-1.2, .75, 0, .39], [-1.17, -.2, 0, .4], [-1.3, -1.12, 0, .34], [-1.75, -2.0, 0, .24], [-2.6, -2.25, .05, .16], [-3.25, -1.6, .1, .09], [-2.8, -.9, .14, .05], [-2.3, -1.3, .16, .01]];
  const HR = [[2.75, 1.5, .1, .01], [2.45, 2.15, .05, .09], [1.8, 2.25, 0, .21], [1.32, 1.6, 0, .33], [1.22, .72, 0, .39], [1.17, -.2, 0, .4], [1.27, -1.1, 0, .34], [1.65, -2.0, 0, .24], [2.45, -2.1, 0, .16], [3.05, -1.5, .05, .09], [3.42, -.85, .1, .01]];
  const HQ = [[-2.62, -.62, .2, .01], [-2.3, -.18, .34, .08], [-1.75, .12, .52, .15], [-1.1, .16, .62, .2], [-.4, -.02, .5, .22], [.3, -.12, .46, .22], [1.0, .04, .62, .21], [1.8, .3, .45, .19], [2.25, .85, -.1, .17], [1.5, 1.35, -.6, .16], [.6, .95, -.55, .15], [.5, .25, .05, .14], [1.1, -.22, .72, .13], [1.85, -.26, .56, .11], [2.5, -.05, .3, .07], [2.86, .42, .12, .01]];
  // Kopf der Büste und Achse des Dutts: a = (0, ay, az), e1 = (1,0,0), e2 = (0, az, -ay)
  const KOPF = { ay: .55, az: .835, C: [0, .15, 0], ax: [1.2, 1.55, 1.5] }; KOPF.B0 = [0, KOPF.C[1] + KOPF.ax[1] * KOPF.ay, KOPF.C[2] + KOPF.ax[2] * KOPF.az]; KOPF.welt = (r, w, k) => { const u = Math.cos(w) * r, v = Math.sin(w) * r; return [u, v * KOPF.az + k * KOPF.ay, -v * KOPF.ay + k * KOPF.az]; };
  // Haaransatz: Winkel vom Dutt bis zum Rand, d = Abstand von der Nackenmitte. Zwei Spitzen im Nacken, frei hinter den Ohren. Gleiche Formel im Shader der Kopfhaut (seite.js)
  KOPF.ansatz = d => 1.52 + .07 * Math.exp(-(((d - .33) / .16) ** 2)) - .1 * weich(.4, .8, d) + .6 * weich(.8, 1.6, d);
  const FORM = {
    strich(o, l, s, q) { // Auftakt: senkrechte Strähne, q.rand(y) ist die Vorhangkante
      const [a, c] = scheibe(l, L), y = 5.2 - 10.4 * s, R = .62 + .16 * Math.sin(s * 5 + q.x), ph = Math.atan2(c, a) + s * 5 + q.x * .5, d = Math.hypot(a, c); o.x = q.rand(y) + Math.cos(ph) * d * R; o.y = y; o.z = 1 + Math.sin(ph) * d * R * .6; o.nx = Math.cos(ph) * d; o.ny = 0; o.nz = Math.sin(ph) * d + .3; o.a = .1; o.b = .16; o.d = .4 + .6 * d;
    },
    welle(o, l, s) { const h = zufall(l); strang(o, WELLE, s, l, L, .55, .3, .55 + 2.7 * s + .45 * Math.sin(s * 9)); o.y += .07 * Math.sin(s * (12 + h * 9) + h * TAU); o.z += .06 * Math.sin(s * 15 + h * 20); },
    vorhang(o, l, s, q) { // q.y Höhe der Bürste, q.an 0..1 Bürste greift
      const R3 = L / 3, reihe = l % 3, xi = ((l / 3 | 0) + .5 + (reihe - 1) * .33) / R3 - .5, h = zufall(l + 9), x = xi * 3.3, r0 = .5 + (2 - reihe) * .07, LG = 6.9 + .3 * h - Math.abs(xi) * .4, g = s * LG, zc = -.66;
      const bieg = weich(.8, 1, s), yy = 4.3 - g, z0 = zc + r0 - bieg * bieg * .5 - x * x * .06 + .3 * Math.sin(yy * 1.5 - .9) + .04 * Math.sin(s * 9 + h * 6), y0 = yy + bieg * .12, x0 = x * (1 - .13 * weich(.6, 1, s)) + .05 * Math.sin(s * 4 + h * TAU);
      const w = q.an * weich(-.22, -.02, x), rest = g - (4.3 - q.y); let y1 = yy, z1 = zc + r0 - .2 * Math.max(0, yy - q.y), ny = 0, nz = 1; if (rest > 0) { const th = Math.min(rest / r0, 5.4), k = r0 * (1 - .02 * th); y1 = q.y - k * Math.sin(th); z1 = zc + k * Math.cos(th); ny = -Math.sin(th); nz = Math.cos(th); }
      o.x = mix(x0, x, w); o.y = mix(y0, y1, w); o.z = mix(z0, z1, w); o.nx = xi * .9 * (1 - w) + .3 * Math.sin(l * 2.1); o.ny = ny * w - bieg * .5 * (1 - w); o.nz = mix(1, nz, w); o.a = .055; o.b = .1; o.d = 1 - .28 * reihe * (1 - w);
    },
    bart(o, l, s) { const g = l & 1 ? 1 : -1, i = l >> 1, n = L / 2, h = zufall(l + 3), s0 = i % 3 ? h * .4 : 0; strang(o, BART, s0 + (1 - s0) * s * (1 - .09 * zufall(l + 40)), i, n, .1, .66); const an = weich(0, .2, s); o.a *= .5 + .5 * an; o.b *= .5 + .5 * an; o.x *= g; o.nx *= g; o.nz += .2; },
    zopf(o, l, s) { // klassischer Drei-Strang-Zopf: x = sin, z = sin(2x), drei Stränge um ein Drittel versetzt
      const k = l % 3, i = l / 3 | 0, st = .84, n = 3.05, enge = weich(st, st - .1, s), y = 3.9 - (s < st ? 5.75 / st * s : 5.75 + 1.75 * (s - st) / (1 - st)), ph = s / st * TAU * n + k * TAU / 3, [a, c] = scheibe(i, L / 3), A = .5 * enge, sx = Math.sin(ph) * A, sz = Math.sin(2 * ph) * .27 * enge;
      const dx = Math.cos(ph) * A * TAU * n / st, dy = 5.75 / st, dl = Math.hypot(dx, dy), qx = dy / dl, qy = dx / dl, ra = .4 * enge + .15 * (1 - enge), rz = .27 * enge + .15 * (1 - enge);
      const e = klemm((s - st) / (1 - st)), auf = 1 + 2.1 * Math.sin(Math.min(1, e * 1.25) * 1.9) * weich(0, .3, e) * (1 - .6 * e * e), h = zufall(l + 5), u = a * ra * auf, v = c * rz * auf;
      o.x = sx + u * qx + .06 * e * Math.sin(e * 6 + h * 6); o.y = y + u * qy; o.z = sz + v; o.nx = a * qx / ra * .3; o.ny = a * qy / ra * .3; o.nz = c / rz * .3 + .06; o.a = mix(.03, .06, enge); o.b = mix(.04, .092, enge); o.d = (.35 + .65 * Math.hypot(a, c)) * (.62 + .38 * weich(-.3, .16, sz + v));
    },
    locken(o, l, s) {
      const K = 19, k = l % K, j = l / K | 0, h = zufall(k + 20), h2 = zufall(k + 60), row = k % 3, x = ((k + .5) / K - .5) * 5.6 + (h - .5) * .18, z = -.46 * row + .15, LG = 5.8 + 1.2 * h2, g = s * LG, an = weich(.7, 2 + h, g), R = (.2 + .11 * h) * an * (1 - .3 * weich(.85, 1, s)), dir = k & 1 ? 1 : -1, band = (j - 2) * .062, ph = dir * TAU * ((g - .9) / (.86 + .2 * h2)) * weich(.4, 1.6, g) + h * TAU;
      o.x = x + Math.cos(ph) * R + band * (1 - an) + .1 * Math.sin(g * .7 + h * 6); o.y = 4.3 - g * .98 + band * an; o.z = z + Math.sin(ph) * R; o.nx = Math.cos(ph) * an; o.ny = 0; o.nz = Math.sin(ph) * an + (1 - an); o.a = .03; o.b = .06; o.d = (1 - .22 * row) * mix(1, .55 + .45 * weich(-1, .4, Math.sin(ph)), an);
    },
    knoten(o, l, s) { // Hochsteckfrisur auf der Büste: Kopfhaar läuft vom Ansatz nach oben, eine gedrehte Kordel aus drei Strängen liegt als Dutt darauf
      const { C, ax, B0, welt } = KOPF, NK = 54, KO = 46, h = zufall(l + 70), abst = w => Math.abs(((w + PI / 2) % TAU + TAU + PI) % TAU - PI);
      if (l >= KO && l < NK) { // feine Härchen im Nacken
        const w = -PI / 2 + (l - KO - 3.5) * .165 + (h - .5) * .1, d = welt(Math.sin(KOPF.ansatz(abst(w)) - .1), w, Math.cos(KOPF.ansatz(abst(w)) - .1)), x = d[0] * 1.05 + (h - .5) * .22 * s * s + .025 * Math.sin(s * 5 + h * 9), y = C[1] + d[1] * 1.5 - s * (.24 + .2 * zufall(l + 90)), e = Math.max(0, 1 - ((y - .15) / 1.5) ** 2 - (x / 1.05) ** 2), hals = .06 + .76 * Math.sqrt(Math.max(.05, 1 - (x / .72) ** 2));
        o.x = x; o.y = y; o.z = Math.max(1.46 * Math.sqrt(e), hals) + .012 + .07 * s * s * h; o.nx = x * .8; o.ny = -.1; o.nz = 1; o.a = .015; o.b = .13 - .04 * s; o.d = .55; return;
      }
      if (l < KO) {
        const al = (l + .5) / KO * TAU, p0 = KOPF.ansatz(abst(al - .3 * Math.cos(al))) - .15 * h - .05 * (l & 1), f = s, pol = mix(p0, .2, f * (1.12 - .12 * f)), w = al - .3 * (1 - f) * Math.cos(al) + .05 * Math.sin(f * 5 + h * 9), d = welt(Math.sin(pol), w, Math.cos(pol)), nx = d[0] / ax[0], ny = d[1] / ax[1], nz = d[2] / ax[2], m = Math.hypot(nx, ny, nz), hoch = -.035 + .15 * weich(0, .45, f) + (.07 * (l & 1) + .07 * h) * weich(.03, .4, f), eng = 1 - .12 * weich(.1, .9, -d[1]);
        o.x = C[0] + d[0] * ax[0] * eng + nx / m * hoch; o.y = C[1] + d[1] * ax[1] + ny / m * hoch; o.z = C[2] + d[2] * ax[2] + nz / m * hoch; o.nx = nx; o.ny = ny; o.nz = nz; o.a = .012 + .04 * weich(0, .2, f); o.b = mix(.2, .085, f); o.d = (l & 1 ? 1 : .72) * (.45 + .55 * weich(.3, .85, pol)); return;
      }
      const i = l - NK, k3 = i % 3, [p, q] = scheibe(i / 3 | 0, (L - NK) / 3), mitte = u => welt(mix(.84, .07, Math.pow(u, .92)) - .22 * (1 - weich(0, .07, u)), -2.2 + TAU * 2.2 * (u * .82 + .18 * u * u), mix(.05, .66, Math.pow(u, .75)) - .25 * (1 - weich(0, .06, u)) - .3 * weich(.93, 1, u));
      const c = mitte(s), v = mitte(Math.max(0, s - .006)), n = mitte(Math.min(1, s + .006)); let T1 = n.map((x, i) => x - v[i]), m = Math.hypot(...T1); T1 = T1.map(x => x / m); const A = [0, KOPF.ay, KOPF.az], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let N1 = kreuz(T1, A); m = Math.hypot(...N1) || 1; N1 = N1.map(x => x / m); const N2 = kreuz(N1, T1);
      const ph = TAU * (5 * s + k3 / 3), cp = Math.cos(ph), sp = Math.sin(ph), eng = mix(.45, 1, weich(0, .08, s)) * mix(1, .7, s) * (1 - .3 * Math.exp(-(((s - .125) / .028) ** 2))), /* die Kralle schnürt ein */ ra = .16 * eng, rs = .19 * eng, R1 = N1.map((x, i) => x * cp + N2[i] * sp), R2 = N1.map((x, i) => -x * sp + N2[i] * cp), a = ra + p * rs, e = q * rs * 1.15;
      [o.x, o.y, o.z] = c.map((x, i) => B0[i] + x + R1[i] * a + R2[i] * e); [o.nx, o.ny, o.nz] = R1.map((x, i) => x * (p + .35) + R2[i] * q); const rad = Math.hypot(c[0], c[1] - A[1] * (c[1] * A[1] + c[2] * A[2]), c[2] - A[2] * (c[1] * A[1] + c[2] * A[2])) || 1, aus = R1.reduce((x, y, i) => x + y * (A[i] * .8 + (c[i] - A[i] * (c[1] * A[1] + c[2] * A[2])) / rad * .6), 0);
      o.a = .043 * eng; o.b = .088 * eng; o.d = (.25 + .75 * weich(-.7, .6, p)) * (.3 + .7 * weich(-.75, .45, aus)) * (1 - .6 * weich(.88, 1, s));
    },
    h(o, l, s) { const n1 = 34, n2 = 28, h1 = zufall(l + 30) * .09, h2 = zufall(l + 33) * .09, u = h1 + (1 - h1 - h2) * s; if (l < n1) strang(o, HL, u, l, n1, 1.15, .7, .5 * Math.sin(u * 7)); else if (l < 2 * n1) strang(o, HR, u, l - n1, n1, -1.15, .7, -.5 * Math.sin(u * 7)); else strang(o, HQ, u, l - 2 * n1, n2, 1.5, .65, u * 5); }
  };

  // ---- Leitkurven in Texturen schreiben
  const B = SEG + 1, formen = {}, o = {}, tex = () => { const t = new T.DataTexture(new Float32Array(B * L * 4), B, L, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };
  const fuelle = (name, q = {}) => {
    const f = formen[name] ||= { p: tex(), n: tex() }, P = f.p.image.data, Q = f.n.image.data;
    for (let l = 0; l < L; l++) for (let i = 0; i < B; i++) { o.d = 1; FORM[name](o, l, i / SEG, q); const k = (l * B + i) * 4, m = (Math.hypot(o.nx, o.ny, o.nz) || 1) / klemm(o.d); P[k] = o.x; P[k + 1] = o.y; P[k + 2] = o.z; P[k + 3] = o.a; Q[k] = o.nx / m; Q[k + 1] = o.ny / m; Q[k + 2] = o.nz / m; Q[k + 3] = o.b; }
    f.p.needsUpdate = f.n.needsUpdate = true; return f;
  };

  // ---- Bänder
  const pos = new Float32Array(B * 2 * 3), ix = new Uint16Array(SEG * 6); for (let i = 0; i < B; i++) for (let c = 0; c < 2; c++) { pos[(i * 2 + c) * 3] = c * 2 - 1; pos[(i * 2 + c) * 3 + 1] = i / SEG; } for (let i = 0; i < SEG; i++) ix.set([0, 1, 2, 2, 1, 3].map(k => k + i * 2), i * 6);
  const aO = new Float32Array(N * 4), aR = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { // Strähnen durcheinander nach Locken, damit man die Zahl einfach senken kann
    const l = i % L, j = i / L | 0, u = j % 7, w0 = zufall(l * 7 + u) * TAU + u * .9, d0 = u ? .62 : 0, w = zufall(i + .3) * TAU, d = Math.sqrt(zufall(i + .7)) * .48, flieg = zufall(i + .11) > .975 ? 1 : 0;
    aO.set([Math.cos(w0) * d0 + Math.cos(w) * d, Math.sin(w0) * d0 + Math.sin(w) * d, l, flieg], i * 4); aR.set([zufall(i + .21), zufall(i + .43), zufall(i + .57), zufall(i + .91)], i * 4);
  }
  const ixT = new Uint16Array(SEG / 2 * 6); for (let i = 0; i < SEG / 2; i++) ixT.set([0, 1, 4, 4, 1, 5].map(k => k + i * 4), i * 6);
  const geo = (n, x = ix) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(x, 1)); g.setAttribute('aO', aOb); g.setAttribute('aR', aRb); g.instanceCount = n; return g; }, aOb = new T.InstancedBufferAttribute(aO, 4), aRb = new T.InstancedBufferAttribute(aR, 4);

  const S = klein ? 1024 : 2048, sch = new T.WebGLRenderTarget(S, S, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthBuffer: true }); sch.depthTexture = new T.DepthTexture(S, S, T.UnsignedIntType);
  const lk = new T.OrthographicCamera(-7, 7, 5.6, -5.6, 1, 24), LICHT = new T.Vector3(-3.6, 6.2, 8.4); lk.position.copy(LICHT); lk.lookAt(0, 0, 0); lk.updateMatrixWorld(); lk.updateProjectionMatrix();
  const f3 = h => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); }, ton = (...h) => h.map(f3);
  const U = {
    uPA: { value: null }, uNA: { value: null }, uPB: { value: null }, uNB: { value: null }, uMisch: { value: 0 }, uBund: { value: 0 }, uAnsatz: { value: 0 }, uSeg: { value: SEG }, uZeit: { value: 0 }, uWind: { value: 1 }, uBreite: { value: klein ? .0135 : .0078 }, uPx: { value: .001 },
    uMaus: { value: new T.Vector4(0, 0, 0, 0) }, uZug: { value: new T.Vector2() }, uTiefe: { value: sch.depthTexture }, uDecke: { value: sch.texture }, uLM: { value: new T.Matrix4().multiplyMatrices(lk.projectionMatrix, lk.matrixWorldInverse) }, uL: { value: LICHT.clone().normalize() },
    uTonA: { value: ton('#38031c', '#a00f42', '#f0622e', '#ffd2c2') }, uTonB: { value: ton('#38031c', '#a00f42', '#f0622e', '#ffd2c2') }, uTonC: { value: ton('#38031c', '#a00f42', '#f0622e', '#ffd2c2') }, uLauf: { value: 0 }, uWahl: { value: 0 }, uRaum: { value: f3('#ffb199') }, uKraft: { value: 1 }, uFlug: { value: 1 }, uNah: { value: 0 }, uProj: { value: new T.Vector2() }
  };
  const VERTEX = `precision highp float; precision highp sampler2D;
    uniform sampler2D uPA,uNA,uPB,uNB,uTiefe; uniform float uFlug,uMisch,uBund,uAnsatz,uSeg,uZeit,uWind,uBreite,uPx; uniform vec4 uMaus; uniform vec2 uZug; uniform mat4 uLM;
    attribute vec4 aO,aR; varying vec3 vT,vN,vP; varying vec4 vR; varying vec4 vS; varying vec2 vW,vZ;
    void hole(sampler2D P,sampler2D Q,float s,int l,vec2 o,out vec3 p,out vec3 t,out vec3 n,out vec2 v){
      float x=s*uSeg; int i=int(min(floor(x),uSeg-1.)), e=int(uSeg); float f=x-float(i);
      vec4 a=texelFetch(P,ivec2(max(i-1,0),l),0), b=texelFetch(P,ivec2(i,l),0), c=texelFetch(P,ivec2(i+1,l),0), d=texelFetch(P,ivec2(min(i+2,e),l),0);
      vec3 k1=c.xyz-a.xyz, k2=2.*a.xyz-5.*b.xyz+4.*c.xyz-d.xyz, k3=3.*(b.xyz-c.xyz)+d.xyz-a.xyz;
      p=b.xyz+.5*f*(k1+f*(k2+f*k3)); t=.5*(k1+f*(2.*k2+f*3.*k3));
      vec4 m=mix(texelFetch(Q,ivec2(i,l),0),texelFetch(Q,ivec2(i+1,l),0),f); v=vec2(length(m.xyz),m.w); vec3 tt=normalize(t+1e-6); n=normalize(m.xyz-tt*dot(m.xyz,tt)+1e-5); p+=n*o.x*mix(b.w,c.w,f)+cross(tt,n)*o.y*m.w; }
    void main(){
      float h=aR.y, da=1.; int l=int(aO.z+.5); vec2 o=aO.xy; bool fein=l>45&&l<54; if(fein&&h>.16)da=1.-uAnsatz;
      float s0=uAnsatz*(fein?0.:.2*h*h), s=s0+position.y*(1.-s0-.13*aR.x*aR.x)*(fein?mix(1.,.35+.65*aR.z,uAnsatz):1.);
      float w=.55*sin(s*3.+aR.z*6.28)+.9*s*(aR.w-.5); o=mat2(cos(w),-sin(w),sin(w),cos(w))*o; o+=.16*vec2(sin(s*9.+aR.x*40.),cos(s*7.5+aR.w*50.));
      vec3 pa,ta,na,pb,tb,nb; vec2 va,vb; hole(uPA,uNA,s,l,o,pa,ta,na,va);
      float e=0.; vec3 p=pa,t=ta,n=na;
      if(uMisch>0.){ hole(uPB,uNB,s,l,o,pb,tb,nb,vb); float hl=fract(sin(float(l)*12.9898)*43758.5453); e=smoothstep(0.,1.,clamp(mix(uMisch*1.75-.38*s-.27*hl-.1*h,uMisch*2.2-.25*s-.075*floor(float(l)/8.5)-.02*h,uBund),0.,1.));
        va=mix(va,vb,e); p=mix(pa,pb,e); t=mix(ta,tb,e); n=normalize(mix(na,nb,e)+1e-4); float m=e*(1.-e)*4.; p.z+=uBund*m*.9; p+=m*(1.-.85*uBund)*(n*.28*(hl-.3)+.34*vec3(sin(s*5.+hl*6.28),cos(s*4.+hl*9.),.8*sin(s*6.+hl*4.))); }
      p+=uFlug*aO.w*smoothstep(.055,.11,va.y)*(.03+.12*aR.z)*(.3+s)*(n*(.6+.4*sin(s*4.+h*6.))+.8*vec3(sin(s*6.+h*30.),cos(s*5.+h*50.),sin(s*7.+h*9.))); float weh=uWind*(.25+s)*.045; p+=weh*vec3(sin(uZeit*.9+p.y*1.1+p.x*.5),.7*sin(uZeit*.7+p.x*1.3),1.2*sin(uZeit*.8+p.x*.9+p.y));
      vec2 zm=p.xy-uMaus.xy; float nah=exp(-dot(zm,zm)/(uMaus.z*uMaus.z))*uMaus.w; p.xy+=nah*(normalize(zm+1e-4)*.2*(.5+h)+uZug); p.z-=nah*.25; t.xy+=nah*uZug*.6*length(t);
      vec3 T=normalize(t+1e-6); vec4 v=viewMatrix*vec4(p,1.); vec3 tv=mat3(viewMatrix)*T;
      #ifdef TIEF
        vec3 q=normalize(cross(tv,vec3(0,0,1))+1e-5); v.xyz+=q*position.x*max(uBreite*1.7,.006)*da;
      #else
        vec3 q=normalize(cross(tv,normalize(-v.xyz))+1e-5); float br=uBreite*(.55+.9*aR.z)*(1.-.5*aO.w)*mix(1.,.35,smoothstep(.75,1.,position.y))*(fein?1.-.5*uAnsatz:1.)*(1.-.55*uAnsatz*(1.-smoothstep(0.,.09,position.y))), mn=uPx*-v.z*.7; vW=vec2(br/(mn/.7),sqrt(clamp(br/mn,.12,1.))); v.xyz+=q*position.x*max(br,mn)*da; vZ=vec2(v.z,max(br,mn));
        vec4 c=uLM*vec4(p+n*.02,1.); vec3 u=c.xyz*.5+.5; float d=0.;
        for(int i=0;i<6;i++){ float a=float(i)*2.4+h*6.28, g=.0016+.0014*float(i); d+=min(max(0.,u.z-.0009-textureLod(uTiefe,u.xy+g*vec2(cos(a),sin(a)),0.).r)*23.,.9); }
        vS=vec4(exp(-d/6.*3.4),position.x,s,va.x*(.45+.55*clamp(length(aO.xy),0.,1.))); vT=T; vN=n; vP=p; vR=vec4(aR.xyz,aO.w);
      #endif
      gl_Position=projectionMatrix*v; }`;
  const haar = new T.Mesh(geo(N), new T.ShaderMaterial({ uniforms: U, vertexShader: VERTEX, side: T.DoubleSide, fragmentShader: `precision highp float;
    uniform vec3 uTonA[4],uTonB[4],uTonC[4],uL,uRaum; uniform float uLauf,uWahl,uKraft,uNah; varying vec3 vT,vN,vP; varying vec4 vR,vS; varying vec2 vW; varying vec2 vZ; uniform vec2 uProj;
    float lappen(vec3 T,vec3 H,float e){ float d=dot(T,H); return pow(sqrt(max(0.,1.-d*d)),e)*smoothstep(-1.,0.,d); }
    void main(){
      vec3 V=normalize(cameraPosition-vP), T=normalize(vT), N=normalize(vN); float x=vS.y, rund=sqrt(max(0.,1.-x*x)), s=vS.z, sch=vS.x;
      N=normalize(N-T*dot(N,T)); vec3 Q=normalize(cross(T,V)), F=normalize(cross(Q,T)); if(dot(N,V)<-.35)N=-N; vec3 Z=normalize(F*rund+Q*x), M=normalize(N*1.4+Z*.6);
      float front=smoothstep(uLauf*1.3-.2,uLauf*1.3-.02,s+.06*(vR.x-.5)), wahl=smoothstep(uWahl*1.3-.2,uWahl*1.3-.02,s+.06*(vR.y-.5)); vec3 c[4]; for(int i=0;i<4;i++)c[i]=mix(uTonC[i],mix(uTonB[i],uTonA[i],front),wahl);
      vec3 g=mix(c[0],c[1],.42+.58*vR.x); g=mix(g,c[2],smoothstep(.93,.97,vR.y)*.5+.08*vR.z); g*=mix(.82,1.1,s);
      float saum=(smoothstep(.12,0.,abs(s-(uLauf*1.3-.1)))*step(.001,uLauf)*step(uLauf,.999)+smoothstep(.12,0.,abs(s-(uWahl*1.3-.1)))*step(.001,uWahl)*step(uWahl,.999));
      float schuppe=0.; if(vW.x>4.){ float k=s*900.+1.6*rund+sin(x*5.+vR.x*20.)*.5; schuppe=smoothstep(4.,12.,vW.x)*(smoothstep(0.,.25,fract(k))-.75); }
      float offen=smoothstep(.1,.95,vS.w), ver=mix(.2,1.,offen)*mix(.62,1.,sch); vec3 aus=vec3(0.); float j1=(vR.z-.5)*.16, j2=(vR.x-.5)*.2;
      vec3 T1=normalize(T+N*(-.13+j1+schuppe*.12)), T2=normalize(T+N*(.17+j2));
      // Hauptlicht mit Schatten, breite Fläche von oben rechts, Gegenlicht
      for(int i=0;i<3;i++){ vec3 A=i==0?uL:i==1?normalize(vec3(.75,.45,.7)):normalize(vec3(.55,.75,-.8)); float k=i==0?2.5*sch:i==1?.6*mix(.5,1.,sch):1.5*mix(.3,1.,sch); vec3 H=normalize(A+V);
        float tl=dot(T,A), si=sqrt(max(0.,1.-tl*tl)), nl=dot(M,A), wr=clamp((nl+.45)/1.45,0.,1.), hart=smoothstep(-.1,.5,nl);
        aus+=k*g*si*wr*wr*.4;
        float l1=lappen(T1,H,170.)*hart*(.3+.7*vR.y); aus+=k*mix(c[1]*1.6+c[2]*.5,c[3],smoothstep(.12,1.1,l1*k))*l1*.55;
        aus+=k*mix(c[2],c[3],.25)*g*2.2*lappen(T2,H,46.)*hart*(.55+.9*vR.x*vR.z+.25*vR.y);
        float kante=1.-clamp(dot(N,V),0.,1.), tt=pow(clamp(dot(-A,V)*.5+.5,0.,1.),4.)*kante*kante; aus+=k*(g*1.6+c[2]*.35)*tt*si*(1.-rund*.55)*smoothstep(.25,1.,vS.w)*.9; }
      aus+=mix(c[1],g,.45+.55*sch)*uRaum*(.4+.24*N.y)+c[3]*uRaum*.05*pow(1.-abs(dot(N,V)),3.);
      float dick=smoothstep(2.5,9.,vW.x); aus*=ver*mix(.62+.38*rund,.12+.88*rund*rund,dick)*(1.+schuppe*.4)*uKraft; aus+=dick*c[3]*pow(max(0.,1.-abs(x+.18)*2.2),3.)*.16*ver; aus+=saum*c[3]*.16*ver;
      gl_FragColor=vec4(aus,1.);
      #ifdef NAH
        float zz=vZ.x+vZ.y*rund*1.6; gl_FragDepth=.5+.5*(uProj.x*zz+uProj.y)/-zz;
      #endif
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.a=vW.y; gl_FragColor.rgb*=vW.y;
    }`, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); haar.frustumCulled = false; szene.add(haar);

  // ---- Schattenbild aus Sicht des Hauptlichts: Haar und Gegenstände
  const tief = new T.Scene(), th = new T.Mesh(geo(Math.round(N * .6), ixT), new T.ShaderMaterial({ uniforms: { ...U, uTiefe: { value: null } }, defines: { TIEF: 1 }, vertexShader: VERTEX, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: T.DoubleSide })); th.frustumCulled = false; tief.add(th);
  const wand = new T.Mesh(new T.PlaneGeometry(60, 40), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uDecke: U.uDecke, uLM: U.uLM, uF: { value: f3('#7a1430') }, uK: { value: .42 } },
    vertexShader: 'uniform mat4 uLM; varying vec2 vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vU=(uLM*w).xy*.5+.5; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D uDecke; uniform vec3 uF; uniform float uK; varying vec2 vU; void main(){ float a=0.,g=0.; for(int i=0;i<20;i++){ float f=float(i), d=.0035+.0052*sqrt(f), w=f*2.39996, k=1.-f*.03; a+=k*textureLod(uDecke,vU+d*vec2(cos(w),sin(w)*1.25),${klein ? '2.6' : '3.6'}).r; g+=k; } vec2 r=smoothstep(vec2(0.),vec2(.08),vU)*smoothstep(vec2(1.),vec2(.92),vU); gl_FragColor=vec4(uF,uK*pow(a/g,1.15)*r.x*r.y);
      #include <colorspace_fragment>
    }` })); wand.position.z = -1.9; wand.renderOrder = -1; szene.add(wand);
  const schatten = () => { szene.updateMatrixWorld(); for (const [m, k] of paare) { k.matrix.copy(m.matrixWorld); k.matrix.elements[13] += m.userData.schatten || 0; k.visible = m.visible && m.parent.visible; } const m = r.toneMapping; r.toneMapping = T.NoToneMapping; r.setRenderTarget(sch); r.setClearColor(0, 0); r.clear(); r.render(tief, lk); r.setRenderTarget(null); r.toneMapping = m; };
  // Gegenstände: werfen Schatten auf das Haar und bekommen den Haarschatten ab
  b.teilSchatten = s => {
    Object.assign(s.uniforms, { uHT: { value: sch.depthTexture }, uHM: U.uLM });
    s.vertexShader = 'uniform mat4 uHM; varying vec3 vHL;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        hw=instanceMatrix*hw;
      #endif
      vHL=(uHM*(modelMatrix*hw)).xyz*.5+.5;`);
    s.fragmentShader = 'uniform highp sampler2D uHT; varying vec3 vHL;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      float hs=0.; for(int i=0;i<10;i++){ float a=float(i)*2.4+fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)*6.28, g=.0007+.0005*float(i); hs+=clamp((vHL.z-.0042-textureLod(uHT,vHL.xy+g*vec2(cos(a),sin(a)),0.).r)*160.,0.,1.); } hs=1.-hs*.093;
      reflectedLight.directDiffuse*=hs; reflectedLight.directSpecular*=hs; reflectedLight.indirectDiffuse*=.45+.55*hs; reflectedLight.indirectSpecular*=.4+.6*hs;
      #ifdef USE_CLEARCOAT
        clearcoatSpecularDirect*=hs; clearcoatSpecularIndirect*=.4+.6*hs;
      #endif`);
  };
  const teilTief = new T.MeshBasicMaterial({ side: T.DoubleSide }), paare = [], dazu = m => { const k = new T.InstancedMesh(m.geometry, teilTief, m.count); k.instanceMatrix = m.instanceMatrix; k.frustumCulled = k.matrixAutoUpdate = false; tief.add(k); paare.push([m, k]); };
  const normMat = haar.material; normMat.uniforms = {}; const nahMat = normMat.clone(); nahMat.uniforms = normMat.uniforms = U; nahMat.defines = { NAH: 1 };
  const setzeTon = (u, h) => h.forEach((c, i) => u.value[i].copy(f3(c)));
  for (const k in FORM) fuelle(k, { x: 0, y: 0, an: 0, rand: () => 0 });
  return { KOPF, U, haar, wand, N, formen, fuelle, schatten, setzeTon, f3, dazu, nah(an) { haar.material = an ? nahMat : normMat; }, dichte(x) { haar.geometry.instanceCount = Math.round(N * x); U.uBreite.value = (klein ? .0135 : .0078) / Math.sqrt(x); }, stelle(a, c, m) { const A = formen[a], C = formen[c]; U.uPA.value = A.p; U.uNA.value = A.n; U.uPB.value = C.p; U.uNB.value = C.n; U.uMisch.value = m; } };
};
