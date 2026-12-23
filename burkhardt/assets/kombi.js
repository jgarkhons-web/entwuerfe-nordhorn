// Kombiinstrument: alle Teile als reine Funktion der Scrollstelle t. Einheit 100 mm, vorn = +z, oben = +y.
window.Kombi = async (canvas, { klein = false } = {}) => {
  const T = THREE, { PI, sin, cos, min, max, abs, floor, exp } = Math, G = PI / 180;
  const b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const { szene, kamera, r } = b; kamera.near = .02; kamera.far = 90; r.toneMapping = T.ACESFilmicToneMapping;

  // Glas: durchsichtig, aber Spiegelungen und Ränder bleiben voll stehen
  const GU = { uHell: { value: 0 } }, glas = (grund, rand, staerke, streif) => {
    const m = new T.MeshPhysicalMaterial({ color: 0x05070d, roughness: .04, metalness: 0, ior: 1.5, transparent: true, depthWrite: false, envMapIntensity: staerke });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, GU); s.fragmentShader = 'uniform float uHell;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `vec3 V=normalize(vViewPosition), R=reflect(-V,normal); float kante=pow(1.-abs(dot(V,normal)),3.), lage=dot(R.xy,vec2(.83,.56));
      float st=(smoothstep(.10,.16,lage)-smoothstep(.27,.29,lage)+.6*(smoothstep(.31,.33,lage)-smoothstep(.36,.38,lage)))*${streif.toFixed(3)}; outgoingLight+=vec3(.55,.66,.9)*kante*${rand.toFixed(2)}+vec3(.72,.82,1.)*st*(1.+uHell*2.);
      float deck=clamp(max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))+${grund.toFixed(3)}+kante*.12,0.,1.); vec3 ton=outgoingLight/max(deck,.001); float trueb=uHell*(.10+kante*.5); gl_FragColor=vec4(mix(ton,vec3(.10,.16,.34),trueb/max(deck+trueb,.001)),min(1.,deck+trueb));`); };
    return m;
  };
  const m = await Modell(b, window.INSTRUMENT || window.MODELL, { eigene: { Glas: glas(.01, .1, .8, .085), Birnenglas: glas(.03, .5, 1.6, .25) } }), I = m.info, S = .01;
  const nr = n => m.stoffe.findIndex(s => s.name === n), leucht = (n, staerke, abfall = 0, mitte = 0, eigen = 0) => m.U.uE.value[nr(n)].set(staerke, abfall, mitte, eigen);
  leucht('Skala', 1.7, 0, 0, 1); leucht('Rot', .95, 0, 0, 1); leucht('Nadel', .85, 0, 0, 1); m.U.uF.value[nr('Nadel')].set(1, .018, .01, .28); m.U.uF.value[nr('Rot')].set(1, .02, .012, .35); m.U.uG.value[nr('Rauch')].w = -1; leucht('Zeichen', 3.4); leucht('Rauch', .55, 11, .11); leucht('Schachtweiss', 1.5, 7, .03);
  leucht('Faden', 26, 0, 0); leucht('Milch', .5, 0, 0, 1); leucht('Blatt', .11, -9, .7);

  // ---- Wohin jedes Teil in der Zerlegung fährt (nur nach vorn oder hinten), dann Reihenfolge 0..1
  const WEG = [[/^SchraubeV/, 6.7, 0], [/^Glas/, 5.8, .04], [/^Ring/, 4.8, .1], [/^Knopf/, 4.5, .06], [/^(Rahmen|Kachel|Zeichen)/, 4.0, .14], [/^Blende/, 3.1, .2], [/^Tubus/, 2.2, .28], [/^Zeiger/, 1.55, .36], [/^Skala/, 1.05, .42], [/^Blatt/, .55, .46], [/^Rolle/, .1, .5],
    [/^Schacht/, .2, .5], [/^Lichtleiter/, -.5, .5], [/^Zahn/, -1.15, .46], [/^Schritt/, -1.65, .42], [/^(Birne|Faden)/, -1.9, .4], [/^SchraubeP/, -2.1, .3], [/^(Platine|Prozessor|Treiber|Elko|Licht|Widerstand|Kondensator|Stecker)/, -2.9, .34], [/^Fassung/, -3.6, .3], [/^SchraubeR/, -3.7, .1], [/^Gehaeuse/, -4.9, .2]];
  const LAMPE = /^(Rahmen|Kachel|Zeichen|Schacht|Birne|Faden|Fassung)$/;
  for (const t of m.liste) { const w = WEG.find(w => w[0].test(t.name)); t.dz = w ? w[1] : 0; t.ab = (w ? w[2] : 0) * .8; t.lampe = LAMPE.test(t.art) ? t.nr : -1; t.mx = t.p.x; }
  // Reihenfolge der fünf Leistungen: Motorleuchte, Ölkanne, Batterie, Bremse, Reifendruck; Nummer 5 ist der Blinker
  const FARBE = [[1, .42, .015], [1, .035, .02], [1, .035, .02], [1, .035, .02], [1, .42, .015], [.05, 1, .22]], WARM = [1, .62, .3];
  // Platz der Leuchten vor dem zerlegten Instrument und wie weit das Modul dort auseinandergezogen ist: Rahmen, Schacht, Lämpchen, Fassung
  const PLATZ = I.KACH.map((_, i) => [0, .1, 9.6]), ZUG = [[.1, -.06, -.06, -.06], [.3, -.26, -.62, -.98], [.14, -.03, -.27, -.46], [0, 0, 0, 0], [.1, -.28, -.6, -.9], [0, 0, 0, 0]];
  const HALT = [.42, .53, .64, .745, .84];
  // Die Leuchten laufen als Kette durchs Bild: waehrend eine geht, kommt schon die naechste. So ist der Raum nie leer.
  const WECHSEL = [[.452, .512], [.562, .622], [.668, .728], [.772, .828]];

  // ---- Lichtscheiben: addiertes Licht, das den Hintergrund nicht verdeckt
  const scheibe = (px = 256, f = q => (1 - q) ** 3) => { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), g = x.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2); for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, `rgba(255,255,255,${f(i / 16)})`); x.fillStyle = g; x.fillRect(0, 0, px, px); return new T.CanvasTexture(c); };
  const plus = { transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  const karte = scheibe(), hof = () => { const s = new T.Sprite(new T.SpriteMaterial({ map: karte, ...plus })); szene.add(s); return s; };
  const hoefe = PLATZ.map(hof), funken = PLATZ.map(hof);
  const pool = I.UHR.slice(0, 2).map(u => { const p = new T.Mesh(new T.PlaneGeometry(4.6, 3.4), new T.MeshBasicMaterial({ map: karte, color: new T.Color(1, .55, .25), ...plus })); p.rotation.x = -PI / 2; p.position.set(u[0] * S, -.872, .62); szene.add(p); return p; });

  // ---- Boden: Kontaktschatten, Schlagschatten und eine schwache Spiegelung wie auf lackiertem Grund
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d'); cx.filter = 'blur(24px)'; cx.fillStyle = 'rgba(255,255,255,.8)'; cx.fillRect(70, 98, 372, 62); cx.filter = 'blur(7px)'; cx.fillStyle = '#fff'; cx.fillRect(112, 118, 70, 30); cx.fillRect(330, 118, 70, 30);
  const fleck = new T.Mesh(new T.PlaneGeometry(6.4, 3), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), color: 0x01030b, transparent: true, depthWrite: false, toneMapped: false })); fleck.rotation.x = -PI / 2; fleck.position.set(0, -.878, -.22); szene.add(fleck);
  const spiegel = new T.Group(), US = { uSp: { value: 0 } }; spiegel.scale.y = -1; spiegel.position.y = -1.752; szene.add(spiegel);
  if (!klein) {
    const st = m.stoff.clone(); st.blending = T.NoBlending; st.premultipliedAlpha = true; // schreibt Farbe samt Durchsicht direkt, das Vorderste gewinnt
    st.onBeforeCompile = q => { m.stoff.onBeforeCompile(q); Object.assign(q.uniforms, US); q.vertexShader = 'varying float vTief;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vTief=-.876-(modelMatrix*instanceMatrix*vec4(position,1.)).y;'); q.fragmentShader = 'uniform float uSp; varying float vTief;\n' + q.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a=uSp*exp(-max(vTief,0.)*2.6);\n#include <opaque_fragment>'); };
    for (const n of Object.values(m.netze)) if (/^(Blende|Ring|Tubus|Blatt|Skala|Zeiger|Rahmen|Kachel|Zeichen|Gehaeuse|Knopf|SchraubeV)$/.test(m.liste.find(e => e.m === n)?.art || '')) { const k = new T.InstancedMesh(n.geometry, st, n.count); k.instanceMatrix = n.instanceMatrix; k.frustumCulled = false; spiegel.add(k); }
  }
  const boden = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ color: 0x02040d, transparent: true, depthWrite: false })); boden.rotation.x = -PI / 2; boden.position.y = -.876; boden.receiveShadow = true; szene.add(boden);

  // ---- Licht
  b.studio([[[0, 9, 3.5], [11, 4], 6.5], [[-9, 2.5, 4], [2.2, 9], 7, 0xdfe8ff], [[9, 2, 3.5], [2, 8], 6, 0xffe6cc], [[-4, 6.5, 8], [5, 1.2], 3.2], [[5, -3, 9], [6, .8], 1.6, 0xb9c8ff], [[-3, 4, -9], [10, 3], 6, 0x9db8ff], [[0, -8, 4], [10, 4], 1.1, 0x6f8df0]], 0x1a2340);
  const haupt = new T.DirectionalLight(0xfff1e0, 2), kante = new T.DirectionalLight(0x8fb0ff, 2), fuell = new T.HemisphereLight(0xc8d6ff, 0x1a2340, .4), glueh = new T.PointLight(0xffffff, 0, 4, 1.8); haupt.castShadow = true;
  haupt.shadow.mapSize.setScalar(klein ? 1024 : 2048); haupt.shadow.bias = -.0004; haupt.shadow.normalBias = .012; haupt.shadow.radius = 3.5; szene.add(haupt, haupt.target, kante, kante.target, fuell, glueh);

  // ---- Kamerafahrten: t, Ziel xyz, Abstand, Drehung, Höhe, Neigung, Versatz xy. Hochformat hat eine eigene Fahrt.
  const P = PLATZ, FAHRT = {
    quer: Fahrt([[0, .1, -.02, -.1, 9.8, 27, 13, 0, .185, .02], [.04, .1, -.02, -.1, 9.5, 25, 12, 0, .185, .02], [.078, 1.2, 0, -.05, 2.9, -28, 9, -26, 0, 0], [.1, 1.3, -.1, -.07, 1.02, -66, 3, -78, 0, 0], [.118, 1.38, -.15, -.075, .7, -78, 1, -90, 0, .02], [.142, 1.62, -.17, -.07, .64, -76, 1, -90, 0, .03], [.165, 1.4, -.08, .2, 1.6, -62, 4, -62, 0, 0], [.19, .8, 0, .7, 7.5, 6, 12, -18, .06, .03],
      [.25, .1, .1, .55, 19, 52, 20, -9, .1, .1], [.335, .1, .1, .55, 18, 59, 17, -9, .1, .1], [.4, P[0][0], P[0][1], P[0][2], 1.42, -21, 7, 0, .21, 0], [.45, P[0][0], P[0][1], P[0][2], 1.28, -12, 3, 0, .21, 0],
      [.51, P[1][0], P[1][1], P[1][2] - .4, 3, 50, 16, 0, .03, .16], [.56, P[1][0], P[1][1], P[1][2] - .4, 2.8, 60, 11, 0, .03, .16], [.62, P[2][0], P[2][1], P[2][2] - .38, 1.95, 118, 22, 0, .25, .02], [.665, P[2][0], P[2][1], P[2][2] - .38, 1.8, 128, 15, 0, .25, .02],
      [.725, P[3][0], P[3][1], P[3][2], 1.36, 15, -5, 0, .22, 0], [.77, P[3][0], P[3][1], P[3][2], 1.22, 6, -2, 0, .22, 0], [.82, P[4][0], P[4][1], P[4][2] - .32, 2.9, -40, 12, 0, -.26, 0], [.865, P[4][0], P[4][1], P[4][2] - .32, 2.75, -30, 8, 0, -.26, 0],
      [.95, 0, -.04, 0, 7.9, -9, 8, 0, 0, -.145], [1, 0, -.04, 0, 7.4, -5, 6, 0, 0, -.145]]),
    hoch: Fahrt([[0, .88, -.02, -.1, 11.8, -30, 13, 0, 0, -.09], [.04, .88, -.02, -.1, 11.2, -28, 12, 0, 0, -.1], [.078, 1.2, 0, -.05, 3.4, -28, 9, -26, 0, 0], [.1, 1.3, -.1, -.07, 1.1, -66, 3, -78, 0, 0], [.118, 1.38, -.15, -.075, .74, -78, 1, -90, 0, .02], [.142, 1.62, -.17, -.07, .68, -76, 1, -90, 0, .03], [.165, 1.4, -.08, .2, 2, -62, 4, -62, 0, 0], [.19, .8, 0, .7, 11, 6, 12, -30, 0, -.05],
      [.25, 0, .1, .55, 41, 60, 24, -42, 0, -.1], [.335, 0, .1, .55, 40, 66, 22, -42, 0, -.1], [.4, P[0][0], P[0][1], P[0][2], 2.1, -21, 7, 0, 0, -.14], [.45, P[0][0], P[0][1], P[0][2], 1.95, -12, 3, 0, 0, -.14],
      [.51, P[1][0], P[1][1], P[1][2] - .4, 6.3, 42, 22, 24, 0, -.14], [.56, P[1][0], P[1][1], P[1][2] - .4, 6, 50, 18, 24, 0, -.14], [.62, P[2][0], P[2][1], P[2][2] - .34, 3.9, 122, 20, 0, 0, -.14], [.665, P[2][0], P[2][1], P[2][2] - .34, 3.7, 132, 14, 0, 0, -.14],
      [.725, P[3][0], P[3][1], P[3][2], 1.95, 15, -5, 0, 0, -.14], [.77, P[3][0], P[3][1], P[3][2], 1.8, 6, -2, 0, 0, -.14], [.82, P[4][0], P[4][1], P[4][2] - .4, 5, -44, 12, 0, 0, -.14], [.865, P[4][0], P[4][1], P[4][2] - .4, 4.8, -36, 8, 0, 0, -.14],
      [.95, 0, .04, 0, 8, -10, 6, 0, 0, -.2], [1, 0, .04, 0, 7.5, -6, 5, 0, 0, -.2]]) };

  const klemm = x => min(1, max(0, x)), weich = (a, e, x) => { x = klemm((x - a) / (e - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const stufe = (a, e, c, d, t) => weich(a, e, t) * (1 - weich(c, d, t));
  b.hell = t => stufe(.17, .235, .345, .395, t); b.rot = t => stufe(.69, .735, .775, .81, t);
  b.los = t => klemm((t - .135) / .115) * (1 - klemm((t - .87) / .075));
  // Zündung: Sekunden seit dem Start -> Strom, Leuchten, Zeigerausschlag, Leerlauf
  b.zuendung = s => ({ strom: weich(.2, .5, s) * (s > .3 && s < .38 ? .5 : 1), leuchten: i => (s > .25 ? 1 : 0) * (1 - weich(1.9 + i * .11, 2 + i * .11, s)), schlag: weich(.5, 1.25, s) * (1 - weich(1.3, 2.15, s)), leer: weich(1.6, 2.3, s) });

  const p = new T.Vector3(), q = new T.Quaternion(), dq = new T.Quaternion(), Zz = new T.Vector3(0, 0, 1), X = new T.Vector3(1, 0, 0), stern = new T.Color();
  let vw = canvas.clientWidth, vh = canvas.clientHeight; b.beiGroesse = (w, h) => { vw = w; vh = h; b.beiRahmen?.(); };
  const winkel = [v => 225 - 270 * v / 8, v => 225 - 270 * v / 220, v => 215 - 250 * v, v => 215 - 250 * v], ZAHL = [3, 0, 4, 1, 5, 1];
  const an = new Float32Array(6), warm = new Float32Array(6); b.an = an;

  // z: Zustand aus Zündung { strom, leuchten(i), schlag, leer }; uhr: Sekunden; gas 0..1; wahl: gewählte Leuchte am Ende oder -1
  b.stelle = (t, z, uhr, gas, wahl, blick, nebel) => {
    const hoch = vw / vh < 1.05, F = (hoch ? FAHRT.hoch : FAHRT.quer)(t), kette = WECHSEL.reduce((a, [x, y]) => a + weich(x, y, t), 0), reihe = stufe(.335, .4, .872, .935, t), luecke = (.36 * F[3] + .25) * (1 - .45 * sin(PI * (kette % 1)));
    const fern = 120 * stufe(.355, .41, .84, .897, t), E = b.los(t), innen = stufe(.075, .105, .15, .185, t), hell = b.hell(t), rot = b.rot(t), ruhe = 1 - weich(.02, .07, t), P2 = weich(.9, .97, t);
    // Zeigerstände: Drehzahl, Tempo, Tank, Temperatur
    const flug = weich(.07, .155, t) * (1 - weich(.86, .95, t)), zitt = (.03 * sin(uhr * 9) + .02 * sin(uhr * 23.7)) * z.leer;
    const stand = [max(z.schlag * 8, .92 * z.leer + zitt * (ruhe + P2) + gas * 5.6 + 2.6 * flug), max(z.schlag * 220, 132 * flug), max(z.schlag, .74 * z.leer), max(z.schlag, .5 * z.leer)].map((v, i) => winkel[i](v) * G);
    const licht = z.strom * (1 - .55 * hell), zaehl = 304151 - 63 * (1 - weich(0, .15, t));
    // Leuchten: Zündung, dann ihre Leistung, am Ende die Wahl
    for (let i = 0; i < 6; i++) {
      const h = HALT[i] ?? 9, mein = i < 5 ? stufe(h - .035, h - .012, h + .05, h + .075, t) : 0; let l = max(z.leuchten(i) * ruhe, hell * .85, mein, .1 * E * (1 - hell));
      if (i === 2 && mein > 0) { const f = (t - (h - .035)) / .036; l = max(.1, mein * (f < 1 ? (sin(f * 41) > .1 ? .16 + .5 * f : .05) : 1)); } // Batterie: erst schwach und flackernd, dann volles Licht
      if (P2 > 0 && i === wahl) l = max(l, P2); an[i] = l;
    }
    m.U.uLos.value = weich(.05, .5, E);
    for (const e of m.liste) {
      const w = weich(e.ab, e.ab + .5, E); p.copy(e.p); q.copy(e.q);
      if (e.art === 'Zeiger') q.setFromAxisAngle(Zz, stand[e.nr]);
      else if (e.art === 'ZahnA') q.setFromAxisAngle(Zz, stand[e.nr]); else if (e.art === 'ZahnB') q.setFromAxisAngle(Zz, -stand[e.nr] * 34 / 14 + .2);
      else if (e.art === 'Rolle') { const st = 10 ** (5 - e.nr), v = zaehl / st, g = floor(v), rest = v - g; q.setFromAxisAngle(X, -(g % 10 + (st === 1 ? rest : max(0, rest * st - (st - 1)))) * 36 * G); }
      else if (e.art.startsWith('Schraube') && w > 0 && w < 1) q.multiply(dq.setFromAxisAngle(Zz, w * 16));
      p.z += e.dz * w; if (e.lampe < 0) { p.z -= fern; p.y -= fern * .22; } // waehrend der Leuchten verschwindet das zerlegte Instrument nach hinten
      if (e.lampe >= 0) {
        // vom Platz in der Zerlegung zum eigenen Platz davor und zurück
        const i = e.lampe, h = HALT[i] ?? 9, u = reihe, Z = ZUG[i], zug = stufe(h - .07, h - .005, h + .05, h + .09, t), k = { Rahmen: 0, Kachel: -1, Zeichen: -1, Schacht: 1, Birne: 2, Faden: 2, Fassung: 3 }[e.art];
        if (u > 0) { // am PC senkrecht, am Handy waagerecht, damit die Kette nie durch die Schrift laeuft
          const l = P[i], ab = (i - kette) * luecke, d = F[4] * G, zz = (e.p.z - .13) + (k < 0 ? 0 : Z[k] * zug);
          p.x += (l[0] + e.p.x - I.KACH[i][0] * S + (hoch ? ab * cos(d) : 0) - p.x) * u; p.y += (l[1] + e.p.y - I.KACH[i][1] * S - (hoch ? 0 : ab) - p.y) * u; p.z += (l[2] + zz - (hoch ? ab * sin(d) : 0) - p.z) * u;
        }
        const c = FARBE[i], a = an[i];
        if (e.art === 'Zeichen' || e.art === 'Kachel') { m.glut(e, c[0] * a, c[1] * a, c[2] * a); if (e.art === 'Zeichen') { const o = hoefe[i], s = .62 * (.6 + .4 * a); o.position.set(p.x, p.y, p.z + .16); o.scale.set(s, s, 1); stern.setRGB(...c); o.material.color.copy(stern); o.material.opacity = a * .42 * (1 - hell * .7); o.visible = a > .02; } }
        else { m.glut(e, a, a * .66, a * .36); if (e.art === 'Faden') { const o = funken[i]; o.position.set(p.x, p.y, p.z + .02); o.scale.setScalar(.5 * (.5 + a * .5)); o.material.color.setRGB(1, .5, .16); o.material.opacity = a * .8 * (1 - hell * .6) * weich(.02, .2, max(w, u)); o.visible = o.material.opacity > .01; } }
      } else if (/^(Skala|Blatt|Zeiger|Rolle|Lichtleiter|Licht|Tubus)$/.test(e.art)) m.glut(e, WARM[0] * licht, WARM[1] * licht, WARM[2] * licht);
      m.setze(e, p, q);
    }
    m.fertig();

    // Kamera, Raum und Licht
    const nah = klemm((F[3] - .7) / 3), seiten = vw / vh; F[4] += blick[0] * 4 * nah; F[5] -= blick[1] * 2.5 * nah;
    F[3] *= 1 + ((hoch ? min(1, .46 / seiten) ** .5 : max(1, 1.55 / seiten)) - 1) * klemm((F[3] - .7) / .5); kamera.fov = 26 + 26 * stufe(.07, .11, .148, .185, t); stelleKamera(kamera, F, vw, vh);
    const [x, y, zz, ab] = F, weit = max(2.6, min(9, ab * .42));
    szene.environmentIntensity = .86 + hell * .6 - rot * .15; haupt.intensity = (2.2 + hell * 1.4) * (1 - .8 * innen); kante.intensity = (2.3 - hell * 1.1) * (1 - .6 * innen); fuell.intensity = (.35 + hell * .7) * (1 - .5 * innen); szene.environmentIntensity *= 1 - .5 * innen;
    haupt.position.set(x - 3, y + 7, zz + 6); haupt.target.position.set(x, y, zz); kante.position.set(x + 5, y + 3, zz - 6); kante.target.position.set(x, y, zz);
    const s = haupt.shadow.camera; if (s.right !== weit) { s.left = s.bottom = -weit; s.right = s.top = weit; s.near = .5; s.far = 24; s.updateProjectionMatrix(); }
    const i = an.indexOf(max(...an)), o = hoefe[i], c = FARBE[i]; glueh.position.set(o.position.x, o.position.y + .42, o.position.z + .1); glueh.color.setRGB(...c); glueh.intensity = an[i] * .55 * (1 - hell);
    if (innen > 0 && an[i] < .2) { glueh.position.set(1.05, .38, -.01); glueh.color.setRGB(...WARM); glueh.intensity = .16 * innen; } // im Tacho leuchtet nur die Skala
    const steht = 1 - weich(0, .12, E); boden.material.opacity = .55 * steht; fleck.material.opacity = steht; pool.forEach(e => { e.material.opacity = (.13 + .1 * gas) * licht * steht; e.visible = steht > 0; }); boden.visible = fleck.visible = spiegel.visible = steht > 0; US.uSp.value = .3 * steht; GU.uHell.value = hell;
    m.U.uNebel.value.set(nebel[0] ** 2.2, nebel[1] ** 2.2, nebel[2] ** 2.2, stufe(.36, .41, .85, .905, t)); m.U.uWeite.value.set(2.2 + ab * .8, 7.5 + ab);
  };
  b.klein = klein; return b;
};
