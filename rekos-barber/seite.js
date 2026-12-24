(() => {
  const $ = s => document.querySelector(s), alle = s => [...document.querySelectorAll(s)];
  const ck = $('#cookie'); try { ck.hidden = localStorage.getItem('rekos-hinweis') === '1'; } catch { ck.hidden = false; }
  ck.querySelector('button').onclick = () => { ck.hidden = true; try { localStorage.setItem('rekos-hinweis', '1'); } catch {} };

  // Film ganz oben: laeuft einmal, bleibt auf dem fertigen Bild stehen und startet neu, wenn man wieder nach oben kommt
  const film = $('.film');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const v = document.createElement('video'), hoch = matchMedia('(max-width:900px) and (orientation:portrait),(max-width:640px)'); v.muted = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.tabIndex = -1;
    const quelle = () => { film.classList.remove('an'); v.src = `assets/film/${hoch.matches ? 'hoch' : 'quer'}.mp4`; }; quelle(); film.append(v);
    film.classList.add('wart'); const steh = () => film.classList.remove('an', 'wart');   // Sparmodus oder langsames Netz: fertiges Bild statt Film
    v.addEventListener('playing', () => { if (Math.abs(v.videoWidth / v.videoHeight - (hoch.matches ? 1 / 2.1 : 16 / 9)) > .05) { steh(); return v.pause(); }   // falsch gelesener Film: lieber das Bild
      film.classList.remove('wart'); film.classList.add('an'); }); v.addEventListener('error', steh); setTimeout(() => film.classList.contains('an') || (steh(), v.pause()), 5000);
    const los = () => v.play().catch(e => e.name === 'AbortError' || steh());
    hoch.addEventListener('change', () => { quelle(); los(); });
    let weg = true; new IntersectionObserver(e => { const r = e[0].intersectionRatio; if (r === 0) weg = true; else if (r > .5 && weg) { weg = false; v.currentTime = 0; los(); } }, { threshold: [0, .55] }).observe(film);
  }

  // Haarlaenge: fertige Bilder, es wird nur umgeblendet
  const knopfe = alle('.wahl button');
  knopfe.forEach(k => k.onclick = () => { const mm = k.dataset.mm; knopfe.forEach(x => x.setAttribute('aria-pressed', x === k)); alle('#probe img').forEach(b => b.classList.toggle('an', b.dataset.mm === mm));
    $('#zahl').textContent = mm; $('#info').textContent = k.dataset.info; $('#wachs').textContent = k.dataset.wachs; $('#probe').setAttribute('aria-label', `Haarmuster mit ${mm} Millimeter${mm === '1' ? '' : 'n'} neben einem Lineal`); });

  // Heute geoeffnet? Uhrzeit in Nordhorn, Feiertage in Niedersachsen
  const tag = (d, n) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n)), md = d => `${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
  const ostern = j => { const a = j % 19, b = j >> 2, c = j / 100 | 0, h = (c - (c >> 2) - ((8 * c + 13) / 25 | 0) + 19 * a + 15) % 30, i = h - (h / 28 | 0) * (1 - (29 / (h + 1) | 0) * ((21 - a) / 11 | 0)), l = i - (j + b + i + 2 - c + (c >> 2)) % 7, m = 3 + ((l + 40) / 44 | 0); return new Date(Date.UTC(j, m - 1, l + 28 - 31 * (m / 4 | 0))); };
  const frei = d => ['1-1', '5-1', '10-3', '10-31', '12-25', '12-26'].includes(md(d)) || [-2, 1, 39, 50].some(n => +tag(ostern(d.getUTCFullYear()), n) === +d);
  const zu = d => frei(d) || !d.getUTCDay() ? 0 : d.getUTCDay() === 6 ? 15 : 18, NAME = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const status = jetzt => { const t = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).formatToParts(jetzt).map(p => [p.type, +p.value]));
    const h = new Date(Date.UTC(t.year, t.month - 1, t.day)); if (['12-24', '12-31'].includes(md(h))) return [h, 'Heute können andere Zeiten gelten'];
    if (t.hour < zu(h)) return [h, t.hour < 9 ? 'Heute ab 9 Uhr geöffnet' : `Heute bis ${zu(h)} Uhr geöffnet`];
    let n = 1; while (!zu(tag(h, n)) || ['12-24', '12-31'].includes(md(tag(h, n)))) n++; return [h, `${n === 1 ? 'Morgen' : 'Am ' + NAME[tag(h, n).getUTCDay()]} ab 9 Uhr wieder geöffnet`]; };
  const [heute, wort] = status(new Date()); $('#status').textContent = wort; const z = $(`[data-tag="${heute.getUTCDay() || 7}"]`); z.classList.add('heute'); z.setAttribute('aria-current', 'date');
})();
