// Verbindet Scrollweg, Instrument, Licht und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
  const leise = matchMedia('(prefers-reduced-motion: reduce)'), strecke = $('#strecke'), G = Math.PI / 180;

  // ---- Zeiten
  const Z = [[], [['08:00', '17:00']], [['08:00', '17:00']], [['08:00', '17:00']], [['08:00', '17:00']], [['08:00', '15:00']], []], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate();
  $$('.zeiten [data-d="' + d + '"]').forEach(e => e.classList.add('heute'));
  const min = t => { const [a, b] = t.split(':'); return a * 60 + +b }, jetzt = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), spaeter = Z[d].find(z => m < min(z[0]));
  const status = [1224, 1225, 1226, 1231, 101].includes(md) ? 'Feiertage: bitte kurz anrufen' : jetzt ? 'Jetzt geöffnet bis ' + jetzt[1] + ' Uhr' : spaeter ? 'Heute ab ' + spaeter[0] + ' Uhr geöffnet' : 'Gerade geschlossen';
  $$('[data-status]').forEach(e => e.textContent = status);

  // ---- Skalen zeichnen (2D): Viertakt-Uhr, Tank, Sterne
  const pol = (r, w) => [200 + r * Math.cos(w * G), 200 + r * Math.sin(w * G)].map(v => v.toFixed(1)).join(' '), strich = (w, a, e, b, f = 'currentColor') => `<path d="M${pol(a, w)}L${pol(e, w)}" stroke="${f}" stroke-width="${b}"/>`;
  let s = ''; for (let i = 0; i < 72; i++) s += strich(i * 5 - 90, i % 18 ? i % 6 ? 184 : 176 : 160, 194, i % 18 ? 2 : 6, i % 18 ? '#7f8cb8' : '#ffd9a3'); for (let i = 0; i < 4; i++) { const [x, y] = pol(128, i * 90 - 45).split(' '); s += `<text x="${x}" y="${y}">${i + 1}</text>`; } $('#taktstriche').innerHTML = s;
  $('#taktkurve').setAttribute('d', 'M' + Array.from({ length: 181 }, (_, i) => pol(82 + 16 * Math.cos(i * 4 * G), i * 2 - 90)).join('L')); // Kolbenweg: zweimal auf und ab in vier Takten
  s = ''; for (let i = 0; i <= 20; i++) s += strich(-180 + i * 9, i % 4 ? 172 : 158, 190, i % 4 ? 3 : 7, i < 3 ? '#ff6a60' : '#ffd9a3'); $('#tankstriche').innerHTML = s + '<text class="r" x="72" y="226">R</text><text x="200" y="76">1/2</text><text x="328" y="226">1</text>';
  s = ''; for (let i = 0; i <= 20; i++) s += strich(-180 + i * 9, i % 4 ? 172 : 156, 192, i % 4 ? 4 : 9); $('#sternstriche').innerHTML = s;
  const tanke = () => { const k = $$('.haken input:checked').length; $('#voll').textContent = k; $('.tanknadel').style.transform = `rotate(${-84 + k * 33.6}deg)`; }; $('.haken').onchange = tanke; tanke();
  const waehle = (knoepfe, tun, ms) => { // blättert von selbst weiter, bis jemand wählt
    const b = $$(knoepfe); let auto = !leise.matches, i = 0, da = false; const w = e => { i = b.indexOf(e); b.forEach(x => x.setAttribute('aria-pressed', x === e)); tun(e, i, auto); };
    b.forEach(e => e.onclick = () => { auto = false; w(e); }); new IntersectionObserver(e => da = e.at(-1).isIntersecting, { threshold: .6 }).observe(b[0]); w(b[0]);
    setInterval(() => { if (auto && da && !b[0].closest('.film .moment:not(.an)') && !document.hidden) w(b[(i + 1) % b.length]); }, ms);
  };
  waehle('.takt button', (e, i) => $('.taktnadel').style.transform = `rotate(${i * 90 + 45}deg)`, 3200);
  let wahl = 0, wecke = () => {}; waehle('.wahl button', (e, i, auto) => { wahl = i; const r = $('.rat'); if (!auto) r.setAttribute('aria-live', 'polite'); r.textContent = e.dataset.r; wecke(); }, 5000);

  // ---- Leisten und Hinweis
  const h = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
  new IntersectionObserver(e => { if (neu && !e.at(-1).isIntersecting && scrollY > 0) h.hidden = false; }).observe(strecke);
  h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} };
  const zeig = () => an.classList.toggle('zeig', scrollY > innerHeight * .35); addEventListener('scroll', zeig, { passive: true }); zeig();
  const sek = [...lb.querySelectorAll('a')], io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; l.toggleAttribute('aria-current', t); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2 }); }); }), { rootMargin: '-45% 0px -50% 0px' }); sek.forEach(l => io.observe($(l.hash)));

  // ---- Buehne
  const still = () => D.classList.remove('film'); if (!D.classList.contains('film')) return;
  const canvas = $('#buehne'), fest = $('.fest'); leise.addEventListener('change', () => { if (leise.matches) still(); }); canvas.addEventListener('webglcontextlost', still);
  // Auftritt von/bis, Abgang von/bis; MITTE ist die ruhige Stelle fuer Spruenge und Standbilder
  const ZEIT = [[-2, -1, .014, .044], [.215, .255, .325, .35], [.385, .415, .455, .475], [.504, .53, .565, .585], [.6, .63, .672, .692], [.705, .735, .775, .793], [.805, .835, .87, .89], [.93, .97, 3, 4]], MITTE = [0, .3, .435, .545, .655, .757, .855, 1];
  const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], zeilen: [...el.querySelectorAll('.zeile')], text: el.querySelector('.satz'), alt: '' }));
  const schrift = (t, licht) => momente.forEach((m, i) => {
    const [a, e, c, d] = m.z, ein = klemm((t - a) / (e - a)), weg = klemm((t - c) / (d - c)), s = ein.toFixed(4) + weg.toFixed(4) + (i ? '' : licht.toFixed(3)); if (s === m.alt) return; m.alt = s;
    m.el.classList.toggle('an', ein > 0 && weg < 1); const n = m.zeilen.length;
    m.zeilen.forEach((z, k) => { const E = weich(ein * (1 + .3 * (n - 1)) - k * .3), W = weich(weg * (1 + .3 * (n - 1)) - k * .3), l = i ? 0 : licht, laeuft = W > 0 ? W < 1 : i ? E > 0 && E < 1 : l > 0 && l < 1;
      z.style.setProperty('--e', E.toFixed(4)); z.style.setProperty('--w', W.toFixed(4)); z.style.setProperty('--z', (W > 0 ? W : i ? E : l).toFixed(4)); z.style.setProperty('--s', +laeuft); if (!i) z.style.setProperty('--licht', licht.toFixed(3)); });
    const q = weich(ein * 2 - 1) * (1 - weich(weg * 2)); m.text.style.opacity = q * (i ? 1 : .3 + .7 * licht); m.text.style.transform = q === 1 ? '' : `translateY(${(1 - q) * 18}px)`;
  });
  const N = [9, 13, 30], NM = [30, 48, 108], H = [205, 214, 236], HM = [244, 247, 255], R = [150, 10, 14], RM = [214, 32, 26], mix = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x), rgb = a => `rgb(${a.map(v => v.toFixed(1))})`;
  let b, t = null, vorher = 0, uhr = 0, blick = [0, 0], ziel2 = [0, 0], farbe = '', sek0 = 0, zeit = 0, eilig = false, tritt = false, gas = 0;
  const FERTIG = { strom: 1, leuchten: () => 0, schlag: 0, leer: 1 }, raum = t => { const h = b ? b.hell(t) : 0, r = b ? b.rot(t) : 0; return [mix(mix(N, H, h), R, r), mix(mix(NM, HM, h), RM, r), h, r]; };
  const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
  const setze = (t, z, bl) => {
    const [g, mi, h, r] = raum(t), s = h.toFixed(3) + r.toFixed(3); if (s !== farbe) { farbe = s; fest.style.setProperty('--grund', rgb(g)); fest.style.setProperty('--mitte', rgb(mi)); fest.style.setProperty('--schrift', h > .5 ? '#0b1020' : '#eef2ff'); fest.style.setProperty('--zeiger', r > .4 ? '#eef2ff' : '#ff3b30'); }
    fest.style.setProperty('--t', t.toFixed(4)); b?.stelle(t, z, uhr, gas, wahl, bl, mix(g, mi, .35).map(v => v / 255)); schrift(t, b ? klemm((zeit - .55) / .8) : 0);
  };
  const eile = () => { eilig = true; };
  const zeichne = jetzt => {
    const echt = jetzt - (vorher || jetzt), dt = Math.min(64, echt); vorher = jetzt; if (zeit < 3) zeit = Math.min(3, zeit + Math.min(400, echt) / 1000 * (eilig ? 9 : 1)); // Eröffnung in echter Zeit, auch wenn Bilder stocken
    const z = ziel(); if (t === null) t = z; t += (z - t) * (1 - Math.exp(-dt / 100)); if (Math.abs(z - t) < .00003) t = z; if (t > .004) eile();
    const lebt = t < .07 || t > .92; if (lebt) uhr += dt / 1000; gas += ((tritt ? 1 : 0) - gas) * (1 - Math.exp(-dt / (tritt ? 260 : 480))); if (gas < .002 && !tritt) gas = 0;
    for (const k of [0, 1]) { blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt / 220)); if (Math.abs(ziel2[k] - blick[k]) < .002) blick[k] = ziel2[k]; }
    setze(t, zeit < 3 ? b.zuendung(zeit) : FERTIG, blick); const weiter = lebt || zeit < 3 || t !== z || gas > 0 || blick[0] !== ziel2[0] || blick[1] !== ziel2[1]; if (!weiter) vorher = 0; return weiter;
  };
  const gehe = i => scrollTo({ top: strecke.offsetTop + MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' });
  momente.forEach((m, i) => m.el.querySelectorAll('a,button').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !m.el.classList.contains('an')) gehe(i); })));
  ['keydown', 'pointerdown', 'wheel'].forEach(n => addEventListener(n, eile, { passive: true })); // Eröffnung abkürzen
  const g = $('.gas'), tritt_ = x => { tritt = x; g.classList.toggle('tritt', x); b?.wecke(); };
  g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); tritt_(true); }); ['pointerup', 'pointercancel', 'blur'].forEach(n => g.addEventListener(n, () => tritt_(false)));
  g.addEventListener('keydown', e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); tritt_(true); } }); g.addEventListener('keyup', () => tritt_(false)); g.addEventListener('contextmenu', e => e.preventDefault());
  setze(ziel(), FERTIG, blick);

  const klein = matchMedia('(pointer: coarse)').matches, skript = document.createElement('script'); skript.src = klein ? 'assets/instrument-klein.js' : 'assets/instrument.js'; skript.onerror = still;
  skript.onload = async () => {
    try { b = await Kombi(canvas, { klein }); } catch (e) { console.warn('3D', e); }
    if (!b) return still();
    wecke = b.wecke; farbe = ''; b.zeichne = zeichne; b.beiRahmen = b.wecke; b.wecke();
    addEventListener('scroll', b.wecke, { passive: true });
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || scrollY > strecke.offsetHeight) return; ziel2 = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; b.wecke(); }, { passive: true });
    // Nur fuer Standbilder und Pruefungen: feste Stelle, Raum als Hintergrund eingebacken
    window.seite = { b, momente: MITTE, stand: x => { zeit = 3; t = x; uhr = 0; setze(x, FERTIG, [0, 0]); const [g, m] = raum(x), c = document.createElement('canvas'), k = c.getContext('2d'); c.width = canvas.width >> 1; c.height = canvas.height >> 1; const ho = c.height > c.width, v = k.createRadialGradient(c.width * (ho ? .5 : .66), c.height * (ho ? .38 : .52), 0, c.width * (ho ? .5 : .66), c.height * (ho ? .38 : .52), c.width * (ho ? 1.05 : .74)); v.addColorStop(0, rgb(m)); v.addColorStop(1, rgb(g)); k.fillStyle = v; k.fillRect(0, 0, c.width, c.height);
      const f = new THREE.CanvasTexture(c); f.colorSpace = THREE.SRGBColorSpace; b.szene.background = f; b.r.render(b.szene, b.kamera); b.szene.background = null; } };
  };
  document.head.append(skript);
})();
