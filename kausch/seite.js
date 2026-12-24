(() => {
  const $ = s => document.querySelector(s), alle = s => [...document.querySelectorAll(s)];
  const ck = $('#cookie'); try { ck.hidden = localStorage.getItem('kausch-hinweis') === '1'; } catch { ck.hidden = false; }
  ck.querySelector('button').onclick = () => { ck.hidden = true; try { localStorage.setItem('kausch-hinweis', '1'); } catch {} };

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

  // Teile der Anlage: fertige Bilder, es wird nur umgeblendet
  const knopfe = alle('.wahl button');
  knopfe.forEach(k => k.onclick = () => { knopfe.forEach(x => x.setAttribute('aria-pressed', x === k)); alle('#bilder img').forEach(b => b.classList.toggle('an', b.dataset.b === k.dataset.b)); $('#info').textContent = k.dataset.info; $('#bilder').setAttribute('aria-label', `Aufgeschnittener Garten, zu sehen: ${k.textContent}`); });

  // Wasserrechner: 15 Liter pro Quadratmeter
  const f = $('#flaeche'), zahl = n => n.toLocaleString('de-DE'), rechne = () => { const q = +f.value; $('#qm').textContent = `${zahl(q)} m²`; $('#liter').textContent = `${zahl(q * 15)} Liter`; $('#kannen').textContent = `${zahl(q * 1.5)} Gießkannen`; }; f.oninput = rechne; rechne();
})();
