// Automatenwand: jede Stellung ist eine reine Funktion von Scrollstelle t (0..1) und Uhr. Einheit 10 cm, Boden y=0, vorn = +z.
window.Automat = async (canvas, { klein = false } = {}) => {
  const T = THREE, { sin, cos, PI, min, max, abs, exp, hypot } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
  const b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const { szene, kamera, r } = b, Mu = Muster(T); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .98;
  b.studio([[[1.5, 9, 3], [9, 4], 6], [[-8, 3, 4], [1.6, 8], 8], [[8, 2.5, 3], [2, 7], 5.5], [[0, 2, 10], [7, 1.2], 2.2], [[0, -8, 2], [9, 9], .7]], 0x59606a);
  const druck = Mu.druck(), pap = o => new T.MeshStandardMaterial({ map: druck, roughness: .68, side: T.DoubleSide, ...o }), dN = pap({}), dF = pap({ emissiveMap: druck, emissive: 0xffd9a8, emissiveIntensity: .3 }); dN.userData.nah = true;
  const kachel = new T.MeshPhysicalMaterial({ map: Mu.kacheln(), roughness: .16, clearcoat: 1, clearcoatRoughness: .08 });
  const glas = new T.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: .03, transparent: true, opacity: .13, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3, depthWrite: false });
  const NAH = /^(Kruste|Kern|Wurst|Boot|Curry|Mayo|Zwiebel|Wuerfel|Tuete|Fritte|Klecks[MC])$/;
  const m = await Modell(b, window.MODELL, { eigene: { Druck: dN, DruckF: dF, Kachel: kachel, Glas: glas }, leucht: { Licht: [3.2, 2.35, 1.35], Neon: [1.02, .33, .02] }, fern: t => !NAH.test(t.art) });
  // Farben nachgestimmt: Farbe, Rauheit | Metall, Lack, Korn, Rille
  const FARBE = { Fritte: [1.2, .72, .19, .5], Kern: [1.05, .72, .40, .42], Kruste: [.70, .25, .035, .6], Mayo: [.98, .84, .50, .2], Zwiebel: [1, .98, .88, .2], Curry: [.62, .045, .004, .15], Wurst: [.30, .075, .022, .32], Fleisch: [.62, .29, .13, .5], Stahl: [.80, .80, .79, .3], Lack: [.93, .125, .005, .34] };
  m.stoffe.forEach((st, i) => { const f = FARBE[st.name]; if (f) m.U.uF.value[i].set(...f); if (st.name === 'Stahl') m.U.uG.value[i].w = .22; });
  const A = {}; m.liste.forEach(t => (A[t.art] ||= []).push(t)); for (const k in A) A[k].sort((a, c) => a.nr - c.nr);
  for (const [k, v] of [['Fritte', .5], ['Kern', .38], ['Kruste', .3], ['Mayo', .14], ['KlecksM', .14], ['Zwiebel', .3], ['Wuerfel', .3], ['Wurst', .16], ['Curry', .1], ['KlecksC', .1]]) A[k].forEach(t => m.licht(t, v)); // Licht, das durch Essen hindurchscheint
  // Sitz nachbessern: Schale etwas breiter, Pommes bleiben innerhalb der Tüte, Zwiebeln liegen auf der Mayo
  A.Boot[0].s.z = 1.24;
  for (const f of A.Fritte) { const u = new T.Vector3(0, -.52 * f.s.y, 0).applyQuaternion(f.q); for (let n = 0; n < 40; n++) { const y = f.p.y + u.y, frei = .03 + .63 * y / 2.05 - .075; if (Math.hypot(f.p.x - 50 + u.x, f.p.z + u.z) <= frei) break; f.p.x = 50 + (f.p.x - 50) * .95; f.p.z *= .95; } }
  for (const w of A.Wuerfel) { const k = .8; w.p.x = 50 + (w.p.x - 50) * k; w.p.z *= k; const d = Math.hypot(w.p.x - 50, w.p.z); w.p.y = 2.05 + .62 + .42 * (.13 + .87 * Math.max(0, 1 - (d / .36) ** 1.25)) + .015; }
  const auto = new T.Group(); szene.add(auto); for (const k in m.netze) if (m.netze[k].userData.fern) auto.add(m.netze[k]);

  // ---- Leuchtschrift auf dem Schild
  const wort = Schrift.punkte('DER HOLLÄNDER'), MS = 6.95 / wort.breite, SY = 8.02, roehre = new T.MeshBasicMaterial({ color: new T.Color(1, .8, .5).multiplyScalar(2.4), transparent: true }), rand = new T.MeshStandardMaterial({ color: 0xc23c04, roughness: .4, transparent: true }), schild = new T.Group();
  class Zug extends T.Curve { constructor(p) { super(); this.p = p; this.l = [0]; for (let i = 1; i < p.length; i++) this.l.push(this.l[i - 1] + p[i].distanceTo(p[i - 1])); } getPoint(u, o = V(0, 0, 0)) { const s = u * this.l.at(-1); let i = 1; while (i < this.p.length - 1 && this.l[i] < s) i++; return o.lerpVectors(this.p[i - 1], this.p[i], (s - this.l[i - 1]) / (this.l[i] - this.l[i - 1] || 1)); } getPointAt(u, o) { return this.getPoint(u, o); } }
  const lin = wort.linien.map(l => l.map(([x, y]) => [(x - wort.breite / 2) * MS, (y - 5) * MS]));
  for (const l of lin) { const lang = l.reduce((s, p, i) => i ? s + hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0, 0), n = max(2, Math.round(lang / (klein ? .07 : .035)));
    for (const [z, d, st, seg] of [[.05, .1, rand, 10], [.17, .042, roehre, 10]]) { const k = new Zug(l.map(p => V(p[0], p[1] + SY, z))); schild.add(new T.Mesh(new T.TubeGeometry(k, n, d, seg), st)); for (const e of [l[0], l.at(-1)]) { const q = new T.Mesh(new T.SphereGeometry(d, seg, 8), st); q.position.set(e[0], e[1] + SY, z); schild.add(q); } } }
  auto.add(schild);
  const scheinT = Mu.schein(lin.map(l => l.map(p => [p[0] + 4, p[1] + 1])), 8, 2, '#ff7a1c', .16, 14), schein = new T.Mesh(new T.PlaneGeometry(8, 2), new T.MeshBasicMaterial({ map: scheinT, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); schein.position.set(0, SY, .1); auto.add(schein);

  // ---- Licht und Schatten
  const sonne = new T.DirectionalLight(0xfff0dc, 3); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(klein ? 1024 : 2048); sonne.shadow.normalBias = .03; sonne.shadow.radius = 5; szene.add(sonne, sonne.target);
  const kante = new T.DirectionalLight(0xbcd4ff, .8); szene.add(kante, kante.target);
  const boden = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .34, color: 0x030a1c })); boden.rotation.x = -PI / 2; boden.receiveShadow = true; szene.add(boden);
  const hof = new T.Mesh(new T.PlaneGeometry(26, 26), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float a; void main(){vec2 q=abs(u)-vec2(.3,.34); float d=length(max(q,0.)); gl_FragColor=vec4(1.,.34,.05,a*pow(clamp(1.-d/.62,0.,1.),2.6));}' })); hof.position.set(0, 4.6, -3); auto.add(hof);

  // ---- Rechenhilfen
  const klemm = x => min(1, max(0, x)), ph = (t, a, e) => { const x = klemm((t - a) / (e - a)); return x * x * (3 - 2 * x); }, mix = (a, c, x) => a + (c - a) * x, zuf = n => { const x = sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const E = new T.Euler(), Q = (x, y, z, o = new T.Quaternion()) => o.setFromEuler(E.set(x, y, z)), p = V(0, 0, 0), q = new T.Quaternion(), q2 = new T.Quaternion(), s = V(1, 1, 1), NULL = V(0, 0, 0);
  const weg = l => l?.forEach(t => m.setze(t, t.p, t.q, NULL));
  // Stand einer Gruppe: Ort, Drehung, Größe; Teile sitzen relativ dazu
  const setz = (t, lok, lq, G, gr = 1) => { p.copy(lok).multiplyScalar(G.s).applyQuaternion(G.q).add(G.p); q.copy(G.q).multiply(lq); m.setze(t, p, q, s.copy(t.s).multiplyScalar(G.s * gr)); };
  const FK = 11, FP = 4, S = V(0, 5, 6), fach = n => V(-3.9 + 1.95 * (n % 4 + .5) - .235, 7.06 - 1.42 * ((n >> 2) + .5), 0);
  const ID = new T.Quaternion(), L = V(0, 0, 0), lq = new T.Quaternion(), G = { p: V(0, 0, 0), q: new T.Quaternion(), s: 1 };

  // ---- Klappen: antippen öffnet sie mit etwas Schwung
  const kl = [...Array(16)].map(() => ({ w: 0, v: 0, z: 0, bis: 0 })), licht = { an: 1 };
  const klappen = (t, uhr, dt) => {
    const takt = 1 - ph(t, .03, .08); let wach = false;
    for (let n = 0; n < 16; n++) {
      const k = kl[n]; if (k.bis && uhr > k.bis) { k.z = 0; k.bis = 0; }
      if (dt) { k.v += ((k.z - k.w) * 150 - k.v * 13) * dt; k.w += k.v * dt; if (k.w < 0) { k.w = 0; k.v *= -.35; } if (abs(k.v) > .002 || abs(k.z - k.w) > .002) wach = true; else k.w = k.z; }
      const u = (uhr * .42 + zuf(n) * 5) % 5, welle = u < 1 ? sin(PI * klemm(u)) ** .7 * (.35 + .5 * zuf(n + 9)) : 0;
      const auf = max(k.w, welle * takt, n === FK ? ph(t, .085, .125) : 0, n === FP ? ph(t, .855, .885) * (1 - ph(t, .93, .955)) : 0) * 1.75, r_ = Q(-auf, 0, 0, lq);
      m.setze(A.Klappe[n], A.Klappe[n].p, r_); m.setze(A.Scheibe[n], A.Scheibe[n].p, r_);
    } return wach;
  };
  const N16 = [...Array(16).keys()], inhalt = N16.map(n => ['Lade', 'Klein', 'Inhalt', 'Schale', 'Mini', 'Mitte'].flatMap(a => (A[a] || []).filter(t => t.nr === n)));

  const stelle = (t, uhr, blick, w, h, dt = 0, start = 1) => {
    const hoch = w / h < 1.05, fern = ph(t, .2, .27) * (1 - ph(t, .866, .91)), nacht = ph(t, .85, .93);
    let wach = klappen(t, uhr, dt);
    // Fächer leuchten, beim Start gehen sie reihum an
    for (const n of N16) { const an = klemm(start * 22 - n * .8 - 2), fl = an < 1 ? an * (.6 + .4 * sin(uhr * 60 + n)) : 1, v = fl * mix(.72, 1.9, nacht); m.licht(A.Rohr[n], fl * mix(1, 1.5, nacht)); m.licht(A.Innen[n], v * .8); inhalt[n].forEach(x => m.licht(x, v * .75)); }
    const neon = klemm(start * 6) * (start < .35 ? .55 + .45 * Math.sign(sin(start * 140)) : 1); m.licht(A.NeonA[0], neon * mix(.8, 1.3, nacht)); m.licht(A.NeonB[0], neon * mix(.8, 1.3, nacht)); roehre.color.setRGB(1, .8, .5).multiplyScalar(neon * mix(2, 2.8, nacht) + .15);
    schein.material.opacity = neon * mix(.55, 1, nacht) * (1 - fern); hof.material.uniforms.a.value = nacht * (1 - fern) * .62 * neon; dF.emissiveIntensity = mix(.32, .6, nacht);
    m.weg.value = fern; auto.visible = fern < .995; auto.position.z = -4 * fern; roehre.opacity = rand.opacity = 1 - fern; glas.opacity = .13;
    m.U.uLos.value = t < .43 ? ph(t, .262, .3) * (1 - ph(t, .395, .425)) : t < .6 ? ph(t, .43, .46) * (1 - ph(t, .515, .565)) : (.3 + .22 * (1 - ph(t, .685, .735) + ph(t, .775, .82))) * ph(t, .62, .65) * (1 - ph(t, .86, .87)); // Teile frei: eigene Verdeckung statt der im Verbund
    // Lade mit der Krokette
    const zug = ph(t, .115, .165) * 1.25, heb = ph(t, .2, .27); inhalt[FK].forEach(x => { if (x.art === 'Mini' || x.art === 'Mitte') m.setze(x, x.p, x.q, NULL); else m.setze(x, p.copy(x.p).setZ(x.p.z + zug)); });

    // ---- Krokette: schwebt heraus, fächert in Scheiben auf, schließt sich wieder
    if (t < .46) {
      const F = A.Mini.find(x => x.nr === FK), e = ph(t, .262, .315) * (1 - ph(t, .385, .425)), ab = ph(t, .4, .455);
      G.p.set(mix(F.p.x + .02, S.x, heb), mix(F.p.y, S.y, heb) + sin(PI * heb) * .5 + ab * 4.2, mix(F.p.z + zug, S.z, heb)); G.s = mix(.78, 1.42, heb); Q(heb * .16, mix(.12, -.2, heb) - ab * 1.4, mix(0, hoch ? .3 : .12, heb) + ab, G.q);
      A.Kruste.forEach((k, i) => { const c = A.Kern[i], x = k.p.x - 30, f = i - 3.5, y = e * sin(uhr * 1.1 + i * .8) * .025; L.set(x * (1 + e * 1.15), e * (.17 * cos(f * .62) - .08) + y, e * f * f * -.012); Q(e * sin(uhr * .7 + i) * .06, e * (-.95 + f * .07), 0, lq); setz(k, L, lq, G); setz(c, L, lq, G); });
    } else { weg(A.Kruste); weg(A.Kern); }

    // ---- Frikandel: Schichten schweben, landen aufeinander
    if (t > .41 && t < .645) {
      const rein = ph(t, .415, .465), los = 1 - ph(t, .515, .565), ab = ph(t, .6, .64), stufe = (a, d) => a * ph(los, d, d + .55);
      G.p.set(S.x + (1 - rein) * 6 - ab * 6.5, S.y - .3 - (1 - rein) * .6, S.z); G.s = hoch ? 1.18 : 1.5; Q(0, (1 - rein) * .9 + (hoch ? 1.02 : .14) - ab * .8, 0, G.q);
      const teil = (x, y, dreh = 0) => { L.copy(x.p); L.x -= 40; L.y += y + los * sin(uhr * .9 + y * 3) * .015; setz(x, L, Q(0, dreh, 0, lq), G); };
      teil(A.Boot[0], -stufe(.5, 0)); A.Wurst.forEach((x, i) => { L.copy(x.p); L.x -= 40; L.z += (i ? -1 : 1) * stufe(.1, .1); L.y -= stufe(.05, .1); setz(x, L, ID, G); }); teil(A.Curry[0], stufe(.28, .25)); teil(A.Mayo[0], stufe(.52, .35));
      A.Zwiebel.forEach((x, i) => { const y = stufe(1, .4); L.copy(x.p); L.x = (L.x - 40) * (1 + y * .06); L.z *= 1 + y * 1.5; L.y += y * (.68 + zuf(i) * .28) + y * sin(uhr + i) * .02; setz(x, L, q2.copy(x.q).premultiply(Q(y * i, y * 2 * zuf(i), 0, lq)), G); });
    } else ['Boot', 'Wurst', 'Curry', 'Mayo', 'Zwiebel'].forEach(k => weg(A[k]));

    // ---- Pommes: Etagen, zusammen, dann wird die Tüte zur Mühle
    if (t > .6 && t < .945) {
      const rein = ph(t, .605, .655), los = 1 - ph(t, .685, .735), mu = ph(t, .775, .835), heim = ph(t, .865, .925), stufe = (a, d) => a * ph(los, d, d + .5), Z = fach(FP);
      G.s = mix(1.12, .27, heim); G.p.set(mix(S.x, Z.x, heim), mix(S.y - 1.35 - (1 - rein) * 5, Z.y - .42, heim) + sin(PI * heim) * .6, mix(S.z, -.72, heim)); Q(0, (1 - rein) * -1.6 + (1 - mu) * .25 + mu * -.42 * (1 - heim), 0, G.q);
      const hub = V(0, 1.86, .2), neig = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -.3), kipp = PI * ph(t, .775, .825), TH = 2.05;
      L.set(0, mix(-stufe(.35, 0), 0, mu) + (1 - cos(kipp)) * TH / 2 + sin(kipp) * .5, 0); setz(A.Tuete[0], L, Q(kipp, .3 * (1 - mu), 0, lq), G);
      const dreh = uhr * .55 + (t - .78) * 16;
      A.Fritte.forEach((x, i) => {
        const e = stufe(1, .1 + .1 * zuf(i)); L.copy(x.p); L.x -= 50; const rr = 1 + e * .75; L.x *= rr; L.z *= rr; L.y += e * (.62 + .25 * zuf(i + 3)) + e * sin(uhr + i) * .02; q2.copy(x.q); let gr = 1;
        const v = ph(t, .77 + zuf(i) * .02, .82 + zuf(i) * .02); if (v > 0) {
          const fl = i % 4, k = i >> 2, a = dreh + fl * PI / 2; let ra, se, la, wi; // Holm, Außenleiste, Sprossen
          if (k < 2) [ra, se, la, wi] = [.5 + k * .74, 0, .8, 0]; else if (k < 4) [ra, se, la, wi] = [.72 + (k - 2) * .6, .38, .62, 0]; else [ra, se, la, wi] = [.42 + (k - 4) * .1, .19, .4, PI / 2];
          const zl = (k < 4 ? 0 : .05) + .02, W = V(ra * -sin(a) + se * cos(a), ra * cos(a) + se * sin(a), zl).applyQuaternion(neig).add(hub); L.lerp(W, v); L.z += sin(PI * v) * .5; L.y += sin(PI * v) * .3; q2.slerp(Q(0, 0, a + wi, lq).premultiply(neig), v); gr = mix(1, .74, v);
          s.set(1, 1, 1); p.copy(L).multiplyScalar(G.s).applyQuaternion(G.q).add(G.p); q.copy(G.q).multiply(q2); m.setze(x, p, q, s.set(gr, mix(x.s.y, la, v), gr).multiplyScalar(G.s));
        } else setz(x, L, q2, G);
      });
      const f = ph(t, .765, .8), hoeh = (x, a, d, i = 0) => { L.copy(x.p); L.x -= 50; const e = stufe(1, d); L.y += e * a + f * (3 + i); return e; };
      if (f < 1) { hoeh(A.KlecksC[0], 1.12, .25); setz(A.KlecksC[0], L, ID, G); hoeh(A.KlecksM[0], 1.42, .35); setz(A.KlecksM[0], L, ID, G); A.Wuerfel.forEach((x, i) => { const e = hoeh(x, 1.75 + zuf(i) * .5, .45, zuf(i)); L.x *= 1 + e; L.z *= 1 + e; setz(x, L, q2.copy(x.q).premultiply(Q(e * i, 0, e, lq)), G); }); } else ['KlecksC', 'KlecksM', 'Wuerfel'].forEach(k => weg(A[k]));
    } else ['Tuete', 'Fritte', 'KlecksC', 'KlecksM', 'Wuerfel'].forEach(k => weg(A[k]));
    m.fertig();

    // ---- Kamera und Licht
    const f = (hoch ? FH : FQ)(t), eng = klemm((w / h - 1.05) / .55); if (!hoch) f[3] *= mix(1.3, 1, eng); f[4] += blick[0] * 5; f[5] += blick[1] * 3; stelleKamera(kamera, f, w, h);
    const zx = f[0], zy = f[1], zz = f[2], nahS = klemm(1 - f[3] / 22), g = mix(8.5, 3.6, ph(t, .16, .24) * (1 - ph(t, .85, .9))); const c = sonne.shadow.camera; if (c.right !== g) { c.left = c.bottom = -g; c.right = c.top = g; c.near = 1; c.far = 40; c.updateProjectionMatrix(); }
    sonne.target.position.set(zx, zy, zz); sonne.position.set(zx - 6, zy + 11, zz + 11); sonne.intensity = mix(3.7, .16, nacht); kante.target.position.set(zx, zy, zz); kante.position.set(zx + 9, zy + 3, zz - 5); kante.intensity = mix(1.1, .6, nacht); szene.environmentIntensity = mix(.98, .27, nacht);
    boden.position.y = fern > .5 ? S.y - (t < .405 ? 3.2 : 1.95) : 0; boden.material.opacity = .34 * abs(1 - 2 * klemm(fern)) * (1 - nacht * .5) * (1 - .75 * ph(t, .1, .15) * (1 - ph(t, .4, .44))) * (fern > .5 && t < .405 ? 0 : 1);
    return wach || t < .09 || (t > .25 && t < .4) || (t > .44 && t < .56) || (t > .62 && t < .72) || (t > .76 && t < .94);
  };
  // [t, zielX, zielY, zielZ, abstand, drehung, höhe, neigung, versatzX, versatzY]
  const FQ = Fahrt([[0, 0, 4.72, 0, 26, -27, 5, 0, .215, .0], [.05, 0, 4.72, 0, 25, -24, 5, 0, .215, 0], [.105, 1.4, 4.3, .4, 13, 16, 4, 0, -.05, .02], [.165, 2.9, 3.75, 1.1, 7.6, 25, 14, 0, -.29, 0], [.2, 2.9, 3.8, 1.5, 7.2, 20, 15, 0, -.28, 0], [.285, 0, 5, 6, 8.2, 2, 7, 0, .0, -.13], [.33, 0, 5, 6, 7.4, 10, 8, 0, .0, -.13], [.385, -.1, 5.02, 6.1, 4.2, 30, 6, 0, 0, 0], [.47, 0, 5.1, 6, 11, -10, 20, 0, .19, .02], [.515, 0, 5.1, 6, 10.4, 6, 24, 0, .19, .02], [.575, .1, 5, 6, 4.9, 34, 33, 0, .06, .1], [.605, 0, 5, 6, 6, 40, 30, 0, .06, .08], [.66, 0, 6.35, 6, 17.4, -8, 8, 0, .22, -.02], [.69, 0, 6.35, 6, 17, 4, 9, 0, .22, -.02], [.745, 0, 6.1, 6, 5.6, 26, 26, 0, .17, .02], [.8, 0, 5.3, 6, 12.6, -6, 2, 0, .2, .0], [.855, 0, 5.3, 6, 11.8, 10, 1, 0, .2, 0], [.94, 0, 4.72, 0, 27, 20, 3, 0, -.2, .01], [1, 0, 4.72, 0, 25, 17, 3, 0, -.2, .01]]);
  const FH = Fahrt([[0, 0, 4.7, 0, 45, -20, 5, 0, .015, .1], [.05, 0, 4.7, 0, 43, -17, 5, 0, .015, .1], [.105, 1.4, 4.3, .4, 21, 8, 5, 0, 0, .12], [.165, 2.6, 3.65, 1.1, 10.4, 24, 14, 0, 0, .17], [.2, 2.6, 3.7, 1.5, 10, 20, 15, 0, 0, .17], [.285, 0, 5, 6, 18, 2, 7, 0, -.02, .06], [.33, 0, 5, 6, 17.4, 10, 8, 0, -.03, .06], [.385, -.1, 5, 6.1, 8, 28, 6, 0, 0, .06], [.47, 0, 5.05, 6, 15.6, -4, 24, 0, 0, .12], [.515, 0, 5.05, 6, 15, 8, 27, 0, 0, .12], [.575, 0, 5, 6, 9.6, 26, 38, 0, 0, .08], [.605, 0, 5, 6, 10.5, 32, 34, 0, 0, .08], [.66, 0, 5.95, 6, 22.5, -8, 8, 0, 0, .13], [.69, 0, 5.95, 6, 22, 4, 9, 0, 0, .13], [.745, 0, 6.1, 6, 9, 24, 27, 0, 0, .06], [.8, 0, 5.15, 6, 19, -6, 2, 0, 0, .13], [.855, 0, 5.15, 6, 18.6, 10, 1, 0, 0, .13], [.94, 0, 4.7, 0, 48, 16, 3, 0, 0, .165], [1, 0, 4.7, 0, 46, 13, 3, 0, 0, .165]]);
  const strahl = new T.Raycaster(), eb = new T.Plane(V(0, 0, 1), 0), tr = V(0, 0, 0);
  const treffer = (x, y) => { if (!auto.visible || m.weg.value > .1) return -1; strahl.setFromCamera({ x, y }, kamera); if (!strahl.ray.intersectPlane(eb, tr)) return -1; const sp = Math.floor((tr.x + 3.9) / 1.95), zl = Math.floor((7.06 - tr.y) / 1.42); return sp >= 0 && sp < 4 && zl >= 0 && zl < 4 ? zl * 4 + sp : -1; };
  return { b, stelle, treffer, oeffne: (n, uhr) => { kl[n].z = kl[n].z ? 0 : 1; kl[n].bis = kl[n].z ? uhr + 2.6 : 0; b.wecke(); } };
};
