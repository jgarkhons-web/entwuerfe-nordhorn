// Verbindet Scrollweg, Tür, Licht und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); };
  const leise = matchMedia('(prefers-reduced-motion: reduce)'), klein = matchMedia('(pointer: coarse)').matches;

  // ---- Öffnungszeiten und Status
  (() => {
    const Z = [[], ...Array(5).fill([['08:00', '17:00']]), []], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate(), min = t => { const [a, b] = t.split(':'); return a * 60 + +b; };
    $$(`.zeiten [data-d="${d}"]`).forEach(e => e.classList.add('heute'));
    const j = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), f = Z[d].find(z => m < min(z[0]));
    const s = [1224, 1225, 1226, 1231, 101].includes(md) ? 'Feiertage: bitte kurz anrufen' : j ? `Jetzt geöffnet bis ${j[1]} Uhr` : f ? `Heute ab ${f[0]} Uhr geöffnet` : 'Gerade geschlossen';
    $$('[data-status]').forEach(e => e.textContent = s);
  })();

  // ---- Hinweis, Anrufleiste, Sprungleiste
  (() => {
    const h = $('.hinweis'), an = $('.anruf'), lb = $('.leiste'), sek = [...lb.querySelectorAll('a')]; let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch {}
    new IntersectionObserver(e => { const r = e[e.length - 1]; an.classList.toggle('zeig', !r.isIntersecting); if (neu && !r.isIntersecting) h.hidden = false; }).observe($('#strecke'));
    h.querySelector('button').onclick = () => { h.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch {} };
    const io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) sek.forEach(l => { const t = l.hash === '#' + r.target.id; l.toggleAttribute('aria-current', t); if (t) lb.scrollTo({ left: l.offsetLeft - lb.clientWidth / 2 + l.offsetWidth / 2, behavior: leise.matches ? 'auto' : 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' });
    sek.forEach(l => io.observe($(l.hash)));
  })();

  // ---- Lichtlinien der Abschnitte: laufen um den Schaden herum und werden beim Scrollen gerade
  (() => {
    const L = $$('.linien').map(s => ({ s, art: s.dataset.form, w: 0, h: 0, alt: -1 })), N = 13;
    const male = o => {
      const r = o.s.getBoundingClientRect(); if (!r.width || r.bottom < -80 || r.top > innerHeight + 80) return; const t = leise.matches ? .35 : weich((innerHeight * .95 - r.top) / (innerHeight * .75 + r.height * .2));
      if (Math.abs(t - o.alt) < .002 && o.w === r.width) return; o.alt = t; o.w = r.width; const w = r.width, h = r.height, k = 1 - t, zeilen = [];
      o.s.setAttribute('viewBox', `0 0 ${w} ${h}`);
      for (let i = 0; i < N; i++) { const y0 = h * (i + .5) / N, p = [];
        for (let x = -10; x <= w + 10; x += w > 900 ? 12 : 8) { const u = x / w, v = i / (N - 1); let y = y0;
          if (o.art === 'bruch') { const riss = .63 + .05 * Math.sin(v * 21) + .02 * Math.sin(v * 57); y += (u > riss ? 1 : -.35) * h * .055 * (.25 + .75 * k) * Math.exp(-Math.abs(u - riss) * 5); if (Math.abs(u - riss) < 8 / w * (.6 + 2 * k)) { p.push(null); continue; } }
          else if (o.art === 'kratzer') { const q = v - (1.15 - u * 1.25) - .02 * Math.sin(u * 40), g = Math.exp(-q * q * 260); y += h * .10 * k * g * Math.sin(u * 90) + h * .05 * g * (.3 + .7 * k); }
          else { const c = o.art === 'glatt' ? [.68, .5, 3.2] : [.72, .42, 2.6], dx = (u - c[0]) * c[2] * (w > 900 ? 1.6 : 1), dy = (v - c[1]) * 2.6, e = Math.exp(-(dx * dx + dy * dy) * 1.6); y += h * .30 * dy * e * (o.art === 'glatt' ? k : .22 + .78 * k); }
          p.push([x, y]); }
        let d = '', auf = true; for (const q of p) { if (!q) { auf = true; continue; } d += (auf ? 'M' : 'L') + q[0].toFixed(0) + ' ' + q[1].toFixed(1); auf = false; } zeilen.push(d); }
      if (!o.p) { o.p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); o.s.append(o.p); } o.p.setAttribute('d', zeilen.join(''));
    };
    let wartet = false; const alle = () => { if (!wartet) { wartet = true; requestAnimationFrame(() => { wartet = false; L.forEach(male); }); } }; addEventListener('scroll', alle, { passive: true }); addEventListener('resize', alle); alle();
  })();

  // ---- Fingernagel-Test: Schnittbild, der Nagel gleitet oder bleibt hängen
  (() => {
    const kn = $$('.wahl button'), sk = $('#sk'), sf = $('#sf'), sg = $('#sg'), fi = $('#finger'), X = 430; let tief = 0, ist = 0, lauf = 0, da = false, t0 = 0;
    const zeichne = () => { const T = 26 + ist * 150, B = 24 + ist * 30, kante = y => { const f = klemm((y - 240) / T); return y >= 240 + T ? 0 : B * (1 - f) ** .8; };
      // zwei Hälften je Schicht, damit die Kerbe wirklich offen ist
      const halb = (o, u) => { const a = kante(o), c = kante(u), s = 240 + T, unten = s < u && s > o ? `L${X} ${s}` : `L${X - c} ${u}`, unten2 = s < u && s > o ? `L${X} ${s}` : `L${X + c} ${u}`; return `M0 ${o}H${X - a}${unten}${s < u && s > o ? `V${u}` : ''}H0ZM720 ${o}H${X + a}${unten2}${s < u && s > o ? `V${u}` : ''}H720Z`; };
      sk.setAttribute('d', halb(240, 306)); sf.setAttribute('d', halb(306, 374)); sg.setAttribute('d', halb(374, 440)); };
    const nagel = z => { // z 0..1: eine Fahrt; bei tiefem Kratzer hakt die Spitze ein, ruckt und kommt erst dann frei
      let x, y = 238; if (tief) { x = z < .42 ? 110 + (X - 116) * weich(z / .42) : z < .74 ? X - 6 + 3 * Math.sin(z * 190) : X - 6 + 200 * weich((z - .74) / .26); const e = Math.exp(-(((x - X + 4) / 26) ** 2)); y += 44 * e * (z < .74 ? 1 : 1 - weich((z - .74) / .06)); } else { x = 110 + 510 * weich(z); y += 7 * Math.exp(-(((x - X) / 20) ** 2)); }
      fi.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.86)`); };
    const takt = t => { if (!da) { lauf = 0; return; } ist += (tief - ist) * .12; zeichne(); nagel(((t - t0) / 3600) % 1.12 > 1 ? 1 : ((t - t0) / 3600) % 1.12); lauf = requestAnimationFrame(takt); };
    kn.forEach(k => k.onclick = () => { kn.forEach(q => q.setAttribute('aria-pressed', q === k)); tief = +k.dataset.tief; $('.erg').textContent = k.dataset.t; t0 = performance.now(); if (leise.matches) { ist = tief; zeichne(); nagel(tief ? .6 : .55); } });
    zeichne(); nagel(.5); if (!leise.matches) new IntersectionObserver(e => { da = e[e.length - 1].isIntersecting; if (da && !lauf) lauf = requestAnimationFrame(takt); }).observe($('.schnitt'));
  })();

  // ---- Mitmachen: Regler wirkt immer, mit 3D zusätzlich direkt am Lack
  const feld = $('#feld'), regler = $('#politur'), aus = $('.regler output'), ruf = $('.ruf2'); let politur = null;
  const zeige = v => { v = Math.round(v); regler.value = v; aus.textContent = v + ' %'; feld.style.setProperty('--x', v + '%'); const s = v >= 100 ? 'Welcher Kratzer?' : ''; if (ruf.textContent !== s) ruf.textContent = s; };
  regler.oninput = () => { politur?.regler(regler.value / 100); if (politur) { politur.lauf = true; clearTimeout(politur.aus); politur.aus = setTimeout(() => politur.lauf = false, 500); } zeige(+regler.value); };
  $('#nochmal').onclick = () => { politur?.neu(); zeige(0); };
  const mitmachen = a => {
    politur = window.Politur(feld, a, { klein }); if (!politur) return; feld.classList.add('echt'); politur.leise = false; const c = feld.querySelector('canvas');
    const reibe = e => { const r = c.getBoundingClientRect(); politur.reibe(klemm((e.clientX - r.left) / r.width), klemm((e.clientY - r.top) / r.height)); const v = politur.anteil() * 100; if (v > 93) { politur.ganz(); zeige(100); } else zeige(Math.min(99, v)); };
    c.addEventListener('pointerdown', e => { const r = c.getBoundingClientRect(); politur.ziel = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; politur.lauf = true; try { c.setPointerCapture(e.pointerId); } catch {} reibe(e); });
    c.addEventListener('pointermove', e => { if (politur.lauf) reibe(e); else if (e.pointerType === 'mouse') { const r = c.getBoundingClientRect(); politur.ziel = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; politur.b.wecke(); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, () => politur.lauf = false);
  };

  // ---- Bühne
  const still = () => D.classList.remove('film', 'auftakt');
  if (!D.classList.contains('film')) return;
  const canvas = $('#buehne'), strecke = $('#strecke'), fest = $('.fest'), marke = $('.marke'); leise.addEventListener('change', () => { if (leise.matches) still(); }); canvas.addEventListener('webglcontextlost', still);
  // Auftritt von/bis, Abgang von/bis; MITTE ist die ruhige Stelle für Sprünge und Standbilder
  const ZEIT = [[-2, -1, .04, .07], [.105, .127, .21, .232], [.226, .25, .348, .37], [.364, .388, .51, .532], [.553, .577, .668, .69], [.694, .718, .798, .82], [.812, .836, .915, .937], [.968, .988, 3, 4]], MITTE = [0, .17, .312, .43, .585, .772, .872, 1];
  const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], zeilen: [...el.querySelectorAll('.zeile>span')], text: el.querySelector('.satz'), alt: '' })), lagen = $$('.lagen li');
  const schrift = (t, licht) => momente.forEach((m, i) => {
    const [a, e, c, d] = m.z, ein = i ? klemm((t - a) / (e - a)) : licht, weg = klemm((t - c) / (d - c)), s = ein.toFixed(4) + weg.toFixed(4); if (s === m.alt) return; m.alt = s; m.el.classList.toggle('an', ein > 0 && weg < 1); const n = m.zeilen.length;
    m.zeilen.forEach((z, k) => z.style.setProperty('--p', weich(klemm(ein * (1 + .25 * (n - 1)) - k * .25) - klemm(weg * (1 + .2 * (n - 1)) - k * .2)).toFixed(4)));
    const q = weich(ein * 2 - 1) * (1 - weich(weg * 2)); m.text.style.opacity = q; m.text.style.transform = q === 1 ? '' : `translateY(${(1 - q) * 18}px)`;
  });
  let b, t = null, vorher = 0, uhr = 0, blick = [0, 0], ziel2 = [0, 0], start = 0, an = 0, kopf = '';
  const DAUER = 2600, ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); }, eile = () => { if (an < 1) start = Math.min(start, performance.now() - DAUER * .86); };
  const setze = (t, uhr, bl, an) => {
    const na = b ? b.nacht(t) : 0; fest.style.setProperty('--nah', b ? b.nah(t).toFixed(3) : 0); fest.style.setProperty('--nacht', Math.max(na, .97 * (1 - weich(an * 1.6 - .5))).toFixed(3)); const k = (t > .112 && t < .536) || (t > .70 && t < .93) || an < .6 ? '#fff' : ''; if (k !== kopf) { kopf = k; marke.style.color = k; }
    b?.stelle(t, uhr, bl, an); schrift(t, klemm((an - .42) / .5));
    if (b?.lagen && lagen.length) lagen.forEach((l, i) => { const o = b.offen > .5 ? weich((b.offen - .5 - i * .06) * 3) : 0; l.style.opacity = o; if (!o) return; const [x, y] = b.ort(b.lagen[i], i ? .82 : -.8, .8), xv = i ? b.ort(b.lagen[i - 1], .8, .8)[0] : x; l.style.transform = `translate(${Math.min(Math.max(xv + 14, x - 60), innerWidth - l.offsetWidth - 12).toFixed(1)}px,${(y - (i ? 32 : 56)).toFixed(1)}px)`; });
  };
  const zeichne = jetzt => {
    const dt = Math.min(64, jetzt - (vorher || jetzt)); vorher = jetzt; const z = ziel(); if (t === null) t = z; t += (z - t) * (1 - Math.exp(-dt / 100)); if (Math.abs(z - t) < .00003) t = z; if (t > .004) eile();
    an = klemm((jetzt - start) / DAUER); if (an > .5) D.classList.remove('auftakt'); uhr += dt / 1000; for (const k of [0, 1]) blick[k] += (ziel2[k] - blick[k]) * (1 - Math.exp(-dt / 220)); setze(t, uhr, blick, an); return true;
  };
  const gehe = i => scrollTo({ top: strecke.offsetTop + MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' });
  momente.forEach((m, i) => m.el.querySelectorAll('a').forEach(a => a.addEventListener('focus', () => { if (a.matches(':focus-visible') && !m.el.classList.contains('an')) gehe(i); })));
  addEventListener('keydown', eile); addEventListener('pointerdown', eile); addEventListener('wheel', eile, { passive: true }); addEventListener('touchmove', eile, { passive: true });
  setze(ziel(), 0, blick, 0);
  const s = document.createElement('script'); s.src = klein ? 'assets/tuer-klein.js' : 'assets/tuer.js'; s.onerror = still;
  s.onload = async () => {
    try { b = await window.Szene(canvas, { klein }); } catch (e) { console.warn('3D', e); } if (!b) return still();
    b.stelle(ziel(), 0, blick, 0); b.r.compile(b.szene, b.kamera); start = performance.now() + 120; b.zeichne = zeichne; b.wecke();
    addEventListener('scroll', b.wecke, { passive: true });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && scrollY < strecke.offsetHeight) ziel2 = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    new IntersectionObserver((e, io) => { if (e.some(x => x.isIntersecting)) { io.disconnect(); mitmachen(b); } }, { rootMargin: '120%' }).observe(feld);
    window.seite = { b, momente: MITTE, get politur() { return politur; }, stand: x => { b.zeichne = null; an = 1; t = x; D.classList.remove('auftakt'); setze(x, 1.4, [0, 0], 1); b.r.render(b.szene, b.kamera); } };
  };
  document.head.append(s);
})();
