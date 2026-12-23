// Scrollweg, Schrift im Fahrtwind, Zeiten, Haarprobe. Ohne WebGL oder bei reduzierter Bewegung bleiben Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), klein = matchMedia('(pointer:coarse)').matches || innerWidth < 700;

  // ---------- Hinweis, Kopfzeile
  const h = $('.hinweis'); let gesehen = false; try { gesehen = localStorage.hinweis === '1'; } catch { }
  if (!gesehen) h.hidden = false; h.querySelector('button').onclick = () => { h.hidden = true; try { localStorage.hinweis = '1'; } catch { } };
  const kopf = $('.kopf'), strecke = $('#strecke'), fest = $('.fest'), oben = () => kopf.classList.toggle('unten', strecke.getBoundingClientRect().bottom < 40); addEventListener('scroll', oben, { passive: true }); oben();

  // ---------- Zeiten in Emlichheimer Zeit, Feiertage in Niedersachsen
  const zeilen = $$('.zeiten tbody tr'), uhr = n => String(n).replace('.5', '.30');
  zeilen.forEach(z => { if (!z.dataset.von) return; const i = document.createElement('i'), a = +z.dataset.von, c = +z.dataset.bis; i.style.left = (a - 7) / 13 * 100 + '%'; i.style.width = (c - a) / 13 * 100 + '%'; z.querySelector('.balken').append(i); });
  const feiertag = (j, mo, t) => {
    if (['1-1', '5-1', '10-3', '10-31', '12-25', '12-26'].includes(mo + '-' + t)) return true;
    const a = j % 19, b = j / 100 | 0, c = j % 100, d = (19 * a + b - (b / 4 | 0) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * (c / 4 | 0) - d - c % 4) % 7, f = d + e - 7 * ((a + 11 * d + 22 * e) / 451 | 0) + 114, ostern = Date.UTC(j, (f / 31 | 0) - 1, f % 31 + 1);
    return [-2, 1, 39, 50].includes(Math.round((Date.UTC(j, mo - 1, t) - ostern) / 864e5));
  };
  const zeit = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const tag = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), st = +p.hour + p.minute / 60, z = zeilen.find(r => +r.dataset.tag === tag), j = $('#jetzt'), frei = feiertag(+p.year, +p.month, +p.day), v = +z.dataset.von, c = +z.dataset.bis, offen = !frei && st >= v && st < c;
    zeilen.forEach(r => { r.classList.toggle('heute', r === z); r.querySelector('.balken b')?.remove(); }); if (st > 7 && st < 20 && z.dataset.von) { const m = document.createElement('b'); m.style.left = (st - 7) / 13 * 100 + '%'; z.querySelector('.balken').append(m); }
    j.classList.toggle('offen', offen); j.textContent = frei ? 'Heute ist Feiertag. Bitte vorher anrufen.' : offen ? `Jetzt geöffnet bis ${uhr(c)} Uhr` : tag === 1 ? 'Heute auf Anfrage' : st < v ? `Heute ab ${uhr(v)} Uhr geöffnet` : 'Gerade geschlossen';
  };
  zeit(); setInterval(zeit, 30000);

  // ---------- Haarprobe: Satz fürs Telefon
  const LAENGE = [['raspelkurz', 'raspelkurze'], ['kinnlang', 'kinnlange'], ['schulterlang', 'schulterlange'], ['brustlang', 'brustlange'], ['taillenlang', 'taillenlange']], WELLE = ['glatt', 'leicht gewellt', 'wellig', 'lockig'], wahl = { l: 2, w: 1, f: '' };
  let faerbe = () => { };
  const satz = () => {
    const l = wahl.l = +$('#laenge').value, w = wahl.w = +$('#welle').value, ton = $('[name=ton]:checked'), tag = $('#tag'), z = zeilen.find(r => r.dataset.tag === tag.value), name = tag.selectedOptions[0].text; wahl.f = ton.dataset.f;
    $('#laengeWort').textContent = LAENGE[l][0]; $('#welleWort').textContent = WELLE[w]; $('#laenge').setAttribute('aria-valuetext', LAENGE[l][0]); $('#welle').setAttribute('aria-valuetext', WELLE[w]);
    $('#satz').textContent = `„Guten Tag, ich hätte gern ${LAENGE[l][1]} Haare, ${WELLE[w]}, in ${ton.value}. ` + (z.dataset.von ? `Haben Sie am ${name} zwischen ${uhr(z.dataset.von)} und ${uhr(z.dataset.bis)} Uhr etwas frei?“` : 'Geht am Montag etwas auf Anfrage?“'); faerbe();
  };
  $('.probe-regler').addEventListener('input', satz); satz();

  if (!D.classList.contains('film')) return;
  const still = () => { D.classList.remove('film'); const s = document.createElement('style'); s.textContent = '.gross .b{transform:none!important;opacity:1!important}.moment p{opacity:1!important;transform:none!important}'; document.head.append(s); };
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { if (e.matches) still(); });
  const da = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('da'); da.unobserve(e.target); } }), { rootMargin: '0px 0px -15%' }); $$('.boen li').forEach(e => da.observe(e));

  // ---------- Schrift: jeder Buchstabe kommt mit dem Wind von links und wird nach rechts fortgeweht
  const ZEIT = [[-2, -1, .026, .07], [.098, .13, .168, .2], [.25, .282, .325, .35], [.424, .446, .472, .49], [.555, .588, .642, .664], [.71, .735, .785, .808], [.848, .874, .9, .924], [.968, .99, 3, 4]], MITTE = [0, .148, .303, .459, .615, .76, .887, 1];
  const momente = $$('.moment').map((el, i) => {
    const g = el.querySelector('.gross'), text = g.textContent; g.setAttribute('aria-label', text); if (g.tagName === 'SPAN') g.setAttribute('role', 'text'); g.textContent = '';
    text.split(' ').forEach((wort, k) => { if (k) g.append(' '); const o = document.createElement('span'); o.className = 'wort'; o.setAttribute('aria-hidden', 'true'); for (const z of wort) { const s = document.createElement('span'); s.className = 'b'; s.textContent = z; o.append(s); } g.append(o); });
    return { el, z: ZEIT[i], b: [...g.querySelectorAll('.b')], p: el.querySelector('p'), alt: '' };
  });
  const zuf = i => { const x = Math.sin(i * 91.7) * 9301; return x - Math.floor(x); };
  const schrift = (t, licht) => momente.forEach((m, i) => {
    const [a, e, c, d] = m.z, ein = i ? klemm((t - a) / (e - a)) : licht, weg = klemm((t - c) / (d - c)), s = ein.toFixed(3) + weg.toFixed(3); if (s === m.alt) return; m.alt = s; m.el.classList.toggle('an', ein > 0 && weg < 1); if (!(ein > 0 && weg < 1)) return;
    const n = m.b.length; m.b.forEach((o, k) => { const v = (n - 1 - k) / n, x = 1 - Math.pow(1 - klemm(ein * 1.7 - v * .7), 3), y = Math.pow(klemm(weg * 1.7 - v * .7), 2), r = zuf(k + i * 20) - .5; o.style.transform = x === 1 && !y ? '' : `translate(${(x - 1) * (38 + r * 20) + y * 95}vw,${(1 - x) * r * 14 + y * r * 50}vh) rotate(${(1 - x) * r * 50 + y * r * 140}deg) skewX(${(x - 1) * 34 - y * 30}deg)`; o.style.opacity = klemm(x * 1.5) * (1 - klemm(y * 1.4 - .3)); });
    const q = klemm(ein * 2 - 1) * (1 - klemm(weg * 2.4)); m.p.style.opacity = q; m.p.style.transform = q === 1 ? '' : `translateX(${(q - 1) * 34 * (weg ? -1 : 1)}px)`;
  });

  const lade = src => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = 'assets/' + src; s.onload = ja; s.onerror = nein; document.body.append(s); });
  (async () => {
    for (const s of ['three.klassisch.js', 'buehne.js', 'modell.js', 'wind.js', 'szene.js', klein ? 'modell-klein.js' : 'modell-gross.js']) await lade(s);
    const canvas = $('#buehne'), b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return still(); canvas.addEventListener('webglcontextlost', still);
    const S = await Szene(b, klein);
    let t = null, vorher = 0, uhr = 0, winkel = 0, an = 0, boe = 0, kalt = 0, stufe = '1', halten = false, tempo = 0, blick = [0, 0], ziel2 = [0, 0], alt = '';
    const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); }, schalter = $('.schalter');
    const male = (t, lage) => { const f = S.stelle(t, uhr, lage), s = f.rand + f.mitte; if (s !== alt) { alt = s; fest.style.setProperty('--grund', f.rand); fest.style.setProperty('--mitte', f.mitte); D.style.setProperty('--schrift', f.dunkel > .5 ? '#fff' : '#0b2038'); } schalter.classList.toggle('weg', t > .03); };
    b.zeichne = jetzt => {
      const dt = Math.min(60, jetzt - (vorher || jetzt)) / 1000; vorher = jetzt; const z = ziel(); if (t === null) { t = z; if (z > .01) an = 1; }
      const v = z - t; t += v * (1 - Math.exp(-dt * 9)); if (Math.abs(z - t) < .00002) t = z; if (z > .004) an = Math.max(an, .7); an = Math.min(1, an + dt / 2.7 * (z > .004 ? 3 : 1));
      const soll = halten ? 1 : stufe === '2' ? .6 : 0; boe += (soll - boe) * (1 - Math.exp(-dt * (soll > boe ? 7 : 2.6))); kalt += ((stufe === 'kalt' ? 1 : 0) - kalt) * (1 - Math.exp(-dt * 3)); tempo += (Math.max(-1, Math.min(1, v * 26)) - tempo) * (1 - Math.exp(-dt * 8));
      const lauf = 1 + boe * .7 + Math.abs(tempo) * .5; uhr += dt * lauf; winkel += dt * (5 + 16 * klemm(an * 2)) * (1 + boe); for (const k of [0, 1]) blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt * 4));
      fest.style.setProperty('--fahrt', (-Math.abs(tempo) * 9 - boe * 3).toFixed(2) + 'deg'); male(t, { an, boe, kalt: kalt * (1 - klemm((t - .2) / .06)), blick, winkel }); schrift(t, klemm((an - .6) / .4)); return true;
    };
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') ziel2 = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    canvas.addEventListener('pointerdown', () => { halten = true; an = 1; }); for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => { halten = false; }); addEventListener('keydown', () => { an = Math.max(an, .7); });
    schalter.addEventListener('click', e => { const k = e.target.closest('button'); if (!k) return; stufe = k.dataset.stufe; schalter.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === k)); });
    window.seite = { b, S, momente: MITTE, stand: x => { t = x; an = 1; uhr = 6.2; boe = 0; schrift(x, 1); male(x, { winkel: 1.1 }); b.r.render(b.szene, b.kamera); } };
    b.wecke();

    // ---------- Zweite, kleine Bühne: die einstellbare Strähne (erst wenn sie in die Nähe kommt)
    const pc = $('#probe'); new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
      const p = Buehne(pc, { maxDpr: klein ? 1.5 : 1.75, schatten: false, sicht: 26 }); if (!p) return; const T = THREE, haar = Haar({ anzahl: klein ? 1500 : 3000, stuecke: klein ? 50 : 72, dick: klein ? .0085 : .0068, saat: 5 }), u = haar.u; p.szene.add(haar); p.r.toneMapping = T.ACESFilmicToneMapping;
      const Z = { l: 2.6, r: 0, z: 5, a: new T.Color(), b: new T.Color(), c: new T.Color() }, LG = [.75, 1.55, 2.5, 3.5, 4.6]; let v = 0, zt = 0, pust = 0, drauf = false;
      faerbe = () => { const [a, c, d] = wahl.f.split(','); Z.a.set('#' + a); Z.b.set('#' + c); Z.c.set('#' + d); }; faerbe(); u.uA.value.copy(Z.a); u.uB.value.copy(Z.b); u.uC.value.copy(Z.c); u.uBreit.value = .5; u.uDicke.value = .2; u.uL1.value.set(.3, .8, .6).normalize();
      pc.addEventListener('pointerenter', () => { drauf = true; }); pc.addEventListener('pointerleave', () => { drauf = false; }); pc.addEventListener('pointerdown', () => { drauf = true; pust = 1; });
      p.beiGroesse = (w, h) => { u.uPunkt.value = .5 * Math.tan(13 * Math.PI / 180) * 2.2 / (h * p.r.getPixelRatio()); };
      p.zeichne = j => { const dt = Math.min(60, j - (v || j)) / 1000; v = j; const k = 1 - Math.exp(-dt * 4); Z.l += (LG[wahl.l] - Z.l) * k; Z.r += ([0, .045, .1, .15][wahl.w] - Z.r) * k; Z.z += ([2, 3, 4.4, 8.5][wahl.w] - Z.z) * k; pust += ((drauf ? 1 : 0) - pust) * (1 - Math.exp(-dt * 2.5)); zt += dt * (.7 + pust * .7);
        u.uZeit.value = zt; u.uLang.value = Z.l * 1.12; u.uLocke.value = Z.r; u.uLockenzahl.value = Z.z; u.uWind.value = .3 + pust * .62; u.uBoe.value = .38 + pust * .5; u.uAuf.value = .5 + pust * .4; u.uA.value.lerp(Z.a, k); u.uB.value.lerp(Z.b, k); u.uC.value.lerp(Z.c, k);
        const br = pc.clientWidth, ho = pc.clientHeight, ab = Math.max(9.6, 9.6 * ho / br * .92); haar.position.set(-1.5, 1.75, 0); stelleKamera(p.kamera, [0, 0, 0, ab, -8, 4, 0, 0, 0], br, ho); return true; }; p.wecke();
    }, { rootMargin: '30%' }).observe(pc);
  })().catch(e => { console.error(e); still(); });
})();
