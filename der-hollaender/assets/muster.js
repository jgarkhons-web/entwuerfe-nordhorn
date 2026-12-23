// Gezeichnete Oberflächen: vier Delfter Kacheln und der Druck auf Pommestüte und Schalen. Alles selbst gezeichnet.
window.Muster = T => {
  const BLAU = '#12367f', HELL = '#5f86c4', ORANJE = '#ee5a08', PAPIER = '#fbf5e6';
  const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const kacheln = () => {
    const [c, x] = leinwand(1024, 1024); x.fillStyle = '#f1efe6'; x.fillRect(0, 0, 1024, 1024); x.lineCap = x.lineJoin = 'round';
    const zug = (d, b, f = BLAU, voll) => { const p = new Path2D(d); if (voll) { x.fillStyle = voll; x.fill(p); } x.strokeStyle = f; x.lineWidth = b; x.stroke(p); };
    const M = [
      () => { zug('M150 372Q256 350 362 372M175 392Q256 376 337 392', 6, HELL); zug('M214 372L230 224H282L298 372Z', 7, BLAU, '#b9cbe6'); zug('M224 224Q256 168 288 224Z', 7, BLAU, HELL); zug('M244 372V330Q256 314 268 330V372', 6, BLAU, BLAU); zug('M256 214L166 124M256 214L346 124M256 214L166 304M256 214L346 304', 7);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.save(); x.translate(256, 214); x.scale(a, b); zug('M34 20L96 82L82 100L20 34ZM50 66L66 50M66 82L82 66', 4, BLAU, '#dfe8f5'); x.restore(); } },
      () => { zug('M256 380Q250 300 256 236', 9); zug('M254 350Q186 340 176 262Q236 276 254 350ZM258 350Q326 340 336 262Q276 276 258 350Z', 6, BLAU, HELL); zug('M256 240Q190 236 196 140L228 176L256 122L284 176L316 140Q322 236 256 240Z', 8, BLAU, '#b9cbe6'); zug('M256 236Q232 200 256 140Q280 200 256 236', 5); },
      () => { zug('M196 240L256 392L316 240Z', 8, BLAU, '#b9cbe6'); zug('M214 286H298M232 330H280', 5); [[186, 240, 150, 160], [212, 240, 196, 122], [236, 240, 232, 146], [258, 240, 264, 108], [280, 240, 292, 150], [304, 240, 322, 126], [322, 244, 362, 168]].forEach(([a, b, d, e]) => { zug(`M${a} ${b}L${d} ${e}`, 21); zug(`M${a} ${b}L${d} ${e}`, 10, '#e4ecf7'); }); zug('M180 242H332', 9); },
      () => { zug('M130 350Q164 330 196 350T262 350T328 350T384 350M160 378Q194 358 226 378T292 378T356 378', 6, HELL); zug('M150 306H362Q350 344 316 344H196Q160 344 150 306Z', 7, BLAU, HELL); zug('M256 306V128', 7); zug('M244 146Q170 190 166 290H244Z', 6, BLAU, '#dfe8f5'); zug('M268 160Q344 210 344 290H268Z', 6, BLAU, '#b9cbe6'); zug('M256 128L296 116L256 104Z', 5, BLAU, BLAU); }];
    for (let k = 0; k < 4; k++) { x.save(); x.translate(k % 2 * 512, 512 - (k >> 1) * 512); M[k](); for (let e = 0; e < 4; e++) { x.save(); x.translate(256, 256); x.rotate(e * Math.PI / 2); x.translate(-256, -256); zug('M18 78Q60 72 66 30Q92 70 130 26M18 78Q70 92 26 130', 7); zug('M44 44Q86 86 104 92Q92 104 86 128', 7); x.fillStyle = BLAU; x.beginPath(); x.arc(108, 108, 9, 0, 7); x.fill(); x.restore(); } x.restore(); }
    return tex(c);
  };
  const druck = () => {
    const [c, x] = leinwand(2048, 1024); x.fillStyle = PAPIER; x.fillRect(0, 0, 2048, 1024);
    const H = v => (1 - .02 - .96 * v) * 1024; // v 0 = Spitze, 1 = Rand
    // Tüte: oranje Streifen, oben ein blaues Band mit Bögen (umgedreht sind es die Türen und Fenster der Mühle)
    const B = .48 * 2048, n = 12; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? PAPIER : ORANJE; x.fillRect(i * B / n, 0, B / n + 1, 1024); }
    x.fillStyle = BLAU; x.fillRect(0, 0, B + 8, H(.7)); x.fillStyle = PAPIER; x.fillRect(0, H(.7), B + 8, 10); x.fillRect(0, H(.7) - 22, B + 8, 6);
    for (let i = 0; i < 6; i++) { const m = (i + .5) * B / 6; x.fillStyle = PAPIER; x.beginPath(); x.moveTo(m - 34, H(.985)); x.lineTo(m - 34, H(.83)); x.arc(m, H(.83), 34, Math.PI, 0, true); x.lineTo(m + 34, H(.985)); x.fill(); x.fillStyle = ORANJE; x.beginPath(); x.moveTo(m - 22, H(.985)); x.lineTo(m - 22, H(.835)); x.arc(m, H(.835), 22, Math.PI, 0, true); x.lineTo(m + 22, H(.985)); x.fill(); x.fillStyle = PAPIER; x.beginPath(); x.arc(i * B / 6, H(.86), 15, 0, 7); x.fill(); }
    // Schalen: weiß mit oranje und blauem Rand, kleine Rauten
    const X0 = .5 * 2048; x.fillStyle = PAPIER; x.fillRect(X0, 0, 1024, 1024); x.fillStyle = ORANJE; x.fillRect(X0, H(.99), 1024, H(.72) - H(.99)); x.fillStyle = BLAU; x.fillRect(X0, H(.18), 1024, 1024 - H(.18) - 60);
    for (let i = 0; i < 26; i++) { const m = X0 + (i + .5) * 1024 / 26, y = H(.45); x.fillStyle = i % 2 ? BLAU : ORANJE; x.beginPath(); x.moveTo(m, y - 74); x.lineTo(m + 15, y); x.lineTo(m, y + 74); x.lineTo(m - 15, y); x.fill(); }
    x.fillStyle = PAPIER; x.fillRect(X0, 0, 1024, 40);
    return tex(c);
  };
  const schein = (linien, w, h, f, dicke, weich) => { // weiches Leuchten hinter Röhren
    const [c, x] = leinwand(1024, Math.round(1024 * h / w)); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = f; x.scale(1024 / w, 1024 / w);
    x.filter = `blur(${weich}px)`; for (const [d, a] of [[dicke * 3, .5], [dicke, .9]]) { x.globalAlpha = a; x.lineWidth = d; for (const l of linien) { x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], h - p[1])); x.stroke(); } }
    return tex(c);
  };
  return { kacheln, druck, schein };
};
