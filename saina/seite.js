// Verbindet Scrollweg, Fliesen, Licht und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };

  // ---------- Öffnungszeiten, Hinweis, Leisten
  const Z = [[['12:00', '22:00']], [['15:00', '22:00']], [['15:00', '22:00']], [], [['15:00', '22:00']], [['15:00', '22:00']], [['12:00', '22:00']]], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate();
  $$('.zeiten [data-d="' + d + '"]').forEach(e => e.classList.add('heute'));
  const min = t => { const [a, b] = t.split(':'); return a * 60 + +b; }; let s;
  if ([1224, 1225, 1226, 1231, 101].includes(md)) s = 'Feiertage: bitte kurz anrufen';
  else { const j = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), f = Z[d].find(z => m < min(z[0])); s = j ? 'Jetzt geöffnet bis ' + j[1] + ' Uhr' : f ? 'Heute ab ' + f[0] + ' Uhr geöffnet' : 'Gerade geschlossen'; }
  $$('[data-status]').forEach(e => e.textContent = s);
  const hin = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'), strecke = $('#strecke'), ruhig = matchMedia('(prefers-reduced-motion: reduce)'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
  new IntersectionObserver(e => { const r = e[e.length - 1]; an.classList.toggle('zeig', !r.isIntersecting); if (neu && !r.isIntersecting) hin.hidden = false; }).observe($('.m1 .satz'));
  hin.querySelector('button').onclick = () => { hin.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} };
  const sek = [...lb.querySelectorAll('a')], io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; l.toggleAttribute('aria-current', t); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2, behavior: ruhig.matches ? 'auto' : 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' }); sek.forEach(l => io.observe($(l.hash)));

  // ---------- Fliesen als Zeichnung und Wahl der Küche
  let b, kueche = 0; const male = () => { $$('canvas[data-muster]').forEach(c => FliesenBild(c, +c.dataset.muster)); $$('canvas[data-fries]').forEach(c => FliesenBild(c, kueche)); }; male(); let br = innerWidth; addEventListener('resize', () => { if (innerWidth !== br) { br = innerWidth; male(); } });
  const texte = $$('.kuechen dl>div').map(e => e.querySelector('dd').textContent), knoepfe = $$('[data-kueche]');
  knoepfe.forEach(k => k.onclick = () => { kueche = +k.dataset.kueche; knoepfe.forEach(e => e.setAttribute('aria-pressed', e === k)); $('#kuechentext').textContent = texte[kueche]; male(); b?.waehle(kueche); });

  // ---------- Bühne
  const still = () => { D.classList.remove('film', 'auftakt'); document.querySelectorAll('.still').forEach(i => i.loading = 'eager'); };
  if (!D.classList.contains('film')) return;
  const canvas = $('#buehne'), fest = $('.fest');
  ruhig.addEventListener('change', () => { if (ruhig.matches) still(); }); canvas.addEventListener('webglcontextlost', still);

  // Buchstaben drehen sich um wie die Fliesen. Das Kerning der Schrift bleibt als Abstand erhalten.
  const zerlege = z => {
    const t = z.textContent, k = z.firstChild, f = parseFloat(getComputedStyle(z).fontSize), r = document.createRange(), x = []; for (let i = 0; i < t.length; i++) { r.setStart(k, i); r.setEnd(k, i + 1); const q = r.getBoundingClientRect(); x.push([q.left, q.right]); }
    z.textContent = ''; return [...t].map((c, i) => { const e = document.createElement('span'); e.className = 'b'; e.textContent = c === ' ' ? '\u00a0' : c; z.append(e); return { e, soll: (x[i][0] - x[0][0]) / f, f }; });
  };
  // Auftritt von/bis, Abgang von/bis; MITTE ist die ruhige Stelle für Sprünge
  const ZEIT = [[-2, -1, .03, .065], [.145, .18, .245, .27], [.35, .385, .428, .45], [.575, .605, .645, .663], [.715, .742, .768, .785], [.815, .842, .876, .892], [.94, .975, 3, 4]], MITTE = [0, .215, .405, .626, .756, .86, 1];
  let momente = [];
  const richteSchrift = () => { momente = $$('.moment').map((el, i) => { const b = []; el.querySelectorAll('.zeile').forEach((z, k) => { const l = zerlege(z); l.forEach(q => { const ist = (q.e.getBoundingClientRect().left - l[0].e.getBoundingClientRect().left) / q.f; q.e.style.marginLeft = (q.soll - ist).toFixed(4) + 'em'; }); l.forEach((q, j) => b.push([q.e, k * .55 + j / 12])); }); const lang = Math.max(...b.map(q => q[1])); b.forEach(q => q[1] /= lang || 1); return { el, z: ZEIT[i], b, text: el.querySelector('.satz'), alt: '' }; }); };
  const schrift = (t, licht) => momente.forEach((m, i) => {
    const [a, e, c, d] = m.z, ein = i ? klemm((t - a) / (e - a)) : licht, weg = klemm((t - c) / (d - c)), k = ein.toFixed(4) + weg.toFixed(4); if (k === m.alt) return; m.alt = k;
    m.el.classList.toggle('an', ein > 0 && weg < 1);
    for (const [q, v] of m.b) { const x = weich(ein * 1.7 - v * .7), y = weich(weg * 1.7 - v * .7), w = (1 - x) * -100 + y * 100; q.style.transform = w ? `perspective(4em) rotateY(${w.toFixed(2)}deg)` : ''; q.style.opacity = Math.abs(w) > 88 ? 0 : 1; }
    const q = weich(ein * 2 - 1) * (1 - weich(weg * 2)); m.text.style.opacity = q; m.text.style.transform = q === 1 ? '' : `translateY(${(1 - q) * 18}px)`;
  });

  // Raumfarben: Stelle, außen, Mitte, Schrift, Kopfzeile
  const PETROL = [[4, 45, 49], [11, 92, 94]], CREME = [[233, 211, 170], [255, 243, 221]], NACHT = [[3, 34, 37], [9, 70, 72]], GLUT = [[11, 6, 5], [46, 17, 9]], TERRA = [[58, 19, 9], [134, 48, 19]], TEE = [[3, 42, 46], [11, 100, 102]], KOBALT = [[5, 18, 48], [19, 64, 132]];
  const F = [[.05, PETROL, 'hell', 'hell'], [.135, CREME, 'tief', 'tief'], [.25, CREME, 'tief', 'tief'], [.33, NACHT, 'tief', 'hell'], [.455, NACHT, 'tief', 'hell'], [.55, GLUT, 'hell', 'hell'], [.655, GLUT, 'hell', 'hell'], [.71, TERRA, 'hell', 'hell'], [.77, TERRA, 'hell', 'hell'], [.82, TEE, 'hell', 'hell'], [.885, TEE, 'hell', 'hell'], [.95, KOBALT, 'hell', 'hell']];
  const raum = t => { let i = 0; while (i < F.length - 2 && t > F[i + 1][0]) i++; const a = F[i], c = F[i + 1], x = weich((t - a[0]) / (c[0] - a[0])), mix = k => a[1][k].map((v, j) => v + (c[1][k][j] - v) * x), n = x > .5 ? c : a; return [mix(0), mix(1), n[2], n[3]]; }, rgb = a => `rgb(${a.map(v => v.toFixed(1))})`;
  let t = null, vorher = 0, uhr = 0, auf = 0, eile = 1, licht = 0, blick = [0, 0], ziel2 = [0, 0], zeiger = null, farbe = '';
  const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
  const setze = (t, dt) => {
    const [g, mi, sch, kopf] = raum(t), k = rgb(g) + sch + kopf; if (k !== farbe) { farbe = k; fest.style.setProperty('--grund', rgb(g)); fest.style.setProperty('--mitte', rgb(mi)); fest.style.setProperty('--schrift', `var(--${sch})`); fest.style.setProperty('--kopf', `var(--${kopf})`); }
    b?.stelle(t, { zeit: uhr, blick, auf, zeiger, farbe: g.map((v, i) => (v * .45 + mi[i] * .55) / 255), dt }); schrift(t, licht);
  };
  const zeichne = jetzt => {
    const dt = Math.min(250, jetzt - (vorher || jetzt)); vorher = jetzt; uhr += dt / 1000;
    const z = ziel(); if (t === null) { t = z; if (z > .02) { auf = licht = 1; D.classList.remove('auftakt'); } } t += (z - t) * (1 - Math.exp(-dt / 110)); if (Math.abs(z - t) < .00003) t = z;
    if (auf < 1) { if (t > .004) eile = 6; auf = Math.min(1, auf + dt / 3000 * eile); if (auf > .52) D.classList.remove('auftakt'); licht = klemm((auf - .55) / .4); }
    for (const k of [0, 1]) blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt / 240));
    setze(t, dt); return true;
  };
  const gehe = i => scrollTo({ top: strecke.offsetTop + MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' });
  $$('.moment').forEach((e, i) => e.querySelectorAll('a,button').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !e.classList.contains('an')) gehe(i); })));
  addEventListener('keydown', () => eile = 6); addEventListener('pointerdown', () => eile = 6); addEventListener('wheel', () => eile = 6, { passive: true });

  const klein = matchMedia('(pointer: coarse)').matches, lade = src => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = 'assets/' + src; s.onload = ja; s.onerror = nein; s.async = false; document.head.append(s); });
  (async () => {
    try {
      await Promise.all([document.fonts.load('400 100px CormG'), ...['three.klassisch.js', 'buehne.js', 'modell.js', klein ? 'tisch-klein.js' : 'tisch.js', 'szene.js'].map(lade)]);
      richteSchrift(); b = await Szene(canvas, { klein });
    } catch (e) { console.warn('3D', e); }
    if (!b) return still();
    if (kueche) b.waehle(kueche); b.zeichne = zeichne; b.wecke();
    addEventListener('scroll', b.wecke, { passive: true });
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || scrollY > strecke.offsetHeight) return; zeiger = ziel2 = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true }); D.addEventListener('pointerleave', () => zeiger = null);
    // Nur für Standbilder und Prüfungen: feste Stelle ohne Eröffnung
    window.seite = { b, momente: MITTE, stand: x => { D.classList.remove('auftakt'); auf = licht = 1; t = x; uhr = 3; blick = [0, 0]; setze(x, 0); b.r.render(b.szene, b.kamera); } };
  })();
})();
