// Fliesenmuster der vier Küchen als Pfade. Dieselben Linien liegen als Gold in den 3D-Fliesen und als Zeichnung in der Seite.
// Muster(x, art, form, was): x = 2D-Kontext mit Ursprung in der Fliesenmitte (Radius 1), form 0 Stern | 1 Kreuz, was 'feld' | 'linie'
(() => {
  const { PI, cos, sin, SQRT1_2: H } = Math, I = 1 - H; // I = innere Ecke des Kreuzes
  const stern = (r = 1) => Array.from({ length: 16 }, (_, i) => { const a = i * PI / 8, l = i % 2 ? .76537 * r : r; return [l * cos(a), l * sin(a)]; });
  const kreuz = (r = 1) => { const v = [[0, -1], [I, -H], [I, -I], [H, -I]], p = []; for (let k = 0; k < 4; k++) for (const [x, y] of v) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; p.push([(x * c - y * s) * r, (x * s + y * c) * r]); } return p; };
  window.FliesenForm = { stern, kreuz };
  window.Muster = (x, art, form, was) => {
    const F = was === 'feld', zieh = (p, zu = true) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); if (zu) x.closePath(); F ? x.fill() : x.stroke(); };
    const kreis = (r, a = 0, b = 0) => { x.beginPath(); x.arc(a, b, r, 0, 7); F ? x.fill() : x.stroke(); }, punkt = (r, a, b) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    const rund = (n, f, v = 0) => { for (let k = 0; k < n; k++) { x.save(); x.rotate((k + v) * 2 * PI / n); f(k); x.restore(); } };
    const blatt = (a, e, b) => { x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + (e - a) * .35, b, a + (e - a) * .7, b * .8, e, 0); x.bezierCurveTo(a + (e - a) * .7, -b * .8, a + (e - a) * .35, -b, a, 0); F ? x.fill() : x.stroke(); };
    const w = .026; x.lineWidth = w; x.lineJoin = 'round'; x.lineCap = 'round';
    const g = form ? kreuz : stern, n = form ? 4 : 8;
    if (!F) { x.lineWidth = .034; zieh(g(.835)); x.lineWidth = w; }
    if (art === 0) { // Ranken und Blüten
      if (form) { rund(4, () => { blatt(.2, .74, .15); if (!F) { x.beginPath(); x.moveTo(.26, 0); x.lineTo(.6, 0); x.stroke(); } }); rund(4, () => blatt(.12, .33, .06), .5); if (!F) { kreis(.13); punkt(.05, 0, 0); } }
      else { rund(8, () => { blatt(.24, .74, .15); if (!F) { x.beginPath(); x.moveTo(.32, 0); x.quadraticCurveTo(.45, .06, .58, 0); x.stroke(); } }); if (!F) { rund(8, () => { x.beginPath(); x.arc(.5, 0, .085, 1.1, 5.2); x.stroke(); punkt(.028, .5, 0); }, .5); kreis(.235); rund(8, () => blatt(.05, .2, .045)); } else kreis(.12); }
    } else if (art === 1) { // Flechtband aus Sternen
      if (form) { if (F) zieh(kreuz(.5)); else { zieh(kreuz(.56)); zieh(kreuz(.44)); rund(4, () => zieh([[.1, 0], [.19, .09], [.28, 0], [.19, -.09]])); rund(4, () => punkt(.03, .66, 0)); } }
      else if (F) { zieh(stern(.4)); rund(8, () => zieh([[.5, 0], [.6, .1], [.72, 0], [.6, -.1]])); }
      else { const e = i => [.7 * cos(i * PI / 4), .7 * sin(i * PI / 4)]; for (let i = 0; i < 8; i++) { zieh([e(i), e(i + 3)], false); } zieh(stern(.24)); x.lineWidth = .016; for (let i = 0; i < 8; i++) { const q = j => [.61 * cos(j * PI / 4), .61 * sin(j * PI / 4)]; zieh([q(i), q(i + 3)], false); } punkt(.06, 0, 0); }
    } else if (art === 2) { // Gestufte Rauten wie im Kelim
      const raute = r => [[r, 0], [0, r], [-r, 0], [0, -r]], stufe = (r, k) => { const p = [], d = r / k; for (let q = 0; q < 4; q++) for (let i = 0; i < k; i++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; for (const [a, b] of [[r - i * d, i * d], [r - i * d, (i + 1) * d]]) p.push([a * c - b * s, a * s + b * c]); } return p; };
      if (form) { zieh(raute(.29)); if (!F) zieh(raute(.13)); rund(4, () => { zieh([[.4, 0], [.52, .12], [.68, 0], [.52, -.12]]); }); }
      else { if (F) { x.save(); zieh(stufe(.62, 5)); x.globalCompositeOperation = 'destination-out'; zieh(stufe(.43, 4)); x.restore(); zieh(raute(.2)); } else { zieh(stufe(.62, 5)); zieh(stufe(.43, 4)); zieh(raute(.2)); rund(4, () => { zieh([[.52, -.07], [.59, 0], [.52, .07]], false); zieh([[.6, -.1], [.68, 0], [.6, .1]], false); }, .5); } }
    } else { // Rosette mit Ringen
      if (form) { rund(8, () => blatt(.07, .25, .055)); if (!F) { kreis(.29); punkt(.04, 0, 0); rund(4, () => { x.beginPath(); x.arc(.29, 0, .2, -1.15, 1.15); x.stroke(); x.beginPath(); x.arc(.29, 0, .3, -.72, .72); x.stroke(); punkt(.03, .68, 0); }); } }
      else { rund(16, () => blatt(.15, .47, .075)); if (!F) { kreis(.13); kreis(.53); kreis(.64); rund(24, () => punkt(.021, .585, 0)); punkt(.05, 0, 0); } }
    }
  };
  // Farben je Küche: [Sterne…], [Kreuze…], zweite Farbe Stern, zweite Farbe Kreuz
  window.KUECHEN = [
    { name: 'Persisch', stern: ['#0e8f8c', '#1450a3', '#0e8f8c', '#0a6d75'], kreuz: ['#f1dfb9', '#f1dfb9', '#0a4f8f'], zwei: ['#f1dfb9', '#0e8f8c'], licht: '#fff1da' },
    { name: 'Afghanisch', stern: ['#123c98', '#0d2f80', '#1a56b8', '#e08a12'], kreuz: ['#e79a1e', '#f0dcb0', '#123c98'], zwei: ['#e79a1e', '#123c98'], licht: '#ffe2ae' },
    { name: 'Kurdisch', stern: ['#a93a17', '#0b5a58', '#8e2c12', '#c2531f'], kreuz: ['#f0dcb0', '#0b5a58', '#dd8f1c'], zwei: ['#eec27a', '#a93a17'], licht: '#ffd3a6' },
    { name: 'Irakisch', stern: ['#1597a6', '#0c6f8e', '#2aa7a5', '#d99a35'], kreuz: ['#e0b46c', '#efdcb4', '#0c6f8e'], zwei: ['#fbf0d6', '#1597a6'], licht: '#fff0c8' }];
  // Zeichnet Fliesen in der gewählten Küche: quadratisch ein Stern mit Nachbarn, breit ein Fries
  window.FliesenBild = (c, art) => {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d'), K = KUECHEN[art], breit = w > h * 2; if (!w) return; c.width = w * d; c.height = h * d; const R = breit ? h / 2 : w / 2.02;
    const eine = (form, a, b, i) => { x.save(); x.translate(a, b); const p = (form ? kreuz : stern)(.975); x.beginPath(); p.forEach(q => x.lineTo(...q)); x.closePath(); x.fillStyle = (form ? K.kreuz : K.stern)[i % (form ? 3 : 4)]; x.fill(); x.fillStyle = K.zwei[form] === x.fillStyle ? K.kreuz[0] : K.zwei[form]; Muster(x, art, form, 'feld'); x.fillStyle = x.strokeStyle = '#d79a3e'; Muster(x, art, form, 'linie'); x.restore(); };
    x.scale(d * R, d * R); x.translate(breit ? w / R / 2 % 2 : 1.01, breit ? 1 : 1.01); const n = breit ? Math.ceil(w / h) + 1 : 0;
    for (let a = -n && -1; a <= n; a++) { eine(0, a * 2, 0, (a + 2) * 3); if (breit) for (const b of [-1, 1]) eine(1, a * 2 + 1, b, a + 1); }
  };
})();
