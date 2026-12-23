'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, wurzel = document.documentElement;

// Öffnungszeiten, Hinweis, Leiste
(() => {
  const V = ['09:00', '12:00'], N = ['14:00', '18:00'], Z = [[], [N], [V, N], [V, N], [V, N], [V, N], []], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate(), min = t => { const [a, b] = t.split(':'); return a * 60 + +b; };
  $$('.zeiten [data-d="' + d + '"]').forEach(e => e.classList.add('heute'));
  const j = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), f = Z[d].find(z => m < min(z[0]));
  const s = [1224, 1225, 1226, 1231, 101].includes(md) ? 'Feiertage: bitte kurz anrufen' : j ? 'Jetzt geöffnet bis ' + j[1] + ' Uhr' : f ? 'Heute ab ' + f[0] + ' Uhr geöffnet' : 'Gerade geschlossen';
  $$('[data-status]').forEach(e => e.textContent = s);
  const h = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
  new IntersectionObserver(e => { const r = e[e.length - 1], vorbei = !r.isIntersecting && r.boundingClientRect.top < 0; an.classList.toggle('zeig', vorbei); if (neu && vorbei) h.hidden = false; }).observe($('#strecke'));
  h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} };
  const sek = $$('a', lb), io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; t ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2, behavior: ruhig ? 'auto' : 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' }); sek.forEach(l => io.observe($(l.hash)));
})();

// Wähler: läuft von selbst durch, bis jemand wählt
const STILL = [2, 3, 4, 5, 6, 7], wahl = { k: 4, seit: 0 }; // k = Darsteller (0 Tiegel bis 5 Puderpinsel)
(() => {
  const b = $$('.karten button'); let auto = !ruhig, da = false, i = 0;
  const w = e => { b.forEach(x => x.setAttribute('aria-pressed', x === e)); $('.tipp').textContent = e.dataset.t; wahl.k = +e.dataset.k; wahl.seit = performance.now(); $('.logenbild').src = `assets/still/${STILL[wahl.k]}-quer.webp`; };
  w(b[0]); b.forEach(e => e.onclick = () => { auto = false; w(e); });
  $('#wunsch').addEventListener('focusin', () => auto = false);
  new IntersectionObserver(e => da = e[e.length - 1].isIntersecting).observe($('.karten')); setInterval(() => { if (auto && da) w(b[i = (i + 1) % b.length]); }, 5200);
})();

const ohne = () => wurzel.classList.remove('film', 'auftakt');
const lade = src => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = 'assets/' + src; s.onload = ja; s.onerror = nein; document.head.append(s); });

