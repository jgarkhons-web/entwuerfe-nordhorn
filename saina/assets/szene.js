// Szene Saina: Fliesen als Wand, Schwarm, Kuppel und Tisch, darauf das Essen. Alles ist eine Funktion von t (0..1), dazu Uhr und Zeiger.
window.Szene = async (canvas, { klein = false } = {}) => {
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, sqrt, floor, exp } = Math, G = PI / 180;
  const b = Buehne(canvas, { maxDpr: klein ? 1.75 : 2, sicht: 26 }); if (!b) return null;
  const { szene, kamera, r } = b; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  b.studio([[[2, 9, 3], [7, 3.4], 6.5], [[-8, 3, 5], [1.2, 8], 8], [[8, 1.5, 4], [1.5, 7], 5], [[0, -3, 8], [9, 1.2], 1.1, 0xffc98a], [[-3, 6, -7], [6, 1.2], 4]], 0x2a3433);
  let saat = 11; const Z = (a = 0, e = 1) => { saat = saat * 48271 % 2147483647; return a + (e - a) * saat / 2147483647; };
  const klemm = x => min(1, max(0, x)), weich = (a, e, x) => { x = klemm((x - a) / (e - a)); return x * x * x * (x * (x * 6 - 15) + 10); }, farb = c => new T.Color(c), glocke = (a, e, c, d, t) => weich(a, e, t) * (1 - weich(c, d, t));

  // ---------- Bilder: Muster-Atlas (R Goldlinie, G zweite Farbe, B weicher Hof der Linien) und Glasur (R Risse, G fein, B Wellen)
  const kachel = klein ? 512 : 1024, bild = (w, h, mal) => { const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d')); return c; };
  const atlas = new T.CanvasTexture(bild(kachel * 4, kachel * 2, x => {
    x.fillStyle = '#000'; x.fillRect(0, 0, kachel * 4, kachel * 2); x.globalCompositeOperation = 'lighter'; const u = kachel / 1024;
    for (let a = 0; a < 4; a++) for (const f of [0, 1]) for (const [was, farbe, unscharf] of [['linie', '#0000ff', 13], ['feld', '#00ff00', 1.6], ['linie', '#ff0000', 1.6]]) {
      const e = bild(kachel, kachel, y => { y.translate(kachel / 2, kachel / 2); y.scale(kachel / 2.2, kachel / 2.2); y.fillStyle = y.strokeStyle = farbe; Muster(y, a, f, was); });
      x.save(); x.beginPath(); x.rect(a * kachel, f * kachel, kachel, kachel); x.clip(); x.filter = `blur(${unscharf * u}px)`; x.drawImage(e, a * kachel, f * kachel); x.restore();
    }
  })); atlas.flipY = false; atlas.anisotropy = klein ? 4 : 8;
  const gN = 512, gd = new Uint8Array(gN * gN * 4); {
    const n = 15, pt = Array.from({ length: n * n }, () => [Z(.08, .92), Z(.08, .92)]), fein = Array.from({ length: 64 * 64 }, () => Z()), grob = Array.from({ length: 8 * 8 }, () => Z());
    const rausch = (f, m, x, y) => { x *= m; y *= m; const i = floor(x), j = floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const q = (a, c) => f[(c % m) * m + a % m]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < gN; y++) for (let x = 0; x < gN; x++) {
      const w1 = rausch(grob, 8, x / gN, y / gN), w2 = rausch(grob, 8, y / gN, x / gN), px = x / gN * n + (w1 - .5) * .7, py = y / gN * n + (w2 - .5) * .7, i = floor(px), j = floor(py); let d1 = 9, d2 = 9;
      for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const p = pt[((j + c + n) % n) * n + (i + a + n) % n], d = hypot(i + a + p[0] - px, j + c + p[1] - py); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const k = (y * gN + x) * 4; gd[k] = min(255, (d2 - d1) * 700); gd[k + 1] = rausch(fein, 64, x / gN, y / gN) * 255; gd[k + 2] = w1 * 255; gd[k + 3] = w2 * 255;
    }
  }
  const glasur = new T.DataTexture(gd, gN, gN); glasur.wrapS = glasur.wrapT = T.RepeatWrapping; glasur.magFilter = T.LinearFilter; glasur.minFilter = T.LinearMipmapLinearFilter; glasur.generateMipmaps = true; glasur.anisotropy = 8; glasur.needsUpdate = true;

  // ---------- Fliesen: glasiertes Kissen mit runder Kante, Rückseite roher Ton
  const DICK = .2, U = { uAtlas: { value: atlas }, uGlasur: { value: glasur }, uNebel: { value: new T.Vector4() }, uWeite: { value: new T.Vector2(10, 30) }, uZeit: { value: 0 }, uRund: { value: 0 } };
  const fliese = form => {
    const teil = 2, P = (form ? FliesenForm.kreuz : FliesenForm.stern)(1), n = P.length, rand = [];
    // Ecken leicht runden, Kanten unterteilen; Gehrung für gleichmäßigen Einzug
    for (let i = 0; i < n; i++) { const A = P[(i + n - 1) % n], B = P[i], C = P[(i + 1) % n], v = (a, c) => { const l = hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; }, p = v(A, B), q = v(B, C), n1 = [p[1], -p[0]], n2 = [q[1], -q[0]], m = [n1[0] + n2[0], n1[1] + n2[1]], l = (m[0] * m[0] + m[1] * m[1]) / 2; rand.push([B[0], B[1], m[0] / l, m[1] / l, (p[0] * q[1] - p[1] * q[0]) > 0 ? 1 : 0]); for (let k = 1; k < teil; k++) rand.push([B[0] + (C[0] - B[0]) * k / teil, B[1] + (C[1] - B[1]) * k / teil, n2[0], n2[1], 0]); }
    const m = rand.length, ringe = [[.05, 0, 0], [.022, .02, 0], [.014, .1, 0], [.016, .135, .02], [.030, .166, .1], [.058, .188, .25], [.10, .2, .5], [.16, .207, .8]], V = [], R = [], ix = [];
    for (const [e, z, q] of ringe) for (const [x, y, nx, ny, spitz] of rand) { const c = e + spitz * .012; V.push(x - nx * c, y - ny * c, z); R.push(q); }
    const innen = klein ? [.66, .33] : [.75, .5, .25], letzt = ringe.length - 1; for (const f of innen) for (let k = 0; k < m; k++) { const o = (letzt * m + k) * 3; V.push(V[o] * f, V[o + 1] * f, .207 + (1 - f) * .016); R.push(1); }
    const lagen = ringe.length + innen.length; V.push(0, 0, .223, 0, 0, 0); R.push(1, 0); const mo = lagen * m, mu = mo + 1;
    for (let i = 0; i < lagen - 1; i++) for (let k = 0; k < m; k++) { const a = i * m + k, c = i * m + (k + 1) % m; ix.push(a, c, c + m, a, c + m, a + m); }
    for (let k = 0; k < m; k++) { ix.push((lagen - 1) * m + k, (lagen - 1) * m + (k + 1) % m, mo); ix.push((k + 1) % m, k, mu); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('aRand', new T.Float32BufferAttribute(R, 1)); g.setIndex(ix); g.translate(0, 0, -DICK / 2); g.computeVertexNormals(); return g;
  };
  const kstoff = form => {
    const m = new T.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .045, roughness: .4, metalness: 0, envMapIntensity: 1 }); m.defines = { ...m.defines, FORM: form };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute float aRand; attribute vec3 aF1, aF2; attribute vec4 aZ; varying float vRand; varying vec3 vP, vN0, vF1, vF2, vWelt; varying vec4 vZ; varying mat3 vMat;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vRand=aRand; vP=position; vN0=normal; vF1=aF1; vF2=aF2; vZ=aZ; vMat=normalMatrix*mat3(instanceMatrix); vWelt=(instanceMatrix*vec4(position,1.)).xyz;`);
      s.fragmentShader = `uniform sampler2D uAtlas, uGlasur; uniform vec4 uNebel; uniform vec2 uWeite; uniform float uRund; varying float vRand; varying vec3 vP, vN0, vF1, vF2, vWelt; varying vec4 vZ; varying mat3 vMat;
        vec3 atl(vec2 p){ vec2 q=clamp(p/2.2+.5,.004,.996); return texture2D(uAtlas,(q+vec2(floor(vZ.z+.5),float(FORM)))/vec2(4.,2.)).rgb; }\n` + s.fragmentShader
        .replace('#include <color_fragment>', `
          if(uRund>0.&&abs(vWelt.y+.06)<.13&&length(vWelt.xz)>uRund) discard; // der runde Tischrand schneidet die Fliesen
          vec3 bl=normalize(normalize(vViewPosition)*vMat); vec2 tief=-bl.xy/max(bl.z,.38); // Blick durch die Glasur: das Muster liegt tiefer als die Oberfläche
          vec2 gu=vP.xy*.42+vZ.xy, gw=vP.xy*.13+vZ.yx*3.; vec4 g1=texture2D(uGlasur,gu), g2=texture2D(uGlasur,gw), g4=texture2D(uGlasur,gu+tief*.011), g3=texture2D(uGlasur,gu*2.3+.37);
          float lauf=(g1.b-.5)*.07+(g2.a-.5)*.05-.045; float roh=1.-smoothstep(lauf-.008,lauf+.008,vP.z); if(vN0.z<-.4) roh=1.;
          float oben=smoothstep(.35,.7,vN0.z)*(1.-roh); vec3 A=atl(vP.xy), At=atl(vP.xy+tief*.026); float fw=max(fwidth(A.r)*.8,.02);
          float gold=smoothstep(.42-fw,.42+fw,A.r)*oben, fuge=smoothstep(.10,.36,A.r)*(1.-gold)*oben, feld=smoothstep(.42,.58,At.g)*oben, hof=At.b*oben;
          float ton=.78+.40*g2.b+(vZ.x-.5)*.22; vec3 gl=mix(vF1,vF2,feld)*ton; gl=mix(gl,gl*gl*1.25,clamp(.9*smoothstep(.05,.8,hof)+.45*(1.-smoothstep(.3,.8,g2.a))-.1,0.,.85)); gl*=1.-.45*fuge;
          float kante=smoothstep(.0,.06,vRand)*(1.-smoothstep(.10,.55,vRand)); gl=mix(gl,gl*1.55+vec3(.035,.028,.018),kante*.55); gl=mix(gl,vec3(.40,.19,.10),smoothstep(.55,.85,g1.g)*smoothstep(.04,.09,vRand)*(1.-smoothstep(.10,.2,vRand))*.75);
          float weit=smoothstep(6.,20.,vViewPosition.z), r1=1.-smoothstep(.0,.045+fwidth(g1.r),g1.r), r4=1.-smoothstep(.0,.12,g4.r), r2=(1.-smoothstep(.0,.06+fwidth(g3.r),g3.r))*smoothstep(.42,.62,g2.b);
          float riss=max(r1,r2*.7)*(1.-roh)*(1.-gold)*(1.-weit), schein=r4*(1.-roh)*(1.-gold)*(1.-weit); gl=mix(gl,gl*.42,schein*.45); gl=mix(gl,gl*.22+vec3(.016,.010,.004),riss*.78);
          vec3 erde=vec3(.44,.185,.088)*(.76+.34*g1.g+.3*g2.b); float rille=sin((vP.x*.8+vP.y*.6)*46.+g2.b*5.); if(vN0.z<-.4) erde*=.93+.09*rille;
          diffuseColor.rgb=mix(gl,erde,roh); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.56,.20)*(.84+.22*g2.a),gold);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.32+.08*g1.g,.92,roh),.17+.13*g1.b,gold);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gold;')
        .replace('#include <normal_fragment_maps>', `{ float e=.012; vec2 gg=vec2(texture2D(uGlasur,gw+vec2(.01,0)).b,texture2D(uGlasur,gw+vec2(0,.01)).b)-g2.b;
          vec2 lin=vec2(atl(vP.xy+vec2(e,0)).b,atl(vP.xy+vec2(0,e)).b)-A.b, li2=vec2(atl(vP.xy+vec2(.006,0)).r,atl(vP.xy+vec2(0,.006)).r)-A.r; vec3 k=vec3(gg*(1.-roh)*.55+lin*.95*oben-li2*.22*oben*(1.-weit)-(vec2(g1.g,g1.a)-.5)*.012*(1.-roh),0.);
          if(vN0.z<-.4) k.xy+=vec2(.8,.6)*cos((vP.x*.8+vP.y*.6)*46.+g2.b*5.)*.22; k+=(vec3(g3.g,g1.g,0.)-.5)*.4*roh; vec3 c=vMat*k/length(vMat[0]); normal=normalize(normal+c-dot(c,normal)*normal); }`)
        .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-roh)*(1.-gold*.7)*(1.-riss*.7);')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uNebel.rgb,uNebel.a*smoothstep(uWeite.x,uWeite.y,vViewPosition.z));');
    }; m.customProgramCacheKey = () => 'fliese' + form; return m;
  };

  // ---------- Kuppel: versetzte Reihen aus Spitzbogen-Zellen (Muqarnas). In den Zellen sitzen Sterne, in den Zwickeln Kreuze
  const ZN = klein ? 18 : 24, radius = y => 9.3 * sqrt(max(0, 1 - ((y - 3.2) / 11.9) ** 2)), reihen = [], q1 = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), vx = new T.Vector3(), vy = new T.Vector3(), vz = new T.Vector3();
  for (let y = klein ? 6.6 : 4.2; radius(y) > 3.95;) { const rr = radius(y), nei = Math.atan2(rr - radius(y + .4), .4), s = PI * rr / ZN / 1.07; reihen.push({ rr, y, nei, s }); y += 1.93 * s * .70 * cos(nei); }
  const ZL = [], kuppel = [[], []], erste = reihen.length - 6; let oben = null;
  reihen.forEach(({ rr, y, nei, s }, k) => { for (let i = 0; i < ZN; i++) for (const zw of [0, 1]) {
    const a = (i + (k % 2 + zw) / 2) / ZN * 2 * PI; vz.set(-sin(a) * cos(nei), -sin(nei), -cos(a) * cos(nei)); vx.set(-cos(a), 0, sin(a)); vy.crossVectors(vz, vx); const o = new T.Vector3(sin(a) * rr, y, cos(a) * rr), q = new T.Quaternion().setFromRotationMatrix(m4.makeBasis(vx, vy, vz));
    if (!zw) { ZL.push({ p: o, q, s, k }); if (k >= erste && k < reihen.length - 1) kuppel[0].push({ p: o.clone().addScaledVector(vy, .70 * s).addScaledVector(vz, -.26 * s), q, s: s * .50, k }); if (!i) oben = o.clone().addScaledVector(vy, 1.93 * s); }
    else if (k >= erste && k < reihen.length - 2) kuppel[1].push({ p: o.clone().addScaledVector(vy, 1.50 * s).addScaledVector(vz, .02 * s), q: q.clone().multiply(q1.setFromAxisAngle(new T.Vector3(0, 0, 1), PI / 4)), s: s * .36, k });
  } });
  for (const l of kuppel) for (let i = l.length - 1; i > 0; i--) { const j = floor(Z() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }

  // ---------- Plätze der Fliesen: Wand, Schwarm, Kuppel, Tisch
  const NI = klein ? 8 : 10, NJ = 5, roh = []; for (let i = -NI; i <= NI; i++) for (let j = -NJ; j <= NJ; j++) { roh.push([0, i * 2.02, j * 2.02]); if (i < NI && j < NJ) roh.push([1, (i + .5) * 2.02, (j + .5) * 2.02]); }
  const TR = .63, TIS = 6.35, plaetze = [[], []]; for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) for (const f of [0, 1]) { const x = (i + f / 2) * TR * 2.03, z = (j + f / 2) * TR * 2.03; if (hypot(x, z) < TIS + TR * .9) plaetze[f].push([x, z]); }
  // Ausgefranster Rand, quer nach links und hoch nach unten. Kreuze gibt es nur, wo vier Sterne sie einfassen
  const kante_ = [(x, y) => x + 1.3 + sin(y * 1.7) * .9, (x, y) => y + 1.1 + sin(x * 1.9 + 1) * .8], randVon = (h, form, x, y) => form ? min(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c]) => kante_[h](x + a * 1.01, y + c * 1.01))) : kante_[h](x, y);
  const K = [], zaehl = [0, 0], ku = [0, 0]; let held; const eul = (a, c, d) => new T.Quaternion().setFromEuler(new T.Euler(a, c, d));
  roh.sort((a, c) => hypot(a[1], a[2]) - hypot(c[1], c[2])).forEach(([form, x, y]) => {
    const n = zaehl[form]++, k = { form, i: n, z: [Z(), Z(), Z(), Z()], achse: Z(0, 2 * PI), W0: new T.Vector3(x, y, 0), W: [], WQ: [], frei: [] }, [z0, z1, z2, z3] = k.z;
    for (const hh of [0, 1]) { const rand = randVon(hh, form, x, y), frei = rand < 0, nah = exp(-(max(0, rand - (form ? .8 : 0)) ** 2) * .55) * (form ? .35 : 1); k.frei.push(frei);
      k.W.push(frei ? (hh ? new T.Vector3(x * 1.5, y * 1.3 - 8, 2 + z0 * 5) : new T.Vector3(x * 1.25 - 7, y * 1.35, 2 + z0 * 5)) : new T.Vector3(x + nah * (z1 - .6) * .5, y + nah * (z2 - .5) * .4, nah * (.25 + z0 * 1.5))); k.WQ.push(eul((z1 - .5) * (frei ? 3 : nah * 1.3), (z2 - .5) * (frei ? 3 : nah * 1.5), (z3 - .5) * nah * .8)); }
    const w = Z(0, 2 * PI), d = 3.4 + 15 * sqrt(Z()); k.F = new T.Vector3(cos(w) * d * 1.15 + 1, sin(w) * d * .8, -3 - Z() * 17); if (k.F.x < 0) k.F.z -= 5; if (form) k.F.set(k.F.x * 1.6, k.F.y * 1.6, -36 - Z() * 10); k.FQ = eul(Z(-1, 1), Z(-1, 1), Z(0, 6));
    if (form === 0 && n === 0) { held = k; k.F.set(.35, 0, .4); k.FQ = eul(-.34, -.30, .14); }
    const pl = plaetze[form][n]; k.TP = pl && new T.Vector3(pl[0], -DICK * TR / 2 - .014 + (z1 - .5) * .014, pl[1]); k.TQ = eul(-PI / 2 + (z2 - .5) * .014, (z3 - .5) * .014, 0);
    const c = !k.TP && kuppel[form][ku[form]++]; if (c) { k.K = c.p; k.KQ = c.q; k.KS = c.s; k.ring = c.k; } else { const a = Z(0, 2 * PI), rr = k.TP ? 11 + Z() * 5 : 30; k.K = new T.Vector3(sin(a) * rr, k.TP ? -4 - Z() * 5 : 6 + Z() * 6, cos(a) * rr); k.KQ = k.FQ; k.KS = 1; k.ring = 3; }
    k.farbe = c ? c.k : floor(z0 * 97); K.push(k);
  });
  const netze = [0, 1].map(f => { const g = fliese(f), n = zaehl[f], m = new T.InstancedMesh(g, kstoff(f), n); for (const [a, c] of [['aF1', 3], ['aF2', 3], ['aZ', 4]]) g.setAttribute(a, new T.InstancedBufferAttribute(new Float32Array(n * c), c)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; szene.add(m); return m; });
  let kueche = 0, wechsel = null; const farbeSetzen = (k, art) => { const g = netze[k.form].geometry, Q = KUECHEN[art], l = k.form ? Q.kreuz : Q.stern, c = farb(l[k.farbe % l.length]), d = farb(Q.zwei[k.form]); if (k.form && c.getHex() === d.getHex()) d.set(Q.kreuz[0]); g.attributes.aF1.setXYZ(k.i, c.r, c.g, c.b); g.attributes.aF2.setXYZ(k.i, d.r, d.g, d.b); g.attributes.aZ.setXYZW(k.i, k.z[0], k.z[1], art, 0); k.art = art; for (const a of ['aF1', 'aF2', 'aZ']) g.attributes[a].needsUpdate = true; };
  K.forEach(k => farbeSetzen(k, 0));
  b.waehle = art => { kueche = art; wechsel = 0; b.wecke(); };

  // Eine Zelle: zwei gewölbte Flächen mit Mittelgrat, Spitzbogen, goldener Rahmen
  const zelle = (() => {
    const n = klein ? 4 : 6, h = klein ? 9 : 14, R = 1.45, U0 = .55, H = U0 + sqrt(2 * R - 1), V = [], C = [], ix = [], breit = y => y < U0 ? 1 : max(0, sqrt(max(0, R * R - (y - U0) ** 2)) - R + 1), tief = y => .98 * sqrt(max(0, 1 - (y / H) ** 2.2));
    for (const s of [-1, 1]) { const o = V.length / 3; for (let j = 0; j <= h; j++) for (let i = 0; i <= n; i++) { const y = j / h * H, u = i / n; V.push(s * u * breit(y), y, -tief(y) * (1 - u) ** 1.12); C.push(0, y / H, u); } for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, q = [a, a + 1, a + n + 2, a, a + n + 2, a + n + 1]; ix.push(...(s > 0 ? q : q.reverse())); } }
    const L = []; for (let j = 0; j <= h; j++) L.push([-breit(j / h * H), j / h * H]); for (let j = h - 1; j >= 0; j--) L.push([breit(j / h * H), j / h * H]);
    const prof = [[.0, -.02], [.0, .05], [.035, .075], [.07, .05], [.07, -.12]], m = prof.length, o = V.length / 3; L.forEach(([x, y], i) => { const a = L[max(0, i - 1)], c = L[min(L.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = i === h ? 0 : -(c[1] - a[1]) / l, ny = i === h ? 1.5 : (c[0] - a[0]) / l; for (const [d, z] of prof) { V.push(x + nx * d, y + ny * d, z); C.push(1, y / H, 1); } });
    for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < m - 1; k++) { const a = o + i * m + k; ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  })();
  const zst = new T.MeshPhysicalMaterial({ side: T.DoubleSide, clearcoat: 1, clearcoatRoughness: .06, roughness: .4, color: 0xffffff }); zst.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 aC; varying vec3 vC; varying vec2 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC; vS=position.xy+vec2(float(gl_InstanceID)*.37,float(gl_InstanceID)*.61);');
    s.fragmentShader = 'uniform sampler2D uGlasur; uniform vec4 uNebel; uniform vec2 uWeite; varying vec3 vC; varying vec2 vS;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec4 g1=texture2D(uGlasur,vS*.42), g2=texture2D(uGlasur,vS*.13); float w=fwidth(vC.b); float go=max(smoothstep(.45,.55,vC.r),max(1.-smoothstep(.022,.022+w*1.5,abs(vC.b-.80)),1.-smoothstep(.03,.03+w*1.5,vC.b)));
      diffuseColor.rgb*=(.78+.4*g2.b)*mix(1.,.62,smoothstep(.75,.0,vC.b))*mix(.62,1.,smoothstep(.0,.35,vC.g)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.3,(1.-smoothstep(.0,.05+fwidth(g1.r),g1.r))*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.56,.20),go);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.36,.2,go);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=go;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uNebel.rgb,uNebel.a*smoothstep(uWeite.x,uWeite.y,vViewPosition.z));'); };
  const zellen = new T.InstancedMesh(zelle, zst, ZL.length); zellen.castShadow = zellen.receiveShadow = true; zellen.frustumCulled = false; szene.add(zellen); const ZF = ['#ecd9ae', '#0e8f8c', '#ecd9ae', '#134a9c']; ZL.forEach((z, i) => zellen.setColorAt(i, farb(z.k === reihen.length - 1 ? '#d98a1c' : ZF[(reihen.length - z.k) % 4])));
  const oeffnung = new T.Mesh(new T.TorusGeometry(hypot(oben.x, oben.z) + .06, .11, 14, 96), new T.MeshStandardMaterial({ color: 0xe2a45c, metalness: 1, roughness: .2 })); oeffnung.rotation.x = PI / 2; szene.add(oeffnung);

  // Himmel hinter der Kuppel und Lichtbahnen
  const himmel = new T.Mesh(new T.SphereGeometry(70, 32, 24), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, f: { value: farb('#fff1da') } }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float a; uniform vec3 f; varying vec3 d; void main(){ float h=normalize(d).y; vec3 c=mix(vec3(.93,.52,.16),vec3(1.,.93,.80),smoothstep(.05,.75,h)); c=mix(vec3(.012,.13,.14),c,smoothstep(-.12,.35,h)); gl_FragColor=vec4(c,a); }' })); himmel.renderOrder = -5; szene.add(himmel);
  const strahl = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, z: U.uZeit }, vertexShader: 'varying vec2 u; varying float n; void main(){ u=uv; n=float(gl_InstanceID); vec3 p=position; p.x*=mix(1.,.34,uv.y); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.); }', fragmentShader: 'uniform float a,z; varying vec2 u; varying float n; void main(){ float s=pow(sin(u.x*3.14159),2.)*smoothstep(0.,.35,u.y)*smoothstep(1.,.82,u.y); gl_FragColor=vec4(vec3(1.,.86,.62),a*s*(.6+.4*sin(z*.35+n*2.3))); }' }), 9);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = new T.Quaternion().setFromEuler(new T.Euler(.12 * sin(i * 3), a, .16 * cos(i * 5))); strahl.setMatrixAt(i, m4.compose(vx.set(cos(a) * 1.3, 7, sin(a) * 1.3), q, vy.set(3.4, 15, 1))); } strahl.frustumCulled = false; szene.add(strahl);

  // ---------- Tischplatte unter den Fliesen, Wand und Schatten
  const platte = new T.Group(), putz = new T.MeshStandardMaterial({ color: 0x12302f, roughness: .95 }), kupferrand = new T.MeshPhysicalMaterial({ color: 0xd9966e, metalness: 1, roughness: .2 });
  { const s = new T.Mesh(new T.CylinderGeometry(TIS, TIS - .12, .36, klein ? 72 : 128), putz); s.position.y = -.265; const rp = [[-.03, -.12], [-.03, .015], [.0, .04], [.08, .05], [.15, .03], [.18, -.04], [.18, -.38], [.13, -.46], [-.1, -.48]].map(([a, c]) => new T.Vector2(TIS + a, c)), k = new T.Mesh(new T.LatheGeometry(rp, klein ? 96 : 192), kupferrand); platte.add(s, k); platte.traverse(o => o.castShadow = o.receiveShadow = true); szene.add(platte); }
  const wand = new T.Mesh(new T.PlaneGeometry(90, 60), new T.ShadowMaterial({ opacity: .5 })); wand.position.z = -DICK / 2 - .01; wand.receiveShadow = true; szene.add(wand);

  // ---------- Licht. Das Hauptlicht wirft ein Muster aus Sternen und Kreuzen
  const maske = (muster) => { const t = new T.CanvasTexture(bild(512, 512, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); if (!muster) return; x.fillStyle = '#4a3a2a'; x.fillRect(0, 0, 512, 512); x.filter = 'blur(3px)'; x.fillStyle = '#fff4df'; const s = 34; for (let i = -1; i < 9; i++) for (let j = -1; j < 9; j++) for (const f of [0, 1]) { x.beginPath(); (f ? FliesenForm.kreuz : FliesenForm.stern)(s * (f ? .62 : .84)).forEach(([a, c]) => x.lineTo(a + (i + f / 2) * s * 2 + 10, c + (j + f / 2) * s * 2 + 10)); x.closePath(); x.fill(); } })); t.colorSpace = T.SRGBColorSpace; return t; }, weiss = maske(false), gitter = maske(true);
  const haupt = new T.SpotLight(0xffffff, 3, 0, .5, .35, 0); haupt.castShadow = true; haupt.shadow.mapSize.setScalar(klein ? 1024 : 2048); haupt.shadow.normalBias = .02; haupt.shadow.bias = -.0004; haupt.shadow.radius = 2; haupt.map = weiss; szene.add(haupt, haupt.target);
  const kante = new T.DirectionalLight(0xbfe6e2, 1); szene.add(kante, kante.target); const glutL = [0, 1].map(() => { const l = new T.PointLight(0xff5a14, 0, 9, 1.6); szene.add(l); return l; });

  // ---------- Essen und Geschirr aus Blender
  const vorn = `uniform float uZeit;
    vec2 h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.xx+p.yx)*p.xy); }
    vec4 schlag(vec2 p){ vec2 i=floor(p),f=p-i; float d1=9.,d2=9.; vec2 o=vec2(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),c=g+.5+(h2(i+g)-.5)*.62-f; float d=dot(c,c); if(d<d1){d2=d1;d1=d;o=c;}else if(d<d2)d2=d; } return vec4(o,sqrt(d1),sqrt(d2)-sqrt(d1)); }`;
  const farbcode = `float sehr=texture(uKorn,vO*3.1).r-.5, roe=vDat.x+fein*.20+grob*.22+sehr*.10; vec4 hau=vec4(0.); vec3 nW=inverseTransformDirection(normalize(vNormal),viewMatrix);
    if(vStoff==S_Kupfer){ hau=schlag(vDat*16.*6.4); float alt=smoothstep(.55,.0,vZu)*.5+max(0.,grob)*.55; diffuseColor.rgb=mix(wF.rgb,vec3(.36,.14,.07),clamp(alt,0.,.75))*(.86+.2*smoothstep(0.,.2,hau.w)); rauh=alt*.2; }
    if(vStoff==S_Fleisch||vStoff==S_Hack){ float huhn=step(2.46,vWelt.x)*step(vWelt.x,3.44)*step(vWelt.z,1.6); vec3 ba=vStoff==S_Fleisch?mix(vec3(.40,.135,.045),vec3(.70,.30,.035),huhn):vec3(.33,.105,.036); // drei Sorten: Lamm, Safranhuhn, Hackfleisch
      vec3 c=mix(ba*1.25,ba*.80,smoothstep(.12,.45,roe)); c=mix(c,ba*vec3(.42,.34,.30),smoothstep(.45,.72,roe)); c=mix(c,vec3(.012,.0075,.0055),smoothstep(.74,1.02,roe)); c*=.80+.40*vDat.y; diffuseColor.rgb=c; float fett=smoothstep(-.03,.18,grob+fein*.5); rauh=mix(.16,-.20,fett)+smoothstep(.75,1.,roe)*.22; lackMal=.25+.75*fett; }
    if(vStoff==S_Paprika){ vec3 c=vDat.y<.35?vec3(.10,.25,.018):vDat.y<.75?vec3(.86,.42,.02):vec3(.62,.045,.012); c*=.8+grob*.5; c=mix(c,c*c*1.2+vec3(.02,.01,0.),smoothstep(.2,.5,roe)); diffuseColor.rgb=mix(c,vec3(.014,.009,.006),smoothstep(.58,.84,roe)); }
    if(vStoff==S_Zwiebel){ vec3 c=mix(vec3(.80,.62,.46),vec3(.42,.06,.16),smoothstep(.35,.62,vDat.y+grob*.3)); c*=.85+.3*abs(sin(vO.x*42.))*.3; diffuseColor.rgb=mix(c,vec3(.10,.035,.012),smoothstep(.52,.9,roe)); }
    if(vStoff==S_Tomate){ vec3 c=mix(wF.rgb*1.1,vec3(.72,.16,.02),smoothstep(.55,.9,vDat.y)*.6); c=mix(c,wF.rgb*.4,smoothstep(.25,.6,roe)); diffuseColor.rgb=mix(c,vec3(.014,.008,.006),smoothstep(.6,.9,roe)); }
    if(vStoff==S_Brot){ float bx=vDat.x+grob*.18+fein*.14+sehr*.07; vec3 c=mix(vec3(.88,.68,.38),vec3(.78,.45,.14),smoothstep(.10,.40,bx)); c=mix(c,vec3(.44,.165,.034),smoothstep(.42,.66,bx)); c=mix(c,vec3(.060,.022,.010),smoothstep(.68,.94,bx)); c=mix(c,vec3(.95,.86,.68),smoothstep(.10,.3,sehr+fein*.7)*.38*(1.-smoothstep(.3,.6,bx))); diffuseColor.rgb=c; rauh=-.22*smoothstep(.35,.65,bx); }
    if(vStoff==S_Sesam) diffuseColor.rgb=mix(vec3(.93,.80,.55),vec3(.66,.40,.14),smoothstep(.3,1.,vDat.y));
    if(vStoff==S_Blatt){ diffuseColor.rgb=mix(vec3(.050,.185,.020),vec3(.028,.120,.016),vDat.y)*(1.+grob*.7); if(vDat.x<.1) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.30,.06),.6); }
    if(vStoff==S_Limette){ vec3 c=mix(vec3(.36,.19,.065),vec3(.085,.036,.014),smoothstep(.25,.8,vDat.x+grob*.4)); diffuseColor.rgb=c*(.8+.4*vDat.y); }
    if(vStoff==S_Kohle){ float w=texture(uKorn,vO*1.3+vec3(0.,uZeit*.010,0.)).r*.6+texture(uKorn,vO*3.7-vec3(uZeit*.014,0.,0.)).r*.4; float hei=(1.-smoothstep(.50,.90,vWelt.y))*.62+max(0.,-nW.y)*.45+vDat.x*.42-.34+(w-.5)*1.0+.05*sin(uZeit*1.3+vO.x*9.); float as=smoothstep(.0,.7,nW.y)*smoothstep(.42,.62,w); diffuseColor.rgb=mix(vec3(.016,.014,.013),vec3(.33,.30,.28),as*.38);
      vec3 gf=mix(vec3(.40,.007,.0),vec3(1.,.13,.006),smoothstep(.05,.45,hei)); gf=mix(gf,vec3(1.,.40,.06),smoothstep(.45,1.,hei)); glut=gf*smoothstep(.0,.6,hei)*3.6*(1.-as*.75); }`;
  const normcode = `if(vStoff==S_Kupfer){ vec2 q=vDat; vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); vec2 ux=dFdx(q),uy=dFdy(q); vec3 a=cross(py,normal),c=cross(normal,px); vec3 tx=a*ux.x+c*uy.x,ty=a*ux.y+c*uy.y; float l=inversesqrt(max(max(dot(tx,tx),dot(ty,ty)),1e-12)); float nah=1.-smoothstep(9.,30.,vViewPosition.z)*.6; normal=normalize(normal+(tx*hau.x+ty*hau.y)*l*.62*nah*smoothstep(.0,.24,hau.w)*faceDirection); }`;
  const leuchtcode = `if(vStoff==S_Zwiebel||vStoff==S_Tomate||vStoff==S_Paprika||vStoff==S_Blatt) totalEmissiveRadiance+=diffuseColor.rgb*.07*vZu;`;
  const M = await Modell(b, window.MODELL, { vorn, farbcode, normcode, leuchtcode, uniforms: { uZeit: U.uZeit } }); M.stoff.side = T.DoubleSide; M.stoff.shadowSide = T.FrontSide; M.stoff.envMapIntensity = 1; M.U.uNebel = U.uNebel; M.U.uWeite = U.uWeite;

  // ---------- Reis im Topf: einzelne Körner, oben mit Safran, dazu Möhren und Rosinen
  const TOPF = new T.Vector3(-3.35, 0, -.35), reis = new T.Group(); szene.add(reis);
  const huegel = (x, z) => { const q = hypot(x, z) / 1.3; return 1.27 + .92 * (1 - q * q) ** 1.0 * (1 + .06 * sin(x * 4 + 1) * cos(z * 5)); };
  const grund = new T.Mesh(new T.CircleGeometry(1.31, 48, 0, 2 * PI), new T.MeshStandardMaterial({ color: 0xc9933a, roughness: .8 })); { const g = new T.RingGeometry(.001, 1.31, 56, 14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, huegel(x, -y) - .07, -y); } g.computeVertexNormals(); grund.geometry = g; } grund.receiveShadow = true; reis.add(grund);
  const kstf = (o, l = .10) => { const m = new T.MeshPhysicalMaterial({ roughness: .42, clearcoat: .35, clearcoatRoughness: .3, ...o }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uNebel: U.uNebel, uWeite: U.uWeite }); s.fragmentShader = 'uniform vec4 uNebel; uniform vec2 uWeite;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*${l.toFixed(3)};`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uNebel.rgb,uNebel.a*smoothstep(uWeite.x,uWeite.y,vViewPosition.z));'); }; m.customProgramCacheKey = () => 'korn' + l; return m; };
  const streu = (g, stoff, n, f) => { const m = new T.InstancedMesh(g, stoff, n), e = new T.Euler(), q = new T.Quaternion(), qn = new T.Quaternion(), auf = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(); for (let i = 0; i < n; i++) { const o = f(i), h = .01, nx = -(huegel(o.x + h, o.z) - huegel(o.x - h, o.z)) / 2 / h, nz = -(huegel(o.x, o.z + h) - huegel(o.x, o.z - h)) / 2 / h; qn.setFromUnitVectors(auf, vx.set(nx, 1, nz).normalize()); q.setFromEuler(e.set(o.kipp || 0, Z(0, 2 * PI), 0, 'YXZ')); p.set(o.x, huegel(o.x, o.z) + o.h, o.z); m.setMatrixAt(i, m4.compose(p, qn.multiply(q), s.setScalar(o.s))); m.setColorAt(i, o.c); } m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; reis.add(m); return m; };
  const ort = (rm = 1.27, pot = .5) => { const a = Z(0, 2 * PI), q = Z() ** pot * rm; return { x: cos(a) * q, z: sin(a) * q }; };
  // Reiskorn: lang, spitz zulaufend, leicht gebogen
  const korn = new T.LatheGeometry(Array.from({ length: klein ? 6 : 9 }, (_, i, n = klein ? 5 : 8) => { const u = i / n * 2 - 1; return new T.Vector2(.0185 * sqrt(max(0, 1 - abs(u) ** 2.6)) + .0002, u * .098); }), klein ? 5 : 7); korn.rotateX(PI / 2); { const p = korn.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + p.getZ(i) ** 2 * 1.5); korn.computeVertexNormals(); }
  const weissR = farb('#ffe2bd'), gelb = farb('#f3a713'), hellgelb = farb('#f8d272');
  streu(korn, kstf({ roughness: .36, clearcoat: .5 }, .12), klein ? 2100 : 4600, () => { const o = ort(), tief = Z(), q = hypot(o.x, o.z), sa = 1.75 - q * 1.25 + sin(o.x * 4.2 + o.z * 3) * .30 + Z(-.24, .24); return { ...o, h: -.05 + tief * .08, kipp: Z(-.42, .42), s: Z(.86, 1.18), c: (sa > .62 ? hellgelb.clone().lerp(gelb, klemm((sa - .62) * 2 + Z(-.2, .2))) : weissR.clone().lerp(hellgelb, max(0, sa - .2) * .8 * Z())).multiplyScalar(.52 + tief * .48) }; });
  const mohr = new T.CapsuleGeometry(.021, .32, 3, 6, 6); mohr.rotateX(PI / 2); { const p = mohr.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); p.setX(i, p.getX(i) * 1.25 + z * z * 1.5); p.setY(i, y * .75 - z * z * .55); } mohr.computeVertexNormals(); }
  streu(mohr, kstf({ roughness: .26, clearcoat: .9, clearcoatRoughness: .18 }, .05), klein ? 60 : 120, () => ({ ...ort(1.0, .62), h: Z(.02, .06), kipp: Z(-.16, .16), s: Z(.7, 1.2), c: farb('#c94a06').lerp(farb('#ef8a1a'), Z()) }));
  const rosine = new T.SphereGeometry(.068, klein ? 14 : 26, klein ? 10 : 18); { const p = rosine.attributes.position; for (let i = 0; i < p.count; i++) { vx.fromBufferAttribute(p, i); const a = Math.atan2(vx.y, vx.x), f = 1 + .11 * sin(a * 7 + vx.z * 30) * (1 - (vx.z / .068) ** 2) + .05 * sin(a * 3 - vx.z * 60); p.setXYZ(i, vx.x * f, vx.y * f * .75, vx.z * 1.4); } rosine.computeVertexNormals(); }
  streu(rosine, kstf({ roughness: .3, clearcoat: .8 }, .02), klein ? 24 : 42, () => ({ ...ort(1.08, .6), h: Z(.02, .06), kipp: Z(-.4, .4), s: Z(.75, 1.15), c: farb('#4a1a0c').lerp(farb('#1f0b09'), Z()) }));
  const mandel = new T.SphereGeometry(.05, 10, 6); mandel.scale(.55, .22, 1.9); streu(mandel, kstf({ roughness: .5 }, .08), klein ? 20 : 40, () => ({ ...ort(1.05, .6), h: Z(.04, .07), kipp: Z(-.25, .25), s: Z(.75, 1.1), c: Z() > .45 ? farb('#ecd5a6') : farb('#8aa336') }));
  const kraut = new T.PlaneGeometry(.075, .045, 3, 2); { const p = kraut.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 7 + p.getY(i) * .3); kraut.rotateX(-PI / 2); kraut.computeVertexNormals(); }
  streu(kraut, kstf({ roughness: .5, side: T.DoubleSide }, .08), klein ? 90 : 190, () => ({ ...ort(1.2, .5), h: Z(.03, .07), kipp: Z(-.5, .5), s: Z(.5, 1.15), c: farb('#2f6a12').lerp(farb('#6d9a24'), Z()) }));
  const faden = new T.CapsuleGeometry(.0055, .13, 2, 5, 5); faden.rotateX(PI / 2); { const p = faden.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + sin(p.getZ(i) * 26) * .012); }
  streu(faden, kstf({ roughness: .5 }, .06), klein ? 40 : 90, () => ({ ...ort(.8, .6), h: Z(.05, .08), kipp: Z(-.2, .2), s: Z(.8, 1.4), c: farb('#8a1206').lerp(farb('#c23a08'), Z()) }));

  // ---------- Teeglas: Tulpe, Tee leuchtet am dünnen Rand heller
  const tee = [[-1.55, 3.3], [4.35, 1.75]].map(([x, z]) => {
    const g = new T.Group(); g.position.set(x, .06, z); const prof = (d) => [[0, .03 + d], [.24 - d, .035 + d], [.315 - d, .12], [.345 - d, .24], [.33 - d, .42], [.27 - d, .62], [.25 - d, .74], [.275 - d, .9], [.33 - d, 1.06]], kurve = p => new T.SplineCurve(p.map(q => new T.Vector2(...q))).getPoints(48);
    const tst = new T.ShaderMaterial({ uniforms: { ...U, uL: { value: 1 } }, vertexShader: 'varying vec3 n,v,o; void main(){ o=position; vec4 m=modelViewMatrix*vec4(position,1.); v=-m.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*m; }', fragmentShader: `uniform float uL; varying vec3 n,v,o; void main(){ vec3 N=normalize(n),V=normalize(v); float d=abs(dot(N,V)); // Weg des Lichts durch den Tee: in der Mitte lang, am Rand kurz
      vec3 c=exp(-vec3(.75,2.3,6.5)*(.25+1.55*d))*vec3(1.05,.85,.6); vec3 L=normalize(vec3(-.55,.25,-.6)); float br=pow(max(0.,dot(-N,normalize(L+vec3(0.,-.35,0.)))),3.); c+=vec3(1.,.36,.05)*br*.0; c+=vec3(1.1,.40,.06)*pow(max(0.,dot(N,normalize(vec3(.62,-.28,.55)))),6.)*.9; c+=vec3(1.,.38,.05)*smoothstep(.17,.02,o.y)*.35; c*=mix(.72,1.12,smoothstep(.1,.8,o.y))*uL; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const innen = kurve(prof(.028)).filter(p => p.y < .87), t = new T.Mesh(new T.LatheGeometry(innen, 48), tst); const sp = new T.Mesh(new T.CircleGeometry(innen[innen.length - 1].x, 40), new T.MeshPhysicalMaterial({ color: 0x4a1003, roughness: .03, emissive: 0x3a0d02, emissiveIntensity: .9 })); sp.rotation.x = -PI / 2; sp.position.y = innen[innen.length - 1].y;
    const gst = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .03, metalness: 0, transparent: true, opacity: 1, depthWrite: false, side: T.DoubleSide, specularIntensity: 1, ior: 1.5 }); gst.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'vec3 sp2=reflectedLight.directSpecular+reflectedLight.indirectSpecular; float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); diffuseColor.a=clamp(max(sp2.r,max(sp2.g,sp2.b))*1.2+fr*.5+.03,0.,1.); outgoingLight=(sp2*1.2+vec3(.75,.85,.82)*fr*.25)/max(diffuseColor.a,.05);\n#include <opaque_fragment>'); };
    const glas = new T.Mesh(new T.LatheGeometry([...kurve(prof(0)), new T.Vector2(.322, 1.072), ...kurve(prof(.02)).reverse()], 64), gst); glas.renderOrder = 4; const gr = new T.Mesh(new T.TorusGeometry(.327, .007, 8, 64), new T.MeshStandardMaterial({ color: 0xe0963a, metalness: 1, roughness: .2 })); gr.rotation.x = PI / 2; gr.position.y = 1.03;
    t.castShadow = true; g.add(t, sp, glas, gr); szene.add(g); g.userData = { tst, y: g.position.y }; return g;
  });

  // ---------- Dampf und Funken
  const dampfst = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { z: U.uZeit, a: { value: 1 } }, vertexShader: 'attribute vec4 aD; varying vec2 u; varying vec4 vD; void main(){ u=uv; vD=aD; vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); vec2 s=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)); vec3 hoch=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); m.xyz+=vec3(1.,0.,0.)*position.x*s.x+hoch*(position.y+.5)*s.y; gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float z,a; varying vec2 u; varying vec4 vD; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float r(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float n(vec2 p){ float s=0.,w=.5; for(int i=0;i<4;i++){ s+=w*r(p); p=p*2.03+7.1; w*=.5; } return s; }
      void main(){ vec2 p=u; float zz=z*vD.y+vD.x*17.; p.x+=(n(vec2(p.y*1.6-zz*.32,vD.x*9.))-.5)*.75*p.y; float w=n(vec2(p.x*3.2+vD.x*5.,p.y*1.9-zz*.5)), fa=n(vec2(p.x*6.+w*2.,p.y*2.6-zz*.62)); float s=smoothstep(.40,.78,w*.6+fa*.5); float m=smoothstep(.0,.16,p.y)*pow(1.-p.y,1.4)*pow(max(0.,1.-pow(abs(p.x-.5)*2.,2.)),1.6); gl_FragColor=vec4(vec3(1.,.96,.90),s*m*vD.z*a); }` });
  const DA = [[-3.55, 1.9, -.4, 2.6, 4.6], [-3.05, 1.7, .1, 2.0, 3.8], [.5, .8, 2.3, 2.6, 3.6], [1.6, .8, 2.7, 2.2, 3.0], [-1.55, .95, 3.3, .6, 1.5], [4.35, .95, 1.75, .6, 1.5], [1.0, 1.7, -1.3, 2.6, 3.4], [3.1, 1.7, -.9, 2.2, 3.0]], dampfG = new T.PlaneGeometry(1, 1), dD = new T.InstancedBufferAttribute(new Float32Array(DA.length * 4), 4); dampfG.setAttribute('aD', dD); const dampf = new T.InstancedMesh(dampfG, dampfst, DA.length); dampf.frustumCulled = false; dampf.renderOrder = 6; DA.forEach((d, i) => dampf.setMatrixAt(i, m4.compose(vx.set(d[0], d[1], d[2]), q1.identity(), vy.set(d[3], d[4], 1)))); szene.add(dampf);
  const FN = klein ? 34 : 70, fp = new Float32Array(FN * 3), fz = new Float32Array(FN), fu = new T.BufferGeometry(); for (let i = 0; i < FN; i++) { fp.set([Z(-2, 2), 0, Z(-.7, .7)], i * 3); fz[i] = Z(); } fu.setAttribute('position', new T.BufferAttribute(fp, 3)); fu.setAttribute('s', new T.BufferAttribute(fz, 1));
  const funken = new T.Points(fu, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { z: U.uZeit, a: { value: 0 }, g: { value: 1 } }, vertexShader: 'attribute float s; uniform float z,g; varying float l; void main(){ float k=fract(z*(.10+.16*s)+s*13.); vec3 p=position; p.y+=k*k*1.2+k*(1.6+2.4*fract(s*7.)); p.x+=sin(z*1.1+s*40.)*.25*k+.5*k*(fract(s*31.)-.5); p.z+=cos(z*.9+s*30.)*.25*k; l=smoothstep(0.,.08,k)*(1.-k); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=g*(.018+.03*fract(s*17.))/-m.z; }', fragmentShader: 'uniform float a; varying float l; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.42,.08,smoothstep(.5,.1,d)*l*a); }' })); funken.frustumCulled = false; funken.position.set(2, .9, -1.15); funken.rotation.y = .16 * -1; szene.add(funken);

  // ---------- Wann was auf den Tisch kommt: [von, bis, Fallhöhe, Drehung]
  const mangal = new T.Vector3(2, 1.36, -1.15), WANN = { Mangal: [.505, .552, 5, .5], Kohle: [.505, .552, 5, .5], S0: [.543, .574, 3.4, 0], S1: [.550, .581, 3.6, 0], S2: [.557, .588, 3.8, 0], S3: [.564, .595, 4, 0], S4: [.571, .602, 4.2, 0], Tablett: [.655, .692, 4, .8], Brot0: [.680, .712, 4.5, -1], Brot1: [.688, .722, 5, 1.4], Brot2: [.697, .732, 5.5, -1.8], Brot8: [.705, .738, 5, .6], Brot9: [.710, .742, 5, -.6], Topf: [.765, .805, 5, .9], Topf9: [.80, .832, 4, 1.2], Topf8: [.785, .822, 4, -.5], Tee0: [.878, .918, 3.4, 1.2], Tee1: [.888, .926, 3.4, -1.2] };
  const MITTE = { Mangal: [2, -1.15], Kohle: [2, -1.15], Tablett: [1.05, 2.55], Brot: [1.05, 2.5], Topf: [-3.35, -.35], Tee0: [-1.55, 3.3], Tee1: [4.35, 1.75] };
  M.liste.forEach(e => { const n = e.name.split('_')[0]; e.gr = n; e.w = WANN[n]; const c = MITTE[n] || MITTE[n.slice(0, 4)] || MITTE.Mangal; e.c = new T.Vector3(c[0], 0, c[1]); });
  const Y = new T.Vector3(0, 1, 0), KL = new T.Vector3(.16, 0, 1).normalize(), qa = new T.Quaternion(), qb = new T.Quaternion(), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), ax = new T.Vector3(), p2 = new T.Vector3(), eu = new T.Euler();
  const lage = (w, t) => { const x = klemm((t - w[0]) / (w[1] - w[0])), e = 1 - (1 - x) ** 3, nach = x > .75 ? sin((x - .75) * 4 * PI) * .03 : 0; return [e, (1 - e) * w[2] + nach, (1 - e) * w[3], x]; };

  // ---------- Fahrt: t, Ziel x y z, Abstand, Drehung, Höhe, Neigung, Versatz x y, Blickwinkel
  const FQ = Fahrt([[0, .6, 0, 0, 17.5, -17, 4, 0, 0, 0, 26], [.05, .7, 0, 0, 16.5, -14, 3, 0, 0, 0, 26], [.12, .5, 0, .2, 9, -4, 2, 0, .1, 0, 26], [.17, .35, 0, .4, 4.35, 9, 5, 0, .215, .02, 26], [.245, .35, 0, .4, 4.15, 17, 9, 0, .215, .02, 26], [.30, .2, 2, 0, 9, 14, -20, 0, .05, 0, 38], [.365, 0, 14, 0, 12.6, 4, -84, 0, 0, 0, 56], [.43, 0, 14, 0, 11.4, -8, -88, 0, 0, 0, 56], [.475, 0, 9.2, 0, 6, -20, -24, 0, 0, 0, 52], [.53, .4, 1.2, -.4, 11.2, -30, 48, 0, .06, 0, 36],
    [.60, 2, 1.25, -1.1, 10, -36, 17, 0, .17, .15, 26], [.648, 2, 1.25, -1.1, 9.2, -29, 14, 0, .17, .15, 26], [.725, 1.15, .4, 2.6, 8.8, 60, 19, 0, .20, .23, 26], [.768, 1.15, .4, 2.6, 8.1, 70, 15, 0, .20, .23, 26], [.83, -3.35, 1.35, -.35, 8.6, -62, 24, 0, .20, .15, 26], [.878, -3.35, 1.35, -.35, 7.9, -54, 20, 0, .20, .15, 26], [.95, .1, .6, .2, 22, -12, 17, 0, 0, .17, 26], [1, .1, .6, .2, 21, -4, 15, 0, 0, .17, 26]]);
  const FH = Fahrt([[0, 1.0, .9, 0, 18, -13, 4, 0, 0, -.12, 30], [.05, 1.1, .9, 0, 17, -10, 3, 0, 0, -.12, 30], [.12, .6, .2, .2, 11, -3, 2, 0, 0, -.12, 28], [.17, .35, 0, .4, 6.8, 8, 5, 0, 0, -.2, 26], [.245, .35, 0, .4, 6.5, 15, 9, 0, 0, -.2, 26], [.30, .2, 2, 0, 10, 12, -20, 0, 0, 0, 42], [.365, 0, 14, 0, 12.8, 4, -84, 0, 0, 0, 66], [.43, 0, 14, 0, 11.8, -8, -88, 0, 0, 0, 66], [.475, 0, 9.2, 0, 6, -20, -24, 0, 0, 0, 56], [.53, .4, 1.2, -.4, 12, -30, 48, 0, 0, 0, 42],
    [.60, 2, 1.2, -1.1, 14.6, -36, 24, 0, 0, .17, 28], [.648, 2, 1.2, -1.1, 13.6, -29, 21, 0, 0, .17, 28], [.725, 1.1, .4, 2.6, 12.6, 60, 28, 0, 0, .23, 28], [.768, 1.1, .4, 2.6, 11.8, 70, 24, 0, 0, .23, 28], [.83, -3.35, 1.4, -.35, 9.6, -62, 27, 0, 0, .17, 28], [.878, -3.35, 1.4, -.35, 9, -54, 23, 0, 0, .17, 28], [.95, .1, .4, .3, 32, -14, 32, 0, 0, .16, 30], [1, .1, .4, .3, 31, -6, 29, 0, 0, .16, 30]]);
  let w = 1, h = 1; b.beiGroesse = (a, c) => { w = a; h = c; b.wecke(); }; w = canvas.clientWidth; h = canvas.clientHeight;
  // Zeiger auf der Wand
  const strahler = new T.Raycaster(), ebene = new T.Plane(new T.Vector3(0, 0, 1), 0), maus = new T.Vector3(99, 99, 0), mausZ = new T.Vector3(99, 99, 0); let druck = 0;

  // o: { zeit, blick:[x,y], auf 0..1 Eröffnung, zeiger:[x,y]|null, farbe: Nebelfarbe [r,g,b] 0..1, dt }
  b.stelle = (t, o) => {
    const { zeit, blick, auf, farbe, dt } = o, hoch = w / h < 1.02, hz = +hoch, er = 1 - weich(0, 1, auf), f = (hoch ? FH : FQ)(t), ruhe = 1 - weich(.03, .1, t);
    U.uZeit.value = zeit; if (wechsel !== null) { wechsel += dt / 1000; if (wechsel > 2.6) { wechsel = null; K.forEach(k => k.art !== kueche && farbeSetzen(k, kueche)); } }
    // Fliesen
    druck += ((o.zeiger && ruhe > 0 ? 1 : 0) - druck) * min(1, dt / 160); if (o.zeiger && ruhe > 0) { strahler.setFromCamera(p2.set(o.zeiger[0], -o.zeiger[1], 0), kamera); strahler.ray.intersectPlane(ebene, mausZ); maus.x > 90 ? maus.copy(mausZ) : maus.lerp(mausZ, min(1, dt / 110)); }
    const auseinander = weich(.485, .54, t); U.uRund.value = t > .44 ? TIS - .01 : 0;
    for (const k of K) {
      k.quer ??= Math.round(k.achse / PI * 4) * PI / 4; // Symmetrieachse: umgedreht bleibt das Raster geschlossen
      const [z0, z1, z2, z3] = k.z, d = k === held ? 0 : z3, a = weich(.045 + d * .035, .125 + d * .035, t), kr = k.ring / reihen.length, frei = k.frei[hz], c = weich(.255 + kr * .035 + z2 * .02, .325 + kr * .03 + z2 * .02, t);
      p.copy(k.W[hz]); q.copy(k.WQ[hz]); let g = 1, dreh = 0;
      if (auf < 1) { const st = klemm((hypot(k.W0.x - 6, k.W0.y - 3.5) / 21)) * .52 + z1 * .05, u = klemm((auf - .04 - st) / .24), l = frei ? weich(.45, 1, klemm((auf - .30 - st * .55 - z2 * .06) / .38)) : weich(0, 1, u); dreh = (1 - weich(0, 1, u)) * PI; p.copy(k.W0).lerp(k.W[hz], l); p.z += sin(u * PI) * .9; q.identity().slerp(k.WQ[hz], l); }
      if (druck > .01 && ruhe > 0 && !frei) { const dx = p.x - maus.x, dy = p.y - maus.y, e = exp(-(dx * dx + dy * dy) * .22) * druck * ruhe; p.z += e * .75; q.multiply(qa.setFromEuler(eu.set(dy * e * .22, -dx * e * .22, 0))); }
      if (a > 0) { p2.copy(k.F); if (k !== held) p2.y += sin(zeit * .5 + z0 * 9) * .22; p.lerp(p2, a); p.z += sin(a * PI) * (1.5 + z0 * 4) * (k === held ? .2 : 1); q.slerp(k.FQ, a); dreh += a * 2 * PI * (k === held ? 1 : z1 > .5 ? 1 : 2); const sch = a * (1 - c) * .1; q.multiply(qa.setFromEuler(eu.set(sin(zeit * .4 + z0 * 7) * sch, cos(zeit * .33 + z1 * 7) * sch, 0))); }
      if (c > 0) { p.lerp(k.K, c); const wi = (1 - c) * sin(c * PI) * 1.2; p.applyAxisAngle(Y, wi); q.slerp(k.KQ, c); g += (k.KS - 1) * c; dreh += c * 2 * PI; if (auseinander > 0 && !k.TP) { p.x *= 1 + auseinander * 1.6; p.z *= 1 + auseinander * 1.6; p.y += auseinander * 3; g *= 1 - auseinander; } }
      if (k.TP) { const v = hypot(k.TP.x, k.TP.z) / 6.4, e = weich(.44 + v * .03 + z2 * .012, .495 + v * .03 + z2 * .012, t); if (e > 0) { p.lerp(k.TP, e); p.y += sin(e * PI) * (1.1 + 1.6 * z1); const fl = weich(0, .72, e); q.slerp(k.TQ, fl); g += (TR - g) * e; dreh += fl * 2 * PI; } }
      if (wechsel !== null) { const x = klemm((wechsel - hypot(k.F.x - .4, k.F.y) * .045 - z2 * .12) / 1.05), e = weich(0, 1, x); if (x > .5 && k.art !== kueche) farbeSetzen(k, kueche); dreh += e * 2 * PI; p.z += sin(e * PI) * .5 * (t < .3 ? 1 : 0); }
      if (dreh) q.multiply(qa.setFromAxisAngle(ax.set(cos(k.quer), sin(k.quer), 0), dreh)); netze[k.form].setMatrixAt(k.i, m4.compose(p, q, s.setScalar(g)));
    }
    netze.forEach(n => n.instanceMatrix.needsUpdate = true);
    // Kuppelzellen
    zellen.visible = t > .27 && t < .605; oeffnung.visible = zellen.visible && t > .33; if (zellen.visible) { const nk = reihen.length; ZL.forEach((z, i) => { const v = z.k / nk, e = weich(.27 + v * .045, .335 + v * .04, t); p.copy(z.p); const f2 = 1 + (1 - e) * 1.3 + auseinander * 1.6; p.x *= f2; p.z *= f2; p.y += (1 - e) * 5 + auseinander * 3; p.applyAxisAngle(Y, (1 - e) * 1.1 * (z.k % 2 ? 1 : -1)); q.copy(z.q); if (e < 1) q.premultiply(qa.setFromAxisAngle(Y, (1 - e) * 1.1 * (z.k % 2 ? 1 : -1))); zellen.setMatrixAt(i, m4.compose(p, q, s.setScalar(max(.001, z.s * e * (1 - auseinander))))); }); zellen.instanceMatrix.needsUpdate = true; } oeffnung.position.y = oben.y + auseinander * 5; oeffnung.scale.setScalar(max(.001, (.6 + .4 * weich(.33, .39, t)) * (1 - auseinander)));
    himmel.material.uniforms.a.value = glocke(.27, .35, .49, .55, t); himmel.visible = himmel.material.uniforms.a.value > 0; strahl.material.uniforms.a.value = .16 * glocke(.36, .42, .55, .62, t) + .05 * weich(.9, .97, t) * 0; strahl.visible = strahl.material.uniforms.a.value > 0;
    platte.visible = t > .435; { const e = weich(.435, .49, t); platte.scale.setScalar(.001 + .999 * e); }
    wand.material.opacity = .55 * (1 - weich(.04, .1, t)); wand.visible = wand.material.opacity > 0;
    // Geschirr und Essen
    const essen = t > .5; M.alles.visible = essen; if (essen) { for (const e of M.liste) { const [x, y, dr, roh2] = lage(e.w, t); e.m.visible = true; if (roh2 <= 0) { M.setze(e, p.set(0, -50, 0), e.q, s.setScalar(.001)); continue; } p.copy(e.p); q.copy(e.q); if (dr) { p.sub(e.c).applyAxisAngle(Y, dr).add(e.c); q.premultiply(qa.setFromAxisAngle(Y, dr)); } else if (e.gr[0] === 'S') { const wi = (1 - x) * 5 + (t < .7 ? sin(zeit * .5 + +e.gr[1]) * .1 : 0); p2.set(2, 1.36, -1.15); const kn = +e.gr[1]; p2.add(ax.set([-1.95, -.98, 0, .98, 1.95][kn] * .987, 0, [-1.95, -.98, 0, .98, 1.95][kn] * .159)); p.sub(p2).applyAxisAngle(KL, wi).add(p2); q.premultiply(qa.setFromAxisAngle(KL, wi)); } p.y += y; M.setze(e, p, q, e.s); } M.fertig(); }
    { const [x, y, dr, ro] = lage(WANN.Topf, t); reis.visible = ro > 0; reis.position.set(TOPF.x, y, TOPF.z); reis.rotation.y = dr; } tee.forEach((g, i) => { const [x, y, dr, ro] = lage(WANN['Tee' + i], t); g.visible = ro > 0; g.position.y = g.userData.y + y; g.userData.tst.uniforms.uL.value = 1; });
    const da = [lage(WANN.Topf, t)[3] === 1 ? weich(.79, .83, t) * .5 : 0, 0, weich(.72, .75, t) * .42, 0, weich(.91, .94, t) * .3, 0, weich(.59, .62, t) * .3, 0]; DA.forEach((_, i) => dD.setXYZW(i, i * .37, .55 + (i % 3) * .1, da[i - i % 2], 0)); dD.needsUpdate = true; dampf.visible = t > .58;
    const ku2 = glocke(.3, .37, .46, .5, t), gl = weich(.53, .6, t), fl = 1 + .13 * sin(zeit * 7.3) * sin(zeit * 3.1) + .06 * sin(zeit * 13); glutL.forEach((l, i) => { l.position.set(2 + (i ? 1.3 : -1.3), .95 + ku2 * 4, -1.15 + (i ? .2 : -.2)); l.color.set(ku2 ? 0xffb46a : 0xff5a14); l.distance = ku2 ? 40 : 9; l.intensity = ku2 ? 46 * ku2 : 8 * gl * fl * (1 - .5 * weich(.66, .73, t)); }); funken.visible = gl > 0; funken.material.uniforms.a.value = gl * (1 - .7 * weich(.66, .72, t)); funken.material.uniforms.g.value = h * r.getPixelRatio() / 2 / Math.tan(13 * G);

    // Kamera
    const eng = hoch ? max(1, .5 / (w / h)) : max(1, 1.5 / (w / h)), innen = glocke(.29, .36, .47, .52, t), nied = hoch ? klemm((780 - h) / 130) * (1 - innen) : 0, /* niedriges Handy: Modell kleiner, weiter weg vom Text */ flach = !hoch && h < 500 ? 1 : 0, tief = flach * weich(.55, .59, t), ab = (1 + .2 * nied + .13 * tief) * f[3] * (1 + (eng - 1) * (1 - innen)) * (1 - .32 * er); kamera.fov = f[9] * (1 - .25 * flach * innen); kamera.aspect = w / h; stelleKamera(kamera, [f[0], f[1], f[2], ab, f[4] * (1 - er) + blick[0] * 2.6, f[5] * (1 - er) + blick[1] * 1.8, f[6], f[7], f[8] * (1 + (t < .28 ? .5 : .2) * nied) + .11 * tief], w, h); kamera.near = .3; kamera.far = 120; kamera.updateProjectionMatrix();
    // Licht
    const tisch = weich(.455, .53, t), hell = glocke(.1, .17, .25, .31, t), L = KUECHEN[kueche].licht; haupt.map = tisch > .02 ? gitter : weiss; haupt.color.set(L);
    haupt.position.set(-9 + 5.5 * tisch, 9 + 9 * tisch, 13 - 8.5 * tisch); haupt.target.position.set(1 * (1 - tisch), 0, 0); if (innen > 0 && tisch < .5) { haupt.position.lerp(p2.set(3, 26, 2), innen * (1 - tisch)); } haupt.angle = .62 - .22 * tisch; haupt.shadow.camera.near = 5; haupt.shadow.camera.far = 40;
    const grill = glocke(.55, .6, .655, .70, t), topf = glocke(.8, .84, .885, .93, t); haupt.intensity = 3.1 + hell * .5 + tisch * 1.3 - grill * 2.9 - topf * 1.9 + weich(.9, .97, t) * 1.5; kante.color.set(tisch > .5 ? 0xffc98f : 0xbfe6e2); kante.intensity = 1.3 + tisch * .6 - grill * .5 - topf * 1.2 + hell * .6; kante.position.set(f[0] + 8, 6, f[2] - 9); kante.target.position.set(f[0], f[1], f[2]);
    szene.environmentIntensity = .92 + hell * .45 - innen * .25 - tisch * .22 - grill * .26; szene.environmentRotation.set(0, (blick[0] * .25) + t * 5, 0); r.toneMappingExposure = 1.02;
    U.uNebel.value.set(...farbe, max(a01(t), 0)); const nn = innen; U.uWeite.value.set(ab + (tisch > .5 ? 5 : 1.2) + nn * 30, ab + (tisch > .5 ? 13 : 13) + nn * 40);
  };
  const a01 = t => .93 * weich(.07, .14, t) * (1 - glocke(.29, .34, .48, .56, t));
  const o0 = { zeit: 0, blick: [0, 0], auf: 1, farbe: [0, 0, 0], zeiger: null, dt: 0 }; r.setSize(64, 40, false); for (const x of [.2, .42, .62, 1]) { b.stelle(x, o0); r.render(szene, kamera); } r.setSize(w, h, false);
  return b;
};
