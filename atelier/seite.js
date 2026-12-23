// Verbindet Scrollweg, Szene und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
  const leise = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- Zeiten
  const n = new Date(), tag = n.getDay(), min = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate(), Z = [[600, 780, '10:00', '13:00'], [870, 1080, '14:30', '18:00']];
  $$(`.zeiten [data-d="${tag}"]`).forEach(e => e.classList.add('heute'));
  const plan = tag > 0 && tag < 6 ? Z : [], jetzt = plan.find(z => min >= z[0] && min < z[1]), gleich = plan.find(z => min < z[0]);
  const lage = [1224, 1225, 1226, 1231, 101].includes(md) ? 'Feiertage: bitte kurz anrufen' : jetzt ? `Jetzt geöffnet bis ${jetzt[3]} Uhr` : gleich ? `Heute ab ${gleich[2]} Uhr geöffnet` : 'Gerade geschlossen';
  $$('[data-status]').forEach(e => { e.textContent = lage; });

  // ---- Leisten und Hinweis
  const strecke = $('#strecke'), hinweis = $('.hinweis'), leiste = $('.leiste'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch { /* privates Fenster */ }
  new IntersectionObserver(e => { const weg = !e.at(-1).isIntersecting; $('.anruf').classList.toggle('zeig', weg); if (neu && weg) hinweis.hidden = false; }).observe(strecke);
  hinweis.querySelector('button').onclick = () => { hinweis.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch { /* privates Fenster */ } };
  const links = [...leiste.querySelectorAll('a')], io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) links.forEach(l => { const da = l.hash === '#' + r.target.id; l.toggleAttribute('aria-current', da); if (da) leiste.scrollTo({ left: l.offsetLeft - leiste.clientWidth / 2 + l.offsetWidth / 2, behavior: leise.matches ? 'auto' : 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' }); links.forEach(l => io.observe($(l.hash)));

  // ---- Garnfarbe: färbt Seite und 3D-Garn
  let b = null; const knoepfe = $$('.rollen button'), waehle = i => { const k = knoepfe[i]; knoepfe.forEach(x => x.setAttribute('aria-pressed', x === k)); D.style.setProperty('--g', k.dataset.c); $('.garntext').textContent = k.dataset.t; b?.waehle(i); };
  knoepfe.forEach((k, i) => { k.onclick = () => waehle(i); });

  // ---- Bühne
  const canvas = $('#buehne'), fest = $('.fest'), still = () => D.classList.remove('film', 'auftakt'); if (!D.classList.contains('film')) return;
  leise.addEventListener('change', () => { if (leise.matches) still(); }); canvas.addEventListener('webglcontextlost', still);
  const ZEIT = [[-2, -1, .032, .062], [.125, .152, .2, .222], [.283, .31, .362, .385], [.432, .457, .507, .53], [.572, .597, .648, .672], [.806, .835, .868, .888], [.94, .966, 3, 4]], MITTE = [0, .175, .335, .485, .622, .852, 1];
  // Am Handy steht der Text unter dem Modell: dort kürzere Pausen, damit die untere Hälfte nicht leer bleibt
  if (matchMedia('(max-width:760px)').matches) [[-2, -1, .04, .07], [.092, .12, .205, .235], [.256, .288, .37, .402], [.414, .444, .515, .542], [.554, .584, .662, .692], [.735, .768, .87, .898], [.912, .945, 3, 4]].forEach((z, i) => { ZEIT[i] = z; });
  const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], zeilen: [...el.querySelectorAll('.zeile>span')], text: el.querySelector('.satz'), alt: '' }));
  const RAUM = [[0, [233, 228, 215], [247, 244, 236]], [.245, [233, 228, 215], [247, 244, 236]], [.29, [27, 47, 204], [58, 84, 246]], [.395, [27, 47, 204], [58, 84, 246]], [.435, [190, 200, 240], [221, 227, 250]], [.53, [190, 200, 240], [221, 227, 250]], [.565, [233, 228, 215], [247, 244, 236]], [.69, [233, 228, 215], [247, 244, 236]], [.76, [17, 19, 33], [38, 42, 72]], [.885, [17, 19, 33], [38, 42, 72]], [.935, [228, 222, 208], [246, 242, 233]], [1, [228, 222, 208], [246, 242, 233]]];
  const raum = t => { let i = 0; while (i < RAUM.length - 2 && t > RAUM[i + 1][0]) i++; const a = RAUM[i], c = RAUM[i + 1], q = weich((t - a[0]) / (c[0] - a[0])); return [1, 2].map(k => a[k].map((v, j) => v + (c[k][j] - v) * q)); };
  let u = scrollY > 40 ? 1 : 0, eilig = false, t = null, vorher = 0, uhr = 0, blick = [0, 0], ziel2 = [0, 0], farbe = '', bahn = null, takt = [];
  // Eröffnung: jede Zeile der Schlagzeile erscheint dort, wo die Nadel gerade ist
  const erscheint = k => { if (u >= 1 || !bahn) return u >= 1 ? 1 : 0; const i = (b.kopfQ || 0) * 511, [a, e] = takt[k]; return klemm((i - a) / (e - a)); };
  const schrift = t => momente.forEach((m, i) => { const [a, e, c, d] = m.z, ein = i ? klemm((t - a) / (e - a)) : 1, weg = klemm((t - c) / (d - c)), p0 = i ? 0 : m.zeilen.map((_, k) => erscheint(k)), s = ein.toFixed(4) + weg.toFixed(4) + p0; if (s === m.alt) return; m.alt = s; m.el.classList.toggle('an', ein > 0 && weg < 1); const z = m.zeilen.length;
    m.zeilen.forEach((el, k) => { el.style.setProperty('--p', (i ? weich(ein * (1 + .3 * (z - 1)) - k * .3) : p0[k]).toFixed(4)); el.style.setProperty('--w', weich(weg * (1 + .25 * (z - 1)) - k * .25).toFixed(4)); });
    const q = (i ? weich(ein * 2 - 1) : weich(u * 3 - 2)) * (1 - weich(weg * 1.8)); m.text.style.opacity = q; m.text.style.transform = q === 1 ? '' : `translateY(${(1 - q) * 16}px)`; });
  const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
  const setze = (t, bl, zeit) => { const [g, hell] = raum(t), eben = b ? b.nah(t) : 0, m = hell.map((v, i) => v + (g[i] - v) * eben), s = [...g, m[0]].map(v => v.toFixed(1)).join(); if (s !== farbe) { farbe = s; fest.style.setProperty('--grund', `rgb(${g})`); fest.style.setProperty('--mitte', `rgb(${m})`); fest.classList.toggle('dunkel', g[0] < 110); }
    let lebt = false; if (b) { lebt = b.stelle(t, u, bl, zeit, g.map(v => v / 255)); fest.classList.toggle('vorn', t < .055); const nah = b.nah(t); fest.style.setProperty('--nah', nah.toFixed(3)); fest.classList.toggle('nahbild', nah > .01); }
    schrift(t); return lebt; };
  const zeichne = jetzt => { const dt = Math.min(64, jetzt - (vorher || jetzt)); vorher = jetzt; uhr += dt; const z = ziel(); if (t === null) t = z; t += (z - t) * (1 - Math.exp(-dt / 110)); if (Math.abs(z - t) < .00003) t = z; if (t > .004) eilig = true; if (u < 1) { u = Math.min(1, u + dt / (eilig ? 320 : 2700)); if (u === 1) D.classList.remove('auftakt'); }
    for (const k of [0, 1]) blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt / 240)); setze(t, blick, uhr); return true; };
  // Fadenweg durch die drei Zeilen, dann als Heftnaht unter der letzten Zeile bis zum Stickrahmen
  const lege = () => { const r = canvas.getBoundingClientRect(), R = momente[0].zeilen.map(z => { const q = z.getBoundingClientRect(); return { l: q.left - r.left, r: q.right - r.left, o: q.top - r.top, h: q.height, m: q.top - r.top + q.height * .56 }; }), px = [[-90, R[0].m + 40]], marke = [], f = R[0].h;
    R.forEach((q, k) => { const letzte = k === R.length - 1, y = letzte ? q.o + q.h * 1.06 : q.m, e = letzte ? Math.max(q.r, R[1].r) : q.r, a = px.length; for (let i = 0; i <= 5; i++) px.push([q.l - f * .12 + (e - q.l + f * .24) * i / 5, y + (letzte ? 0 : Math.sin(i * 2.1) * f * .05)]); marke.push([a, px.length - 1]); if (!letzte) px.push([Math.min(r.width - 14, e + f * .72), q.m + f * .3], [Math.min(r.width - 40, e + f * .3), q.o + q.h * 1.02], [Math.max(10, R[k + 1].l - f * .3), q.o + q.h * 1.12]); });
    const l = marke.at(-1); if (b.hoch()) px.push([r.width - f * .5, R.at(-1).m], [r.width - f * .52, R[0].o + 6]); /* am rechten Rand hinauf, nicht durch die Schrift */ const ort = b.heftung(px, l, Math.max(20, f * .22)), nah = p => { let g = 9e9, w = 0; ort.forEach((o, i) => { const d = Math.hypot(o[0] - p[0], o[1] - p[1]); if (d < g) { g = d; w = i; } }); return w; }; takt = marke.map(([a, e]) => [nah(px[a]), nah(px[e])]); bahn = ort; };
  const gehe = i => scrollTo({ top: strecke.offsetTop + MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' });
  momente.forEach((m, i) => m.el.querySelectorAll('a,button').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !m.el.classList.contains('an')) gehe(i); })));
  const eile = () => { eilig = true; }; addEventListener('keydown', eile); addEventListener('pointerdown', eile); addEventListener('wheel', eile, { passive: true }); addEventListener('touchmove', eile, { passive: true });
  if (u === 1) D.classList.remove('auftakt'); const not = setTimeout(() => { if (!b) { u = 1; D.classList.remove('auftakt'); setze(ziel(), blick, 0); } }, 3500); setze(ziel(), blick, 0);
  const klein = matchMedia('(pointer: coarse)').matches, skript = document.createElement('script'); skript.src = klein ? 'assets/naehzeug-klein.js' : 'assets/naehzeug.js'; skript.onerror = still;
  skript.onload = async () => { try { await document.fonts.ready; b = await Atelier(canvas, { klein, garne: knoepfe.map(k => k.dataset.c) }); } catch (e) { console.warn('3D', e); b = null; } if (!b) return still(); clearTimeout(not);
    farbe = ''; lege(); b.zeichne = zeichne; b.beiRahmen = () => { if (ziel() < .06) lege(); b.wecke(); }; b.wecke(); addEventListener('scroll', b.wecke, { passive: true });
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || scrollY > strecke.offsetHeight) return; ziel2 = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; fest.style.cursor = t > .93 && !e.target.closest('a,button') && b.triff(e.clientX, e.clientY - canvas.getBoundingClientRect().top) >= 0 ? 'pointer' : ''; }, { passive: true });
    fest.addEventListener('click', e => { if (t < .93 || e.target.closest('a,button')) return; const i = b.triff(e.clientX, e.clientY - canvas.getBoundingClientRect().top); if (i >= 0) waehle(i); });
    // Nur für Standbilder und Prüfungen: feste Stelle ohne Eröffnung
    window.seite = { b, momente: MITTE, stand: x => { u = 1; D.classList.remove('auftakt'); t = x; setze(x, [0, 0], 4000); b.r.render(b.szene, b.kamera); } }; };
  document.head.append(skript);
})();
