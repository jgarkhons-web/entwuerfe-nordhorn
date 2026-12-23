// Verbindet Scrollweg, Szene und Schrift. Ohne WebGL oder bei reduzierter Bewegung stehen Standbilder.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };

  // Zeiten: Minuten seit Mitternacht in Schüttorf
  const PLAN = { 1: [[540, 750], [840, 1080]], 2: [[540, 750], [840, 1080]], 3: [], 4: [[540, 750], [840, 1080]], 5: [[540, 750], [840, 1080]], 6: [[540, 780]], 0: [[600, 720]] }, NAME = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const uhr = m => (m / 60 | 0) + (m % 60 ? ':' + String(m % 60).padStart(2, '0') : '') + ' Uhr';
  // gesetzliche Feiertage in Niedersachsen (Ostern nach Gauß/Butcher)
  const feiertag = (j, m, t) => { const a = j % 19, b = j / 100 | 0, c = j % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, n = (a + 11 * h + 22 * l) / 451 | 0, k = h + l - 7 * n + 114, o = Date.UTC(j, (k / 31 | 0) - 1, k % 31 + 1), d = (Date.UTC(j, m - 1, t) - o) / 864e5; return ['1.1', '1.5', '3.10', '31.10', '25.12', '26.12'].includes(t + '.' + m) || [-2, 0, 1, 39, 49, 50].includes(d); };
  const jetzt = (nun = new Date()) => {
    const o = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(nun).map(p => [p.type, p.value])), tag = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), min = +o.hour * 60 + +o.minute;
    if (feiertag(+o.year, +o.month, +o.day)) return { tag, text: 'Heute ist Feiertag. Bitte rufen Sie vorher an.', k: '' };
    const da = PLAN[tag].find(z => min >= z[0] && min < z[1]); if (da) return { tag, text: `Jetzt geöffnet, bis ${uhr(da[1])}.`, k: 'offen' };
    const nach = PLAN[tag].find(z => min < z[0]); if (nach) return { tag, text: `Gerade zu. Heute wieder ab ${uhr(nach[0])}.`, k: 'zu' };
    for (let i = 1; i < 8; i++) { const w = (tag + i) % 7; if (PLAN[w].length) return { tag, text: `${tag === 3 ? 'Heute ist Ruhetag.' : 'Gerade zu.'} Wieder da: ${NAME[w]} ab ${uhr(PLAN[w][0][0])}.`, k: 'zu' }; }
  };
  const zeig = () => { const j = jetzt(), e = $('#jetzt'); e.textContent = j.text; e.className = 'jetzt ' + j.k; document.querySelectorAll('#tage li').forEach(l => l.classList.toggle('heute', +l.dataset.tag === j.tag)); }; zeig(); setInterval(zeig, 30000);
  console.assert(feiertag(2027, 3, 26) && feiertag(2027, 3, 29) && !feiertag(2027, 3, 30) && jetzt(new Date('2027-01-10T10:30:00Z')).k === 'offen' && jetzt(new Date('2027-01-13T10:30:00Z')).text.startsWith('Heute ist Ruhetag'), 'Zeiten');

  // Hinweis: einzige Speicherung ist, dass er geschlossen wurde
  const h = $('#hinweis'); let gesehen; try { gesehen = localStorage.hinweis; } catch {} h.hidden = !!gesehen; h.querySelector('button').onclick = () => { h.hidden = true; try { localStorage.hinweis = 1; } catch {} };

  // Standbilder für den ruhigen Aufbau
  document.querySelectorAll('.moment').forEach((m, i) => { const n = m.dataset.bild, p = document.createElement('picture'); p.innerHTML = `<source media="(orientation:portrait)" data-s="assets/still/${n}-hoch.webp"><img alt="" loading="${i ? 'lazy' : 'eager'}" data-s="assets/still/${n}-quer.webp">`; m.append(p); });
  const still = () => { D.classList.remove('film'); document.querySelectorAll('[data-s]').forEach(e => { e[e.tagName === 'IMG' ? 'src' : 'srcset'] = e.dataset.s; e.removeAttribute('data-s'); }); $('.kopf').classList.remove('weg'); };
  if (!D.classList.contains('film')) return still();
  const leise = matchMedia('(prefers-reduced-motion:reduce)'); leise.addEventListener('change', () => leise.matches && still());

  const canvas = $('#buehne'), strecke = $('#strecke'), fest = $('.fest'), kopf = $('.kopf'), anruf = $('#anruf'), klein = matchMedia('(pointer:coarse)').matches;
  let b; try { b = window.Himmel(canvas, { klein }); } catch (e) { console.warn('3D', e); } if (!b) return still();
  canvas.addEventListener('webglcontextlost', still);

  // Auftritt von/bis, Abgang von/bis je Moment
  const ZEIT = [[-2, -1, .035, .075], [.115, .145, .18, .205], [.262, .292, .33, .355], [.425, .455, .49, .515], [.585, .612, .65, .672], [.755, .782, .822, .848], [.945, .975, 3, 4]];
  const momente = [...document.querySelectorAll('.moment')].map((el, i) => ({ el, z: ZEIT[i], zeilen: [...el.querySelectorAll('.z')], text: el.querySelector('.satz'), alt: '' })), m1 = momente[0].el;
  const schrift = t => momente.forEach(m => { const [a, e, c, d] = m.z, ein = klemm((t - a) / (e - a)), weg = klemm((t - c) / (d - c)), s = ein.toFixed(4) + weg.toFixed(4); if (s === m.alt) return; m.alt = s; m.el.classList.toggle('an', ein > 0 && weg < 1);
    const n = m.zeilen.length; m.zeilen.forEach((z, k) => { const x = klemm(ein * (1 + .22 * (n - 1)) - (n - 1 - k) * .22), w = klemm(weg * (1 + .22 * (n - 1)) - k * .22), p = 1 - (1 - x) ** 3 - w ** 2.4; z.style.setProperty('--p', p.toFixed(4)); z.style.setProperty('--s', ((k % 2 ? 1 : -1) * 2.6 * Math.sin(p * Math.PI)).toFixed(3)); });
    if (m.text) m.text.style.opacity = weich(ein * 3 - 2) * (1 - weich(weg * 2.5)); });

  // Auftakt: Die Wiese steht, dann dreht sich die Welt
  const DAUER = 2600; let start = 0, fertig = scrollY > innerHeight * .3 || /ruhe/.test(location.search), eile = 0, roll = fertig ? 0 : Math.PI, rollAlt = null;
  const abkuerzen = () => { if (!eile) eile = performance.now(); };
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, abkuerzen, { passive: true }));
  const rolle = z => { if (fertig) return 0; start ||= z; let x = klemm((z - start - 700) / DAUER); if (eile) x = Math.max(x, klemm(x + (z - eile) / 350)); if (x >= 1) { fertig = true; b.schubs(1.1, .2); return 0; } return Math.PI * (1 - x * x * x * (x * (6 * x - 15) + 10)); };

  let t = null, vorher = 0, zeit = 0, blick = [0, 0], ziel = [0, 0], dunkel = null; const soll = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
  const setze = (t, dt) => { b.stelle(t, zeit, dt, blick, roll); schrift(t); if (roll !== rollAlt) { rollAlt = roll; m1.style.transform = roll ? `rotate(${-roll}rad)` : ''; } const c = b.farbe, dk = c.r * .3 + c.g * .59 + c.b * .11 < .2; if (dk !== dunkel) { dunkel = dk; fest.classList.toggle('dunkel', dk); } };
  b.zeichne = z => { const dt = Math.min(64, z - (vorher || z)); vorher = z; zeit += dt / 1000; const s = soll(); if (t === null) t = s; const alt = t; t += (s - t) * (1 - Math.exp(-dt / 110)); if (Math.abs(s - t) < .00003) t = s; b.schubs(0, (t - alt) * -9);
    for (const k of [0, 1]) blick[k] += (ziel[k] - blick[k]) * (1 - Math.exp(-dt / 240)); roll = t > .01 ? (fertig = true, 0) : rolle(z); setze(t, dt / 1000); return true; };
  let mx = null; addEventListener('pointermove', e => { if (scrollY > strecke.offsetHeight) return; const x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1; if (e.pointerType === 'mouse') ziel = [x, y]; b.greif(x, y); if (mx !== null) b.schubs(Math.max(-.3, Math.min(.3, (x - mx) * .8)), 0); mx = x; }, { passive: true });
  addEventListener('pointerdown', e => { if (e.target.closest('.fest')) { mx = null; b.greif(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); b.schubs(.25, .1); } }, { passive: true }); addEventListener('pointerup', e => e.pointerType !== 'mouse' && b.greif(null)); D.addEventListener('pointerleave', () => b.greif(null));
  momente.forEach((m, i) => m.el.querySelectorAll('a').forEach(a => a.addEventListener('focus', () => { if (!m.el.classList.contains('an')) scrollTo({ top: strecke.offsetTop + (ZEIT[i][1] + .005) * (strecke.offsetHeight - innerHeight), behavior: 'instant' }); })));
  const leiste = () => { const unten = scrollY > strecke.offsetHeight - innerHeight * .4; kopf.classList.toggle('weg', unten); anruf.classList.toggle('zeig', scrollY > innerHeight * .8); }; addEventListener('scroll', leiste, { passive: true }); leiste();
  setze(soll(), 0); b.wecke();
  // Nur für Standbilder und Prüfungen: feste Stelle ohne Auftakt
  window.seite = { b, momente: [0, .16, .31, .47, .63, .8, 1], stand: x => { fertig = true; roll = 0; t = x; zeit = 1; setze(x, 0); b.r.render(b.szene, b.kamera); } };
})();