if (wurzel.classList.contains('film')) (async () => {
  const klein = Math.min(innerWidth, innerHeight) < 700 || (matchMedia('(pointer:coarse)').matches && innerWidth < 1100);
  for (const s of ['three.klassisch.js', 'buehne.js', 'modell.js', klein ? 'modell-klein.js' : 'modell-daten.js', 'theater.js', 'ablauf.js']) await lade(s);
  const canvas = $('#buehne'), th = await Theater(canvas, { klein }); if (!th) return ohne();
  const { b, weich, klemm, mix } = th, A = Ablauf(th), strecke = $('#strecke'), rahmen = $('.rahmen'), loge = $('#loge'), momente = $$('.moment'), akte = $('.akte'), punkte = $$('a', akte);
  const ver = () => canvas.clientWidth / Math.max(1, canvas.clientHeight), weg = () => strecke.offsetHeight - innerHeight, ort = () => klemm((scrollY - strecke.offsetTop) / weg());

  // Schlagzeilen in Buchstaben teilen, --x = Abstand zur Raffseite
  const zeilen = momente.map(m => $$('.zeile', m).map(z => { z.innerHTML = [...z.textContent].map(c => c === ' ' ? ' ' : `<i>${c}</i>`).join(''); return [z, $$('i', z)]; }));
  const messe = () => { const hoch = innerWidth / innerHeight < 1.05; momente.forEach((m, i) => { const re = m.classList.contains('rechts') && !hoch; zeilen[i].forEach(([z, l]) => { const br = z.offsetWidth; l.forEach(e => e.style.setProperty('--x', re ? e.offsetLeft + e.offsetWidth - br : e.offsetLeft)); }); }); };
  messe(); document.fonts?.ready.then(messe); addEventListener('resize', messe);
  const text = (t, s) => { // s: Sekunden seit Beginn der Eröffnung
    const { WECHSEL: W } = A; let nah = 0;
    momente.forEach((m, i) => { const ein = i === 7 ? weich(.972, .996, t) : i ? weich(W[i - 1] - .004, W[i - 1] + .032, t) : weich(1.9, 2.9, s),  aus = i < 7 ? weich(W[i] - (i ? .034 : .052), W[i] - (i ? .006 : .030), t) : 0, p = ein * (1 - aus), da = p > .004;
      if (m._p === p) return; m._p = p; m.classList.toggle('da', da); m.style.setProperty('--p', p.toFixed(3)); m.style.setProperty('--o', weich(0, .25, p).toFixed(3)); m.style.setProperty('--s', weich(.55, 1, p).toFixed(3)); });
    W.forEach((w, i) => { if (t > w) nah = i + 1; });
    akte.classList.toggle('zeig', nah > 0 && nah < 7); akte.classList.toggle('hell', nah === 3 || nah === 6); punkte.forEach((a, i) => i === nah - 1 ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
  };

  // Eröffnung: läuft einmal von selbst, bricht bei jeder Regung sofort ab
  let start = performance.now(), offen = ort() > .004 || !!location.hash; const D = A.DAUER;
  const fertig = () => { if (offen) return; offen = true; wurzel.classList.remove('auftakt'); b.wecke(); };
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll']) addEventListener(e, fertig, { passive: true });
  if (offen) wurzel.classList.remove('auftakt');

  // Leben: Maus verschiebt die Sicht leicht, Ziehen dreht den Darsteller, er pendelt weich zurück
  let mx = 0, my = 0, sx = 0, sy = 0, dreh = 0, tempo = 0, griff = null;
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  canvas.addEventListener('pointerdown', e => { griff = e.clientX; tempo = 0; canvas.setPointerCapture(e.pointerId); rahmen.classList.add('zieht'); });
  canvas.addEventListener('pointermove', e => { if (griff === null) return; const d = (e.clientX - griff) * .009; griff = e.clientX; dreh += d; tempo = d * 60; });
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, () => { griff = null; rahmen.classList.remove('zieht'); });

  const LW = [...th.lin(0xdfaea8), ...th.lin(0xf8e2da), 2.2, 2.8, .45, .1, .8, .14, 0];
  let winkel = null, alt = 0, inLoge = false;
  const zustand = (t, s, jetzt, d) => {
    if (inLoge) { // Drehbühne fährt auf kürzestem Weg zum gewählten Darsteller, dann spielt er
      const ziel = wahl.k * A.SECH; if (winkel === null) winkel = ziel; let r = ziel - winkel; r -= Math.round(r / (2 * Math.PI)) * 2 * Math.PI; winkel += r * (1 - Math.exp(-d * 3.4)); const p = klemm((jetzt - wahl.seit) / 1000 / 2.6 - .28); return A.wahl(winkel, wahl.k, p, ver(), LW);
    }
    const Z = A.scroll(t, ver()); return t < .02 ? A.auftakt(Z, s, ver()) : Z;
  };
  b.dauer = true;
  b.zeichne = jetzt => {
    const d = Math.min(.05, (jetzt - alt) / 1000 || 0); alt = jetzt; const t = ort(), s = offen ? D : (jetzt - start) / 1000; if (!offen && s >= D) fertig(); if (!offen && s > 1.85) wurzel.classList.remove('auftakt');
    if (griff === null) { dreh += tempo * d; tempo *= Math.exp(-d * 3); const r = Math.round(dreh / (2 * Math.PI)) * 2 * Math.PI; dreh = mix(dreh, r, 1 - Math.exp(-d * 1.1)); }
    sx += (mx - sx) * (1 - Math.exp(-d * 4)); sy += (my - sy) * (1 - Math.exp(-d * 4));
    th.uZeit.value = jetzt / 1000 % 600; const Z = zustand(t, s, jetzt, d), z = jetzt / 1000; Z.kam = Z.kam.slice(); Z.kam[4] += -sx * 2.6 + .5 * Math.sin(z * .31); Z.kam[5] = Math.max(1, Z.kam[5] + sy * 1.3 + .25 * Math.sin(z * .23)); Z.dreh = dreh + .05 * Math.sin(z * .5); Z.nach = 0;
    th.stelle(Z); th.spiegeln(); if (!inLoge) text(t, s);
  };
  // Die eine Bühne zieht in die Loge um, solange der Wähler zu sehen ist
  new IntersectionObserver(e => { const an = e[e.length - 1].isIntersecting; if (an === inLoge) return; inLoge = an; winkel = null; wahl.seit = performance.now(); (an ? loge : rahmen).append(canvas); b.wecke(); }, { rootMargin: '15% 0px' }).observe(loge);
  // Springen zu den Akten: Mitte des Moments
  $$('a', akte).forEach((a, i) => a.onclick = e => { e.preventDefault(); scrollTo({ top: strecke.offsetTop + A.MITTE[i + 1] * weg() }); });
  $('.marke').onclick = e => { e.preventDefault(); scrollTo({ top: 0 }); };
  // Tastatur: ein Link in einem späteren Moment holt diesen Moment nach vorn
  momente.forEach((m, i) => m.addEventListener('focusin', () => { if (!m.classList.contains('da')) scrollTo({ top: strecke.offsetTop + A.MITTE[i] * weg(), behavior: 'auto' }); }));

  // Für Standbilder: fester Zustand ohne Bewegung; t = -1 zeigt den geschlossenen Vorhang
  const stand = t => { b.dauer = false; b.zeichne = null; th.uZeit.value = 2; const Z = A.scroll(Math.max(0, t), ver()); if (t < 0) { Z.auf = [0, 0]; Z.raff = 0; Z.hub = Z.hub.map(() => 0); } th.stelle(Z); th.zeichneFertig(); };
  window.seite = { b, momente: [...A.MITTE, -1], stand }; start = performance.now(); b.wecke();
})().catch(e => { console.error(e); ohne(); });
