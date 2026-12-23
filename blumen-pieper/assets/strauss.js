// Die Szene: aus einzelnen Blumen wird ein Strauß. Alles ist eine reine Funktion von t (0..1), nur Wind und Tippen laufen über die Uhr.
window.Strauss = (canvas, { klein = false } = {}) => {
  const T = THREE, b = Buehne(canvas, { sicht: 26, maxDpr: klein ? 1.75 : 2 }); if (!b) return null;
  const B = Blumen(T, { fein: klein ? .62 : 1 }), { G, GOLD, mix, zufall, mach, gruppe, stoff, netz } = B, { szene, kamera, r } = b, V = (x, y, z) => new T.Vector3(x, y, z);
  const klemm = x => Math.max(0, Math.min(1, x)), weich = x => { x = klemm(x); return x * x * (3 - 2 * x); }, von = (t, a, e) => weich((t - a) / (e - a)), fenster = (t, a, e, c, d) => von(t, a, e) * (1 - von(t, c, d));
  kamera.near = .02; kamera.far = 60; r.toneMapping = T.ACESFilmicToneMapping;
  b.studio([[[2, 8, 3], [7, 4], 2.4], [[-7, 3, 4], [3, 7], 1.7], [[7, 2, -3], [2, 6], 3]], 0x4e4a56);

  // ---- Licht: vorn links oben als Schlüssel, hinten rechts als Gegenlicht durch die Blätter
  const lichter = [[[-4.4, 6.5, 6], 0xfff6ec, 2.6], [[4.5, 4.2, -5], 0xffe0bd, 3]].map(([p, c, k], i) => {
    const l = new T.DirectionalLight(c, k); l.position.set(...p); szene.add(l, l.target); l.userData = { p: V(...p), k }; B.U.uLicht.value[i].copy(l.position).normalize();
    if (!i || !klein) { l.castShadow = true; l.shadow.mapSize.setScalar(klein ? 1024 : 2048); l.shadow.radius = klein ? 2 : 3.2; l.shadow.normalBias = .02; l.shadow.bias = -.0004; l.shadow.intensity = i ? .8 : .85; Object.assign(l.shadow.camera, { near: .1, far: 26 }); }
    return l;
  });
  const lichtweite = (x, y, z, w) => lichter.forEach(l => { l.target.position.set(x, y, z); l.target.updateMatrixWorld(); l.position.copy(l.userData.p).multiplyScalar(1.15).add(l.target.position); if (l.castShadow) { const c = l.shadow.camera; if (c.right !== w) { c.left = c.bottom = -w; c.right = c.top = w; c.updateProjectionMatrix(); } } });

  // ---- Stiele: jedes Rohr kennt zwei Lagen, locker und spiralig gebunden
  const BIND = -1.7, FUSS = -3.3, US = { uKurz: { value: 1 }, uWasser: { value: 0 }, uPegel: { value: -9 }, uAchse: { value: 0 } };
  const stielstoff = (farbe, unten) => { const m = new T.MeshStandardMaterial({ color: farbe, roughness: .52 }); m.customProgramCacheKey = () => 'stiel'; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, US, { uUnten: { value: new T.Color(unten) } }); s.vertexShader = 'uniform float uWasser,uPegel,uAchse; varying vec2 vS;\n' + s.vertexShader.replace('#include <project_vertex>', `vS=uv; vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
      float uw=(modelMatrix*vec4(transformed,1.)).y; mvPosition.x+=(mvPosition.x-uAchse)*.2*uWasser*(1.-smoothstep(uPegel-.01,uPegel,uw)); gl_Position=projectionMatrix*mvPosition;`); // unter Wasser wirkt das Glas wie eine Lupe
    s.fragmentShader = 'uniform float uKurz; uniform vec3 uUnten; varying vec2 vS;\n' + s.fragmentShader.replace('#include <color_fragment>', 'if(vS.x>uKurz) discard; diffuseColor.rgb=mix(diffuseColor.rgb,uUnten,smoothstep(.25,.95,vS.x)); diffuseColor.rgb*=.93+.09*sin(vS.y*44.+sin(vS.x*17.)*1.5)+.05*sin(vS.y*101.+vS.x*31.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.5,.24),smoothstep(.988,.996,vS.x));').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(.2,.22,.14);\n#include <opaque_fragment>'); }; return m; };
  const STIEL = [stielstoff('#55783f', '#6d8d4e'), stielstoff('#75955a', '#8fab6c'), stielstoff('#8a5f49', '#7a6a50')];
  const rohr = (p, d, phi, dick, st) => {
    const n1 = p.clone().addScaledVector(d, -.03), n2 = p.clone().addScaledVector(d, -.3).add(V(0, -.07, 0)), enge = .06 + .13 * (((phi * 7.3) % 1 + 1) % 1);
    const lage = (rb, wb, rf, wf) => { const B = V(Math.cos(phi + wb) * rb, BIND, Math.sin(phi + wb) * rb), M = n2.clone().lerp(B, .5); M.x *= 1.05; M.z *= 1.05; const c = new T.CatmullRomCurve3([n1, n2, M, B, V(Math.cos(phi + wf) * rf, FUSS, Math.sin(phi + wf) * rf)], false, 'centripetal'), g = new T.TubeGeometry(c, klein ? 22 : 40, dick, klein ? 5 : 8); g.userData.c = c; return g; };
    const fest = lage(enge, 1.35, .3 + enge, 2.7), los = lage(.36, .1, .44, .2); fest.morphAttributes.position = [los.attributes.position]; fest.morphAttributes.normal = [los.attributes.normal];
    const m = new T.Mesh(fest, st); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.updateMorphTargets(); m.userData.c = fest.userData.c; return m;
  };
  // Blatt mit Oberseite nach oben: Ort, Richtung, Verdrehung
  const blattM = (ort, ri, roll = 0) => { const y = ri.clone().normalize(), z = V(0, -1, 0).addScaledVector(y, y.y).normalize(), x = y.clone().cross(z); return new T.Matrix4().makeBasis(x, y, z).multiply(new T.Matrix4().makeRotationY(roll)).setPosition(ort); };

  // ---- Beiwerk: Eukalyptus und Schleierkraut
  const zweige = (linien, farbe) => { const p = [], n = [], u = [], ix = []; for (const [a, e, d] of linien) { const g = new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().lerp(e, .5).add(V((e.z - a.z) * .12, (e.y - a.y) * .06, 0)), e]), 5, d, 4), o = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); for (const i of g.index.array) ix.push(i + o); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: farbe, roughness: .6 })); m.castShadow = true; return m; };
  const eukalyptus = nr => { const z = zufall(nr + 40), n = 11, l = []; for (let i = 0; i < n; i++) for (const s of [0, 1]) { const f = i / (n - 1); l.push({ az: i * 1.62 + s * Math.PI + z() * .4, y: .1 + f * 1.05, x: Math.sin(f * 1.6) * .16, r0: .012, l: mix(.36, .15, f) * (.9 + z() * .2), b: mix(.38, .13, f), zu: [20, 0, 0, .2], auf: [mix(74, 30, f) + z() * 16, -14, 12, 0], welle: .02, mulde: .12, spaet: f * .5 }); }
    const g = B.bau([['rundlaub', l, { c: ['#8fae93', '#6f9684', '#8fb3a0', '#a9c4b4'], lage: [0, .5, .5, .65], ader: [.45, 6, 1, 0], durch: .55, rau: .58 }]]); g.add(zweige([[V(0, -.3, 0), V(.16, 1.16, 0), .013]], '#8a5a45')); return g; };
  const schleier = nr => { const z = zufall(nr + 70), li = [], bl = [], M = new T.Matrix4(), Q = new T.Quaternion(), O = V(0, 1, 0), aeste = klein ? 7 : 10; li.push([V(0, -.4, 0), V(0, .35, 0), .011]);
    for (let i = 0; i < aeste; i++) { const w = i * GOLD, a = V(0, .05 + i * .03, 0), e = V(Math.cos(w) * (.2 + z() * .16), .55 + z() * .3, Math.sin(w) * (.2 + z() * .16)); li.push([a, e, .006]);
      for (let k = 0; k < 5; k++) { const d = V(z() - .5, .25 + z() * .5, z() - .5).normalize(), q = e.clone().addScaledVector(d, .1 + z() * .16); li.push([e, q, .0035]); const gr = .5 + z() * .6; Q.setFromUnitVectors(O, d); const ro = new T.Quaternion();
        for (let j = 0; j < 9; j++) bl.push({ m: new T.Matrix4().compose(q, Q.clone().multiply(ro.clone().setFromAxisAngle(O, j * GOLD)), V(gr, gr, gr)), r0: .002 + j * .0008, l: .032 + j * .0042, b: .034 + j * .003, zu: [10, 0, 0, .6], auf: [18 + j * 8, -10, 14, .2], welle: .08 }); } }
    const g = B.bau([['klein', bl, { c: ['#e9efdc', '#fbfbf8', '#ffffff', '#f5f3f6'], lage: [0, .5, .5, .7], ader: [0, 4, 0, 0], durch: .7 }]]); g.add(zweige(li, '#7f9a62')); return g; };

  // ---- Die Blumen: Art, Größe, Farbe
  const K = klein ? { ran: 58, dah: 104 } : {};
  const LISTE = [
    ['rose', {}, .62, 1.0], ['dahlie', { n: K.dah || 150 }, .66, .95], ['ranunkel', { n: K.ran || 88 }, .5, .95], ['anemone', {}, .6, .85], ['tulpe', {}, .46, 1], ['rose', { n: 30, c: ['#f3dfa8', '#f8ead2', '#fffaf0', '#f7efdf'] }, .58, .92],
    ['amaryllis', {}, .72, .82], ['ranunkel', { n: K.ran || 80, c: ['#f0643c', '#f98f6a', '#ffb99c', '#fbc2aa'] }, .48, .9], ['dahlie', { n: K.dah || 130, c: ['#4a1a74', '#7a3fb0', '#a878d8', '#a98cc9'] }, .56, .8], ['tulpe', { c: ['#f5e3a0', '#e23a6e', '#f27a9c', '#ea6f92'] }, .46, 1],
    ['anemone', { c: ['#cdbdf0', '#8d63d2', '#a884e2', '#b9a2e6'], n: 9 }, .58, .8], ['ranunkel', { n: K.ran || 84 }, .46, .85], ['rose', { n: 30, c: ['#d98a2c', '#b8142f', '#e0434f', '#b92a40'] }, .56, .9], ['ranunkel', { n: K.ran || 72, c: ['#dfe6b4', '#f7f1dc', '#ffffff', '#f6f0e4'] }, .44, .85],
    ['tulpe', {}, .44, .95], ['rose', { n: 30 }, .54, .85]];
  for (const [i, x] of LISTE.entries()) if (['dahlie', 'amaryllis', 'tulpe', 'ranunkel', 'rose', 'anemone'].includes(x[0])) x[1].fein = i ? (klein ? .5 : .8) : (klein ? 1 : 1.7);
  const bei = [...mach(klein ? 5 : 7, i => ['euk', i, .2, 1]), ...mach(klein ? 4 : 6, i => ['gyp', i, .24, 1.05])], N = LISTE.length;

  // Plätze auf der Kuppel: gegenseitig wegschieben, bis alle Köpfe Luft haben. Die Rose vorn bleibt fest.
  const HERZ = V(-.16, .56, .82).normalize(), alle = [...LISTE, ...bei], dir = alle.map((x, i) => { const y = 1 - (i + .5) / alle.length * .68, w = i * GOLD + 1, q = Math.sqrt(1 - y * y); return V(q * Math.cos(w), y, q * Math.sin(w)); }); const FEST = { 0: HERZ, 3: V(.36, .8, .48), 8: V(.64, .34, .69), 6: V(-.76, .38, .53), 2: V(-.42, .86, .28), 5: V(.8, .56, .1) }; for (const i in FEST) dir[i].copy(FEST[i].normalize());
  for (let s = 0; s < 260; s++) for (let i = 0; i < dir.length; i++) for (let k = 0; k < i; k++) { const d = dir[i].clone().sub(dir[k]), l = d.length() || .01, soll = (alle[i][2] * alle[i][3] + alle[k][2] * alle[k][3]) * (i >= N || k >= N ? .5 : .72), f = (soll - l) * .3; if (f <= 0) continue; d.multiplyScalar(f / l); if (!FEST[i]) dir[i].add(d); if (!FEST[k]) dir[k].sub(d); for (const e of [i, k]) if (!FEST[e]) { if (dir[e].y < .3) dir[e].y = .3 + (.3 - dir[e].y) * .15; dir[e].normalize(); } }

  const strauss = new T.Group(), O = V(0, 1, 0); szene.add(strauss);
  const einheiten = [], laubteile = [], wachsS = { value: 1 }, z0 = zufall(77), LAUB = { c: ['#4d6b3c', '#476a3e', '#567a4a', '#86a074'], lage: [0, .5, .3, .55], ader: [.6, 7, 1, 0], durch: .75, rau: .42, glanz: .6 };
  // Reihenfolge im Kranz nach Winkel auf der Kuppel, damit die Wege kurz bleiben
  const winkel = i => Math.atan2(dir[i].y - .45, dir[i].x), folge = LISTE.map((_, i) => i).sort((a, c) => winkel(a) - winkel(c)), RING = 1.42;
  const kopfQ = (d, spin) => new T.Quaternion().setFromUnitVectors(O, d).multiply(new T.Quaternion().setFromAxisAngle(O, spin));
  alle.forEach(([art, o, rad, gr], i) => {
    const kopf = art === 'euk' ? eukalyptus(o) : art === 'gyp' ? schleier(o) : B.art(art, o), d = dir[i], beiwerk = i >= N, u = new T.Group();
    const tief = beiwerk ? .78 : (({ amaryllis: .72, tulpe: .84 })[art] ?? 1) * (i && i % 3 === 0 ? .9 : 1), p = V(d.x * 1.55 * tief, d.y * 1.36 * tief - .4, d.z * 1.55 * tief), spin = i ? z0() * 6 : .5;
    kopf.position.copy(p); kopf.scale.setScalar(gr); kopf.quaternion.copy(kopfQ(d, spin)); u.add(kopf);
    const stiel = rohr(p, d, Math.atan2(d.z, d.x), beiwerk ? .014 : ({ amaryllis: .055, tulpe: .04, dahlie: .032 })[art] || (i ? .028 : .034), STIEL[art === 'euk' ? 2 : art === 'gyp' || art === 'tulpe' ? 1 : 0]); u.add(stiel); strauss.add(u);
    // Rosen tragen gefiedertes Laub, die vordere auch Dornen
    if (art === 'rose') { const c = stiel.userData.c, z = zufall(i + 60), bl = [], li = []; for (const f of i ? [.2] : [.2, .31]) { const s = c.getPoint(f), w = i ? Math.atan2(d.z, d.x) + z() - .5 : f < .25 ? 2.9 : .2, o = V(Math.cos(w), .34, Math.sin(w)).normalize(), q = V(-Math.sin(w), 0, Math.cos(w)), gr = i ? .75 : 1; li.push([s, s.clone().addScaledVector(o, .5 * gr), .0085]);
        for (const [a, sei, l] of [[.5, 0, .5], [.44, 1, .42], [.44, -1, .42], [.24, 1, .34], [.24, -1, .34]]) bl.push({ m: blattM(s.clone().addScaledVector(o, a * gr), o.clone().addScaledVector(q, sei * 1.15).add(V(0, z() * .12 - .06, 0)), (z() - .5) * .5), l: l * gr, b: l * .58 * gr, auf: [-6, 16, 34, 0], mulde: -.16, welle: .03 }); }
      const g = B.bau([['laub', bl, LAUB]], { wachs: wachsS, fein: i ? undefined : (klein ? 1 : 1.4) }); g.add(zweige(li, '#5f7a45')); u.add(g); laubteile.push(g);
      if (!i) for (let k = 0; k < 5; k++) { const f = .1 + k * .052, s = c.getPoint(f), ta = c.getTangent(f), w = k * 2.3 + .4, o = V(Math.cos(w), 0, Math.sin(w)).addScaledVector(ta, -V(Math.cos(w), 0, Math.sin(w)).dot(ta)).normalize(), dn = new T.Mesh(new T.ConeGeometry(.017, .07, 8), new T.MeshStandardMaterial({ color: '#9a5a48', roughness: .45 })); dn.scale.z = .5; dn.position.copy(s).addScaledVector(o, .05); dn.quaternion.setFromUnitVectors(O, o.clone().addScaledVector(ta, .45).normalize()); g.add(dn); } }
    // Platz im Kranz
    let kp, kq, kg; if (!beiwerk) { const k = folge.indexOf(i), w = -Math.PI + (k + .5) / N * 2 * Math.PI, a = k % 2 ? .1 : -.1; kp = V(Math.cos(w) * (RING + a), Math.sin(w) * (RING + a), .3 + (k % 2) * .06); kq = kopfQ(V(Math.cos(w) * (a > 0 ? .5 : .1), Math.sin(w) * (a > 0 ? .5 : .1) + .08, 1).normalize(), spin); kg = gr * (.44 / rad) * (k % 3 ? .82 : 1) * ({ amaryllis: .85, tulpe: .8 }[art] || .92); }
    else { const k = i - N, w = k / bei.length * 2 * Math.PI + .2; kp = V(Math.cos(w) * RING, Math.sin(w) * RING, .16); kq = kopfQ(V(-Math.sin(w) + Math.cos(w) * .55, Math.cos(w) + Math.sin(w) * .55, .35).normalize(), spin); kg = .62; }
    einheiten.push({ i, art, u, kopf, stiel, p, q: kopf.quaternion.clone(), g: gr, kp, kq, kg, d, rad, offen: kopf.userData.offen, neu: -1, start: V(d.x * 5.5 + (d.x < 0 ? -3 : 3), 2.2 + z0() * 2, d.z * 3 + 2.5) });
    kopf.userData.stoffe.forEach(m => m.userData.u.uWeissAn.value = art === 'gyp' || art === 'euk' || m.defines.FADEN && art !== 'amaryllis' ? 0 : '#' + m.userData.u.uC0.value.getHexString() === B.GRUEN.c[0] ? 0 : art === 'anemone' && o.n !== 9 ? 0 : 1);
  });
  const rose = einheiten[0]; { const w = ['#f3f0de', '#faf7ea', '#eef1d9']; einheiten.forEach((e, i) => e.kopf.userData.stoffe.forEach(m => m.userData.u.uCW.value.set(w[i % 3]))); }

  // Blattkranz unter den Blüten und Grund des Trauerkranzes
  const wachsL = { value: 0 }, wachsK = { value: 0 };
  { const z = zufall(21), n = klein ? 26 : 40, bl = mach(n, i => { const w = i * GOLD, ra = .72 + z() * .42; return { m: blattM(V(Math.cos(w) * ra, -.62 + (i % 3) * .1 + (ra - .7) * .5, Math.sin(w) * ra), V(Math.cos(w + z() * .5 - .25), .02 + z() * .5, Math.sin(w + z() * .5 - .25)), (z() - .5) * .9), l: .78 + z() * .35, b: .38 + z() * .1, auf: [-4, 12, 34, 0], zu: [-30, -20, 0, 0], mulde: -.16, welle: .035 }; });
    const g = B.bau([['laub', bl, LAUB]], { wachs: wachsL }); strauss.add(g); b.laub = g; }
  { const z = zufall(31), n = klein ? 230 : 420, mk = (f, l, br) => mach(n >> 1, i => { const w = (i + z()) / (n >> 1) * 2 * Math.PI, a = z() * 6.28, rr = .2 * Math.sqrt(z()), c = V(Math.cos(w) * (RING + Math.cos(a) * rr * 1.2), Math.sin(w) * (RING + Math.cos(a) * rr * 1.2), Math.sin(a) * rr - .02), q = V(-Math.sin(w) * .9 + Math.cos(w) * Math.cos(a) * 1.05, Math.cos(w) * .9 + Math.sin(w) * Math.cos(a) * 1.05, 0.06 + Math.max(0, Math.sin(a)) * .3).normalize(); return { m: new T.Matrix4().compose(c, kopfQ(q, z() * 6.28), V(1, 1, 1)), l: l * (.75 + z() * .5), b: br, auf: [0, 16, 24, 0], mulde: .14, welle: .02 }; });
    const g = B.bau([['laub', mk(0, .46, .24), LAUB], ['lanze', mk(1, .44, .1), { ...LAUB, c: ['#587a52', '#5f8662', '#86a584', '#9db89c'], rau: .6 }]], { wachs: wachsK }); szene.add(g); b.kranz = g; g.visible = false; }

  // ---- Bänder: flache Streifen entlang einer Kurve. Bast aus vielen Fasern, Trauerschleife aus Satin
  const band = (pkt, normal, br, n, st, woelb = .35, enden = 0) => { const c = new T.CatmullRomCurve3(pkt), p = [], uv = [], ix = [], P = V(0, 0, 0), Ta = V(0, 0, 0), Q = V(0, 0, 0); for (let i = 0; i <= n; i++) { const f = i / n; c.getPoint(f, P); c.getTangent(f, Ta); normal(P, Q, f, Ta); const s = Ta.clone().cross(Q).normalize(), bb = br * (enden || woelb < .1 ? 1 : .8 + .22 * Math.sin(f * 40 + br * 900)); for (let k = -2; k <= 2; k++) { const h = (1 - (k / 2) ** 2) * br * woelb, v = enden && i === n ? -Math.abs(k / 2) * enden : 0; p.push(P.x + s.x * k / 2 * bb + Q.x * h - Ta.x * (enden && i === n ? enden + v : 0), P.y + s.y * k / 2 * bb + Q.y * h - Ta.y * (enden && i === n ? enden + v : 0), P.z + s.z * k / 2 * bb + Q.z * h); uv.push(f * pkt.length * .3, k / 4 + .5); } } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(p, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); e.setIndex(ix); e.computeVertexNormals(); const m = new T.Mesh(e, st); m.castShadow = m.receiveShadow = true; m.userData.n = ix.length; return m; };
  const auss = (P, Q) => Q.set(P.x, 0, P.z).normalize(), vor = (P, Q, f) => Q.set(Math.sin(f * 9) * .35, .3, 1).normalize();
  const bast = (rad, lagen, hoehe, bogen, yb) => {
    const g = new T.Group(), z = zufall(4 + lagen), bau = (farbe) => { const st = new T.MeshStandardMaterial({ color: farbe, roughness: .7, side: T.DoubleSide }); st.onBeforeCompile = s => { s.vertexShader = 'varying vec2 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=uv;'); s.fragmentShader = 'varying vec2 vB;\n' + s.fragmentShader.replace('#include <color_fragment>', 'float fa=sin(vB.y*26.+sin(vB.x*11.)*.8)*.5+.5, f2=sin(vB.y*71.+vB.x*9.)*.5+.5; diffuseColor.rgb*=.74+.24*fa+.1*f2; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.6,.32),.12+.12*sin(vB.x*13.));'); }; st.customProgramCacheKey = () => 'bast'; return st; }, ST = ['#f2dcae', '#e6c98f', '#f7e6c2'].map(bau), v = rad * 1.18, teile = [[], []];
    const dazu = (art, pkt, no, br, n, faeden, streu) => { for (let j = 0; j < faeden; j++) { const dx = (z() - .5) * streu, dy = (z() - .5) * streu, dz = (z() - .5) * streu * .5, m = band(pkt.map((p, i) => { const e = i === 0 ? .25 : .6 + z() * .7; return V(p.x + dx * e, p.y + dy * e, p.z + dz * e); }), no, br * (.75 + z() * .5), n, ST[j % 3]); g.add(m); teile[art].push(m); } };
    for (let j = 0; j < (klein ? 3 : 5); j++) { const ph = z() * .5; const m = band(mach(lagen * 12 + 1, i => { const w = Math.PI / 2 + ph + i / 12 * 2 * Math.PI, l = i / 12 / lagen; return V(Math.cos(w) * rad * (1 + l * .1 + z() * .02), yb + (Math.sin(l * 9 + j * 1.3) * .5 + (z() - .5) * .16) * hoehe, Math.sin(w) * rad * (1 + l * .1 + z() * .02)); }), auss, .034, lagen * (klein ? 26 : 40), ST[j % 3]); g.add(m); teile[0].push(m); }
    const f = klein ? 3 : 5; for (const s of [-1, 1]) { dazu(1, [V(0, yb, v), V(s * .16, yb + .13, v + .1), V(s * .4 * bogen, yb + .2, v + .1), V(s * .47 * bogen, yb + .05, v + .07), V(s * .24, yb - .05, v + .1), V(0, yb, v + .03)], vor, .026, klein ? 24 : 40, f, .075); dazu(1, [V(0, yb, v + .02), V(s * .09, yb - .15, v + .09), V(s * .16, yb - .4, v + .07), V(s * .3, yb - .64 - s * .05, v + .1)], vor, .022, 24, f, .1); }
    dazu(1, [V(-.05, yb + .07, v), V(-.03, yb + .05, v + .1), V(.03, yb - .05, v + .1), V(.05, yb - .08, v)], auss, .03, 10, 6, .05);
    strauss.add(g); return q => { g.visible = q > .002; teile.forEach((t, a) => t.forEach((m, i) => { const x = klemm(a ? (q - .55 - i * .006) / .3 : (q - i * .02) / .55); m.geometry.setDrawRange(0, Math.floor(m.userData.n / 24 * x) * 24); })); };
  }, bast1 = bast(.215, 5, .2, 1, BIND), bast2 = bast(.36, 4, .16, 1.5, BIND + .02);
  const satin = new T.MeshPhysicalMaterial({ color: '#fbf8ee', roughness: .42, side: T.DoubleSide, sheen: .6, sheenColor: new T.Color('#fffaf0'), sheenRoughness: .35, emissive: '#fbf8ee', emissiveIntensity: .22 }), trauerband = new T.Group(); trauerband.position.set(-.78, -1.2, .86); szene.add(trauerband);
  { for (const s of [-1, 1]) { const g = new T.PlaneGeometry(1, 1, 10, 44), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = .5 - p.getY(i), l = 1.42 + s * .12; p.setXYZ(i, s * (.05 + v * .3 + .03 * Math.sin(v * 5)) + u * .23, -v * l + (v > .97 ? -.02 + .12 * (Math.abs(u) * 2) - .06 : 0), .02 + s * .02 + .07 * Math.sin(v * 6.5 + s) * v + .035 * Math.sin(u * 4 + v * 5) * v); } g.computeVertexNormals(); const m = new T.Mesh(g, satin); m.castShadow = m.receiveShadow = true; trauerband.add(m); }
    const quer = (P, Q, f, Ta) => Q.set(-Ta.y, Ta.x, .62).normalize(); for (const s of [-1, 1]) trauerband.add(band([V(0, 0, .04), V(s * .17, .1, .07), V(s * .4, .13, .08), V(s * .47, .02, .07), V(s * .36, -.07, .08), V(s * .16, -.05, .08), V(0, 0, .07)], quer, .2, 48, satin, .04)); trauerband.add(band([V(-.02, .1, .02), V(-.01, .07, .13), V(.0, 0, .15), V(.01, -.07, .13), V(.02, -.1, .02)], (P, Q) => Q.set(0, P.y * 6, 1).normalize(), .15, 14, satin, .05)); }

  // ---- Papier: ein Bogen hinter dem Strauß, der sich nach vorn schlägt
  const papier = (farbe, innen, o) => { const nx = klein ? 80 : 144, ny = klein ? 20 : 34, g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, st = new T.MeshStandardMaterial({ color: farbe, roughness: .82, side: T.DoubleSide });
    st.onBeforeCompile = s => { s.uniforms.uInnen = { value: new T.Color(innen) }; s.vertexShader = 'varying vec2 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=uv;'); s.fragmentShader = 'uniform vec3 uInnen; varying vec2 vP; float ph(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float pr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', 'if(!gl_FrontFacing) diffuseColor.rgb=uInnen; diffuseColor.rgb*=.95+.07*pr(vP*vec2(260.,40.))+.04*pr(vP*vec2(40.,300.));').replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Direct_Papier(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial m,inout ReflectedLight r){ RE_Direct_Physical(L,P,N,V,C,m,r); r.directDiffuse+=smoothstep(.1,-.9,dot(N,L.direction))*.6*L.color*RECIPROCAL_PI*m.diffuseColor; }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Papier`).replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.07;\n#include <opaque_fragment>'); };
    const m = new T.Mesh(g, st); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; strauss.add(m); let alt = -1;
    return (w, weg) => { const s = w + weg * 7; m.visible = w > .001 && weg < .999; if (!m.visible || s === alt) return; alt = s; const um = weich((w - .3) / .7), hoch = (1 - weich(w / .42)) * -4.8 - weg * 5.4, span = mix(1.9, 7.2, um);
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx * 2 - 1, h = 1 - j / ny, vorn = Math.abs(a), w0 = -Math.PI / 2 + a * span / 2 + o.dreh, top = o.top - (o.top - o.vorn) * vorn ** 1.6 + .13 * Math.sin(a * 9 + o.dreh * 5) * (1 - vorn), y = mix(BIND - .95, top, h), dy = y - BIND;
        let ro = dy > 0 ? .27 + 1.5 * (dy / 1.25) ** .84 : .27 + .36 * (-dy / .95) ** 1.3; const falt = Math.exp(-dy * dy * 1.6), kn = 1 - 2 * Math.abs(((a * 15 + o.dreh * 3 + 9) % 1) - .5) * 2, k2 = 1 - 2 * Math.abs(((a * 6.5 + o.dreh * 5 + .22 * h + 9) % 1) - .5) * 2; ro *= 1 + kn * .15 * falt * um + k2 * .05 * h * (1 - h * .45); ro += o.weit + (a > 0 ? .05 * vorn : -.02) + (1 - um) * .5 * (1 - h * .4) + .12 * h ** 6 * (1 + Math.sin(a * 17));
        p.setXYZ(j * (nx + 1) + i, Math.cos(w0) * ro, y + hoch, Math.sin(w0) * ro); }
      p.needsUpdate = true; g.computeVertexNormals(); }; };
  const blatt1 = papier('#fbf8ff', '#ffffff', { dreh: .22, top: 1.0, vorn: -.6, weit: 0 }), blatt2 = papier('#c3a8f0', '#efe6fd', { dreh: -.12, top: .6, vorn: -.9, weit: .06 });

  // ---- Vase mit Wasser
  const vase = new T.Group(); szene.add(vase); vase.visible = false;
  { const BO = FUSS - .16, prof = [[.0, 0], [.6, 0], [.68, .035], [.71, .13], [.69, .5], [.62, .9], [.55, 1.18], [.565, 1.34], [.66, 1.5]], c = new T.SplineCurve(prof.slice(1).map(p => new T.Vector2(...p))), aus = c.getPoints(60), wand = .045;
    const inn = aus.map(p => new T.Vector2(Math.max(.01, p.x - wand), Math.max(.17, p.y))).reverse(), pr = [new T.Vector2(0, 0), ...aus, ...inn, new T.Vector2(0, .17)], lathe = new T.LatheGeometry(pr, klein ? 48 : 96);
    const glas = seite => { const m = new T.MeshPhysicalMaterial({ color: '#eef4f1', roughness: .02, metalness: 0, transparent: true, opacity: 1, side: seite, depthWrite: false, envMapIntensity: 2.4 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fr=1.-abs(dot(normal,normalize(vViewPosition))); float dk=pow(fr,2.6); vec3 sp=totalSpecular; outgoingLight=sp+mix(vec3(.80,.88,.84),vec3(.12,.24,.19),smoothstep(.55,1.,fr))*dk*.75; diffuseColor.a=clamp(.035+dk*.62+dot(sp,vec3(.5)),0.,1.);\n#include <opaque_fragment>`); }; return m; };
    for (const [s, o] of [[T.BackSide, 1], [T.FrontSide, 3]]) { const m = new T.Mesh(lathe, glas(s)); m.renderOrder = o; vase.add(m); }
    const pegel = .98, wp = [new T.Vector2(0, .175), ...inn.slice().reverse().filter(p => p.y < pegel && p.y >= .17).map(p => new T.Vector2(p.x - .004, p.y))], r1 = wp.at(-1).x, wm = new T.MeshPhysicalMaterial({ color: '#cfe3da', roughness: .03, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }); const w = new T.Mesh(new T.LatheGeometry(wp, 64), wm); w.renderOrder = 2; vase.add(w);
    const ob = new T.Mesh(new T.CircleGeometry(r1, 64), new T.MeshPhysicalMaterial({ color: '#dcebe4', roughness: .02, transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide, envMapIntensity: 2 })); ob.rotation.x = -Math.PI / 2; ob.position.y = pegel; ob.renderOrder = 2; vase.add(ob);
    const rd = new T.Mesh(new T.TorusGeometry(r1 - .004, .012, 8, 64), new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transparent: true, opacity: .4 })); rd.rotation.x = Math.PI / 2; rd.position.y = pegel; vase.add(rd);
    vase.userData = { bo: BO, pegel: BO + pegel };
    const sch = new T.Mesh(new T.CylinderGeometry(.6, .64, 1.4, 24), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sch.position.y = .7; sch.castShadow = false; vase.add(sch); }

  // ---- Schatten auf Wand und Tisch
  const flaeche = (g, o) => { const m = new T.Mesh(g, new T.ShadowMaterial({ color: '#1a1030', opacity: o, transparent: true, depthWrite: false })); m.receiveShadow = true; m.renderOrder = -1; szene.add(m); return m; };
  const wand = flaeche(new T.PlaneGeometry(40, 40), .2), tisch = flaeche(new T.PlaneGeometry(6, 6), .3); tisch.rotation.x = -Math.PI / 2; tisch.material.onBeforeCompile = s => { s.vertexShader = 'varying vec2 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position.xy;'); s.fragmentShader = 'varying vec2 vO;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.a*=smoothstep(2.6,.8,length(vO));\n#include <tonemapping_fragment>'); }; // Schatten läuft aus, bevor eine Tischkante sichtbar wird tisch.position.y = FUSS - .17;
  const fleck = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), v = x.createRadialGradient(64, 64, 8, 64, 64, 64); v.addColorStop(0, 'rgba(26,14,48,.75)'); v.addColorStop(.45, 'rgba(26,14,48,.32)'); v.addColorStop(1, 'rgba(26,14,48,0)'); x.fillStyle = v; x.fillRect(0, 0, 128, 128); const m = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = FUSS - .165; m.renderOrder = -1; szene.add(m); return m; })();

  // ---- Tau: Tropfen sitzen mit denselben Zahlen wie ihr Blatt auf der Oberfläche und wandern beim Aufblühen mit
  { const z = zufall(15), n = klein ? 60 : 120, a = { aZu: [], aAuf: [], aForm: [], aArt: [], aOrt: [] }, g = new T.SphereGeometry(1, klein ? 10 : 18, klein ? 8 : 12), src = rose.kopf.children[0], me = new T.InstancedMesh(g, null, n), M = new T.Matrix4();
    for (let i = 0; i < n; i++) { const k = 6 + Math.floor(z() * 17); src.getMatrixAt(k, M); me.setMatrixAt(i, M); for (const q of ['aZu', 'aAuf', 'aForm', 'aArt']) a[q].push(...src.geometry.attributes[q].array.slice(k * 4, k * 4 + 4)); a.aOrt.push((z() * 1.5 - .75) * .95, .5 + z() * .4, .006 + .022 * z() ** 3, z()); }
    for (const q in a) g.setAttribute(q, new T.InstancedBufferAttribute(new Float32Array(a[q]), 4));
    me.material = new T.ShaderMaterial({ uniforms: { ...B.U, uOffen: rose.offen, uWachs: { value: 1 }, uTau: { value: 1 } }, transparent: true, vertexShader: B.KOPF + `
      uniform vec3 uLicht[2]; uniform float uTau; attribute vec4 aOrt; varying vec3 vN,vV; varying vec3 vL[2]; varying float vH;
      void main(){ vorab(); vec2 q=aOrt.xy; vec3 p=blatt(q), n=-normale(q), t1=normalize(blatt(q+vec2(.02,0.))-p), t2=cross(n,t1); float g=aOrt.z*uTau; vec3 s=position; s.z=s.z*.62+.18; vec3 o=p+(t1*s.x+t2*s.y+n*s.z)*g; vec3 no=normalize(t1*position.x+t2*position.y+n*position.z/.62);
        mat4 mi=modelViewMatrix*instanceMatrix; vec4 mv=mi*vec4(o,1.); vN=normalize(mat3(mi)*no); vV=-mv.xyz; vL[0]=normalize((viewMatrix*vec4(uLicht[0],0.)).xyz); vL[1]=normalize((viewMatrix*vec4(uLicht[1],0.)).xyz); vQ=q; vZ=vec3(aOrt.w,0.,0.); vMass=0.; vH=position.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN,vV; varying vec3 vL[2]; varying float vH; varying vec2 vQ; uniform float uTau;
      void main(){ vec3 N=normalize(vN),V=normalize(vV); float nv=max(dot(N,V),0.),fr=pow(1.-nv,4.); vec3 c=vec3(1.,.36,.31); float l=dot(N,vL[0]);
        vec3 k=mix(c*1.05,c*.42,smoothstep(-.4,.95,l)); k+=vec3(1.,.72,.62)*smoothstep(.15,1.,dot(N,normalize(-vL[0]+V*.9)))*.95; k*=1.-.35*smoothstep(.55,.9,1.-nv); float h=pow(max(dot(N,normalize(vL[0]+V)),0.),260.)*9.+pow(max(dot(N,normalize(vL[1]+V)),0.),120.)*3.; k+=h+fr*vec3(.9,.8,.95)*.7;
        gl_FragColor=vec4(k,clamp(.5+fr*.45+h+smoothstep(.4,1.,l)*.25,0.,1.)); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); me.frustumCulled = false; rose.kopf.add(me); rose.tau = me; }

  // ---- Fahrten. [t, Ziel x,y,z, Abstand, Drehung, Höhe, Neigung, Versatz x, y]
  const p0 = rose.p, P0 = [p0.x, p0.y, p0.z];
  const H0 = P0.map((v, i) => v + HERZ.getComponent(i) * .36), RAND = [P0[0] + .42, P0[1] + .3, P0[2] + .12], DR = Math.atan2(HERZ.x, HERZ.z) / G, HO = Math.asin(HERZ.y) / G;
  const QUER = Fahrt([
    [0, P0[0], P0[1] - .1, P0[2], 4.7, -8, 13, 0, .225, .015], [.07, P0[0], P0[1] - .04, P0[2], 4.0, 4, 19, 4, .22, .01], [.145, ...RAND, 1.62, 22, 24, 9, -.07, .03], [.2, ...RAND, 1.42, 10, 30, 3, -.07, .03],
    [.25, ...H0, .46, DR, HO, -34, 0, 0], [.272, ...H0, .36, DR, HO, -56, 0, 0], [.35, 0, -.1, 0, 10.6, -6, 25, 0, .19, .03], [.43, 0, -.2, 0, 10.0, 9, 21, 0, .19, .03],
    [.5, 0, -1.5, 0, 5.8, 30, 4, 0, .21, .0], [.56, 0, -1.5, 0, 5.2, 8, 7, 0, .21, .0], [.63, 0, -.62, 0, 12.2, -16, 15, 0, .195, .02], [.7, 0, -.6, 0, 11.6, 8, 17, 0, .195, .02],
    [.785, 0, -.42, 0, 13.4, -7, 2, 0, .2, 0], [.85, 0, -.42, 0, 12.9, 6, 3, 0, .2, 0], [.94, 0, -1.0, 0, 13.6, -12, 8, 0, .21, 0], [1, 0, -1.0, 0, 13.2, 0, 9, 0, .21, 0]]);
  const HOCH = Fahrt([
    [0, P0[0], P0[1], P0[2], 7.4, -8, 14, 0, 0, -.165], [.07, P0[0], P0[1] + .03, P0[2], 6.2, 4, 20, 4, 0, -.165], [.145, ...RAND, 2.6, 22, 24, 9, -.06, -.165], [.2, ...RAND, 2.3, 10, 30, 3, -.06, -.165],
    [.25, ...H0, .5, DR, HO, -34, 0, 0], [.272, ...H0, .4, DR, HO, -56, 0, 0], [.35, 0, -.1, 0, 22, -6, 25, 0, 0, -.165], [.43, 0, -.1, 0, 21, 9, 21, 0, 0, -.165],
    [.5, 0, -1.45, 0, 10, 30, 4, 0, 0, -.165], [.56, 0, -1.45, 0, 9.2, 8, 7, 0, 0, -.165], [.63, 0, -.6, 0, 23, -16, 15, 0, 0, -.165], [.7, 0, -.6, 0, 22, 8, 17, 0, 0, -.165],
    [.785, 0, -.3, 0, 21.6, -7, 2, 0, 0, -.165], [.85, 0, -.3, 0, 20.8, 6, 3, 0, 0, -.165], [.94, 0, -1.05, 0, 23.6, -12, 8, 0, 0, -.165], [1, 0, -1.05, 0, 23, 0, 9, 0, 0, -.165]]);

    // t Scrollstelle, bluehen 0..1 Eröffnung, blick Mausversatz
  const stelle = (t, bluehen = 1, blick = [0, 0], zeit = 0) => {
    const kr = fenster(t, .715, .785, .85, .915), binde = von(t, .455, .53), W = canvas.clientWidth || 1, H = canvas.clientHeight || 1, hoch = W / H < 1.05;
    B.U.uZeit.value = zeit; B.U.uWeiss.value = fenster(t, .7, .765, .855, .92);
        einheiten.forEach((e, k) => {
      const a = k ? .274 + ((k * 7) % (alle.length - 1)) / alle.length * .072 : -1, f = k ? klemm((t - a) / .056) : 1, fw = 1 - (1 - f) ** 3; e.u.visible = f > 0; e.f = f; if (!e.u.visible) return;
      const wind = Math.sin(zeit * .9 + k * 1.7) * .006 * (1 - kr);
      e.u.position.copy(e.start).multiplyScalar((1 - fw)); e.u.rotation.set(wind + (1 - fw) * .5 * e.d.z, (1 - fw) * (k % 2 ? 1.3 : -1.3), wind - (1 - fw) * .7 * e.d.x);
      const kk = weich(klemm(kr * 1.35 - (k % 7) * .05)); e.kopf.position.lerpVectors(e.p, e.kp, kk); e.kopf.position.z += Math.sin(kk * Math.PI) * .9; e.kopf.quaternion.slerpQuaternions(e.q, e.kq, kk); e.kopf.scale.setScalar(mix(e.g, e.kg, kk));
      if (e.offen) { let o = k ? mix(.16, e.art === 'rose' ? .5 : 1, weich((f - .45) / .55)) : mix(0, mix(.48, 1, von(t, 0, .12)), bluehen); if (e.neu >= 0) o = Math.min(o, o * weich(.02 + (zeit - e.neu) / 2.1)); e.offen.value = o; }
      e.stiel.morphTargetInfluences[0] = 1 - weich(binde * 1.4 - (k % 9) * .05); e.stiel.visible = kr < .55;
    });
    B.U.uGlut.value = fenster(t, .215, .262, .285, .33) * .8; rose.tau.visible = t < .3; rose.tau.material.uniforms.uTau.value = 1 - von(t, .24, .29);
    US.uKurz.value = 1.01 - weich(kr * 2.2); wachsS.value = 1 - weich(kr * 2.6); laubteile.forEach(g => g.visible = wachsS.value > .01); trauerband.visible = kr > .02; { const q = weich((kr - .5) / .5); trauerband.scale.set(q, q, 1); trauerband.position.y = -1.2 - (1 - q) * .1; }
    wachsL.value = von(t, .345, .405) * (1 - weich(kr * 2.4)); b.laub.visible = wachsL.value > .01; { const q = mix(1, .66, fenster(t, .575, .64, .71, .75)); b.laub.scale.set(q, 1, q); } szene.environmentIntensity = 1 + .55 * fenster(t, .45, .5, .57, .61) + .25 * kr; wachsK.value = weich((kr - .3) / .6); b.kranz.visible = wachsK.value > .01;
    bast1(von(t, .485, .55) * (1 - weich(kr * 4)) * (t > .8 ? weich((t - .905) / .03) : 1)); bast2(fenster(t, .64, .668, .7, .712));
    blatt1(von(t, .575, .655), von(t, .7, .75)); blatt2(von(t, .59, .67), von(t, .705, .755));
    const v = von(t, .875, .945); vase.visible = v > 0; vase.position.y = vase.userData.bo - (1 - v) * 4; US.uWasser.value = v; US.uPegel.value = vase.userData.pegel - (1 - v) * 4;
    tisch.visible = fleck.visible = v > .01; tisch.material.opacity = .24 * v; lichter[0].shadow.radius = mix(klein ? 2 : 3.2, klein ? 6 : 10, v); fleck.material.opacity = v; wand.position.z = mix(mix(-2.6, -.32, kr), -3.4, v); wand.material.opacity = mix(mix(.13, .5, kr), .07, v) * (1 - fenster(t, .1, .13, .3, .34) * .7);
    wand.visible = !(t > .12 && t < .3);
    const nah = 1 - von(t, .27, .31); nah > .99 ? lichtweite(p0.x, p0.y + .1, p0.z, 1.15) : lichtweite(0, mix(-.6, -.2, kr) - v * .5, 0, mix(4.2, 3.2, kr));
    const ka = (hoch ? HOCH : QUER)(t); ka[4] += blick[0] * 5; ka[5] += blick[1] * -3;
    // niedriges Handy (Browserleiste sichtbar): Modell kleiner und höher, sonst liegt es unter dem Text
    const kurz = W < 600 && hoch ? Math.min(1, Math.max(0, (2.05 - H / W) / .4)) : 0; kamera.zoom = 1 - .22 * kurz; ka[8] -= .075 * kurz; stelleKamera(kamera, ka, W, H); kamera.updateMatrixWorld();
    US.uAchse.value = V(0, -3, 0).applyMatrix4(kamera.matrixWorldInverse).x;
  };
  // Tippen: welche Blüte liegt unter dem Finger?
  const strahl = new T.Raycaster(), kugel = new T.Sphere(), wp = V(0, 0, 0);
  const treffer = (x, y) => { strahl.setFromCamera(new T.Vector2(x, y), kamera); let best = null, nah = 1e9; for (const e of einheiten) { if (!e.u.visible || e.i >= N) continue; e.kopf.getWorldPosition(wp); kugel.set(wp, e.rad * e.kopf.scale.x * .95); const h = strahl.ray.intersectSphere(kugel, V(0, 0, 0)); if (h) { const d = h.distanceTo(kamera.position); if (d < nah) { nah = d; best = e; } } } return best; };
  return Object.assign(b, { stelle, treffer, einheiten, blumen: B, lichter });
};
