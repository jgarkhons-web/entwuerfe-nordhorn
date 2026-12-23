// Verbindet Scrollweg, Automat, Farbwände und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
  $$('.licht').forEach(Schrift.setze);

  // Öffnungszeiten nach Uelsener Zeit
  const Z = [['11:30', '20:00'], null, ['11:30', '21:00'], ['11:30', '21:00'], ['11:30', '21:00'], ['11:30', '21:00'], ['11:30', '21:00']], TAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], FEST = [101, 501, 1003, 1031, 1224, 1225, 1226, 1231];
  const status = jetzt => {
    const f = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(jetzt).map(p => [p.type, p.value]));
    const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(f.weekday), m = f.hour * 60 + +f.minute, min = s => s.split(':')[0] * 60 + +s.split(':')[1], z = Z[d], uhr = s => s.replace(':00', '') + ' Uhr';
    if (FEST.includes(f.month * 100 + +f.day)) return [d, 'Heute bitte kurz anrufen, ob geöffnet ist'];
    if (z && m >= min(z[0]) && m < min(z[1])) return [d, 'Jetzt geöffnet bis ' + uhr(z[1])];
    if (z && m < min(z[0])) return [d, 'Heute ab ' + uhr(z[0]) + ' geöffnet'];
    let n = (d + 1) % 7; while (!Z[n]) n = (n + 1) % 7; return [d, 'Gerade geschlossen, wieder offen am ' + TAG[n] + ' ab ' + uhr(Z[n][0])];
  };
  window.zeitstatus = status; const [heute, text] = status(new Date()); $('[data-status]').textContent = text; $(`.woche [data-d="${heute}"]`).classList.add('heute');

  // Hinweis, Anrufleiste, Kopfzeile
  const h = $('.hinweis'), anruf = $('.anruf'), kopf = $('.kopf'), strecke = $('#strecke'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
  const leisten = () => { const y = scrollY, nach = y > strecke.offsetHeight - 80; kopf.classList.toggle('fest2', nach || !D.classList.contains('film') && y > 60); anruf.classList.toggle('zeig', y > innerHeight * .6); if (neu && y > innerHeight * .4) h.hidden = false; };
  h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} }; addEventListener('scroll', leisten, { passive: true }); leisten();

  // Klappen ziehen: Finger nach oben oder antippen, Tastatur wie ein normaler Knopf
  const liste = $('.zettel ul'), schreib = () => { const o = $$('.fach[aria-pressed=true]'); liste.replaceChildren(...o.map(f => Object.assign(document.createElement('li'), { textContent: f.dataset.frage }))); $('.leer').hidden = o.length > 0; $('.gruss').hidden = !o.length; $('.gruss').textContent = o.length > 1 ? 'Guten Tag, ich habe ein paar Fragen:' : 'Guten Tag, ich habe eine Frage:'; };
  $$('.fach').forEach(f => { let y0 = null, a0 = 0, a = 0, gezogen = false; const auf = v => { a = v; f.style.setProperty('--auf', v); }, fest = v => { auf(v ? 1 : 0); f.setAttribute('aria-pressed', !!v); schreib(); };
    f.addEventListener('pointerdown', e => { y0 = e.clientY; a0 = a; gezogen = false; f.setPointerCapture(e.pointerId); });
    f.addEventListener('pointermove', e => { if (y0 === null) return; const d = (y0 - e.clientY) / f.offsetHeight; if (Math.abs(d) > .05) { gezogen = true; f.classList.add('zieht'); } if (gezogen) auf(klemm(a0 + d * 1.25)); });
    const los = () => { if (y0 === null) return; y0 = null; f.classList.remove('zieht'); if (gezogen) fest(a > (a0 ? .65 : .3)); }; f.addEventListener('pointerup', los); f.addEventListener('pointercancel', los);
    f.addEventListener('click', e => { if (gezogen && e.detail) { gezogen = false; return; } fest(f.getAttribute('aria-pressed') !== 'true'); }); });

  if (!D.classList.contains('film')) return;
  const still = () => { D.classList.remove('film'); leisten(); }, leise = matchMedia('(prefers-reduced-motion: reduce)'), canvas = $('#buehne'), fest = $('.fest');
  leise.addEventListener('change', () => { if (leise.matches) still(); }); canvas.addEventListener('webglcontextlost', still);
  // Auftritt von/bis, Abgang von/bis, ruhige Stelle für Sprünge und Standbilder
  const ZEIT = [[-2, -1, .035, .07], [.115, .15, .19, .215], [.275, .31, .35, .38], [.45, .485, .535, .56], [.635, .67, .7, .73], [.805, .835, .855, .88], [.945, .98, 3, 4]], MITTE = [0, .175, .33, .5, .69, .85, 1];
  const F = { blau: '#1d4aa6', creme: '#f3e8d0', oranje: '#f0600c', himmel: '#9fcbec', nacht: '#07112b' };
  const WAND = [['blau', 0, 0], ['creme', .068, .115], ['oranje', .212, .27], ['creme', .402, .455], ['blau', .582, .635], ['himmel', .755, .81], ['nacht', .868, .925]], DUNKEL = { blau: 1, nacht: 1 };
  const momente = $$('.moment').map((el, i) => { const b = [...el.querySelectorAll('.licht .b')]; b.forEach((x, k) => x.style.setProperty('--k', (k / Math.max(1, b.length - 1)).toFixed(3))); return { el, z: ZEIT[i], alt: '' }; }), unten = $('.wand .unten'), oben = $('.wand .oben'), wink = $('.wink'); let wAlt = '';
  let A, t = null, vorher = 0, uhr = 0, start = 0, blick = [0, 0], ziel2 = [0, 0];
  const buehne = (t, start) => {
    momente.forEach((m, i) => { const [a, e, c, d] = m.z, p = i ? klemm((t - a) / (e - a)) : klemm((start - .42) / .5), w = klemm((t - c) / (d - c)), s = p.toFixed(3) + w.toFixed(3); if (s === m.alt) return; m.alt = s; m.el.classList.toggle('an', p > 0 && w < 1); m.el.style.setProperty('--p', p); m.el.style.setProperty('--a', w); m.el.style.setProperty('--s', weich(p * 2 - 1) * (1 - weich(w * 2))); });
    let i = 0; while (i < WAND.length - 1 && t > WAND[i + 1][1]) i++; const [f, a, e] = WAND[i], x = i ? weich((t - a) / (e - a)) : weich((start - .4) / .5), v = i ? WAND[i - 1][0] : 'nacht', s = i + x.toFixed(4); if (s === wAlt) return; wAlt = s;
    unten.style.setProperty('--f', F[f]); oben.style.setProperty('--f', F[v]); oben.style.visibility = x < 1 ? 'visible' : 'hidden'; if (i) { oben.style.transform = `rotateX(${x * 92}deg)`; oben.style.opacity = 1; oben.style.filter = `brightness(${1 - x * .35})`; } else { oben.style.transform = ''; oben.style.opacity = 1 - x; }
    kopf.style.setProperty('--kb', `color-mix(in srgb, ${F[x > .5 ? f : v]} 90%, transparent)`); kopf.style.setProperty('--kf', DUNKEL[x > .5 ? f : v] ? 'var(--creme)' : 'var(--nacht)');
  };
  const ziel = () => klemm(scrollY / Math.max(1, strecke.offsetHeight - innerHeight));
  const zeichne = jetzt => {
    const dt = Math.min(50, jetzt - (vorher || jetzt - 16)) / 1000; vorher = jetzt; uhr += dt; if (start < 1) start = Math.min(1, start + dt / 2.4);
    const z = ziel(); if (t === null) t = z; t += (z - t) * (1 - Math.exp(-dt * 9)); if (Math.abs(z - t) < .00003) t = z; if (t > .004) start = 1;
    for (const k of [0, 1]) { blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt * 5)); if (Math.abs(ziel2[k] - blick[k]) < .002) blick[k] = ziel2[k]; }
    wink.style.setProperty('--w', weich((start - .8) * 5) * (1 - weich(t / .03))); buehne(t, start); const wach = A.stelle(t, uhr, blick, canvas.clientWidth, canvas.clientHeight, dt, start);
    const weiter = wach || t !== z || start < 1 || blick[0] !== ziel2[0] || blick[1] !== ziel2[1]; if (!weiter) vorher = 0; return weiter;
  };
  const gehe = i => scrollTo({ top: MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' }), eile = () => { start = 1; A?.b.wecke(); };
  momente.forEach((m, i) => m.el.querySelectorAll('a').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !m.el.classList.contains('an')) gehe(i); })));
  addEventListener('keydown', eile); addEventListener('pointerdown', eile); addEventListener('wheel', eile, { passive: true });
  const lade = src => new Promise((ok, nein) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = nein; document.head.append(s); });
  (async () => {
    if (document.readyState !== 'complete') await new Promise(ok => addEventListener('load', ok, { once: true })); // erst die Seite, dann das 3D
    const klein = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
    for (const s of ['three.klassisch.js', klein ? 'modell-klein.js' : 'modell-gross.js', 'buehne.js', 'modell.js', 'muster.js', 'szene.js']) await lade('assets/' + s);
    A = await Automat(canvas, { klein }); if (!A) return still();
    const ort = e => [e.clientX / canvas.clientWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2];
    if (matchMedia('(hover: hover)').matches) fest.addEventListener('pointermove', e => { ziel2 = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; canvas.style.cursor = A.treffer(...ort(e)) >= 0 ? 'pointer' : ''; A.b.wecke(); });
    canvas.addEventListener('click', e => { const n = A.treffer(...ort(e)); if (n >= 0) A.oeffne(n, uhr); });
    A.b.zeichne = zeichne; addEventListener('scroll', A.b.wecke, { passive: true }); A.b.wecke();
    window.seite = { b: A.b, momente: MITTE, stand: x => { start = 1; buehne(x, 1); A.stelle(x, 2.4, [0, 0], canvas.clientWidth, canvas.clientHeight, 0, 1); A.b.r.render(A.b.szene, A.b.kamera); } };
  })().catch(e => { console.error(e); still(); });
})();
