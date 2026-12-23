// Verbindet Scrollweg, Radaufhängung, Reifenspur und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), ruhig = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- Öffnungszeiten, Hinweis, Anrufleiste, Seitenleiste
  (() => {
    const Z = [[], [['08:00', '18:00']], [['08:00', '18:00']], [['08:00', '18:00']], [['08:00', '18:00']], [['08:00', '17:00']], []], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate();
    const min = t => { const [a, b] = t.split(':'); return a * 60 + +b; }, j = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), f = Z[d].find(z => m < min(z[0]));
    $$(`.zeiten [data-d="${d}"]`).forEach(e => e.classList.add('heute'));
    const s = [1224, 1225, 1226, 1231, 101].includes(md) ? 'Feiertage: bitte kurz anrufen' : j ? `Jetzt geöffnet bis ${j[1]} Uhr` : f ? `Heute ab ${f[0]} Uhr geöffnet` : 'Gerade geschlossen';
    $$('[data-status]').forEach(e => e.textContent = s);
    const h = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'), sek = [...lb.querySelectorAll('a')]; let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
    new IntersectionObserver(e => { const r = e[e.length - 1]; an.classList.toggle('zeig', !r.isIntersecting); if (neu && !r.isIntersecting) h.hidden = false; }).observe($('#strecke'));
    h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} };
    const io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; l.toggleAttribute('aria-current', t); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2, behavior: ruhig.matches ? 'auto' : 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' });
    sek.forEach(l => io.observe($(l.hash)));
    const ok = new IntersectionObserver(e => e.forEach(x => x.isIntersecting && x.target.classList.add('ok')), { rootMargin: '0px 0px -18% 0px' }); $$('.pruefliste li').forEach(l => ok.observe(l));
    D.style.setProperty('--kachel', `linear-gradient(#000 0 0)`);
  })();

  // ---- Jedes Geräusch als eigene Welle
  const WELLE = { quietsch: x => Math.sin(x * 2.1) * (.55 + .25 * Math.sin(x * .05)), polter: x => { const k = x % 210; return Math.exp(-k / 26) * Math.sin(k * .34) * (x % 420 < 210 ? 1 : .55); }, brumm: x => Math.sin(x * .16) * (.08 + .92 * (x / 1200) ** 1.6), klacker: x => { const k = x % 58; return x < 760 ? Math.exp(-k / 5) * (k % 7 < 3.5 ? 1 : -1) * .9 : 0; } };
  $$('[data-ton]').forEach(e => { const w = WELLE[e.dataset.ton]; let d = ''; for (let x = 0; x <= 1200; x += 1.5) d += `${x ? 'L' : 'M'}${x} ${(60 - w(x) * 50).toFixed(1)}`; e.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${d}"/></svg>`); });

  // ---- Profilregler: Text immer, 3D-Reifen sobald das Modell da ist
  const mm = $('#mm'), regler = { v: 8, beiWert: null };
  const zeige = v => { regler.v = v; $('#mmz').textContent = v.toFixed(1).replace('.', ',') + ' mm'; $('#mmt').textContent = v < 1.6 ? 'Damit dürfen Sie nicht mehr fahren. Bitte neue Reifen aufziehen lassen.' : v < 3 ? 'Noch erlaubt, aber bei Nässe wird der Bremsweg länger. Zeit für neue Reifen.' : v < 4 ? 'Für den Sommer in Ordnung. Für Winterreifen empfehlen Fachleute mindestens 4 mm.' : 'Gutes Profil. Einfach ab und zu nachmessen.'; regler.beiWert?.(); };
  let vonSelbst = !ruhig.matches; mm.addEventListener('input', () => { vonSelbst = false; zeige(+mm.value); });
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); let t0; if (vonSelbst) requestAnimationFrame(function f(t) { if (!vonSelbst) return; t0 ??= t; const q = Math.min(1, (t - t0) / 4600), v = 8 - 6.8 * Math.sin(q * Math.PI * .82); mm.value = v; zeige(+mm.value); if (q < 1) requestAnimationFrame(f); }); }, { threshold: .6 }).observe(mm);

  // ---- Ab hier nur mit Film
  const still = () => { D.classList.remove('film', 'auftakt'); $$('.moment .wort, .moment .satz, .lt').forEach(e => e.removeAttribute('style')); };
  if (!D.classList.contains('film')) return;
  const klein = matchMedia('(pointer: coarse)').matches, canvas = $('#buehne'), strecke = $('#strecke'), fest = $('.fest'), raumBild = $('#raum'), rx = raumBild.getContext('2d');
  ruhig.addEventListener('change', () => ruhig.matches && still()); canvas.addEventListener('webglcontextlost', still);
  const FARBE = { tief: '#17201c', gelb: '#f2c230', schwarz: '#0f1613', gruen: '#123d2c', rot: '#c5361a' };
  const RAUM = [[.236, .296, 'schwarz', 1], [.403, .452, 'gruen', -1], [.572, .622, 'gelb', 1], [.712, .766, 'rot', -1], [.848, .902, 'gelb', 1]];
  const ZEIT = [[-2, -1, .05, .088], [.098, .13, .158, .184], [.3, .338, .393, .415], [.425, .482, .55, .584], [.61, .648, .698, .722], [.762, .794, .828, .852], [.9, .945, 3, 4]], MOMENTE = [0, .15, .37, .515, .667, .81, 1];

  // Wörter in Buchstaben zerlegen, die sich einzeln bewegen
  $$('.moment [data-lettern]').forEach(e => { const h = e.closest('h2'); h.setAttribute('aria-label', h.getAttribute('aria-label') || h.textContent.trim()); e.innerHTML = [...e.textContent].map(z => `<span class="lt" aria-hidden="true">${z}</span>`).join(''); });
  const mom = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], wort: el.querySelector('.wort'), satz: [...el.querySelectorAll('.satz')], lt: [...el.querySelectorAll('.lt')], alt: '' }));
  const KANTE = [Spur.kachel(512, 256)]; { const i = new Image(); i.src = KANTE[0]; const c = document.createElement('canvas'); c.width = 512; c.height = 256; i.onload = () => { const x = c.getContext('2d'); x.scale(-1, 1); x.drawImage(i, -512, 0); KANTE[1] = c.toDataURL(); }; }
  D.style.setProperty('--kachel', `url(${KANTE[0]})`);
  // Schrift wird wie von einem Reifen aufgedruckt und wieder abgerollt
  const druck = (e, ein, weg) => {
    if (ein >= 1 && weg <= 0) { e.style.maskImage = e.style.webkitMaskImage = 'none'; return; }
    const W = e.offsetWidth, B = Math.min(W * .6, e.offsetHeight * 2), vorn = ein * (W + B), hint = weg * (W + B), a = weg > 0 ? hint : 0, l = Math.max(.01, (weg > 0 ? W : vorn - B) - a);
    const s = { MaskImage: `linear-gradient(#000 0 0),url(${KANTE[weg > 0 ? 1 : 0] || KANTE[0]})`, MaskSize: `${l}px 100%,${B}px 100%`, MaskPosition: `${a}px 0,${weg > 0 ? hint - B : vorn - B}px 0`, MaskRepeat: 'no-repeat' };
    for (const k in s) { e.style['webkit' + k] = s[k]; e.style['m' + k.slice(1)] = s[k]; }
  };
  const lage = [-3, 4, -2, 3, -5, 2, 5, -3, 4, -2, 6];
  let mitte = []; // Abstand jedes Buchstabens zur Wortmitte
  const schrift = (t, zeit, hub) => mom.forEach((m, i) => {
    const [a, e, c, d] = m.z, ein = klemm((t - a) / (e - a)), weg = klemm((t - c) / (d - c)), an = ein > 0 && weg < 1, lebt = an && (i === 4 || i === 5), s = ein.toFixed(4) + weg.toFixed(4);
    if (s === m.alt && !lebt) return; m.alt = s; m.el.classList.toggle('an', an); if (!an) return;
    const q = weich(.45, 1, ein) * (1 - weich(0, .5, weg)); m.satz.forEach(x => { x.style.opacity = q; x.style.transform = q === 1 ? '' : `translateY(${(1 - q) * 22}px)`; });
    if (i < 2) druck(m.wort, i ? ein : 1, weg);
    else if (i === 2) m.lt.forEach((l, k) => { const f = klemm(ein * 1.5 - k * .5 / 7), u = 1 - f, g = klemm(weg * 1.3 - k * .3 / 7) ** 2; l.style.transform = `translateX(${(u ** 4 * 105 - g * 70).toFixed(2)}vw) skewX(${(-(u ** 2) * 34 + 9 * Math.sin(Math.PI * klemm(f * 2 - 1)) * u * 4 + g * 26).toFixed(2)}deg)`; });
    else if (i === 3) { const f = weich(0, 1, ein) * (1 - weich(0, 1, weg)); m.lt.forEach((l, k) => { l.style.transform = `translateX(${((1 - f) * -mitte[k]).toFixed(1)}px)`; l.style.opacity = klemm(f * 3.4 - Math.abs(k - 4) * .12); }); }
    else if (i === 4) m.wort.style.transform = `translateY(${(-weich(0, 1, weg) * 120).toFixed(1)}svh) scale(var(--sx,1),${(weich(0, 1, ein) * (1 - .3 * hub)).toFixed(4)})`;
    else if (i === 5) m.lt.forEach((l, k) => { const f = klemm(ein * 1.6 - k * .06), u = 1 - f, fall = f < 1 ? -(u ** 2) * 115 * Math.abs(Math.cos(f * f * 7.8)) : 0, g = klemm(weg * 1.4 - (k * 7 % 11) * .036); l.style.transform = `translateY(${(fall + g * g * 120).toFixed(2)}svh) rotate(${(lage[k] * f + Math.sin(zeit * (17 + k % 3 * 4) + k * 2) * .9 * (.4 + .6 * Math.max(0, Math.sin(zeit * 1.7 + k * .2))) + g * lage[k] * 14).toFixed(2)}deg)`; });
    else { const u = 1 - ein; m.wort.style.transform = `translateX(${(-(u ** 3) * 115).toFixed(2)}vw) skewX(${(-(u ** 1.5) * 22).toFixed(2)}deg) scaleY(var(--st,1))`; }
  });

  // ---- Maße: das Rad steht auf der Oberkante der Buchstaben
  let W = 1, H = 1, FUSS = [0, 0, 0];
  const messen = () => {
    W = fest.clientWidth; H = fest.clientHeight; const d = Math.min(1.5, devicePixelRatio || 1); raumBild.width = W * d; raumBild.height = H * d; raumAlt = '';
    const w1 = mom[0].wort, fs = parseFloat(getComputedStyle(w1).fontSize), zeilen = Math.round((w1.offsetHeight - .24 * fs) / fs); w1.style.setProperty('--st', Math.max(1, Math.min(zeilen > 1 ? 2.1 : 1.9, (zeilen > 1 ? .27 : .25) * H / (fs * (zeilen - .08)))));
    FUSS = [0, 1, 6].map(i => { const w = mom[i].wort, s = getComputedStyle(w), f = parseFloat(s.fontSize), st = parseFloat(s.getPropertyValue('--st')) || 1; return w.offsetTop + w.offsetHeight - (w.offsetHeight - parseFloat(s.paddingTop) - .0641 * f) * st; });
    const o = mom[3].wort.offsetWidth / 2; mom[3].lt.forEach(l => l.style.transform = ''); mitte = mom[3].lt.map(l => l.offsetLeft + l.offsetWidth / 2 - o); mom.forEach(m => m.alt = '');
  };
  const fuss = t => t < .5 ? FUSS[0] + (FUSS[1] - FUSS[0]) * weich(.05, .12, t) : FUSS[2];

  // ---- Raumfarbe
  let raumAlt = '';
  const raum = (t, auf) => {
    let von = 'gelb', nach = 'gelb', mi = 0, dir = 1; for (const [a, e, f, r] of RAUM) { if (t >= e) von = nach = f; else if (t > a) { nach = f; mi = (t - a) / (e - a); dir = r; } }
    if (auf < 1) { von = 'tief'; nach = 'gelb'; mi = auf; } const s = von + nach + mi.toFixed(4); if (s !== raumAlt) { raumAlt = s; Spur.male(rx, W, H, FARBE[von], FARBE[nach], von === nach ? 1 : mi, dir); }
    return [von === 'tief' ? 'schwarz' : von, nach, von === nach ? 0 : weich(.2, .8, mi)];
  };

  // ---- Eröffnung: Rad rollt ein, Spur gibt die Seite frei, Aufhängung dockt an, Schrauben drehen sich über Kreuz fest. s = Sekunden
  const DAUER = 2.75;
  const auftakt = s => { const x = klemm(s / 1.4) - 1, tau = s - 1.62; return { roll: 17 * -(1.5 * x ** 3 + .5 * x ** 2), schub: 15 * (1 - weich(.95, 1.72, s)), bolz: 1 - klemm((s - 1.55) / .95), feder: tau > 0 ? .34 * Math.exp(-3.4 * tau) * Math.sin(tau * 10.5) * klemm((DAUER - s) * 4) : 0, front: klemm(.6 * (1 - (1 - klemm(s / 1.25)) ** 1.9) + .4 * weich(.75, 1.95, s)) }; };

  let b, t = null, vorher = 0, zeit = 0, s = 0, eilig = false, winkel = [0, 0], tempo = [0, 0], blick = [0, 0], blickZiel = [0, 0], zug = null, bereit = false;
  const T5 = Math.PI * .4, ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
  const male = (z, frei) => {
    if (!D.classList.contains('film')) return;
    const auf = frei ? auftakt(DAUER) : auftakt(s), offen = s >= DAUER || frei; const r = raum(z, offen ? 1 : auf.front);
    if (offen) auf.roll = auf.schub = auf.bolz = auf.feder = 0;
    mom[0].wort.style.setProperty('--front', offen ? '100%' : `${(auf.front * 1.62 - .36) * 100}%`);
    const f = fuss(z); b?.stelle({ t: z, rad: winkel[0] + auf.roll / 3.17, nabe: winkel[1] + auf.roll / 3.17, zeit, blick, fuss: f, raum: r, ...auf, feder: auf.feder + (b.steht(z) > .5 ? .016 * (1 + Math.sin(zeit * 1.9)) : 0) });
    schrift(z, zeit, b ? b.hub : 0);
    mom[0].satz.forEach(e => { if (!offen) e.style.opacity = klemm((s - 2) * 2); });
  };
  const zeichne = jetzt => {
    const dt = Math.min(64, jetzt - (vorher || jetzt)); vorher = jetzt; zeit += dt / 1000;
    const z = ziel(); if (t === null) { t = z; if (z > .01) s = DAUER; } t += (z - t) * (1 - Math.exp(-dt / 105)); if (Math.abs(z - t) < .00003) t = z;
    if (s < DAUER) { if (z > .004) eilig = true; s = Math.min(DAUER, s + dt / 1000 * (eilig ? 7 : 1)); if (s >= DAUER) { D.classList.remove('auftakt'); mom[0].alt = ''; } }
    // Drehung: eigenes Tempo, Schwung von der Hand oder zurück in die Ruhelage
    const soll = b.tempo(t), fest = t < .3 || t > .69;
    for (const k of [0, 1]) {
      if (zug && k === 0) { winkel[0] += zug.neu; tempo[0] = tempo[0] * .7 + zug.neu / Math.max(.008, dt / 1000) * .3; zug.neu = 0; continue; }
      tempo[k] += (soll[k] - tempo[k]) * (1 - Math.exp(-dt / (zug === null && soll[k] === 0 ? 420 : 260))); winkel[k] += tempo[k] * dt / 1000;
      if (!soll[k] && Math.abs(tempo[k]) < .5) { const [p, o] = b.ruhe(t), pk = k ? T5 : p, n = o + pk * Math.round((winkel[k] - o) / pk); winkel[k] += (n - winkel[k]) * (1 - Math.exp(-dt / 260)); }
    }
    if (fest) { const n = winkel[0] + T5 * Math.round((winkel[1] - winkel[0]) / T5); winkel[1] = Math.abs(n - winkel[1]) < .003 ? n : winkel[1] + (n - winkel[1]) * (1 - Math.exp(-dt / 60)); }
    for (const k of [0, 1]) blick[k] += (blickZiel[k] - blick[k]) * (1 - Math.exp(-dt / 240));
    male(t); return D.classList.contains('film');
  };

  // ---- Anfassen: Rad mit Maus oder Finger drehen
  canvas.addEventListener('pointerdown', e => { zug = { x: e.clientX, neu: 0 }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!zug) return; zug.neu -= (e.clientX - zug.x) * .0072; zug.x = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => zug = null);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') blickZiel = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
  for (const n of ['pointerdown', 'wheel', 'keydown', 'touchstart']) addEventListener(n, () => eilig = true, { passive: true });
  mom.forEach((m, i) => m.el.querySelectorAll('a').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !m.el.classList.contains('an')) scrollTo({ top: strecke.offsetTop + MOMENTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' }); })));

  const los = async () => {
    await Promise.race([document.fonts.load('100px Anton'), new Promise(r => setTimeout(r, 1500))]);
    messen(); if (ziel() > .01) { s = DAUER; D.classList.remove('auftakt'); } male(ziel()); new ResizeObserver(() => { messen(); if (t !== null) male(t); }).observe(fest);
    const js = document.createElement('script'); js.src = klein ? 'assets/rad-klein.js' : 'assets/rad.js'; js.onerror = still;
    js.onload = async () => {
      try { b = await Radszene(canvas, { klein }); } catch (e) { console.warn('3D', e); }
      if (!b) return still();
      b.zeichne = zeichne; b.wecke(); bereit = true;
      window.seite = { b, momente: MOMENTE, stand: x => { t = x; s = DAUER; mom[0].alt = ''; D.classList.remove('auftakt'); zeit = 0; const a = x > .18 && x < .32 ? Math.PI * .2 : 0; winkel = [a, a]; blick = [0, 0]; male(x, true); b.r.render(b.szene, b.kamera); }, auftakt: x => { t = 0; s = Math.min(x, DAUER - .001); zeit = 0; winkel = [0, 0]; male(0); b.r.render(b.szene, b.kamera); }, bild: o => { b.stelle({ t: 0, ...o }); b.r.render(b.szene, b.kamera); } };
      const p = $('#profil'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); reifenprobe(p); } }, { rootMargin: '120%' }).observe(p);
    };
    document.head.append(js);
  };
  los();

  // ---- Reifenprobe: eigener kleiner Aufbau, Münze in der Rille
  async function reifenprobe(p) {
    const T = THREE, c = $('#reifen'); p.classList.add('drei'); const b = Buehne(c, { maxDpr: klein ? 1.5 : 1.75, sicht: 24 }); if (!b) return p.classList.remove('drei');
    const m = await Modell(b, window.MODELL, { nur: /^(Reifen|Profil|Felge|Kappe|Radschraube)/ }), twi = m.stoffe.findIndex(x => x.name === 'Twi'); m.U.uF.value[twi].set(.75, .05, .015, .6);
    b.studio([[[0, 9, 2.5], [11, 6], 5], [[8.5, 3, -3.5], [4.4, 8], 3.4], [[-8, 2.5, 1.5], [1.6, 9], 8], [[4, 1.8, 9], [1.3, 8], 5], [[-3, 4.5, -8.5], [9, 2.6], 5]], 0x2c2e2a); b.r.toneMapping = T.ACESFilmicToneMapping; b.szene.environmentIntensity = .8;
    const l = new T.DirectionalLight(0xfff1dc, 3); l.position.set(3.2, 6.4, 4.2); l.target.position.set(.4, 3, 0); l.castShadow = true; l.shadow.mapSize.setScalar(2048); l.shadow.normalBias = .004; l.shadow.bias = -.0003; const sc = l.shadow.camera; sc.left = sc.bottom = -1.7; sc.right = sc.top = 1.7; sc.near = .5; sc.far = 12; b.szene.add(l, l.target, new T.HemisphereLight(0xffffff, 0x26302b, .5));
    // Münze: 23,25 mm breit, goldener Rand, silberner Kern
    const mz = new T.Group(), rund = (pkt, f, rau) => { const o = new T.Mesh(new T.LatheGeometry(pkt.map(q => new T.Vector2(...q)), 96), new T.MeshStandardMaterial({ color: f, metalness: 1, roughness: rau })); o.castShadow = o.receiveShadow = true; mz.add(o); return o; };
    rund([[.083, -.0095], [.104, -.0095], [.106, -.0116], [.1145, -.0116], [.1163, -.009], [.1163, .009], [.1145, .0116], [.106, .0116], [.104, .0095], [.083, .0095]], 0xd9a02e, .27); rund([[0, -.0098], [.083, -.0098], [.083, .0098], [0, .0098]], 0xc9ccce, .3);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#fff'; x.translate(256, 256); x.rotate(-Math.PI / 2); x.translate(-256, -256); x.filter = 'blur(2px)'; x.font = '330px Anton'; x.textAlign = 'center'; x.fillText('1', 256, 396); x.lineWidth = 7; x.strokeStyle = '#fff'; x.beginPath(); x.arc(256, 256, 238, 0, 7); x.stroke();
    const bump = new T.CanvasTexture(cv), blatt = new T.Mesh(new T.CircleGeometry(.0828, 64), new T.MeshStandardMaterial({ color: 0xc9ccce, metalness: 1, roughness: .34, bumpMap: bump, bumpScale: 5 })); blatt.rotation.x = -Math.PI / 2; blatt.position.y = .0101; blatt.receiveShadow = true; mz.add(blatt);
    mz.rotation.set(.5, 0, -Math.PI / 2, 'ZXY'); b.szene.add(mz);
    let w = 1, h = 1, dreh = 0, drehZiel = 0; b.beiGroesse = (a, c) => { w = a; h = c; }; const q = new T.Quaternion(), X = new T.Vector3(1, 0, 0), dq = new T.Quaternion();
    const stelle = v => {
      m.U.uAb.value = (8 - v) / 100; dq.setFromAxisAngle(X, dreh); m.liste.forEach(e => { const y = e.p.y, z = e.p.z; m.setze(e, e.p.clone().set(e.p.x, y * Math.cos(dreh) - z * Math.sin(dreh), y * Math.sin(dreh) + z * Math.cos(dreh)), q.copy(e.q).multiply(dq)); }); m.fertig();
      mz.position.set(.5, 3.17 - .012 - .08 + .1163, 0); const hoch = w / h < 1.05; stelleKamera(b.kamera, hoch ? [.45, 3.02, 0, 2.5, 66, 13, 0, 0, .14] : [.42, 2.98, 0, 1.9, 64, 13, 0, .19, .2], w, h); b.kamera.near = .1; b.kamera.updateProjectionMatrix();
    };
    let ist = 8; b.zeichne = () => { ist += (regler.v - ist) * .25; if (Math.abs(regler.v - ist) < .004) ist = regler.v; stelle(ist); return ist !== regler.v; };
    regler.beiWert = b.wecke; window.probe = { b, stand: v => { zeige(v); ist = v; stelle(v); b.r.render(b.szene, b.kamera); } }; b.wecke();
  }
})();
