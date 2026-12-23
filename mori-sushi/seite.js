// Verbindet Scrollweg, Rolle, Farbflächen und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben Standbilder.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };

  // ---- Öffnungszeiten (Ortszeit Nordhorn), Mittwoch und Donnerstag geschlossen
  const ZEITEN = { Mon: [990, 1230], Tue: [990, 1230], Fri: [990, 1230], Sat: [990, 1230], Sun: [960, 1230] };
  const lage = d => { const [w, z] = [{ weekday: 'short' }, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }].map(o => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', ...o }).format(d)), [h, m] = z.split(':').map(Number), j = h * 60 + m, o = ZEITEN[w], u = x => (x / 60 | 0) + (x % 60 ? ':' + x % 60 : ''); return { w, text: !o ? 'Heute geschlossen' : j < o[0] ? `Heute ab ${u(o[0])} Uhr geöffnet` : j < o[1] ? `Jetzt geöffnet bis ${u(o[1])} Uhr` : 'Für heute geschlossen' }; };
  for (const [z, soll] of [['2026-12-22T15:29:00Z', 'Heute ab 16:30 Uhr geöffnet'], ['2026-12-22T15:30:00Z', 'Jetzt geöffnet bis 20:30 Uhr'], ['2026-12-22T19:30:00Z', 'Für heute geschlossen'], ['2026-12-23T17:00:00Z', 'Heute geschlossen'], ['2026-07-05T14:00:00Z', 'Jetzt geöffnet bis 20:30 Uhr']]) console.assert(lage(new Date(z)).text === soll, z, lage(new Date(z)).text);
  const zeigeZeit = () => { const l = lage(new Date()), n = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(l.w); $$('[data-status]').forEach(e => e.textContent = l.text); $$('tr[data-tag]').forEach(r => r.classList.toggle('heute', +r.dataset.tag === n)); }; zeigeZeit(); setInterval(zeigeZeit, 60000);

  // ---- Gezeichnete Schnittbilder, Reis Korn für Korn
  let saat = 5; const zf = () => (saat = saat * 48271 % 2147483647) / 2147483647;
  const C = { lachs: '#ff7a45', thun: '#a81f2f', krabbe: '#f4552f', garnele: '#ffab7d', huhn: '#c98a47', avo: '#b9cf57', gurke: '#8fbf5a', ei: '#ffcf4a', nori: '#0e181c', reis: '#fffdf6' };
  const koerner = (n, lage) => Array.from({ length: n }, () => { const [x, y] = lage(), g = zf() * 180; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7.4" ry="3.5" transform="rotate(${g | 0} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${zf() > .5 ? '#fffdf6' : '#f1e9d8'}" stroke="#d9cdb5" stroke-width=".7"/>`; }).join('');
  const ring = (r1, r2, n) => koerner(n, () => { const a = zf() * 6.283, r = Math.sqrt(r1 * r1 + zf() * (r2 * r2 - r1 * r1)); return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]; });
  const fett = (d, f = '#ffc3a1') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="3.4" stroke-linecap="round"/>`;
  const kreis = (r, f) => `<circle cx="100" cy="100" r="${r}" fill="${f}"/>`, svg = (i, v = '0 0 200 200') => `<svg viewBox="${v}">${i}</svg>`;
  const innen = a => a.map((f, i) => { const n = a.length, w = i / n * 6.283 - 1; return n === 1 ? `<circle cx="100" cy="100" r="30" fill="${f}"/>` : `<circle cx="${100 + Math.cos(w) * 21}" cy="${100 + Math.sin(w) * 21}" r="${n > 3 ? 16 : 19}" fill="${f}"/>`; }).join('');
  const maki = (f, r = 90) => svg(kreis(r, C.nori) + kreis(r - 5, C.reis) + ring(34, r - 12, 70) + `<circle cx="100" cy="100" r="36" fill="#e9dfca"/>` + `<circle cx="100" cy="100" r="33" fill="${f}"/>` + (f === C.lachs ? fett('M74 92q26-14 52 0M72 106q28-14 56 0') : f === C.gurke ? '<circle cx="100" cy="100" r="29" fill="#dcebb4"/><g fill="#f6f8df"><ellipse cx="90" cy="96" rx="3" ry="7"/><ellipse cx="110" cy="96" rx="3" ry="7"/><ellipse cx="100" cy="111" rx="3" ry="7"/></g>' : f === C.thun ? fett('M76 100q24-12 48 0', '#c84a55') : ''));
  const lappen = (x, y, f, l) => `<g transform="translate(${x} ${y})"><path d="M0 30Q60-14 150 10Q176 18 168 44Q90 20 12 58Q-8 50 0 30Z" fill="${f}"/>${[28, 58, 88, 118, 146].map(a => fett(`M${a} ${a < 60 ? 14 : 8}q12 12 4 ${a > 100 ? 22 : 28}`, l)).join('')}</g>`;
  const BILD = {
    nigiri: () => svg(koerner(150, () => { const a = zf() * 6.283, r = Math.sqrt(zf()); return [110 + Math.cos(a) * r * 78, 112 + Math.sin(a) * r * 26]; }) + lappen(26, 56, C.lachs, '#ffc3a1'), '10 30 210 130'),
    hoso: () => maki(C.gurke, 82), ura: () => svg(ring(60, 88, 190) + kreis(62, C.nori) + kreis(57, '#f4ecdb') + innen([C.krabbe, C.avo, C.gurke]) + Array.from({ length: 46 }, () => { const a = zf() * 6.283, r = 66 + zf() * 26; return `<circle cx="${100 + Math.cos(a) * r}" cy="${100 + Math.sin(a) * r}" r="3.2" fill="#ff6a1f"/>`; }).join('')),
    futo: () => svg(kreis(96, C.nori) + kreis(91, C.reis) + ring(52, 86, 130) + kreis(47, '#e9dfca') + innen([C.lachs, C.avo, C.ei, C.gurke, C.thun])),
    temaki: () => svg(`<path d="M100 196L34 62Q96 24 168 56Z" fill="${C.nori}"/>` + koerner(80, () => [58 + zf() * 88, 44 + zf() * 22]) + `<path d="M62 50L46 8l22-4 18 42z" fill="${C.lachs}"/>${fett('M58 18l12-4M63 32l13-5')}<path d="M100 44l4-42 18 2-4 42z" fill="${C.gurke}"/><path d="M130 48l22-38 14 10-20 36z" fill="${C.avo}"/><path d="M34 62Q96 92 168 56L100 196Z" fill="#17262b"/>`),
    sashimi: () => svg([0, 1, 2, 3].map(i => lappen(6 + i * 9, 18 + i * 34, i % 2 ? C.thun : C.lachs, i % 2 ? '#c84a55' : '#ffc3a1')).join('')),
    drache: () => svg(koerner(170, () => [20 + zf() * 190, 92 + zf() * 34]) + [0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${36 + i * 32}" cy="82" rx="25" ry="33" transform="rotate(18 ${36 + i * 32} 82)" fill="${[C.avo, C.lachs][i % 2]}" stroke="${['#7da038', '#ffc3a1'][i % 2]}" stroke-width="3"/>`).join('') + '<path d="M12 66q26 26 50 0t50 0 50 0 50 4" fill="none" stroke="#4a1a08" stroke-width="7" stroke-linecap="round"/>', '0 30 230 120'),
    bowl: () => svg(kreis(97, C.nori) + kreis(88, C.reis) + ring(0, 82, 190) + `<path d="M100 100L100 18A82 82 0 0 1 176 72Z" fill="${C.lachs}"/>${fett('M112 40q26 4 44 22M110 60q22 2 34 14')}<path d="M100 100L176 72A82 82 0 0 1 158 158Z" fill="${C.avo}"/><path d="M100 100L158 158A82 82 0 0 1 74 178Z" fill="${C.gurke}"/><path d="M100 100L74 178A82 82 0 0 1 22 122Z" fill="${C.ei}"/>`),
    dazu: () => svg([[30, 40, -20], [70, 96, 12], [20, 140, -8]].map(([x, y, w]) => `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M0 16Q60-16 120 10Q134 16 122 24Q60 40 0 16Z" fill="#7fae3c"/><g fill="#a5cf5c"><ellipse cx="32" cy="14" rx="13" ry="10"/><ellipse cx="62" cy="11" rx="14" ry="11"/><ellipse cx="93" cy="14" rx="13" ry="9"/></g></g>`).join('')) };
  $$('[data-bild]').forEach(f => f.innerHTML = BILD[f.dataset.bild]());

  // ---- Box für den Anruf
  let groesse = 12, wahl = []; const kasten = $('#kasten'), zettel = $('#zettel'), knoepfe = $$('[data-sorte]'), name = k => knoepfe.find(e => e.dataset.sorte === k).dataset.name;
  knoepfe.forEach(e => e.style.setProperty('--f', C[e.dataset.sorte]));
  const box = (neuAb = 1e9) => {
    wahl = wahl.slice(0, groesse); kasten.style.setProperty('--sp', groesse > 16 ? 8 : 4); if (innerWidth < 800 && groesse > 16) kasten.style.setProperty('--sp', 6);
    kasten.innerHTML = Array.from({ length: groesse }, (_, i) => `<i${i >= neuAb && wahl[i] ? ` class="neu" style="--n:${i - neuAb}"` : ''}>${wahl[i] ? maki(C[wahl[i]], 94) : ''}</i>`).join('');
    const z = {}; wahl.forEach(k => z[k] = (z[k] || 0) + 1); const teile = Object.entries(z).map(([k, n]) => `${n} ${name(k)}`), frei = groesse - wahl.length;
    zettel.textContent = teile.length ? `Ich möchte ${groesse} Stück zum Abholen: ${teile.join(', ')}.${frei ? ` Es ist noch Platz für ${frei}.` : ''}` : 'Noch nichts ausgesucht.'; kasten.setAttribute('aria-label', teile.length ? `Box mit ${teile.join(', ')}` : 'Die Box ist leer'); knoepfe.forEach(e => e.disabled = !frei);
  };
  $('#bauer').addEventListener('submit', e => e.preventDefault()); $$('[name=g]').forEach(e => e.addEventListener('change', () => { groesse = +e.value; box(); })); knoepfe.forEach(e => e.addEventListener('click', () => { const a = wahl.length; wahl.push(...Array(4).fill(e.dataset.sorte)); box(a); })); $('#leeren').addEventListener('click', () => { wahl = []; box(); }); $('[name=g]:checked') && (groesse = +$('[name=g]:checked').value); box();

  // ---- Hinweis
  const hin = $('.hinweis'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {} hin.hidden = !neu; hin.querySelector('button').onclick = () => { hin.hidden = true; try { localStorage.setItem('hinweis', '1'); } catch {} };

  // ---- Bühne
  const still = () => D.classList.remove('film'); if (!D.classList.contains('film')) return;
  const canvas = $('#buehne'), strecke = $('#strecke'), klein = matchMedia('(pointer: coarse)').matches || innerWidth < 700, leise = matchMedia('(prefers-reduced-motion: reduce)');
  const FARBE = { lachs: '#ff7d52', nori: '#0e181c', reis: '#f3eee3', wasabi: '#b7cc62' }, WISCH = [[-1, -.9, 'lachs'], [.075, .11, 'nori'], [.322, .35, 'reis'], [.428, .456, 'wasabi'], [.515, .54, 'nori'], [.625, .645, 'reis'], [.708, .732, 'lachs'], [.856, .88, 'nori'], [.925, .948, 'reis']];
  const ZEIT = [[-2, -1, .03, .06], [.125, .15, .205, .235], [.345, .365, .405, .425], [.45, .47, .50, .518], [.64, .655, .69, .706], [.735, .755, .795, .815], [.875, .89, .912, .925], [.95, .975, 3, 4]], MITTE = [0, .18, .385, .485, .672, .775, .9, 1];
  const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], zeilen: [...el.querySelectorAll('.zeile')], satz: el.querySelector('.satz'), alt: '' })), a = $('#grund-a'), g2 = $('#grund-b'), marke = $('.marke'), kopf = $('.kopf'), nav = $('.kopf nav'), fest = $('.fest');
  const schrift = (t, licht) => momente.forEach((m, i) => {
    const [v, e, c, d] = m.z, ein = i ? klemm((t - v) / (e - v)) : licht, weg = klemm((t - c) / (d - c)), s = ein.toFixed(3) + weg.toFixed(3); if (s === m.alt) return; m.alt = s; m.el.classList.toggle('an', ein > 0 && weg < 1);
    m.zeilen.forEach((z, k) => { const x = (1 - weich(ein * 1.2 - k * .2)) ** 2 - weich(weg * 1.2 - k * .2) ** 1.5; z.style.setProperty('--p', (k % 2 ? -x : x).toFixed(4)); z.style.setProperty('--b', Math.abs(x).toFixed(4)); });
    const q = weich(ein * 2 - 1) * (1 - weich(weg * 2)); m.satz.style.opacity = q; m.satz.style.visibility = q < .02 ? 'hidden' : '';
  });
  let farbAlt = ''; const flaechen = (t, R) => {
    let i = WISCH.length - 1; while (t < WISCH[i][0]) i--; const [v, e, f] = WISCH[i], p = weich((t - v) / (e - v)), vor = (WISCH[i - 1] || WISCH[0])[2], s = i + p.toFixed(4); if (s === farbAlt) return; farbAlt = s;
    a.style.background = FARBE[vor]; g2.style.background = FARBE[f]; const x = 118 - p * 136; g2.style.clipPath = p >= 1 ? 'none' : `polygon(${x + 9}% 0,120% 0,120% 100%,${x - 9}% 100%)`;
    const ton = k => k === 'nori' ? 'var(--reis)' : 'var(--nori)'; marke.style.color = ton(p > .84 ? f : vor); nav.style.color = ton(p > .22 ? f : vor); R.faerbe(FARBE[p > .5 ? f : vor]);
  };
  document.fonts.load('800 40px Jakarta', 'MORI').catch(() => {}).then(() => {
    const R = window.Rolle?.(canvas, { klein }); if (!R) return still();
    const { b } = R; leise.addEventListener('change', () => leise.matches && still()); canvas.addEventListener('webglcontextlost', still);
    let t = null, vorher = 0, uhr = 0, auf = 0, tempo = 1, blick = [0, 0], ziel2 = [0, 0], zeiger = null, kraft = 0; const maus = new THREE.Vector4();
    const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
    const setze = (t, o) => { flaechen(t, R); schrift(t, klemm((o.auftakt - .45) / .5)); const voll = Math.max(weich((t - .24) / .015) * (1 - weich((t - .315) / .015)), weich((t - .558) / .01) * (1 - weich((t - .604) / .01))); kopf.style.opacity = 1 - voll; kopf.style.visibility = voll > .98 && !kopf.contains(document.activeElement) ? 'hidden' : ''; R.stelle(t, o); };
    b.zeichne = jetzt => {
      const dt = Math.min(64, jetzt - (vorher || jetzt)); vorher = jetzt; const z = ziel(); if (t === null) { t = z; if (z > .02) auf = 1; } t += (z - t) * (1 - Math.exp(-dt / 110)); if (Math.abs(z - t) < .00003) t = z;
      if (t > .003) tempo = 7; auf = klemm(auf + dt / 2400 * tempo); uhr += dt / 1000; for (const k of [0, 1]) blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt / 240));
      kraft += ((zeiger ? 1.15 : 0) - kraft) * (1 - Math.exp(-dt / 180)); if (zeiger) { const p = R.treffer(...zeiger); if (p) maus.set(p.x, p.y, p.z, 0); } maus.w = kraft;
      setze(t, { uhr, blick, auftakt: auf, maus }); return true;
    };
    const zeig = e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; ziel2 = e.pointerType === 'mouse' ? [x, y] : [0, 0]; zeiger = [x, y]; };
    fest.addEventListener('pointermove', zeig, { passive: true }); fest.addEventListener('pointerdown', zeig, { passive: true }); for (const n of ['pointerleave', 'pointercancel']) fest.addEventListener(n, () => { zeiger = null; ziel2 = [0, 0]; }); fest.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') zeiger = null; });
    ['pointerdown', 'keydown'].forEach(n => addEventListener(n, () => tempo = 7, { passive: true })); addEventListener('scroll', b.wecke, { passive: true }); b.wecke();
    window.seite = { b, momente: MITTE, stand(t) { setze(t, { uhr: 4.9, auftakt: 1 }); b.r.render(b.szene, b.kamera); } };
  });
})();
