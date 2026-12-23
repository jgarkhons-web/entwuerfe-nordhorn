// Verbindet Scrollweg, Szene und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
  const leise = matchMedia('(prefers-reduced-motion: reduce)'), tippen = matchMedia('(pointer: coarse)').matches;

  // ---- Zeiten: heutigen Tag hervorheben, Lage nennen
  { const Z = [[], [], ...Array(4).fill([['08:00', '12:30'], ['14:00', '18:00']]), [['08:00', '13:30']]], n = new Date(), d = n.getDay(), jetzt = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate(), min = t => { const [a, b] = t.split(':'); return a * 60 + +b; };
    $$(`.zeiten [data-d="${d}"]`).forEach(e => e.classList.add('heute'));
    const auf = Z[d].find(z => jetzt >= min(z[0]) && jetzt < min(z[1])), dann = Z[d].find(z => jetzt < min(z[0]));
    const s = [1224, 1225, 1226, 1231, 101].includes(md) ? 'An Feiertagen können die Zeiten anders sein' : auf ? `Jetzt geöffnet bis ${auf[1]} Uhr` : dann ? `Heute ab ${dann[0]} Uhr geöffnet` : 'Gerade geschlossen';
    $$('[data-status]').forEach(e => e.textContent = s); }

  // ---- Leiste, Routenknopf am Handy, Hinweis
  { const h = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'), sek = [...lb.querySelectorAll('a')]; let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch { }
    new IntersectionObserver(e => { const vorbei = !e[e.length - 1].isIntersecting; an.classList.toggle('zeig', vorbei); if (neu && vorbei) h.hidden = false; }).observe($('#strecke'));
    const io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; t ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2, behavior: leise.matches ? 'auto' : 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' });
    sek.forEach(l => io.observe($(l.hash)));
    h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch { } }; }

  // ---- Millimeter-Regler: 3D-Haarfeld, ohne WebGL eine Zeichnung
  { const r = $('#len'), zahl = $('#lenz'), text = $('#lent'), svg = $('#haare'), H = Array.from({ length: 230 }, (_, i) => [i * 3.5 + Math.sin(i * 7) * 2, Math.sin(i * 12.9) * .5]); let feld = null, auto = !leise.matches, t0;
    const male = v => svg.innerHTML = `<path fill="none" d="${H.map(([x, k]) => { const y = 150 - 30 * (1 - ((x - 400) / 400) ** 2) * .5, l = 2 + v * 4.6; return `M${x} ${y}q${k * l * .2} ${-l * .6} ${k * l * .7 + v * .35} ${-l}`; }).join('')}"/>`;
    const z = v => { feld ? feld.laenge(v) : male(v); const g = Math.round(v); if (zahl.firstChild.data === String(g)) return; zahl.firstChild.data = String(g); r.style.setProperty('--v', v / 25); r.setAttribute('aria-valuetext', g + ' Millimeter'); text.textContent = g < 1 ? 'Blank rasiert. Viel Pflege, klare Ansage.' : g < 4 ? 'Sehr kurz. Die Kopfhaut scheint durch.' : g < 10 ? 'Kurz und unkompliziert. Morgens einmal durchfahren, fertig.' : g < 17 ? 'Kurz, aber mit Griff. Gut für weiche Übergänge.' : 'Ab hier übernimmt die Schere.'; };
    r.oninput = () => { auto = false; r.style.setProperty('--v', r.value / 25); z(+r.value); }; r.value = 9; z(9); r.style.setProperty('--v', 9 / 25);
    new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); window.drei().then(() => { try { feld = Haarfeld($('#feld'), { klein: tippen, ruhig: leise.matches }); } catch (f) { console.warn('Haarfeld', f); } if (feld) { $('.probe').classList.add('drei'); feld.laenge(+r.value); } }); }, { rootMargin: '90% 0px' }).observe(r);
    new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); if (auto) requestAnimationFrame(function f(t) { if (!auto) return; t0 ??= t; const q = Math.min(1, (t - t0) / 4200), v = 9 + 16 * Math.sin(Math.PI * weich(q)); r.value = v; r.style.setProperty('--v', v / 25); z(v); if (q < 1) requestAnimationFrame(f); }); }, { threshold: .6 }).observe(r); }

  // ================= Bühne
  const still = () => { D.classList.remove('film', 'auftakt'); };
  if (!D.classList.contains('film')) return;
  const canvas = $('#buehne'), strecke = $('#strecke'), fest = $('.fest');
  leise.addEventListener('change', () => { if (leise.matches) still(); }); canvas.addEventListener('webglcontextlost', still);

  // Jede Zeile besteht aus zwei Hälften, die ein schräger Schnitt trennt
  $$('.moment .zeile').forEach(z => { const o = document.createElement('span'), u = document.createElement('span'); o.className = 'o'; u.className = 'u'; o.textContent = u.textContent = z.textContent; u.setAttribute('aria-hidden', 'true'); z.replaceChildren(o, u); });

  // Auftritt von/bis, Abgang von/bis; MITTE ist die ruhige Stelle für Sprünge und Standbilder
  const ZEIT = [[-2, -1, .045, .07], [.156, .18, .322, .344], [.336, .358, .464, .482], [.478, .5, .602, .622], [.614, .634, .694, .714], [.709, .728, .806, .826], [.818, .838, .892, .91], [.904, .93, 3, 4]], MITTE = [0, .27, .43, .574, .668, .784, .87, 1];
  const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], zeilen: [...el.querySelectorAll('.zeile')], text: el.querySelector('.satz'), alt: '' }));
  const schrift = (t, licht) => momente.forEach((m, i) => {
    const [a, e, c, d] = m.z, ein = i ? klemm((t - a) / (e - a)) : licht, weg = klemm((t - c) / (d - c)), s = ein.toFixed(4) + weg.toFixed(4); if (s === m.alt) return; m.alt = s;
    m.el.classList.toggle('an', ein > 0 && weg < 1); const n = m.zeilen.length;
    m.zeilen.forEach((z, k) => { const p = weich(ein * (1 + .22 * (n - 1)) - k * .22), q = weich(weg * (1 + .16 * (n - 1)) - k * .16); z.style.setProperty('--p', (p - q).toFixed(4)); z.style.setProperty('--r', q > 0 ? -1 : 1); });
    const q = weich(ein * 2 - 1) * (1 - weich(weg * 2)); m.text.style.opacity = q; m.el.style.setProperty('--da', (weich(ein * 2) * (1 - weich(weg * 1.5))).toFixed(3)); m.text.style.transform = q === 1 ? '' : `translateY(${(1 - q) * 16}px)`;
  });

  let b, t = null, vorher = 0, uhr = 0, tau = 9, eilig = false, schnapp = 9, hell = -1; const blick = [0, 0], ziel2 = [0, 0];
  const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
  const setze = (t, uhr, bl, tau, sch) => { const licht = weich((tau - 1.55) / .85); if (b) { const h = +b.creme(t).toFixed(3); if (h !== hell) { hell = h; fest.classList.toggle('hell', h > .3); } b.stelle(t, uhr, bl, tau, sch); } fest.style.setProperty('--kopf', licht.toFixed(3)); schrift(t, licht); };
  const zeichne = jetzt => {
    const roh = Math.min(1000, jetzt - (vorher || jetzt)), dt = Math.min(64, roh); vorher = jetzt; uhr += dt / 1000; schnapp += dt / 1000;
    const z = ziel(); if (t === null) t = z; t += (z - t) * (1 - Math.exp(-roh / 105)); if (Math.abs(z - t) < .00002) t = z;
    if (t > .003) eilig = true;
    if (tau < 9) { tau += dt / 1000 * (eilig ? 8 : 1); if (tau > 2.8) { tau = 9; D.classList.remove('auftakt'); } }
    for (const k of [0, 1]) blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt / 240));
    setze(t, uhr, blick, tau, schnapp < .42 ? Math.sin(Math.PI * weich(schnapp / .42)) : 0); return true;
  };
  const gehe = i => scrollTo({ top: strecke.offsetTop + MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' });
  momente.forEach((m, i) => m.el.querySelectorAll('a').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !m.el.classList.contains('an')) gehe(i); })));
  const eile = () => { eilig = true; }; for (const e of ['keydown', 'wheel', 'touchmove']) addEventListener(e, eile, { passive: true });
  fest.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; if (tau < 9) eile(); else schnapp = 0; });
  setze(ziel(), 0, blick, D.classList.contains('auftakt') ? 0 : 9, 0);

  // Vorhang spätestens nach fünf Sekunden öffnen, auch wenn das Modell noch lädt
  const notfall = setTimeout(() => { D.classList.remove('auftakt'); if (!b) setze(ziel(), 0, blick, 9, 0); }, 5000);
  Promise.all([drei(), lade('modell'), lade('gravur'), lade(tippen ? 'besteck-klein' : 'besteck')]).then(async () => {
    try { b = await Besteck(canvas, { klein: tippen }); } catch (e) { console.warn('3D', e); }
    clearTimeout(notfall); if (!b) return still();
    tau = D.classList.contains('auftakt') && ziel() < .003 ? 0 : 9; if (tau === 9) D.classList.remove('auftakt');
    b.zeichne = zeichne; b.wecke(); requestAnimationFrame(() => requestAnimationFrame(() => D.classList.add('bereit')));
    addEventListener('scroll', b.wecke, { passive: true });
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || scrollY > strecke.offsetHeight) return; ziel2[0] = e.clientX / innerWidth * 2 - 1; ziel2[1] = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    // Nur für Standbilder und Prüfungen: feste Stelle ohne Eröffnung
    window.seite = { b, momente: MITTE, auftakt: x => { b.zeichne = null; t = 0; setze(0, 1, [0, 0], x, 0); b.r.render(b.szene, b.kamera); }, stand: x => { b.zeichne = null; t = x; D.classList.remove('auftakt'); setze(x, 1.2, [0, 0], 9, 0); b.r.render(b.szene, b.kamera); } };
  }, still);
})();
