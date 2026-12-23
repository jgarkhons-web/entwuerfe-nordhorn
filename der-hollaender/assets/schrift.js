// Eigene Leuchtröhren-Schrift: jeder Buchstabe ist ein Linienzug (Höhe 10), „!" = scharfe Ecke, „z" = geschlossen.
// Schrift.punkte(text) liefert Linien für 3D-Röhren, Schrift.setze(element) baut Überschriften als SVG.
window.Schrift = (() => {
  const G = { A: [6, '0,0 0,10 6,10 6,0', '0,4 6,4'], B: [6, '0,5.4! 5.6,5.4 5.6,10 0,10! 0,0! 6,0 6,5.4 3,5.4'], C: [6, '6,7.2 6,10 0,10 0,0 6,0 6,2.8'], D: [6, '0,0! 0,10! 6,10 6,0 z'], E: [5.4, '5.4,10 0,10! 0,0! 5.4,0', '0,5.2 4.6,5.2'], F: [5.4, '5.4,10 0,10! 0,0', '0,5.2 4.6,5.2'],
    G: [6, '6,7.2 6,10 0,10 0,0 6,0 6,4.8! 3.4,4.8'], H: [6, '0,0 0,10', '6,0 6,10', '0,5.2 6,5.2'], I: [0, '0,0 0,10'], J: [5, '5,10 5,0 0,0 0,2.8'], K: [6, '0,0 0,10', '5.8,10 0,4.2', '2.2,6.3 6,0'], L: [5, '0,10 0,0! 5,0'], M: [8, '0,0 0,10! 4,3.4! 8,10! 8,0'], N: [6, '0,0 0,10! 6,0! 6,10'],
    O: [6, '0,0 0,10 6,10 6,0 z'], P: [6, '0,0 0,10! 6,10 6,4.4 0,4.4'], Q: [6, '0,0 0,10 6,10 6,0 z', '3.6,2.8 6.6,-.8'], R: [6, '0,0 0,10! 6,10 6,4.6 0,4.6', '3,4.6 6,0'], S: [6, '6,7.6 6,10 0,10 0,5.2 6,5.2 6,0 0,0 0,2.4'], T: [6.4, '0,10 6.4,10', '3.2,10 3.2,0'], U: [6, '0,10 0,0 6,0 6,10'], V: [6.4, '0,10 3.2,0! 6.4,10'],
    W: [9, '0,10 2.3,0! 4.5,8! 6.7,0! 9,10'], X: [6, '0,0 6,10', '0,10 6,0'], Y: [6.4, '0,10 3.2,5! 6.4,10', '3.2,5 3.2,0'], Z: [6, '0,10 6,10! 0,0! 6,0'], 0: [6, '0,0 0,10 6,10 6,0 z'], 1: [2.6, '0,7.6 2.6,10! 2.6,0'], 2: [6, '0,7.6 0,10 6,10 6,5 0,5 0,0! 6,0'], 3: [6, '0,10 6,10 6,5.2 1.6,5.2', '6,5.2 6,0 0,0'], 4: [6, '4.6,0 4.6,10! 0,3! 6.2,3'],
    5: [6, '5.6,10 0,10! 0,5.8! 6,5.8 6,0 0,0'], 6: [6, '5.4,10 0,10 0,0 6,0 6,5.6 0,5.6'], 7: [6, '0,10 6,10! 2,0'], 8: [6, '0,5.2 0,10 6,10 6,5.2 z', '0,5.2 0,0 6,0 6,5.2'], 9: [6, '6,4.4 0,4.4 0,10 6,10 6,0 .6,0'], '?': [5.6, '0,7.4 0,10 5.6,10 5.6,4.8 2.8,4.8 2.8,2.8', '2.8,0 2.8,.1'], '!': [0, '0,3 0,10', '0,0 0,.1'], '.': [0, '0,0 0,.1'], ',': [0, '.2,.2 -.6,-1.8'], ':': [0, '0,2 0,2.1', '0,7 0,7.1'], '-': [3.4, '0,5 3.4,5'] };
  const pkt = ',1.5,12.9 1.5,13|4.5,12.9 4.5,13'.slice(1).split('|'); for (const [a, b] of ['ÄA', 'ÖO', 'ÜU']) G[a] = [...G[b], ...pkt];
  const R = 2.3, LUFT = 3.4, WORT = 4.4;
  const linie = s => { // Ecken ausrunden
    const zu = / z$/.test(s), p = s.replace(' z', '').split(' ').map(q => [...q.replace('!', '').split(',').map(Number), q.includes('!') ? .35 : R]), n = p.length, o = [];
    p.forEach((b, i) => {
      if (!zu && (i === 0 || i === n - 1)) return o.push([b[0], b[1]]);
      const a = p[(i + n - 1) % n], c = p[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(b[2], la * .5, lc * .5), k = b[2] > 1 ? 7 : 3;
      for (let j = 0; j <= k; j++) { const t = j / k, u = 1 - t, A = [b[0] + (a[0] - b[0]) / la * r, b[1] + (a[1] - b[1]) / la * r], C = [b[0] + (c[0] - b[0]) / lc * r, b[1] + (c[1] - b[1]) / lc * r], m = b[2] > 1 ? .8 : 1; o.push([0, 1].map(d => (u * u * A[d] + 2 * u * t * b[d] * m + t * t * C[d]) / (u * u + 2 * u * t * m + t * t))); }
    }); if (zu) o.push(o[0]); return o;
  };
  const punkte = text => { let x = 0; const l = []; for (const c of text) { if (c === ' ') { x += WORT; continue; } const g = G[c]; if (!g) continue; g.slice(1).forEach(s => l.push(linie(s).map(([a, b]) => [a + x, b]))); x += g[0] + LUFT; } return { breite: x - LUFT, linien: l }; };
  const d = c => G[c].slice(1).map(s => 'M' + linie(s).map(p => p[0].toFixed(2) + ' ' + (10 - p[1]).toFixed(2)).join('L')).join('');
  const setze = el => {
    const zeilen = [...el.querySelectorAll('.z')], l = zeilen.length ? zeilen : [el]; el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim()); if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'img');
    l.forEach(z => { const t = z.textContent.trim().toLocaleUpperCase('de'); z.innerHTML = t.split(' ').map(w => '<span class="w">' + [...w].filter(c => G[c]).map(c => { const b = G[c][0] + 3.9; return `<svg class="b" aria-hidden="true" viewBox="-1.95 -1.9 ${b} 13.8" style="width:${(b / 13.8).toFixed(4)}em"><path d="${d(c)}"/><path class="r" d="${d(c)}"/></svg>`; }).join('') + '</span>').join(' '); });
    el.classList.add('roehre');
  };
  return { punkte, setze };
})();
