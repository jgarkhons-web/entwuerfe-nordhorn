// Verbindet Scrollweg, Haar, Licht und Schrift. Ohne WebGL oder bei reduzierter Bewegung bleiben die Standbilder stehen.
(() => {
  const D = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], klemm = x => Math.max(0, Math.min(1, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, x) => a + (b - a) * x;
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)'), strecke = $('#strecke'), canvas = $('#buehne'), kopf = $('.kopf');

  // ---- Öffnungszeiten
  const Z = [[], [['09:00', '18:00']], [['09:00', '18:00']], [['09:00', '18:00']], [['09:00', '18:00']], [['09:00', '19:00']], [['09:00', '16:00']]], n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), md = (n.getMonth() + 1) * 100 + n.getDate();
  $$(`.zeiten [data-d="${d}"]`).forEach(e => e.classList.add('heute'));
  const min = t => { const [a, b] = t.split(':'); return a * 60 + +b; }, j = Z[d].find(z => m >= min(z[0]) && m < min(z[1])), f = Z[d].find(z => m < min(z[0]));
  const status = [1224, 1225, 1226, 1231, 101].includes(md) ? 'Feiertage: bitte kurz anrufen' : j ? `Jetzt geöffnet bis ${j[1]} Uhr` : f ? `Heute ab ${f[0]} Uhr geöffnet` : 'Gerade geschlossen';
  $$('[data-status]').forEach(e => e.textContent = status);

  // ---- Kopfleiste, Anrufleiste, Hinweis: erscheinen nach der Bühne
  const hinweis = $('.hinweis'), anruf = $('.anruf'), links = $$('.kopf nav a'); let neu = true; try { neu = !localStorage.getItem('hinweis'); } catch { }
  const nachBuehne = () => { const r = strecke.getBoundingClientRect().bottom < innerHeight * .6; kopf.classList.toggle('fest-oben', strecke.getBoundingClientRect().bottom < 60); anruf.classList.toggle('zeig', r); if (r && neu) hinweis.hidden = false; };
  addEventListener('scroll', nachBuehne, { passive: true }); addEventListener('resize', nachBuehne); nachBuehne();
  hinweis.querySelector('button').onclick = () => { hinweis.hidden = true; neu = false; try { localStorage.setItem('hinweis', '1'); } catch { } };
  const markiere = id => links.forEach(l => { const an = l.hash === '#' + id; if (an === l.hasAttribute('aria-current')) return; l.toggleAttribute('aria-current', an); if (an) l.parentNode.scrollTo({ left: l.offsetLeft - l.parentNode.clientWidth / 2 + l.offsetWidth / 2, behavior: 'auto' }); });
  const io = new IntersectionObserver(e => e.forEach(r => { if (r.isIntersecting) markiere(r.target.id); }), { rootMargin: '-45% 0px -50% 0px' }); ['termin', 'pflege', 'fragen', 'kontakt'].forEach(i => io.observe(document.getElementById(i)));

  // ---- Farbwähler: färbt das 3D-Haar, ohne 3D das Standbild
  const TON = { Kirsche: ['#300218', '#8e0b3b', '#e8552c', '#ffcfc0'], Kupfer: ['#54150a', '#c4501a', '#ff9a3e', '#ffe2bd'], Honig: ['#5f3a1a', '#bf8a4c', '#ffd79a', '#fff4de'], Espresso: ['#140a08', '#3a241b', '#7a4c33', '#f2c49e'], Pflaume: ['#1b0722', '#551c5c', '#a8509c', '#f7dcf3'] };
  const knoepfe = $$('.toene button'), ton = $('.ton'); let faerbe = null;
  const zeigTon = e => { knoepfe.forEach(k => k.setAttribute('aria-pressed', k === e)); ton.textContent = e.dataset.n; };
  zeigTon(knoepfe[1]); knoepfe.forEach(k => k.onclick = () => { zeigTon(k); $('.m3').style.setProperty('--t', k.dataset.t); faerbe?.(k.getAttribute('aria-label')); });

  // ---- Strähnen als Linien für die Abschnitte nach der Bühne
  $$('svg[data-faden]').forEach(s => {
    const P = s.dataset.faden.split(' ').map(p => p.split(',').map(Number)), N = +s.dataset.zahl || 34, zuf = i => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); }, F = (s.dataset.farben || '#5b0a2c,#8e0f3f,#b8174f,#e0573a').split(','); let h = '';
    for (let i = 0; i < N; i++) {
      const u = (i + .5) / N - .5, w = zuf(i), Q = P.map(([x, y, b], k) => { const a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1, o = u * b + (zuf(i * 7 + k) - .5) * b * .22; return [x - ty / l * o, y + tx / l * o]; });
      let g = `M${Q[0].map(v => v.toFixed(1))}`; for (let k = 0; k < Q.length - 1; k++) { const a = Q[Math.max(0, k - 1)], b = Q[k], c = Q[k + 1], e = Q[Math.min(Q.length - 1, k + 2)]; g += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c].map(v => v.toFixed(1))}`; }
      h += `<path d="${g}" pathLength="1" stroke="${F[w * F.length | 0]}" stroke-width="${(1 + 2.6 * zuf(i + 40)).toFixed(1)}" style="--v:${(w * .12).toFixed(3)}"/>`;
    }
    s.innerHTML = h;
  });

  // ================= Bühne
  const still = () => { D.classList.remove('film', 'auftakt'); };
  if (!D.classList.contains('film')) return;
  ruhig.addEventListener('change', () => { if (ruhig.matches) still(); }); canvas.addEventListener('webglcontextlost', still);

  const MITTE = [0, .145, .295, .43, .565, .70, .835, 1], ZEIT = [[-2, -1, .022, .055], [.09, .125, .175, .2], [.252, .28, .325, .342], [.392, .42, .455, .478], [.522, .552, .59, .612], [.658, .688, .722, .745], [.792, .822, .858, .88], [.95, .985, 3, 4]];
  const FORMEN = [['welle', 'vorhang', .03, .105], ['vorhang', 'bart', .33, .405], ['bart', 'zopf', .458, .54], ['zopf', 'locken', .592, .675], ['locken', 'knoten', .718, .786], ['knoten', 'h', .876, .968]];
  const FARBEN = [['Kirsche', -1, -.5], ['Espresso', .045, .115], ['Kupfer', .215, .282], ['Espresso', .36, .42], ['Honig', .468, .548], ['Kupfer', .6, .685], ['Pflaume', .735, .818], ['Kirsche', .872, .97]];
  // Raum: Rand, Mitte, Schrift, Schatten
  const RAUM = [[-1, -.5, '#ffa98f', '#ffdccd', '#3a0f2b', '#8c1f35'], [.045, .105, '#ffd3c4', '#fff4ee', '#3a0f2b', '#8a3b46'], [.21, .262, '#1d0616', '#4b1030', '#ffe3d8', '#120310'], [.345, .4, '#e79a97', '#fbd5cd', '#3a0f2b', '#6d1a35'], [.47, .53, '#5d0d3a', '#a02468', '#fff1ea', '#2c0420'], [.598, .66, '#ffc49c', '#fff0e2', '#3a0f2b', '#93401f'], [.742, .8, '#cfaedb', '#f6e9f7', '#3a0f2b', '#4b1b60'], [.878, .95, '#ffa98f', '#ffdccd', '#3a0f2b', '#8c1f35']];
  // t, Ziel x y z, Abstand, Drehung, Höhe, Neigung, Versatz x y
  const QUER = [[0, 1.95, .1, 0, 15.4, 0, 2, 0, 0, -.155], [.03, 1.95, .1, 0, 15.4, 0, 2, 0, 0, -.155], [.125, .5, .5, 0, 14.6, -12, 3, 0, .15, .02], [.185, .5, -.35, 0, 13.2, -18, 0, 0, .15, .02], [.262, .2, 1.95, .1, 1.35, 16, 14, 48, .1, 0], [.33, 0, 1.6, .1, 1.15, 26, 10, 58, .1, 0], [.415, 0, .1, 0, 13.6, 8, 4, 0, 0, -.12], [.45, 0, .1, 0, 13, -4, 2, 0, 0, -.12], [.55, 0, -.1, 0, 11.6, 24, 5, 5, -.2, 0], [.592, 0, -.1, 0, 11, 8, 0, 3, -.2, 0], [.685, .2, .1, 0, 11, -26, 4, 0, .35, 0], [.725, -.2, -.3, 0, 10, -14, 0, 0, .35, 0], [.812, 0, -.35, 0, 15.6, 30, 6, 0, .22, 0], [.858, 0, -.2, 0, 13.8, 14, 10, 0, .22, 0], [.972, .1, 0, 0, 15.8, -10, 3, 0, .2, -.03], [1, .1, 0, 0, 15.4, -3, 1, 0, .2, -.03]];
  const HOCH = [[0, 1.3, .3, 0, 17, 0, 2, 0, 0, -.12], [.03, 1.3, .3, 0, 17, 0, 2, 0, 0, -.12], [.125, .6, .4, 0, 20.5, -10, 0, 0, 0, -.1], [.185, .6, .4, 0, 20, -16, 0, 0, 0, -.1], [.262, .2, 1.95, .1, 1.6, 16, 14, 48, 0, -.2], [.33, 0, 1.6, .1, 1.4, 26, 10, 58, 0, -.2], [.415, 0, .1, 0, 34, 8, 4, 0, 0, -.1], [.45, 0, .1, 0, 32.5, -4, 2, 0, 0, -.1], [.55, 0, -.1, 0, 15, 24, 5, 0, 0, -.3], [.592, 0, -.3, 0, 14.9, 8, 0, 0, 0, -.32], [.685, .2, -.2, 0, 17, -26, 4, 0, 0, -.21], [.725, -.4, -.4, 0, 16, -12, 0, 0, 0, -.21], [.812, 0, -.6, 0, 21, 30, 6, 0, 0, .14], [.858, 0, -.5, 0, 19, 14, 10, 0, 0, .14], [.972, 0, 0, 0, 35, -10, 3, 0, 0, -.16], [1, 0, 0, 0, 33.5, -3, 1, 0, 0, -.16]];

  const momente = $$('.moment').map((el, i) => ({ el, z: ZEIT[i], teile: [...el.querySelectorAll('.zeile>span')], text: [...el.querySelectorAll('.satz')], alt: '' }));
  const schrift = (t, kante) => momente.forEach((q, i) => {
    const [a, e, c, g] = q.z, ein = klemm((t - a) / (e - a)), weg = klemm((t - c) / (g - c)), s = ein.toFixed(4) + weg.toFixed(4) + (i ? '' : kante.toFixed(3)); if (s === q.alt) return; q.alt = s; q.el.classList.toggle('an', ein > 0 && weg < 1);
    const k = q.teile.length; q.teile.forEach((z, l) => { const v = l / k, x = i ? klemm(ein * (1 + .3 * (k - 1)) - l * .3) : klemm(kante * 1.9 - v), y = klemm(weg * (1 + .06 * (k - 1)) - l * .06); z.style.setProperty('--e', x.toFixed(4)); z.style.setProperty('--w', y.toFixed(4)); z.classList.toggle('voll', x === 1 && y === 0); });
    const o = weich(.45, 1, i ? ein : kante) * (1 - weich(0, .5, weg)); q.text.forEach(p => { p.style.opacity = o; p.style.transform = o === 1 ? '' : `translateY(${(1 - o) * 22}px)`; });
  });

  const lade = u => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = 'assets/' + u; s.onload = ja; s.onerror = nein; document.head.append(s); }), grob = matchMedia('(pointer: coarse)').matches;
  (async () => {
    for (const u of ['three.klassisch.js', 'buehne.js', 'modell.js', 'haar.js', 'linse.js', grob ? 'modell-klein.js' : 'modell-gross.js']) await lade(u);
    const T = window.THREE, b = Buehne(canvas, { sicht: 26, schatten: false, maxDpr: grob ? 1.75 : 2 }); if (!b) return still();
    b.r.toneMapping = T.ACESFilmicToneMapping; b.studio([[[-2, 7, 4], [7, 3.5], 7], [[-7, 1.5, 3], [1.4, 7], 7], [[8, 2, 3], [1.8, 7], 8], [[0, -5, 4], [6, 2], 1.4, 0xffb199]], 0x3a2630);
    const { szene, kamera } = b, H = Haar(b, { klein: grob }), U = H.U, linse = Linse(b, { proben: grob ? 26 : 56 }), V3 = T.Vector3;
    const licht = new T.DirectionalLight(0xfff1e6, 3.1); licht.position.set(-3.6, 6.2, 8.4); szene.add(licht); const kant = new T.DirectionalLight(0xffc9b4, 1.6); kant.position.set(6, 5, -5); szene.add(kant);

    // Schildpatt: Honig und dunkle Wolken, am Rand durchscheinend
    const schild = new T.MeshPhysicalMaterial({ roughness: .14, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.1 });
    schild.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 vO; attribute vec4 zusatz; varying float vZu;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvO=position; vZu=zusatz.z/255.;');
      s.fragmentShader = `varying vec3 vO; varying float vZu; float wh(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5453); } float wn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n` + s.fragmentShader
        .replace('#include <color_fragment>', 'vec3 wp=vO*vec3(3.4,5.,5.); float wo=wn(wp)*.6+wn(wp*2.3+4.)*.3+wn(wp*5.1)*.1; float wd=smoothstep(.42,.62,wo); vec3 honig=mix(vec3(.95,.42,.07),vec3(.72,.2,.03),wn(wp*1.7+9.)); diffuseColor.rgb=mix(honig,vec3(.07,.012,.006),wd)*mix(.45,1.,vZu);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=honig*(1.-wd)*(.1+.35*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.));');
      b.teilSchatten(s);
    };
    const M = await Modell(b, window.MODELL, { eigene: { Schildpatt: schild } }), farbe = (n, r, g, bl) => { const i = M.stoffe.findIndex(s => s.name === n); M.U.uF.value[i].set(r, g, bl, M.U.uF.value[i].w); }; farbe('Spirale', .52, .015, .15); M.U.uF.value[M.stoffe.findIndex(s => s.name === 'Porzellan')].w = .62; M.U.uG.value[M.stoffe.findIndex(s => s.name === 'Porzellan')].y = .06; const schaedel = M.liste.find(t => t.name === 'Schaedel').m; kopfhaut = new T.MeshBasicMaterial({ color: 0x1b0722, transparent: true, depthWrite: false });
    // Kopfhaut unter dem Haar: läuft am Haaransatz weich in die Haut aus
    kopfhaut.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 vK;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvK=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = 'varying vec3 vK;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `vec3 k=normalize((vK-vec3(0.,.15,0.))/vec3(1.2,1.55,1.5)); float d=abs(mod(atan(k.y*.835-k.z*.55,k.x)+4.712389,6.2831853)-3.1415927), g=(d-.33)/.16, rand=1.52+.07*exp(-g*g)-.1*smoothstep(.4,.8,d)+.6*smoothstep(.8,1.6,d);
        diffuseColor.a*=smoothstep(rand-.03,rand-.22,acos(clamp(k.y*.55+k.z*.835,-1.,1.))); #include <opaque_fragment>`.replace(' #include', '\n#include'));
    };
    const gruppe = (muster, dy) => { const g = new T.Group(), netze = new Set(); M.liste.filter(t => muster.test(t.name)).forEach(t => { t.p.y -= dy; M.setze(t); netze.add(t.m); }); netze.forEach(q => { q.instanceMatrix.needsUpdate = true; g.add(q); H.dazu(q); }); szene.add(g); g.visible = false; return g; };
    const haut = new T.InstancedMesh(schaedel.geometry, kopfhaut, 1), kralle = gruppe(/^(Kralle|Stift|Feder)/, 8), gummi = gruppe(/^Spirale/, -8), bueste = gruppe(/^(Bueste|Schaedel|Kiefer)/, 20), buerste = gruppe(/^(?!Kralle|Stift|Feder|Spirale|Bueste|Schaedel|Kiefer)/, 0), bAlt = bueste.children.find(m => m !== schaedel).material, bStoff = bAlt.clone(), schaleA = M.liste.find(t => t.name === 'KralleA').m, schaleB = M.liste.find(t => t.name === 'KralleB').m;

    // Die Büste blendet an ihrem Platz ein, sonst sähe man den Kopf ohne Haar
    bStoff.onBeforeCompile = bAlt.onBeforeCompile; bStoff.transparent = true; bueste.children.forEach(m => { m.material = bStoff; }); M.liste.find(t => t.name === 'Kiefer').m.visible = false; // von hinten stört das Kinn nur
    haut.instanceMatrix = schaedel.instanceMatrix; haut.scale.setScalar(1.006); haut.renderOrder = 2; haut.frustumCulled = false; bueste.add(haut);

    // ---- Zustand
    const KR = { w: -.75, r: .87, k: .165, n: .75, g: .64, a: .04 }, vx = new V3(), vy = new V3(), vz = new V3(), mat = new T.Matrix4();
    let t = null, vorher = 0, uhr = 0, alteBuerste = '', blick = [0, 0], blickZiel = [0, 0], letzteRegung = 0, basis = null, wahl = null, wahlStart = 0, dicht = 1;
    const maus = { an: 0, soll: 0, p: new V3(), q: new V3(), v: new T.Vector2(), nx: 0, ny: 0 }, C = new T.Color(), C2 = new T.Color(), mische = (a, c, x) => { C.set(a).lerp(C2.set(c), x); return C; }, fest = $('.fest'), vorhang = $('.vorhang'), H0 = new V3(), fahrtQ = Fahrt(QUER), fahrtH = Fahrt(HOCH);
    const paar = (L, t, k) => { let i = 0; while (i < L.length - 1 && t > L[i + 1][k]) i++; return i; };
    faerbe = name => { const jetzt = performance.now(); if (wahl) { basis = wahl; H.setzeTon(U.uTonA, TON[basis]); H.setzeTon(U.uTonB, TON[basis]); } wahl = name; H.setzeTon(U.uTonC, TON[name]); U.uWahl.value = 0; wahlStart = jetzt; letzteRegung = jetzt; b.wecke(); };

    // ---- Eröffnung: eine Strähne schwingt über den Bildschirm und zieht den Vorhang auf
    const auf = { an: D.classList.contains('auftakt'), start: 0, p: 0, tempo: 1, rand: null };
    const eile = () => { if (auf.an) auf.tempo = 7; };
    ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, eile, { passive: true }));
    const auftakt = dt => {
      auf.p = Math.min(1, auf.p + dt / 2700 * auf.tempo); const p = auf.p, w = canvas.clientWidth, h = canvas.clientHeight, kam = (w / h > 1.05 ? fahrtQ : fahrtH)(0), halb = Math.tan(13 * Math.PI / 180) * (kam[3] - 1) * w / h;
      auf.rand = y => { const q = klemm(p / .72 - (5.2 - y) * .024), e = q * q * (3 - 2 * q) * .75 + q * .25; return kam[0] + mix(-halb - 1.7, halb + 2.6, e) + Math.sin(y * .85 + p * 5.5) * (.28 + 1.1 * Math.sin(Math.PI * q)) * .55; };
      const P = []; for (let i = 0; i <= 26; i++) { const y = 5.2 - 10.4 * i / 26; H0.set(auf.rand(y), y, 1).project(kamera); P.push(`${((H0.x * .5 + .5) * w).toFixed(1)}px ${((.5 - H0.y * .5) * h).toFixed(1)}px`); }
      vorhang.style.clipPath = `polygon(${P.join()},200vw 130%,200vw -30%)`;
      H0.set(auf.rand(-1.5), -1.5, 1).project(kamera); auf.schrift = klemm(H0.x * .5 + .42);
      H.fuelle('strich', { x: p * 9, rand: auf.rand }); if (p === 1) { auf.an = false; auf.schrift = 1; D.classList.remove('auftakt'); }
    };

    // ---- Alles als reine Funktion von t
    const stelle = (t, sek) => {
      const w = canvas.clientWidth, h = canvas.clientHeight, quer = w / h > 1.05, K = (quer ? fahrtQ : fahrtH)(t), nah = weich(.215, .262, t) * (1 - weich(.332, .372, t)), v = w / h; K[3] *= quer ? Math.max(1, 1.6 / v) ** (.75 * (1 - nah)) : Math.max(.72, .462 / v) ** (.8 * (1 - nah)); K[4] += blick[0] * (3.5 - nah * 2); K[5] += blick[1] * 2;
      stelleKamera(kamera, K, w, h); kamera.near = K[3] < 5 ? .05 : 1; kamera.far = K[3] < 5 ? 40 : 80; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld(); U.uPx.value = 2 * Math.tan(13 * Math.PI / 180) / b.r.domElement.height; U.uProj.value.set(kamera.projectionMatrix.elements[10], kamera.projectionMatrix.elements[14]);
      H.nah(K[3] < 4.5); b.linse = nah > .02 ? [K[3], nah * .55] : null;
      // Haarform
      const F = FORMEN.find(f => t < f[3]) || FORMEN.at(-1); if (auf.an) H.stelle('strich', 'welle', weich(.6, 1, auf.p)); else H.stelle(F[0], F[1], klemm((t - F[2]) / (F[3] - F[2]))); U.uBund.value = F[1] === 'h' ? 1 : 0;
      // Rundbürste
      const by = mix(1.25, -1.5, weich(.122, .19, t)), an = weich(.104, .122, t) * (1 - weich(.19, .212, t)), da = weich(.07, .108, t), los = weich(.196, .228, t); buerste.visible = t > .07 && t < .228;
      if (buerste.visible) { buerste.position.set(1.06 + (1 - da) * 6 + los * 3.4, by - los * 3.2 + (1 - da) * 1.4, -.66 - (1 - da) * .4); buerste.rotation.set(by * 2.1 + (1 - da) * 2, 0, (1 - da) * .5 - los * .5); }
      const bs = by.toFixed(3) + an.toFixed(3); if (bs !== alteBuerste && t < .41) { alteBuerste = bs; H.fuelle('vorhang', { y: by, an }); }
      // Haargummi am Zopf
      const gy = mix(-5.4, -1.86, weich(.525, .556, t)) - 4 * weich(.588, .612, t); gummi.visible = t > .525 && t < .612; gummi.position.set(0, gy, 0); gummi.rotation.set(.1, t * 30, .06);
      // Büste kommt von unten, das Haar legt sich um den Kopf
      const bu = weich(.766, .812, t) * (1 - weich(.866, .898, t)); bueste.visible = bu > 0; bStoff.opacity = kopfhaut.opacity = bu; U.uAnsatz.value = weich(.762, .8, t) * (1 - weich(.872, .9, t)); bueste.children.forEach(m => { m.userData.schatten = -8.5 * (1 - bu); }); U.uFlug.value = 1 - .75 * weich(.76, .8, t);
      // Haarkralle greift in die äußere Windung des Dutts
      const kd = weich(.792, .824, t), kw = weich(.852, .874, t), zu = weich(.818, .832, t) * (1 - weich(.846, .856, t)), q = 1 - kd + kw; kralle.visible = t > .792 && t < .874; kralle.scale.setScalar(KR.g);
      if (kralle.visible) { const { B0, welt } = H.KOPF, p = welt(KR.r + q * 3.4, KR.w, KR.k + q * 2.4), Y = welt(Math.sin(KR.n), KR.w, Math.cos(KR.n)); vx.fromArray(welt(1, KR.w + Math.PI / 2, 0)); vy.fromArray(Y); vz.crossVectors(vx, vy); kralle.quaternion.setFromRotationMatrix(mat.makeBasis(vx, vy, vz)); kralle.rotateY(q * .9); kralle.rotateZ(q * .5); kralle.position.set(B0[0] + p[0], B0[1] + p[1], B0[2] + p[2]); schaleA.rotation.x = KR.a + .55 * (1 - zu); schaleB.rotation.x = -schaleA.rotation.x; }
      // Farbe von der Wurzel zur Spitze
      if (!basis) { const i = paar(FARBEN, t, 1), A = FARBEN[Math.max(0, i - 1)], B = FARBEN[i]; H.setzeTon(U.uTonA, TON[A[0]]); H.setzeTon(U.uTonB, TON[B[0]]); U.uLauf.value = klemm((t - B[1]) / (B[2] - B[1])); }
      // Raum
      const r = paar(RAUM, t, 0), R0 = RAUM[Math.max(0, r - 1)], R1 = RAUM[r], x = weich(R1[0], R1[1], t), css = i => mische(R0[i], R1[i], x).getStyle(); fest.style.setProperty('--grund', css(2)); fest.style.setProperty('--mitte', css(3)); D.style.setProperty('--schrift', x > .5 ? R1[4] : R0[4]);
      mische(R0[3], R1[3], x); U.uRaum.value.set(C.r, C.g, C.b); mische(R0[5], R1[5], x); H.wand.material.uniforms.uF.value.set(C.r, C.g, C.b); H.wand.material.uniforms.uK.value = .44 * (1 - nah); H.wand.visible = nah < .98; fest.style.setProperty('--lx', (50 + K[7] * 100).toFixed(1) + '%');
      U.uZeit.value = sek; U.uMaus.value.set(maus.p.x, maus.p.y, .16 + K[3] * .042, maus.an * (1 - .55 * nah) * (1 - .8 * an)); U.uZug.value.copy(maus.v);
      schrift(t, auf.an ? auf.schrift || 0 : 1);
    };
    b.male = () => { H.schatten(); if (b.linse) linse(...b.linse); else { b.r.setClearColor(0, 0); b.r.render(szene, kamera); } };

    const ziel = () => { const r = strecke.getBoundingClientRect(); return klemm(-r.top / Math.max(1, r.height - innerHeight)); };
    b.zeichne = jetzt => {
      const echt = jetzt - (vorher || jetzt), dt = Math.min(64, echt); vorher = jetzt; const z = ziel(); if (t === null) { t = z; letzteRegung = jetzt; } if (z !== t) letzteRegung = jetzt; t += (z - t) * (1 - Math.exp(-echt / 110)); if (Math.abs(z - t) < .00003) t = z;
      const leben = 1 - weich(24000, 28000, jetzt - letzteRegung); uhr += dt * .001 * leben; if (auf.an) { if (z > .004) eile(); auftakt(dt); }
      for (const k of [0, 1]) blick[k] += (blickZiel[k] - blick[k]) * (1 - Math.exp(-dt / 260));
      if (wahl) U.uWahl.value = weich(0, 1, (jetzt - wahlStart) / 1500);
      // Maus streicht durchs Haar
      H0.set(maus.nx, -maus.ny, .5).unproject(kamera).sub(kamera.position).normalize(); const vor = kamera.getWorldDirection(maus.q), F = b.linse ? b.linse[0] : kamera.position.length(); H0.multiplyScalar(F / Math.max(.2, H0.dot(vor))).add(kamera.position);
      const k = 1 - Math.exp(-dt / 70), ax = maus.p.x, ay = maus.p.y; maus.p.lerp(H0, maus.an < .02 ? 1 : k); const g = maus.an < .02 ? 0 : 1, s = K => Math.max(-.42, Math.min(.42, K)); maus.v.x += (s((maus.p.x - ax) * 5 * g) - maus.v.x) * k * .7; maus.v.y += (s((maus.p.y - ay) * 5 * g) - maus.v.y) * k * .7; maus.soll *= Math.exp(-dt / 900); maus.an += (maus.soll - maus.an) * k * .6;
      if (b.stufe < .75 && dicht === 1) H.dichte(dicht = .6);
      stelle(t, uhr); const weiter = leben > 0 || t !== z || auf.an; if (!weiter) vorher = 0; return weiter;
    };
    const regung = (x, y) => { maus.nx = x / innerWidth * 2 - 1; maus.ny = y / innerHeight * 2 - 1; maus.soll = 1; letzteRegung = performance.now(); b.wecke(); };
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || strecke.getBoundingClientRect().bottom < 0) return; blickZiel = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; regung(e.clientX, e.clientY); }, { passive: true });
    addEventListener('touchmove', e => { const f = e.touches[0]; if (f && strecke.getBoundingClientRect().bottom > 0) regung(f.clientX, f.clientY); }, { passive: true });
    addEventListener('scroll', b.wecke, { passive: true });

    // Sprung zu den Farben: liegt mitten in der Bühne
    const gehe = i => scrollTo({ top: strecke.offsetTop + MITTE[i] * (strecke.offsetHeight - innerHeight), behavior: 'instant' });
    $$('a[href="#farbe"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); eile(); gehe(2); history.replaceState(null, '', '#farbe'); knoepfe[1].focus({ preventScroll: true }); })); if (location.hash === '#farbe') { auf.p = .97; gehe(2); }
    if (scrollY > 40) auf.p = .97;

    window.seite = { b, momente: MITTE, stand: x => { auf.an = false; D.classList.remove('auftakt'); t = x; blick = [0, 0]; maus.an = 0; stelle(x, 0); b.male(); } };
    H.nah(true); b.r.compile(szene, kamera); H.nah(false); b.r.compile(szene, kamera); if (auf.an) { stelle(ziel(), 0); auftakt(0); }
    b.wecke();
  })().catch(e => { console.warn('3D', e); still(); });
})();
