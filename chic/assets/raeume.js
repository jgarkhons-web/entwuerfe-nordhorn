// Raum B: Saum mit Nadel und Nähfuß. Raum C: Maßband. Raum D: Knopf wird angenäht.
window.Raeume = (St, haus, { klein = false } = {}) => {
  const { T, gitter, netz, denim, weich, klemm, stiche, stichForm, garn, faden } = St, { sin, cos, exp, sqrt, floor, ceil, min, max, abs, PI, hypot } = Math, v3 = (x, y, z) => new T.Vector3(x, y, z), GARN = garn();
  const lack = (farbe, rau = .22) => new T.MeshPhysicalMaterial({ color: farbe, roughness: rau, clearcoat: 1, clearcoatRoughness: .08 });
  const schattenboden = (s, y, farbe, kraft) => { const m = new T.Mesh(new T.PlaneGeometry(500, 500), new T.ShadowMaterial({ color: farbe, opacity: kraft })); m.rotation.x = -PI / 2; m.position.y = y; m.receiveShadow = true; s.add(m); };
  const rundeck = (a, c, r) => { const s = new T.Shape(); s.moveTo(-a + r, -c); s.lineTo(a - r, -c); s.quadraticCurveTo(a, -c, a, -c + r); s.lineTo(a, c - r); s.quadraticCurveTo(a, c, a - r, c); s.lineTo(-a + r, c); s.quadraticCurveTo(-a, c, -a, c - r); s.lineTo(-a, -c + r); s.quadraticCurveTo(-a, -c, -a + r, -c); return s; };
  const block = (a, c, r, y0, y1, f, stoff) => { const g = new T.ExtrudeGeometry(rundeck(a - f, c - f, r), { depth: y1 - y0 - 2 * f, bevelThickness: f, bevelSize: f, bevelSegments: 6, curveSegments: 14 }); g.rotateX(-PI / 2); g.translate(0, y0 + f, 0); const m = new T.Mesh(g, stoff); m.castShadow = m.receiveShadow = true; return m; };

  // ================= B Saum: Nährichtung x, Nadel bei 0/0. Der Stoff liegt mit der linken (hellen) Seite oben, der Umschlag zeigt die blaue.
  const B = haus.raum({ licht: [-17, 30, 20] });
  { const s = B.s, bett = new T.Group(); s.add(bett); bett.add(block(46, 9.2, 2.2, -7, -.37, .9, lack(0xffc21a))); const platte = haus.teil('Platte'); platte.position.y = -.02; bett.add(platte); schattenboden(s, -7, 0x14284f, .3);
    const R1 = .13, R2 = .37, C2 = 10.9, C1 = C2 + PI * R2 + 2.4, ENDE = C1 + PI * R1 + .85, cs = []; const reihe = (a, e, n) => { for (let i = 0; i < n; i++) cs.push(a + (e - a) * i / n); };
    reihe(-9, -2.4, 5); reihe(-2.4, 0, 8); reihe(0, C2 - .6, 12); reihe(C2 - .6, C2, 2); reihe(C2, C2 + PI * R2, 12); reihe(C2 + PI * R2, C1, 9); reihe(C1, C1 + PI * R1, 8); reihe(C1 + PI * R1, ENDE, 5); cs.push(ENDE);
    const NX = klein ? 54 : 90, t = gitter(NX, cs.length), stoff = denim({ wasch: .15 }); s.add(netz(t, stoff)); const xs = i => -34 + 68 * i / (NX - 1), rampe = (c, a, l) => min(1, max(0, (c - a) / l));
    const lege = xf => { for (let i = 0; i < NX; i++) { const x = xs(i), f = 1 - weich(xf - 6, xf + 6, x), a1 = PI * weich(0, .62, f), a2 = PI * weich(.3, 1, f); let z = 0, y = 0, vor = 0;
      for (let j = 0; j < cs.length; j++) { const c = cs[j], k = (j * NX + i) * 3; if (c < 0) { const w = min(PI / 2, -c / 1.5); z = -9 - 1.5 * sin(w); y = -1.5 * (1 - cos(w)) - max(0, -c - 1.5 * PI / 2); t.P[k + 1] = y; t.P[k + 2] = z; } else { if (c <= C2) { z = -9 + c; y = 0; } else { const d = c - vor, a = a2 * rampe(c - d / 2, C2, PI * R2) + a1 * rampe(c - d / 2, C1, PI * R1); z += cos(a) * d; y += sin(a) * d; }
        const ruhe = (1 - exp(-((c - 9) ** 2) / 9)) * weich(0, 3, c) * (c < C2 ? 1 : 0); t.P[k + 1] = y + .02 + ruhe * (.22 * (1 + sin(.55 * x + .5 * c)) * weich(9, 2, c) + .10 * (1 + sin(1.1 * x - .8 * c)) * (1 - f)); t.P[k + 2] = z; } vor = c;
        t.P[k] = x; t.W[k] = x; t.W[k + 1] = -c; t.W[k + 2] = c > C2 ? max(exp(-(((c - C2 - PI * R2 / 2) / .5) ** 2)) * 1.1, exp(-(((c - C1 - PI * R1 / 2) / .35) ** 2)), .55 * exp(-(((c - C1 + 1.0) / .3) ** 2))) : 0; } } t.fertig(); };
    // Fransen an der offenen Schnittkante: einzelne weiße Schussfäden
    const NF = klein ? 160 : 340, fr = stiche(NF, stichForm(1.1, .035, .5), new T.MeshStandardMaterial({ color: 0xe8ecf4, roughness: .9 })); s.add(fr); const rnd = i => { const x = sin(i * 91.7 + 3.1) * 43758.5; return x - floor(x); };
    const naht = stiche(40, stichForm(1.04, .16), GARN), fuss = haus.teil('Fuss'), nadel = haus.teil('Nadel'), f1 = faden(26, .075, { drall: 9 }), f2 = faden(18, .075, { drall: 9 }); s.add(naht, fuss, nadel, netz(f1, GARN), netz(f2, GARN));
    const YS = 2 * R2 + .03, P = 1.16, X = v3(1, 0, 0), Y = v3(0, 1, 0), pp = v3(), rr = v3(); let merk = null;
    // n: Zahl der genähten Stiche (gebrochen), xf: bis wohin der Umschlag gelegt ist, fuss: 0 oben, 1 abgesenkt
    B.stelle = ({ n, xf, tief }) => {
      if (xf !== merk) { lege(xf); merk = xf; let k = 0; for (let i = 0; i < NF; i++) { const x = -20 + 54 * i / NF + rnd(i), f = 1 - weich(xf - 6, xf + 6, x); if (f > .22) continue; fr.setze(k++, pp.set(x, .09 + .1 * rnd(i + 5), -9 + ENDE + .42 - f * 2), rr.set((rnd(i + 1) - .5) * .9, .25 * (rnd(i + 2) - .4), 1), Y, .7 + .7 * rnd(i + 3)); } fr.fertig(k); }
      const g = floor(n), q = n - g, vorschub = (g + weich(0, .46, q)) * P, rest = vorschub - g * P, h = cos(2 * PI * (q - .22)); stoff.U.uSchub.value.x = vorschub;
      let k = 0; for (let j = 0; j < g && j < 34; j++) naht.setze(k++, pp.set(-(j + .5) * P - rest + (q >= .46 ? 0 : 0), YS + .02, 0), X, Y); naht.fertig(k);
      fuss.position.y = YS + (1 - tief) * 3.6; const ny = tief < 1 ? 3.4 + (1 - tief) * 2 : 1.05 + 2.35 * h; nadel.position.y = ny; const oehr = ny + .75;
      const pts = [], o = v3(0, oehr, .10); for (let i = 0; i < 26; i++) { const a = i / 25; pts.push(a < .12 ? v3(0, oehr, .02 + a * 1.3) : v3(.10 * sin(a * 5), oehr + (a - .12) * 21, .18 + .55 * weich(.12, .42, a) + .25 * sin(a * PI))); } f1.lege(pts);
      const e = v3(-rest, YS + .05, 0), p2 = [], sch = tief * klemm(h * .5 + .5); for (let i = 0; i < 18; i++) { const a = i / 17; if (n < .02) { p2.push(v3(.1 + a * 1.2, oehr - a * 3.4 + a * a * .9, .12 + a * 2.2)); continue; } const m = 1 - a; p2.push(v3(m * m * e.x + 2 * m * a * (e.x * .5 - .5 * sch) + a * a * 0, m * m * e.y + 2 * m * a * (e.y * .4 + oehr * .6) + a * a * oehr, 2 * m * a * .7 * sch + a * a * .02)); } f2.lege(p2);
    };
  }

  // ================= C Maßband: rollt nach rechts ab. Reste der Spirale werden kleiner, die Zahlen laufen weiter.
  const C = haus.raum({ licht: [-14, 30, 20] });
  { const s = C.s, CM = 3, TH = .17, X0 = -31, LAUF = 26, WIND = klein ? 7 : 11, JE = klein ? 30 : 48, N = LAUF + WIND * JE + 1; schattenboden(s, 0, 0x07142f, .42);
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = klein ? 1024 : 2048; const E = c.width / 2048; x.scale(E, E);
    for (let z = 0; z < 8; z++) { const y = z * 256, hell = z < 4; x.fillStyle = hell ? '#ffd23a' : '#ff8a1f'; x.fillRect(0, y, 2048, 256); x.fillStyle = '#14223f'; x.fillRect(0, y + 5, 2048, 3); x.fillRect(0, y + 248, 2048, 3);
      for (let i = 0; i < 160; i++) { const h = i % 10 === 0 ? 0 : i % 5 === 0 ? 62 : 38; if (h) { x.fillRect(i * 12.8 - 1.6, y + 8, 3.2, h); x.fillRect(i * 12.8 - 1.6, y + 248 - h, 3.2, h); } else { x.fillRect(i * 12.8 - 2.6, y + 8, 5.2, 84); x.fillRect(i * 12.8 - 2.6, y + 164, 5.2, 84); } }
      x.font = '92px Arch, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i <= 16; i++) { const n = (z % 4) * 16 + i; if (n) x.fillText(n, i * 128, y + 131); } }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = klein ? 4 : 12; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.wrapS = T.RepeatWrapping;
    const m = new T.MeshPhysicalMaterial({ roughness: .42, clearcoat: .35, clearcoatRoughness: .3, side: T.DoubleSide }), U = { uBand: { value: tex } };
    m.onBeforeCompile = q => { Object.assign(q.uniforms, U); q.vertexShader = 'attribute vec3 lage; varying vec3 vL;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvL=lage;');
      q.fragmentShader = 'uniform sampler2D uBand; varying vec3 vL;\n' + q.fragmentShader.replace('#include <color_fragment>', `float la=vL.x/${(16 * CM).toFixed(1)}, zeile=mod(floor(la),4.); vec2 gx=vec2(dFdx(la),dFdx(vL.y)/8.), gy=vec2(dFdy(la),dFdy(vL.y)/8.);
        vec3 fo=textureGrad(uBand,vec2(fract(la),1.-(zeile+vL.y)/8.),gx,gy).rgb, fu=textureGrad(uBand,vec2(fract(la),1.-(5.+zeile-vL.y)/8.),gx,gy).rgb; diffuseColor.rgb=vL.z>.5?fo:vL.z<-.5?fu:vec3(.93,.60,.10);`); };
    const g = new T.BufferGeometry(), Pp = new Float32Array(N * 24), Nn = new Float32Array(N * 24), Ll = new Float32Array(N * 24), ix = []; for (let i = 0; i < N - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 8 + k * 2, d = a + 8; ix.push(a, a + 1, d, a + 1, d + 1, d); }
    for (const [n, a] of [['position', Pp], ['normal', Nn], ['lage', Ll]]) { const q = new T.BufferAttribute(a, 3); q.setUsage(T.DynamicDrawUsage); g.setAttribute(n, q); } g.setIndex(ix); s.add(netz(g, m));
    const klemme = haus.teil('Klemme'); s.add(klemme); klemme.rotation.y = PI;
    // Kleinkram auf dem Tisch: Stecknadeln, Knöpfe, Nieten, Schneiderkreide
    const dinge = new T.Group(); s.add(dinge); const lege = (n, p, e, gr = 1) => { const o = haus.teil(n); o.position.set(...p); o.rotation.set(...e); o.scale.setScalar(gr); dinge.add(o); return o; };
    [[-9, 7.2, .5], [-2.5, 9.4, 2.2], [3.2, 7.6, -.7], [9.5, 9.6, 1.2], [15, -8, .3], [7, -7.6, 2.4], [-14, 8.5, 3.6]].forEach(([a, z, d]) => lege('Stecknadel', [a, .42, z], [PI / 2, 0, d]).rotation.set(PI / 2 - .055, 0, d));
    lege('Vierloch', [13.5, .43, 7.4], [0, .4, 0], .8); lege('Vierloch', [-6, .43, -7.8], [0, .9, 0], .62); lege('Jeansknopf', [20.5, .42, 6.4], [-PI / 2, 0, .5], .9); lege('Jeansknopf', [-13, .42, -7], [-PI / 2, 0, 1.7], .9); lege('Niete', [6.6, .2, 10.4], [-PI / 2, 0, 0]); lege('Niete', [9.2, .2, 6.2], [-PI / 2, 0, 0]);
    { const k = new T.Shape(); k.moveTo(-2.6, -1.5); k.quadraticCurveTo(0, -2.1, 2.6, -1.5); k.quadraticCurveTo(1.9, .9, 0, 2.6); k.quadraticCurveTo(-1.9, .9, -2.6, -1.5); const o = new T.Mesh(new T.ExtrudeGeometry(k, { depth: .5, bevelThickness: .22, bevelSize: .25, bevelSegments: 5, curveSegments: 20 }), new T.MeshStandardMaterial({ color: 0xf3f6fb, roughness: .95 })); o.rotation.set(-PI / 2, 0, .5); o.position.set(0, .25, -8.2); o.castShadow = o.receiveShadow = true; dinge.add(o); }
    C.stelle = ({ weit, uhr = 0 }) => { // weit: wie weit das Band schon liegt
      const lang = weit - X0, R = sqrt(max(4, 23 - lang * TH / PI)), setz = (i, px, py, nx, ny, a) => { for (let k = 0; k < 8; k++) { const j = (i * 8 + k) * 3, z = k & 1 ? 2.5 : -2.5, f = k >> 1, o = f === 0 ? .055 : f === 1 ? -.055 : (k & 1 ? -.055 : .055), zz = f === 2 ? 2.5 : f === 3 ? -2.5 : z; Pp[j] = px + nx * o; Pp[j + 1] = py + ny * o; Pp[j + 2] = zz; const vz = f === 0 ? 1 : f === 1 ? -1 : 0; Nn[j] = nx * vz; Nn[j + 1] = ny * vz; Nn[j + 2] = f === 2 ? 1 : f === 3 ? -1 : 0; Ll[j] = a; Ll[j + 1] = f < 2 ? (z + 2.5) / 5 : .5; Ll[j + 2] = vz; } };
      for (let i = 0; i <= LAUF; i++) { const a = lang * i / LAUF, d = lang - a, w = .20 * weich(1, 7, d) * weich(0, 5, a); setz(i, X0 + a, .07 + w * (1 + sin(a * .42 + 1)), -w * .42 * cos(a * .42 + 1), 1, a); }
      let w = 0, a = lang; for (let i = 1; i <= WIND * JE; i++) { w += 2 * PI / JE; const r = R - TH * w / 2 / PI; a += r * 2 * PI / JE; const lo = i > (WIND - .3) * JE ? .0 : 0; setz(LAUF + i, weit + r * sin(w), .07 + R - r * cos(w) + lo, -sin(w), cos(w), a); }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.lage.needsUpdate = true; klemme.position.set(X0 + .5, .2, 0);
    };
  }

  // ================= D Knopf: Bundende aus Denim, vier Löcher, Faden über Kreuz
  const D = haus.raum({ licht: [-14, 32, 16] });
  { const s = D.s, A = 24, CC = 6.6, RC = 3.4, XM = -15.6, d0 = [[.6, -.75], [.14, -.7], [0, -.45], [0, -.1], [.05, .12], [.16, .27], [.34, .36], [.62, .41], [.82, .36], [1.0, .29], [1.18, .36], [1.5, .43], [2.1, .46], [2.7, .47], [3.35, .47]], JE = 11, KA = 26, KB = 12, nu = 2 * (KA + KB) + 4 * JE + 1; schattenboden(s, -.75, 0x5a1c00, .36);
    const rand = d => { const p = [], a = A - RC, c = CC - RC, r = RC - d; const ecke = (cx, cz, w0) => { for (let i = 0; i < JE; i++) { const w = w0 + PI / 2 * i / (JE - 1); p.push([cx + r * cos(w), cz + r * sin(w)]); } }, kante = n => p.push(['k', n]); ecke(a, c, 0); kante(KA); ecke(-a, c, PI / 2); kante(KB); ecke(-a, -c, PI); kante(KA); ecke(a, -c, 1.5 * PI); kante(KB); const q = []; p.forEach((e, i) => { if (e[0] !== 'k') { q.push(e); return; } const u = p[i - 1], v = p[(i + 1) % p.length]; for (let j = 1; j <= e[1]; j++) q.push([u[0] + (v[0] - u[0]) * j / (e[1] + 1), u[1] + (v[1] - u[1]) * j / (e[1] + 1)]); }); q.push(q[0]); return q; };
    const t = gitter(nu, d0.length, { ring: true, um: true }), stoff = denim({ wasch: .1 }), welle = (x, z) => .10 * sin(x * .5 + z * .3) + .06 * sin(z * .9 - x * .2); s.add(netz(t, stoff));
    d0.forEach(([d, y], j) => rand(d).forEach(([x, z], i) => { const k = (j * nu + i) * 3; t.P[k] = x + XM; t.P[k + 1] = y + (y > 0 ? welle(x, z) : 0); t.P[k + 2] = z; t.W[k] = z; t.W[k + 1] = x; t.W[k + 2] = d < .5 && y > -.5 ? 1 : d > 1.05 && d < 1.6 ? .5 : .05; })); t.fertig();
    const f = gitter(40, 14, { um: true }); for (let j = 0; j < 14; j++) for (let i = 0; i < 40; i++) { const k = (j * 40 + i) * 3, x = (i / 39 * 2 - 1) * (A - 3.3), z = (j / 13 * 2 - 1) * (CC - 3.3); f.P[k] = x + XM; f.P[k + 1] = .47 + welle(x, z); f.P[k + 2] = z; f.W[k] = z; f.W[k + 1] = x; f.W[k + 2] = .05; } f.fertig(); s.add(netz(f, stoff));
    const pf = rand(1), naht = stiche(130, stichForm(), GARN); s.add(naht); { const o = v3(), ri = v3(), Y = v3(0, 1, 0); let rest = .5, n = 0; for (let i = 0; i < pf.length - 1; i++) { const [a, c] = pf[i], [e, g] = pf[i + 1], l = hypot(e - a, g - c); while (rest < l && n < 130) { const k = rest / l, x = a + (e - a) * k, z = c + (g - c) * k; naht.setze(n++, o.set(x + XM, .33 + welle(x, z), z), ri.set(e - a, 0, g - c), Y); rest += 1.12; } rest -= l; } naht.fertig(n); }
    const YK = 1.55, knopf = haus.teil('Vierloch'); knopf.position.y = YK; s.add(knopf); const alt = haus.teil('Jeansknopf'), n1 = haus.teil('Niete'), n2 = haus.teil('Vierloch'), n3 = haus.teil('Niete'); alt.position.set(11.6, 1.35, 7.2); alt.rotation.set(-1.02, -.35, .5); n1.position.set(14.5, -.55, 2.4); n1.rotation.x = -PI / 2; n3.position.set(7.8, -.55, 10.6); n3.rotation.x = -PI / 2; n2.position.set(14.6, -.33, -5.4); n2.scale.setScalar(.72); s.add(alt, n1, n2, n3);
    const steg = faden(150, .13, { seg: 8 }), sp = []; for (let i = 0; i < 150; i++) { const w = i / 149 * 2 * PI * 5; sp.push(v3(cos(w) * .62, .5 + i / 149 * .72, sin(w) * .62)); } steg.lege(sp); s.add(netz(steg, GARN));
    const L = [[-.55, -.55], [.55, .55], [.55, -.55], [-.55, .55]], ZUEGE = 6, bah = Array.from({ length: ZUEGE }, () => { const q = faden(klein ? 26 : 40, .145), n = netz(q, GARN); s.add(n); return { q, n, alt: -1 }; }), nadel = haus.teil('Handnadel'); s.add(nadel); const OE = 6.2, YL = YK + .1, AUF = v3(0, 1, 0), ri = v3(), eye = v3(), qn = new T.Quaternion();
    nadel.geometry.computeBoundingBox(); const LANG = nadel.geometry.boundingBox.max.y, ZO = LANG * .91;
    // zug 0..6: jeder Zug kommt aus einem Loch hoch, wendet und geht ins Loch gegenüber
    D.stelle = ({ zug }) => {
      zug = min(ZUEGE - 1e-4, max(0, zug)); const j = floor(zug), f = zug - j; nadel.visible = zug > .0001 && zug < ZUEGE - .001;
      bah.forEach((o, i) => { o.n.visible = i < j || (i === j && f > .02); if (!o.n.visible) { o.alt = -1; return; } const kr = i % 2, sch = ((i >> 1) - 1) * .15, a = L[kr ? 2 : 0], e = L[kr ? 3 : 1], sx = kr ? .71 : .71, sz = kr ? .71 : -.71, H1 = v3(a[0] + sch * sx, YL, a[1] + sch * sz), H2 = v3(e[0] + sch * sx, YL, e[1] + sch * sz), hoch = .34 + (i >> 1 === 1 ? .10 : 0) + kr * .16;
        if (i === j) { // Nadel: hoch, wenden, hinunter
          const h1 = weich(0, .42, f), wende = weich(.36, .62, f), tief = weich(.58, 1, f), spitze = v3().lerpVectors(H1, H2, wende); spitze.x += sin(PI * wende) * 2.2; spitze.y = YL - .4 + 10.5 * h1 + sin(PI * wende) * 1.6 - tief * 0; const w = PI * (1 - wende); // w: PI = Spitze oben
          ri.set(sin(w) * .8, -cos(w), sin(w) * .35).normalize(); // Richtung zur Spitze
          if (f < .4) { ri.set(0, 1, 0); } const mitte = spitze; if (tief > 0 || wende > 0) { const ziel = v3(H2.x, YL + .6 + (1 - tief) * 3.2 - tief * (LANG + 1.6), H2.z), s1 = v3(H1.x, YL - .4 + 10.5, H1.z), o1 = v3().lerpVectors(s1, ziel, wende); o1.x += sin(PI * wende) * 4.5; o1.y += sin(PI * wende) * 2.5 + 0; mitte.copy(o1); }
          ri.set(sin(PI * wende) * .9, cos(PI * wende), sin(PI * wende) * .3).normalize(); nadel.quaternion.copy(qn.setFromUnitVectors(v3(0, -1, 0), ri)); nadel.position.copy(mitte); eye.copy(mitte).addScaledVector(ri, -ZO);
          const pts = [], n = o.q.nv, unter = eye.y < YL; if (f < .5 && unter) { o.n.visible = false; return; }
          const zu = weich(YL + 1.5, YL - LANG * .9, eye.y) * (wende > .9 ? 1 : 0), E2 = wende > .9 && unter ? H2 : eye, hh = wende > .9 && unter ? hoch + (1 - zu) * 5.5 : max(hoch, 1.2 * wende + 5 * sin(PI * wende) * .3); const c1 = v3(H1.x, H1.y + hh * 1.33, H1.z), c2 = v3(E2.x, E2.y + (unter ? hh * 1.33 : -1.5 * (1 - wende) + 2.2 * wende), E2.z + .2); for (let k = 0; k < n; k++) { const a2 = k / (n - 1), m = 1 - a2; pts.push(v3(0, 0, 0).addScaledVector(H1, m ** 3).addScaledVector(c1, 3 * m * m * a2).addScaledVector(c2, 3 * m * a2 * a2).addScaledVector(E2, a2 ** 3)); } o.q.lege(pts); o.alt = -1; }
        else if (o.alt !== 1) { const pts = [], n = o.q.nv; for (let k = 0; k < n; k++) { const u = k / (n - 1), q = v3().lerpVectors(H1, H2, u); q.y = YL - .35 + (hoch + .35) * (1 - (2 * u - 1) ** 6) ; pts.push(q); } o.q.lege(pts); o.alt = 1; } });
    };
  }
  return { B, C, D };
};
