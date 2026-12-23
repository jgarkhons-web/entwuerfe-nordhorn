// Reifenspur als Raumwechsel: Profilblöcke werden aufgewalzt, wachsen und schließen sich zur neuen Farbe.
// Spur.male(ctx, w, h, von, nach, p, richtung)   p 0..1, richtung 1 = von links, -1 = von rechts
// Spur.kachel(b, h)   eine Kachel des Profils als data-URL, dient der Schrift als Druckkante
window.Spur = (() => {
  const RIPPEN = [[0, .195], [.222, .388], [.412, .497], [.503, .588], [.612, .778], [.805, 1]], TEILUNG = .17, PFEIL = .3;
  const klemm = x => Math.max(0, Math.min(1, x)), sanft = x => x * x * (3 - 2 * x);
  // ein Block als Viereck, das der Pfeilform des Profils folgt; g = Größe
  const block = (c, x, y0, h, [a, e], i, g) => {
    const P = TEILUNG * h, br = P * (i === 2 || i === 3 ? .94 : .8), m = (a + e) / 2, vx = f => -Math.abs(f - .5) * PFEIL * h, ha = (e - a) / 2 * g, wb = br / 2 * g;
    for (const [f, s, z] of [[m - ha, -1, 'moveTo'], [m - ha, 1, 'lineTo'], [m + ha, 1, 'lineTo'], [m + ha, -1, 'lineTo']]) c[z](x + vx(f) + s * wb, y0 + f * h);
    c.closePath();
  };
  const versatz = i => [.1, .35, 0, .5, .35, .1][i];
  const male = (c, w, h, von, nach, p, richtung = 1) => {
    c.setTransform(c.canvas.width / w, 0, 0, c.canvas.height / h, 0, 0); c.fillStyle = p >= 1 ? nach : von; c.fillRect(0, 0, w, h); if (p <= 0 || p >= 1) return;
    if (richtung < 0) { c.translate(w, 0); c.scale(-1, 1); }
    c.fillStyle = nach; c.beginPath(); const n = Math.max(3, Math.round(h / (w * .5))), hs = h / n, L = Math.max(w * .62, hs * 1.5), P = TEILUNG * hs;
    for (let k = 0; k < n; k++) {
      const spaet = [0, .16, .06, .2, .1][k % 5], front = klemm((p * 1.22 - spaet)) * (w + L + hs * .3), voll = front - L;
      if (voll > 0) c.rect(0, k * hs - .5, voll, hs + 1);
      for (let i = 0; i < 6; i++) for (let x = (versatz(i) - 1) * P + Math.max(0, Math.floor(voll / P) - 1) * P; x < Math.min(w + hs * .3, front); x += P) {
        const q = klemm((front - x) / L), g = q < .5 ? .62 + .36 * sanft(klemm(q / .1)) : .98 + .5 * sanft((q - .5) * 2);
        block(c, x + PFEIL * hs * .5, k * hs, hs, RIPPEN[i], i, g);
      }
    }
    c.fill();
  };
  const kachel = (b, h) => {
    const cv = document.createElement('canvas'); cv.width = b; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = '#000'; const n = Math.max(1, Math.round(h / (b * .42))), hs = h / n, P = TEILUNG * hs;
    for (let k = 0; k < n; k++) for (let i = 0; i < 6; i++) for (let x = (versatz(i) - 2) * P; x < b; x += P) { const q = klemm(1 - (x + P) / b); c.beginPath(); block(c, x + PFEIL * hs * .5, k * hs, hs, RIPPEN[i], i, .35 + .85 * q); c.fill(); }
    return cv.toDataURL();
  };
  return { male, kachel };
})();
