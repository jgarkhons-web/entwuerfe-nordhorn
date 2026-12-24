(() => {
  const $ = s => document.querySelector(s), alle = s => [...document.querySelectorAll(s)];
  const ck = $('#cookie'); try { ck.hidden = localStorage.getItem('dolcevita-hinweis') === '1'; } catch { ck.hidden = false; }
  ck.querySelector('button').onclick = () => { ck.hidden = true; try { localStorage.setItem('dolcevita-hinweis', '1'); } catch {} };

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

  // Becher: acht fertige Bilder, es wird nur umgeblendet
  const knopfe = alle('.wahl button');
  knopfe.forEach(k => k.onclick = () => { k.setAttribute('aria-pressed', k.getAttribute('aria-pressed') !== 'true'); const an = knopfe.map(x => x.getAttribute('aria-pressed') === 'true'), n = an.map(Number).join(''), w = knopfe.filter((x, i) => an[i]).map(x => x.dataset.name), t = w.length ? `Eis mit ${new Intl.ListFormat('de').format(w)}.` : 'Nur Eis, sonst nichts.';
    alle('#bilder img').forEach(b => b.classList.toggle('an', b.dataset.b === n)); $('#info').textContent = t; $('#bilder').setAttribute('aria-label', `Eisbecher: ${t}`); });

  // Heutiger Wochentag in Nordhorn. Kein "jetzt geoeffnet", weil Winterpause und Feiertage nicht bestaetigt sind
  const heute = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Date().toLocaleDateString('en-US', { timeZone: 'Europe/Berlin', weekday: 'short' })); $(`[data-tag="${heute}"]`).className = 'heute';
})();
