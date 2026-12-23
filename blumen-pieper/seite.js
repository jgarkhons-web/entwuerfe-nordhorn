// Verbindet Scrollweg, Strauß, Farbe und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };

  // ---- Öffnungszeiten, Hinweis, Leisten (wie bisher)
  { const Z = [[['10:00', '12:00']], ...Array(5).fill([['08:30', '12:30'], ['14:00', '18:00']]), [['08:30', '13:00']]], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate(), min = t => { const [a, b] = t.split(':'); return a * 60 + +b; };
    $$(`.zeiten [data-d="${d}"]`).forEach(e => e.classList.add('heute'));
    const j = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), f = Z[d].find(z => m < min(z[0]));
    const s = [1224, 1225, 1226, 1231, 101].includes(md) ? 'Feiertage: bitte kurz anrufen' : j ? `Jetzt geöffnet bis ${j[1]} Uhr` : f ? `Heute ab ${f[0]} Uhr geöffnet` : 'Gerade geschlossen';
    $$('[data-status]').forEach(e => e.textContent = s); }
  { const h = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'), sek = [...lb.querySelectorAll('a')]; let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
    new IntersectionObserver(e => { const drin = e.at(-1).isIntersecting; an.classList.toggle('zeig', !drin); if (neu && !drin) h.hidden = false; }).observe($('#strecke'));
    const io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; l.toggleAttribute('aria-current', t); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2, behavior: D.classList.contains('film') ? 'smooth' : 'auto' }); }); }), { rootMargin: '-45% 0px -50% 0px' }); sek.forEach(l => io.observe($(l.hash)));
    h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} }; }

  // ---- Blütenjahr: der laufende Monat steht vorn, jeder Monat hat seine eigene Blüte
  { const B = ['Amaryllis, Christrose, Tulpen aus dem Gewächshaus', 'Tulpen, Schneeglöckchen, Ranunkeln', 'Narzissen, Hyazinthen, Primeln', 'Tulpen, Vergissmeinnicht, Flieder', 'Pfingstrosen, Maiglöckchen, Flieder', 'Rosen, Pfingstrosen, Rittersporn', 'Sonnenblumen, Lavendel, Hortensien', 'Sonnenblumen, Dahlien, Gladiolen', 'Dahlien, Astern, Hortensien', 'Chrysanthemen, Dahlien, Beerenzweige', 'Chrysanthemen, Heide, Tanne', 'Amaryllis, Christrose, Tannengrün'],
      N = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], heute = new Date().getMonth(), feld = $('.mon'), bild = $('.monatsbild'), film = D.classList.contains('film'); let auto = film, da = false, i = 0, buehne = null, warte = false;
    const kn = N.map((n, m) => { const k = document.createElement('button'); k.type = 'button'; k.innerHTML = `<span aria-hidden="true">${n.slice(0, 3)}</span>`; k.setAttribute('aria-label', n); k.dataset.m = m; feld.append(k); return k; });
    const nimm = (m, still) => { i = m; kn.forEach((x, j) => x.setAttribute('aria-pressed', j === m)); $('.blueht').textContent = B[m]; if (!buehne) bild.src = `assets/monat/${m + 1}.webp`; else if (!still) buehne.zeig(m); };
    nimm(heute, true); kn.forEach((k, m) => k.onclick = () => { auto = false; nimm(m); });
    if (film) { new IntersectionObserver(e => { da = e.at(-1).isIntersecting; if (da && !buehne && !warte) { warte = true; try { buehne = Monat($('#monat'), i); } catch (e) { console.warn('3D', e); } if (buehne) { $('.topf').classList.add('lebt'); window.seite && (seite.monat = buehne); } } }, { rootMargin: '30%' }).observe($('.topf'));
      setInterval(() => { if (auto && da && !document.hidden) nimm((i + 1) % 12); }, 4200); $('.topf').addEventListener('pointerdown', () => { auto = false; }); } }

  // ---- Bühne
  const still = () => D.classList.remove('film', 'auftakt'); if (!D.classList.contains('film')) return;
  const leise = matchMedia('(prefers-reduced-motion: reduce)'), canvas = $('#buehne'), strecke = $('#strecke'), fest = $('.fest');
  leise.addEventListener('change', () => { if (leise.matches) still(); }); canvas.addEventListener('webglcontextlost', still);
  // Überschriften in Buchstaben teilen: sie entfalten sich wie Blätter und fallen wie Blätter
  $$('.moment .zeile').forEach(z => { const t = z.textContent; z.setAttribute('aria-hidden', 'true'); z.innerHTML = [...t].map(c => c === ' ' ? ' ' : `<span class="b">${c}</span>`).join(''); });
  // Auftritt von/bis, Abgang von/bis; MITTE ist die ruhige Stelle für Sprünge und Standbilder
  const ZEIT = [[-2, -1, .05, .095], [.13, .165, .195, .222], [.345, .385, .425, .45], [.49, .53, .555, .578], [.63, .665, .695, .715], [.765, .8, .84, .862], [.945, .985, 3, 4]], MITTE = [0, .18, .41, .545, .682, .82, 1];
  const FARBE = [[0, '#cfc3f1', '#efe9fc', 0], [.1, '#cfc3f1', '#efe9fc', 0], [.15, '#f3bfc4', '#fde4e2', 0], [.21, '#f3bfc4', '#fde4e2', 0], [.26, '#f79a7e', '#ffc06a', 0], [.33, '#f4dc92', '#fdf4d6', 0], [.43, '#f4dc92', '#fdf4d6', 0], [.49, '#b9d6ac', '#e4f1da', 0], [.565, '#b9d6ac', '#e4f1da', 0], [.62, '#f0bccb', '#fde6ea', 0], [.7, '#f0bccb', '#fde6ea', 0], [.765, '#0d2716', '#28563a', 1], [.855, '#0d2716', '#28563a', 1], [.925, '#cfc3f1', '#efe9fc', 0], [1, '#cfc3f1', '#efe9fc', 0]].map(([t, a, c, s]) => [t, ...[a, c].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), s]);
  const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], b: [...el.querySelectorAll('.b')], text: el.querySelector('.satz'), alt: '' }));
  const schrift = (t, licht) => momente.forEach((m, i) => {
    const [a, e, c, d] = m.z, ein = i ? klemm((t - a) / (e - a)) : licht, weg = klemm((t - c) / (d - c)), s = ein.toFixed(4) + weg.toFixed(4); if (s === m.alt) return; m.alt = s;
    m.el.classList.toggle('an', ein > 0 && weg < 1); const n = m.b.length;
    m.b.forEach((x, k) => { const p = weich(ein * 1.9 - k / n * .9), w = weich(weg * 1.9 - ((k * 5) % n) / n * .9), dr = (k % 3 - 1) * 26 || 34; x.style.opacity = klemm(p * 1.6) * (1 - w); x.style.transform = p === 1 && w === 0 ? '' : `translateY(${((1 - p) * .34 + w * .9).toFixed(3)}em) rotate(${((1 - p) * -38 + w * dr).toFixed(2)}deg) scale(${(.25 + .75 * p) * (1 - w * .35)})`; });
    const q = weich(ein * 2 - 1) * (1 - weich(weg * 2)); m.text.style.opacity = q; m.text.style.transform = q === 1 ? '' : `translateY(${((1 - q) * 16).toFixed(1)}px)`; });
  const rgb = a => `rgb(${a.map(v => Math.round(v))})`; let farbAlt = '';
  const farbe = t => { let i = 0; while (i < FARBE.length - 2 && t > FARBE[i + 1][0]) i++; const a = FARBE[i], c = FARBE[i + 1], x = weich((t - a[0]) / (c[0] - a[0])), s = i + x.toFixed(3); if (s === farbAlt) return; farbAlt = s; const g = a[1].map((v, k) => v + (c[1][k] - v) * x), m = a[2].map((v, k) => v + (c[2][k] - v) * x); fest.style.setProperty('--grund', rgb(g)); fest.style.setProperty('--mitte', rgb(m)); fest.classList.toggle('nacht', a[3] + (c[3] - a[3]) * x > .5); };

  let b, t = null, vorher = 0, uhr = 0, auf = 0, tempo = 1, blick = [0, 0], ziel2 = [0, 0], fertig = false;
  const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); }, eile = () => { tempo = 7; };
  const setze = (t, a, bl, z) => { if (a > .32) D.classList.remove('auftakt'); b?.stelle(t, a, bl, z); farbe(t); fest.style.setProperty('--voll', (weich((t - .2) / .035) * (1 - weich((t - .3) / .035))).toFixed(3)); schrift(t, klemm((a - .5) / .5)); fest.style.setProperty('--iris', a >= 1 ? 'none' : `circle(${(weich((a - .12) / .6) * 160).toFixed(1)}vmax at var(--lx) var(--ly))`); };
  const zeichne = jetzt => {
    const lang = jetzt - (vorher || jetzt), dt = Math.min(64, lang); vorher = jetzt; uhr += dt / 1000;
    const z = ziel(); if (t === null) t = z; t += (z - t) * (1 - Math.exp(-lang / 110)); if (Math.abs(z - t) < .00003) t = z; if (t > .004) eile();
    if (auf < 1) { auf = Math.min(1, auf + dt / 2700 * tempo); if (auf === 1) { fertig = true; D.classList.remove('auftakt'); } }
    for (const k of [0, 1]) blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt / 260));
    setze(t, auf, blick, uhr); return true; // der Strauß atmet, solange er zu sehen ist
  };
  const gehe = i => scrollTo({ top: strecke.offsetTop + MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' });
  momente.forEach((m, i) => m.el.querySelectorAll('a').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !m.el.classList.contains('an')) gehe(i); })));
  addEventListener('keydown', eile); addEventListener('pointerdown', eile); addEventListener('wheel', eile, { passive: true });
  const baue = () => { // erst die Seite fertig laden und malen, dann die Blüten bauen
    try { b = Strauss(canvas, { klein: matchMedia('(pointer: coarse)').matches }); } catch (e) { console.warn('3D', e); }
    if (!b) return still();
    b.zeichne = zeichne; b.wecke(); addEventListener('scroll', b.wecke, { passive: true });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && scrollY < strecke.offsetHeight) ziel2 = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    // Tippen lässt eine Blüte noch einmal aufgehen, der Knopf alle nacheinander
    let ab = null; fest.addEventListener('pointerdown', e => ab = [e.clientX, e.clientY]);
    fest.addEventListener('click', e => { if (e.target.closest('a,button') || !ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 8) return; const r = canvas.getBoundingClientRect(), h = b.treffer((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (h) h.neu = uhr; });
    $('.neu').onclick = () => b.einheiten.forEach((e, k) => e.neu = uhr + (k ? (k % 8) * .12 : 0));
    // Nur für Standbilder und Prüfungen: feste Stelle ohne Eröffnung
    window.seite = { b, momente: MITTE, stand: x => { t = x; auf = 1; D.classList.remove('auftakt'); setze(x, 1, [0, 0], 0); b.r.render(b.szene, b.kamera); } };
  };
  document.readyState === 'complete' ? setTimeout(baue, 30) : addEventListener('load', () => setTimeout(baue, 30));
})();
