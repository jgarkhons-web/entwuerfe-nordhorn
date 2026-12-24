(() => {
  const $ = s => document.querySelector(s), alle = s => [...document.querySelectorAll(s)];
  // Nach der Eröffnung steht nichts Veraltetes mehr da
  if (new Date() >= new Date('2026-12-24T12:30:00+01:00')) { const s = (a, t) => alle(`[data-${a}]`).forEach(e => e.innerHTML = t);
    s('start', 'Neu in Blanke seit dem 24. Dezember'); s('fragestart', 'Seit wann gibt es euch?'); s('antwortstart', 'Eröffnet haben wir am 24. Dezember 2026.'); s('uhr2', 'Eröffnet am'); s('uhrtext2', '24. Dezember 2026'); }
  const ck = $('#cookie'); try { ck.hidden = localStorage.getItem('acisi-hinweis') === '1'; } catch { ck.hidden = false; }
  ck.querySelector('button').onclick = () => { ck.hidden = true; try { localStorage.setItem('acisi-hinweis', '1'); } catch {} };

  // Film ganz oben: laeuft einmal, bleibt auf dem fertigen Bild stehen und startet neu, wenn man wieder nach oben kommt
  const kopf = $('.kopf'), film = $('.film'), fest = () => kopf.classList.toggle('fest', scrollY > 30); addEventListener('scroll', fest, { passive: true }); fest();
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

  // Bowl drehen: 30 fertige Bilder, dreht sich einmal von allein, danach nur, wenn jemand sie bewegt
  const N = 30, teller = $('#teller'), bild = teller.querySelector('img'), regler = $('#regler'), info = $('#info'), knopfe = alle('.wahl button');
  const TEXT = { Blaubeeren: 'Blaubeeren sind saftig und nur leicht sauer. Sie passen gut zum herben Açaí.', Erdbeeren: 'Erdbeeren bringen Frische und eine leichte Säure in die Bowl.', Banane: 'Banane macht die Bowl von allein süß und schön weich.', Knusper: 'Knusper aus gerösteten Haferflocken. So hast du zur kalten Creme etwas zum Kauen.', Açaí: 'Die lila Creme ist der wichtigste Teil. Sie ist gefroren, dick und fast wie Eis.', Kokos: 'Kokosspäne liegen in der Mitte. Sie schmecken mild und haben etwas Biss.' };
  let da = null, stand = 0, lauf = 0;
  const lade = () => da ||= Array.from({ length: N }, (_, i) => { const b = new Image(); b.src = `assets/dreh/${String(i).padStart(2, '0')}.webp`; return b; });
  const zeig = x => { stand = ((x % N) + N) % N; const i = Math.round(stand) % N; if (lade()[i].naturalWidth) bild.src = da[i].src; regler.value = i; };
  const dreh = z => { cancelAnimationFrame(lauf); const v = stand, w = ((z - v + N * 1.5) % N) - N / 2; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return zeig(z);
    let t0; const s = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 600); zeig(v + w * (1 - (1 - k) ** 3)); if (k < 1) lauf = requestAnimationFrame(s); }; lauf = requestAnimationFrame(s); };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { lade(); o.disconnect(); } }, { rootMargin: '600px' }).observe(teller);
  const leise = matchMedia('(prefers-reduced-motion: reduce)').matches; let beruehrt = false;
  ['pointerdown', 'input', 'click'].forEach(n => $('.dreh').addEventListener(n, () => beruehrt = true, true));
  if (!leise) {
    new IntersectionObserver(async (e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); await Promise.allSettled(lade().map(b => b.decode())); if (beruehrt) return;
      let t0; const s = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 1800); zeig(N * (1 - (1 - k) ** 3)); if (k < 1) lauf = requestAnimationFrame(s); }; lauf = requestAnimationFrame(s); }, { threshold: .6 }).observe(teller);
  }
  let x0 = null, s0 = 0;
  teller.addEventListener('pointerdown', e => { cancelAnimationFrame(lauf); x0 = e.clientX; s0 = stand; teller.setPointerCapture(e.pointerId); });
  teller.addEventListener('pointermove', e => { if (x0 !== null) zeig(s0 + (e.clientX - x0) / teller.clientWidth * N * .8); });
  ['pointerup', 'pointercancel'].forEach(n => teller.addEventListener(n, () => x0 = null));
  regler.addEventListener('input', () => { cancelAnimationFrame(lauf); zeig(+regler.value); });
  knopfe.forEach(k => k.onclick = () => { knopfe.forEach(q => q.setAttribute('aria-pressed', q === k)); info.textContent = TEXT[k.textContent]; dreh(+k.dataset.z); });
})();
