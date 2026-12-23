// Verbindet Scrollweg, 3D-Räume, Farbe und Schrift. Ohne WebGL oder bei reduzierter Bewegung stehen Standbilder im normalen Fluss.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
  const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, klein = matchMedia('(pointer:coarse)').matches || innerWidth < 700;

  // ---- Öffnungszeiten, Hinweis, Leisten
  { const Z = [[], [['09:30', '18:30']], [['09:30', '18:30']], [['09:30', '18:30']], [['09:30', '18:30']], [['09:30', '12:00'], ['15:00', '18:30']], [['10:00', '16:00']]], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate(), min = t => { const [a, b] = t.split(':'); return a * 60 + +b; };
    $$(`.zeiten [data-d="${d}"]`).forEach(e => e.classList.add('heute')); let s;
    if ([1224, 1225, 1226, 1231, 101].includes(md)) s = 'Feiertage: bitte kurz anrufen';
    else { const j = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), f = Z[d].find(z => m < min(z[0])); s = j ? 'Jetzt geöffnet bis ' + j[1] + ' Uhr' : f ? 'Heute ab ' + f[0] + ' Uhr geöffnet' : 'Gerade geschlossen'; }
    $$('[data-status]').forEach(e => e.textContent = s);
    const h = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
    new IntersectionObserver(e => { const weg = !e.at(-1).isIntersecting; an.classList.toggle('zeig', weg); if (neu && weg) h.hidden = false; }).observe($('#strecke'));
    h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} };
    const sek = [...lb.querySelectorAll('a')], io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; l.toggleAttribute('aria-current', t); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2, behavior: ruhig ? 'auto' : 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' }); sek.forEach(l => io.observe($(l.hash))); }

  // ---- Die gepinnte Szene
  // Raumfarben: [ab, bis, Farbe, helle Schrift]. Zwischen ab und bis läuft die neue Farbe mit harter Kante schräg durchs Bild.
  const FARBEN = [[-1, 0, '#ffd21f', 0], [.105, .15, '#ff8a1f', 0], [.274, .298, '#0f1c39', 1], [.466, .4661, '#b9cff5', 0], [.636, .656, '#2457bd', 1], [.742, .764, '#ff8a1f', 0], [.8685, .8686, '#ffd21f', 0]];
  const farbe = t => { let i = FARBEN.length - 1; while (FARBEN[i][0] > t) i--; const [a, e, f, h] = FARBEN[i], k = klemm((t - a) / (e - a)), s = (k * 125 - 12.5).toFixed(1); return [k < 1 ? `linear-gradient(112deg,${f} ${s}%,${FARBEN[i - 1][2]} calc(${s}% + 1px))` : f, (k > .5 ? h : FARBEN[i - 1][3]) ? '#fff' : 'var(--nacht)']; };
  // je Moment: Auftritt von/bis, Abgang von/bis. Moment 1, 4 und 7 gibt der Reißverschluss frei, dort steht die Schrift sofort.
  const ZEIT = [[-2, -1, .055, .09], [.152, .185, .25, .275], [.372, .396, .4665, .4666], [.4666, .4667, .612, .634], [.655, .682, .724, .742], [.764, .788, .8685, .8686], [.8686, .8687, 3, 4]];
  const szene = async () => {
    const canvas = $('#buehne'), strecke = $('#strecke'), fest = $('.fest'), griff = $('#griff'), b = await Naehstube(canvas, { klein }); if (!b) return still();
    const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], zeilen: [...el.querySelectorAll('.zeile')], text: el.querySelector('.satz'), alt: '' }));
    const schrift = t => momente.forEach(m => { const [a, e, c, d] = m.z, ein = klemm((t - a) / (e - a)), weg = klemm((t - c) / (d - c)), s = ein.toFixed(3) + weg.toFixed(3); if (s === m.alt) return; m.alt = s; m.el.classList.toggle('an', ein > 0 && weg < 1); const n = m.zeilen.length;
      m.zeilen.forEach((z, k) => { const p = weich(ein * (1 + .3 * (n - 1)) - k * .3), q = weich(weg * (1 + .3 * (n - 1)) - k * .3); z.style.setProperty('--p', (p - q).toFixed(3)); z.classList.toggle('geht', q > 0); z.classList.toggle('steht', p - q > .999); });
      if (m.text) { const q = weich(ein * 2 - 1) * (1 - weich(weg * 2)); m.text.style.opacity = q; m.text.style.transform = q === 1 ? '' : `translateY(${((1 - q) * 20).toFixed(1)}px)`; } });
    let t = null, vor = 0, uhr = 0, auf = 0, eilig = false, start = 0, blick = [0, 0], zb = [0, 0], tempo = 0, zug = 0, zugZiel = 0, zieht = false, alt = '';
    const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
    const setze = (t, o) => { const [s, h] = farbe(t); if (s !== alt) { alt = s; fest.style.setProperty('--grund', s); fest.style.setProperty('--schrift', h); } b.stelle(t, o); schrift(t); };
    const eile = () => { eilig = true; };
    b.zeichne = jetzt => {
      const dt = Math.min(64, jetzt - (vor || jetzt)); vor = jetzt; uhr += dt / 1000; const z = ziel(); if (t === null) { t = z; start = jetzt; if (z > .004) auf = 1; } const alt = t; t += (z - t) * (1 - Math.exp(-dt / 105)); if (Math.abs(z - t) < .00003) t = z; if (z > .003) eile();
      if (auf < 1) { auf = Math.min(1, auf + dt / (eilig ? 320 : 2300)); if (auf >= .72) D.classList.remove('zu'); if (auf === 1) D.classList.remove('auftakt'); }
      const v = (t - alt) / Math.max(8, dt); tempo += (Math.max(-.5, Math.min(.5, -v * 900)) - tempo) * (1 - Math.exp(-dt / 160)); for (const k of [0, 1]) blick[k] += (zb[k] - blick[k]) * (1 - Math.exp(-dt / 240)); zug += ((zieht ? zugZiel : 0) - zug) * (1 - Math.exp(-dt / (zieht ? 50 : 190)));
      setze(t, { auf, uhr, blick, tempo: tempo + zug * .02, zug });
      const fl = $('.flicken'); fl.classList.toggle('ab', t > .05); if (griff) { const da = t < .045 && auf === 1; griff.hidden = !da; if (da) { const [x, y] = b.griffort(); griff.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } } return true;
    };
    addEventListener('scroll', b.wecke, { passive: true }); ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(n => addEventListener(n, eile, { passive: true }));
    if (!klein) addEventListener('pointermove', e => { zb = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    if (griff) { let y0 = 0, x0 = 0; griff.onpointerdown = e => { zieht = true; x0 = e.clientX; y0 = e.clientY; griff.setPointerCapture(e.pointerId); }; griff.onpointermove = e => { if (zieht) zugZiel = Math.max(-7, Math.min(17, b.zugweg(e.clientX - x0, e.clientY - y0))); }; griff.onpointerup = griff.onpointercancel = () => { zieht = false; zugZiel = 0; }; }
    canvas.addEventListener('webglcontextlost', still); b.wecke();
    window.seite = { b, momente: [0, .225, .41, .6, .715, .818, 1], stand(x) { t = x; auf = 1; D.classList.remove('zu', 'auftakt'); setze(x, { auf: 1 }); b.male(); } };
  };
  const still = () => D.classList.remove('film', 'zu', 'auftakt');
  if (D.classList.contains('film')) szene().catch(e => { console.error(e); still(); });

  // ---- Hose kürzen: Regler in 3D, ohne WebGL als Zeichnung
  { const r = $('.regler input'), cm = $('#cm'), kz = $('#kuerzen'); let steht = 0, ziel = 0, auto = !ruhig, t0, b3 = null, hose3, dreh = -.42, dz = -.42;
    const sage = v => { cm.textContent = v < .5 ? 'Noch zu lang' : Math.round(v) + ' cm kürzer' + (Math.round(v) === 8 ? ': passt!' : ''); r.style.setProperty('--w', v / 12); kz.classList.toggle('passt', Math.round(v) === 8); };
    const flach = v => { const y = 606 - v * 9; document.getElementById('h2').setAttribute('d', `M70-10H330L322 ${y}H222L200 170 178 ${y}H78z`); $('#n2').setAttribute('d', `M80 ${y - 14}H176M224 ${y - 14}H320M200 20V140`); };
    const setz = v => { sage(v); if (!b3) flach(v); }; if (ruhig) { r.value = steht = ziel = 8; auto = false; } setz(steht); r.oninput = () => { auto = false; ziel = +r.value; sage(ziel); if (b3) b3.wecke(); else flach(ziel); };
    const bau = async () => { const c = $('#hose3d'); if (!window.THREE) return; const b = Buehne(c, { maxDpr: klein ? 1.75 : 2, sicht: 24 }); if (!b) return; const T = THREE, haus = await Haus(b, { klein }), R = haus.raum({ licht: [-20, 34, 30] }); hose3 = Hose(haus.St, haus, { klein }); const boden = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ color: 0x4a1800, opacity: .42 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; R.s.add(hose3.g, boden); R.s.visible = true; R.ziele(0, 8, 0, 22);
      let vor = 0, letzt = -1, w = 1, h = 1; b.beiGroesse = (a, e) => { w = a; h = e; }; b.beiGroesse(c.clientWidth, c.clientHeight); b.male = () => b.r.render(R.s, R.k);
      b.zeichne = t => { const dt = Math.min(64, t - (vor || t)); vor = t; if (auto) { t0 ??= t; const z = ((t - t0) / 1000) % 8; ziel = z < 1.2 ? 0 : z < 3.4 ? 8 * (1 - (1 - (z - 1.2) / 2.2) ** 3) : z < 7 ? 8 : 8 * (8 - z); r.value = Math.round(ziel); sage(ziel); } steht += (ziel - steht) * (1 - Math.exp(-dt / 90)); if (Math.abs(ziel - steht) < .004) steht = ziel; if (Math.abs(steht - letzt) > .01 || (steht === ziel && letzt !== steht)) { hose3.kuerze(steht); letzt = steht; }
        dreh += (dz - dreh) * (1 - Math.exp(-dt / 140)); hose3.g.rotation.y = dreh; R.k.fov = 24; R.k.aspect = w / h; const ho = Math.max(54, 47 / (w / h)); stelleKamera(R.k, [0, 8.6, 0, ho, 0, 7, 0, 0, .03], w, h); const weiter = auto || Math.abs(dz - dreh) > .001 || steht !== ziel; if (!weiter) vor = 0; return weiter; };
      let zx = null; c.onpointerdown = e => { zx = [e.clientX, dz]; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (zx) { dz = Math.max(-1.1, Math.min(1.1, zx[1] + (e.clientX - zx[0]) * .008)); b.wecke(); } }; c.onpointerup = c.onpointercancel = () => zx = null; b3 = b; kz.classList.add('drei'); b.wecke(); };
    if (D.classList.contains('webgl')) { const io = new IntersectionObserver(e => { if (e.at(-1).isIntersecting) { io.disconnect(); bau().catch(console.error); } }, { rootMargin: '120% 0px' }); io.observe(kz); }
    else if (auto) requestAnimationFrame(function f(t) { if (!auto) return; t0 ??= t; const z = ((t - t0) / 1000) % 7, v = z < 1 ? 0 : z < 3 ? 8 * (1 - (1 - (z - 1) / 2) ** 3) : z < 6 ? 8 : 8 * (7 - z); setz(v); r.value = Math.round(v); requestAnimationFrame(f); }); }

  // ---- Maßband-Streifen
  { let s = ''; for (let i = 0; i < 300; i++) { const g = i % 10 === 0, m = i % 5 === 0; s += `<path d="M${i * 10} 0v${g ? 30 : m ? 21 : 12}M${i * 10} 64v-${g ? 0 : m ? 0 : 0}" stroke="#101f3f" stroke-width="${g ? 3 : 1.5}"/>`; if (g && i) s += `<text x="${i * 10}" y="55" font-family="Arch" font-size="21" text-anchor="middle" fill="#101f3f">${i / 10}</text>`; } $('#mass').innerHTML = s; const b = $('.band svg'), f = () => { b.style.transform = `translateX(${-Math.min(1100, Math.max(0, scrollY - $('.band').offsetTop + innerHeight) * .5)}px)`; }; if (!ruhig) addEventListener('scroll', f, { passive: true }); }

  // ---- Kleiderstange: Stück wählen
  { const k = $$('.stueck'), ul = $('.etikett ul'), ti = $('.etikett h3'); let auto = !ruhig, i = 0, da = false;
    const waehle = e => { k.forEach(x => x.setAttribute('aria-pressed', x === e)); ti.textContent = e.dataset.n; ul.innerHTML = e.dataset.t.split('|').map((t, n) => `<li><i>${n + 1}</i>${t}</li>`).join(''); };
    k.forEach(e => e.onclick = () => { auto = false; waehle(e); }); waehle(k[0]); new IntersectionObserver(e => da = e.at(-1).isIntersecting).observe(ul); if (auto) setInterval(() => { if (auto && da) waehle(k[i = (i + 1) % k.length]); }, 4200); }

  // ---- Reißverschluss-Hilfe: dieselbe Kurve wie oben, als Zeichnung
  { const svg = $('#zipbild'), k = $$('.faelle button'), P = 26, N = 52, NS = 'http://www.w3.org/2000/svg', zu = (n, a, e = svg) => { const x = document.createElementNS(NS, n); for (const i in a) x.setAttribute(i, a[i]); e.appendChild(x); return x; };
    const baender = [-1, 1].map(() => zu('path', { fill: 'url(#bandmuster)' })), z = [-1, 1].flatMap(s => Array.from({ length: N }, (_, i) => ({ s, i, e: zu('use', { href: '#zahn' }) }))), schieb = $('#schieb'), stift = $('#stift'); svg.append(schieb, stift); let fall = 0, uhr = 0, vor = 0, da = false, xs = 700, m = [1, 0, 0];
    const offen = (x, a) => { let o = Math.max(0, x - xs + 18); o = o < 1 ? 0 : 62 * (1 - Math.exp(-(o / 190))) + o * .22; const l = x - xs + 260; return o + a[1] * 44 * Math.exp(-l * l / 15000) + a[2] * 0; };
    const male = () => { const h = uhr; xs = 760 + m[0] * (14 * Math.sin(h * 9) * Math.max(0, Math.sin(h * 1.4)) + 20) + m[1] * 90 * Math.sin(h * .7) - m[2] * 60; z.forEach(({ s, i, e }) => { const x = i * P + (s > 0 ? P / 2 : 0), o = offen(x, m), o2 = offen(x + 6, m), w = Math.atan2(o2 - o, 6) * 57.3 * s, weg = s > 0 && i === 17 ? m[2] : 0; e.setAttribute('transform', `translate(${x} ${200 + s * o + weg * 210}) rotate(${(w + weg * 140).toFixed(1)}) scale(1 ${s})`); e.setAttribute('opacity', 1 - weg * .0); });
      baender.forEach((p, j) => { const s = j ? 1 : -1; let d = '', q = ''; for (let x = -20; x <= 1360; x += 20) { const o = 200 + s * (offen(x, m) + 12); d += `${x < 0 ? 'M' : 'L'}${x} ${o.toFixed(1)}`; q = `L${x} ${(o + s * 82).toFixed(1)}` + q; } p.setAttribute('d', d + q + 'z'); }); schieb.setAttribute('transform', `translate(${xs.toFixed(1)} 200)`); stift.setAttribute('transform', `translate(${(xs - 330 + 120 * Math.sin(h * 3.2)).toFixed(1)} ${(180 - 260 * (1 - m[0])).toFixed(1)})`); stift.setAttribute('opacity', m[0]); };
    const lauf = t => { if (!da) { vor = 0; return; } const dt = Math.min(64, t - (vor || t)); vor = t; if (!ruhig) uhr += dt / 1000; m = m.map((v, i) => { const x = i === fall ? 1 : 0; return ruhig ? x : v + (x - v) * (1 - Math.exp(-dt / 220)); }); male(); if (!ruhig) requestAnimationFrame(lauf); };
    const waehle = i => { fall = i; k.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); if (ruhig) { m = [0, 0, 0]; m[i] = 1; male(); } }; k.forEach((e, i) => e.onclick = () => waehle(i)); waehle(0); male(); new IntersectionObserver(e => { const x = e.at(-1).isIntersecting; if (x && !da) { da = true; requestAnimationFrame(lauf); } da = x; }).observe(svg); }

  // ---- Abschnitte, die beim Hineinscrollen etwas vormachen
  { const io = new IntersectionObserver(e => e.forEach(x => { if (x.isIntersecting) { x.target.classList.add('los'); io.unobserve(x.target); } }), { threshold: .45 }); $$('[data-los]').forEach(e => io.observe(e)); $$('.nochmal').forEach(k => k.onclick = () => { const a = k.closest('[data-los]'); a.classList.remove('los'); void a.offsetWidth; setTimeout(() => a.classList.add('los'), 350); });
    const f = $('#faden'), st = $('.schr'), sv = $('.strang'), n = $('#fadennadel'); let l = 0;
    const zieh = p => { f.style.strokeDasharray = `${l * p} ${l}`; const e = f.getPointAtLength(l * p), v = f.getPointAtLength(Math.max(0, l * p - 4)); n.setAttribute('transform', `translate(${e.x} ${e.y}) rotate(${Math.atan2(e.y - v.y, e.x - v.x) * 57.3})`); };
    const g = () => { const r = st.getBoundingClientRect(); zieh(ruhig ? 1 : klemm((innerHeight * .92 - r.top) / (r.height * .92))); };
    const lege = () => { const r = st.getBoundingClientRect(), w = r.width, h = r.height, p = [...st.querySelectorAll('li')].map(e => { const q = e.getBoundingClientRect(); return [q.left - r.left, q.top - r.top, q.width, q.height]; }), breit = p[1][0] > p[0][0] + 20; sv.setAttribute('viewBox', `0 0 ${w} ${h}`); let d = `M-20 ${p[0][1] - 40}`;
      if (breit) { d += `C${w * .06} ${p[0][1] - 90} ${p[0][0] + p[0][2] * .3} ${p[0][1] - 60} ${p[0][0] + p[0][2] * .5} ${p[0][1] + 60}S${p[0][0] + p[0][2]} ${p[0][1] + p[0][3] + 70} ${p[1][0] - 10} ${p[1][1] + 30}S${p[1][0] + p[1][2] * .5} ${p[1][1] + p[1][3] + 90} ${p[1][0] + p[1][2]} ${p[1][1] + p[1][3] * .6}S${p[2][0] - 10} ${p[2][1] - 70} ${p[2][0] + p[2][2] * .5} ${p[2][1] + 20}S${p[2][0] + p[2][2] * .7} ${h - 90} ${p[2][0] + p[2][2] - 170} ${h - 60}`; }
      else p.forEach((q, i) => { d += `C${i % 2 ? w * .1 : w * .9} ${q[1] - 40} ${i % 2 ? 0 : w} ${q[1] + q[3] * .3} ${i % 2 ? 6 : w - 6} ${q[1] + q[3] * .6}S${w * .5} ${q[1] + q[3]} ${w * .5} ${q[1] + q[3] + 12}`; }); f.setAttribute('d', d); l = f.getTotalLength(); g(); };
    lege(); addEventListener('resize', lege); document.fonts?.ready.then(lege); if (!ruhig) addEventListener('scroll', g, { passive: true }); }
})();
