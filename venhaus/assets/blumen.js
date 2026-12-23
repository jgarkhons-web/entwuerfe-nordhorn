// Blüten aus Rechenvorschriften. Kopf ab y=0 nach oben, Stiel läuft über das Merkmal aS (0 Ansatz, 1 Ende) nach unten.
// Merkmale: aF = Farbmischung A→B, Grün-Anteil C, Verdeckung, Durchschein   aU = Blattlage (längs, quer)   aS = Stielstelle
window.Blumen = (T, fein = 1) => {
  let saat = 11; const zu = () => (saat = saat * 48271 % 2147483647) / 2147483647, zz = (a, b) => a + zu() * (b - a);
  const V = T.Vector3, G = 2.399963;
  const neu = () => ({ p: [], f: [], u: [], s: [], i: [] });
  const punkt = (b, x, y, z, f, u, v, s) => { b.p.push(x, y, z); b.f.push(...f); b.u.push(u, v); b.s.push(s); };
  // ein Blatt als gewölbtes Gitter; M setzt es an seinen Platz
  const blatt = (b, M, { l, w, nu = 4, nv = 2, form = u => Math.sin(Math.PI * Math.min(1, u * .92 + .08)) ** .7, bieg = 0, mulde = 0, kraus = 0, wellen = 3, a = 0, e = 1, gr = 0, ao = [.45, 1], li = .5, s = 0 }) => {
    const o = b.p.length / 3, q = new V(), ph = zu() * 6.28; nu = Math.max(2, Math.round(nu * fein)); nv = Math.max(2, Math.round(nv * fein));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv * 2 - 1, br = w * form(u), k = bieg * u;
      const len = Math.abs(bieg) < .01 ? l * u : l * Math.sin(k) / bieg, z = Math.abs(bieg) < .01 ? 0 : l * (1 - Math.cos(k)) / bieg;
      q.set(v * br, len, z - mulde * br * br * v * v + kraus * u * u * Math.sin(v * wellen + ph + u * 2)).applyMatrix4(M);
      punkt(b, q.x, q.y, q.z, [a + (e - a) * u, gr, ao[0] + (ao[1] - ao[0]) * u, li], u, v, s);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, c = a + nv + 1; b.i.push(a, a + 1, c, a + 1, c + 1, c); }
  };
  const R = new T.Matrix4(), S = new T.Matrix4();
  const lage = (phi, r, h, kipp, roll = 0) => new T.Matrix4().makeRotationY(phi).multiply(S.makeTranslation(0, h, r)).multiply(R.makeRotationX(kipp)).multiply(new T.Matrix4().makeRotationY(roll));
  const dreh = (b, prof, n, f, s = 0, rippe = 0, M) => { const o = b.p.length / 3, m = prof.length, q = new V(); prof.forEach(([r, y], i) => { for (let j = 0; j <= n; j++) { const w = j / n * 6.28318, k = r * (1 + rippe * Math.cos(w * 10)); q.set(Math.sin(w) * k, y, Math.cos(w) * k); if (M) q.applyMatrix4(M); punkt(b, q.x, q.y, q.z, f(i / (m - 1), j / n), i / (m - 1), 0, s); } }); for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, c = a + n + 1; b.i.push(a, a + 1, c, a + 1, c + 1, c); } };
  const rohr = (b, a, c, r0, r1, f, n = 3) => { const d = new V().subVectors(c, a), l = d.length(), M = new T.Matrix4().compose(a, new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), new V(1, 1, 1)); dreh(b, [[r0, 0], [r1, l]], n, () => f, 0, 0, M); };
  const stiel = (b, r, blaetter = 0, bl = .16) => { const n = fein > .7 ? 6 : 4, m = fein > .7 ? 9 : 6, o = b.p.length / 3;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const w = j / n * 6.28318, k = r * (1 + .25 * (1 - i / m) ** 6); punkt(b, Math.sin(w) * k, 0, Math.cos(w) * k, [0, 1, .62 + .38 * Math.min(1, i / m * 4), 0], i / m, 0, i / m); }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, c = a + n + 1; b.i.push(a, c, a + 1, a + 1, c, c + 1); }
    for (let i = 0; i < blaetter; i++) blatt(b, lage(i * G + zu(), r, 0, zz(.5, 1.5), zz(-.5, .5)), { l: bl * zz(.7, 1.2), w: bl * .2, nu: 5, bieg: zz(-1.5, 1.8), mulde: 1.5, kraus: .012, gr: 1, li: .45, ao: [.6, 1], s: .13 + i / blaetter * .5 }); };
  const fertig = b => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('aF', new T.Uint8BufferAttribute(b.f.map(x => Math.max(0, Math.min(255, x * 255))), 4, true)); g.setAttribute('aU', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('aS', new T.Float32BufferAttribute(b.s, 1)); g.setIndex(b.i);
    // Stiel fuer die Normalen ausziehen, danach wieder zusammenschieben
    const p = g.attributes.position; for (let i = 0; i < b.s.length; i++) p.setY(i, p.getY(i) - b.s[i]); g.computeVertexNormals(); for (let i = 0; i < b.s.length; i++) p.setY(i, b.p[i * 3 + 1]); return g; };
  const viel = n => Math.max(3, Math.round(n * (fein > .7 ? 1 : fein > .45 ? .62 : .45)));
  const A = {};

  A.strohblume = () => { const b = neu(), n = viel(84), spitz = u => u < .55 ? .55 + u * .82 : (1 - (u - .55) / .45) ** .75;
    for (let i = 0; i < n; i++) { const k = i / n; blatt(b, lage(i * G, .012 + .035 * k, .045 - .05 * k, .12 + 1.42 * k ** .85 + zz(-.08, .08), zz(-.15, .15)), { l: .062 + .05 * Math.sin(k * 2.6), w: .017 + .006 * k, nu: 4, form: spitz, bieg: -1.15 + 1.1 * k, mulde: 9, a: .1 + .5 * (1 - k), e: 1 - .25 * k, ao: [.25 + .3 * k, 1], li: .55 }); }
    for (let i = 0; i < viel(46); i++) { const k = Math.sqrt(i / 46), M = lage(i * G, .036 * k, .052 + .012 * (1 - k * k), k * .5); dreh(b, [[.0045, -.004], [.0048, .006], [0, .011]], 4, y => [.0, .55, .55 + .45 * y, .1], 0, 0, M); }
    dreh(b, [[.012, -.03], [.045, -.012], [.05, .01]], 9, () => [.2, .7, .6, 0]); stiel(b, .008, 3, .13); return fertig(b); };

  A.rose = () => { const b = neu(), n = viel(30), rund = u => (.35 + .75 * u) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - .62) / .38) ** 2.4));
    dreh(b, [[.02, 0], [.045, .03], [.03, .1], [.01, .12]], 8, () => [.0, 0, .3, 0]);
    for (let i = 0; i < n; i++) { const k = i / (n - 1), aussen = Math.max(0, k - .55) / .45; blatt(b, lage(i * G * 1.02 + zz(-.1, .1), .006 + .036 * k, .012 - .012 * k, .05 + .22 * k + 1.0 * aussen ** 1.6, zz(-.12, .12)), { l: .125 + .035 * Math.sin(k * 3) - .02 * aussen, w: .034 + .058 * k, nu: 7, nv: 5, form: rund, bieg: -.55 + .5 * k + 1.5 * aussen, mulde: 5.5 - 3.8 * k, kraus: .004 + .013 * k, wellen: 5, a: 0, e: 1, ao: [.12, .75 + .25 * k], li: .5 }); }
    for (let i = 0; i < 5; i++) blatt(b, lage(i * 1.2566, .02, 0, 1.9), { l: .1, w: .017, nu: 5, form: u => (1 - u) ** .6, bieg: .9, gr: 1, li: .2 });
    dreh(b, [[.012, -.03], [.026, -.016], [.028, .004]], 8, () => [0, 1, .7, 0]); stiel(b, .009, 5, .17); return fertig(b); };

  A.pfingstrose = () => { const b = neu(), n = viel(76), voll = u => (.42 + .7 * u) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - .6) / .4) ** 2.6));
    dreh(b, [[.03, 0], [.08, .05], [.06, .15], [.01, .18]], 9, () => [0, 0, .28, 0]);
    for (let i = 0; i < n; i++) { const k = i / (n - 1), rand = k > .84; blatt(b, lage(i * G + zz(-.2, .2), .01 + .06 * Math.sqrt(k), .035 * (1 - k), rand ? zz(1.05, 1.4) : .06 + .95 * k ** 1.1 + zz(-.13, .13), zz(-.35, .35)), { l: rand ? .27 : .2 + .035 * Math.sin(k * 3.1) + zz(-.02, .015), w: rand ? .13 : zz(.05, .075) + .03 * k, nu: 7, nv: 6, form: voll, bieg: rand ? -1.15 : zz(-1.05, -.45), mulde: rand ? 3 : 2.6, kraus: rand ? .012 : .022, wellen: 7, a: 0, e: 1, ao: [.12, .72 + .28 * k], li: .6 }); }
    for (let i = 0; i < 6; i++) blatt(b, lage(i * 1.05, .025, 0, 1.75), { l: .15, w: .035, nu: 5, bieg: .5, gr: 1, li: .2 });
    stiel(b, .012, 4, .26); return fertig(b); };

  A.hortensie = () => { const b = neu(), n = viel(104);
    dreh(b, [[.0, -.04], [.12, .0], [.17, .1], [.12, .2], [0, .235]], 10, () => [0, .75, .22, 0]);
    for (let i = 0; i < n; i++) { const c = 1 - 1.62 * (i + .5) / n, w = i * G, s = Math.sqrt(1 - c * c), r = zz(.215, .245), d = new V(Math.sin(w) * s, c * .84, Math.cos(w) * s), M = new T.Matrix4().compose(d.clone().multiplyScalar(r).add(new V(0, .09, 0)), new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), new V(1, 1, 1)).multiply(new T.Matrix4().makeRotationY(zu() * 6)), t = zu(), g = zz(.85, 1.15);
      for (let j = 0; j < 4; j++) blatt(b, M.clone().multiply(lage(j * 1.5708, .003, 0, zz(1.15, 1.45))), { l: .058 * g, w: .032 * g, nu: 3, form: u => Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, .12 + u * .9)))), bieg: zz(-.5, .4), kraus: .006, a: t * .55, e: .35 + t * .65, ao: [.4, .7 + .3 * (c * .5 + .5)], li: .5 });
      dreh(b, [[.006, 0], [.005, .007], [0, .01]], 4, () => [.1, .3, .8, 0], 0, 0, M); }
    stiel(b, .013, 3, .24); return fertig(b); };

  A.rittersporn = () => { const b = neu(), n = viel(44); dreh(b, [[.008, 0], [.006, .35], [.002, .72]], 4, () => [0, 1, .7, 0]);
    for (let i = 0; i < n; i++) { const k = i / n, g = 1 - .72 * k ** 1.4, w = i * G, M = new T.Matrix4().makeRotationY(w).multiply(new T.Matrix4().makeTranslation(0, .02 + .68 * k, .03 + .035 * g)).multiply(new T.Matrix4().makeRotationX(1.25 - .7 * k)), t = zz(0, .4);
      if (k > .82) dreh(b, [[.002, -.02], [.013, 0], [.009, .016], [0, .024]], 5, y => [.3 + t, .35, .7 + .3 * y, .2], 0, 0, M);
      else for (let j = 0; j < 5; j++) blatt(b, M.clone().multiply(lage(j * 1.2566 + t, .003, 0, zz(.75, 1.25))), { l: .056 * g, w: .023 * g, nu: 3, bieg: zz(-.8, .5), kraus: .005, a: t, e: .55 + t, ao: [.35, 1], li: .55 });
      rohr(b, new V(0, .01 + .68 * k, 0), new V(Math.sin(w) * .04, .02 + .68 * k, Math.cos(w) * .04), .002, .002, [0, 1, .5, 0]); }
    stiel(b, .008, 3, .15); return fertig(b); };

  A.hase = () => { const b = neu(), n = viel(330), o = .075; dreh(b, [[.008, 0], [.036, .05], [.043, .12], [.03, .2], [.004, .25]], 9, y => [.2 + .3 * y, .15, .72, .3]);
    for (let i = 0; i < n; i++) { const k = (i + .5) / n, y = k * .245, r = .043 * Math.sin(Math.PI * (.08 + k * .88)) ** .7, w = i * G, M = lage(w, r * .85, y, .95 - .75 * k + zz(-.25, .25), zz(-1, 1)); blatt(b, M, { l: zz(.05, o), w: .0028, nu: 2, form: u => 1 - u, bieg: -.35, a: .4, e: 1, ao: [.6, 1], li: .8 }); }
    stiel(b, .005, 1, .2); return fertig(b); };

  A.weizen = () => { const b = neu(), n = fein > .7 ? 24 : 16; dreh(b, [[.005, 0], [.003, .34]], 4, () => [0, 0, .6, 0]);
    for (let i = 0; i < n; i++) { const k = i / n, w = i * Math.PI + zz(-.35, .35) + (i % 4 < 2 ? .5 : -.5), g = .8 + .4 * Math.sin(k * 3), M = lage(w, .012, .01 + k * .34, .38 - .22 * k), t = zz(0, .5); dreh(b, [[.002, 0], [.0145 * g, .022], [.012 * g, .042], [.001, .07]], 5, y => [t + .4 * y, 0, .55 + .45 * y, .25], 0, 0, M);
      blatt(b, M.clone().multiply(new T.Matrix4().makeTranslation(0, .06, 0)), { l: zz(.24, .36), w: .0026, nu: 5, form: u => 1 - u * .8, bieg: zz(.1, .35), a: .5, e: 1, ao: [1, 1], li: .5 }); }
    stiel(b, .006, 1, .3); return fertig(b); };

  A.mohn = () => { const b = neu(), n = fein > .9 ? 80 : fein > .7 ? 40 : 20, pr = [[.013, -.012], [.022, .0], [.052, .022], [.078, .06], [.083, .095], [.068, .13], [.045, .147]]; dreh(b, pr, n, (y, j) => [.15 + .7 * y, 0, (.72 + .28 * y) * (.86 + .14 * Math.cos(j * 62.83)), .05], 0, .035);
    const o = [[0, .17], [.03, .166], [.064, .158], [.07, .15], [.045, .146]]; dreh(b, o, n, (y, j) => [.1, 0, .7 + .3 * Math.cos(j * 62.83), 0], 0, .16);
    for (let i = 0; i < 10; i++) blatt(b, lage(i * .62832, .004, .17, 1.46), { l: .06, w: .005, nu: 3, form: () => 1, mulde: -90, a: .75, e: .9, ao: [.9, 1], li: 0 });
    stiel(b, .0085, 0); return fertig(b); };

  const zweig = (n, gr, f) => { const b = neu(), P = k => new V(.09 * Math.sin(k * 2.2), k, .05 * Math.sin(k * 3 + 1)); for (let i = 0; i < 7; i++) rohr(b, P(i / 7), P((i + 1) / 7), .009 * (1 - i / 9), .009 * (1 - (i + 1) / 9), [.2, 1, .75, 0], 4); f(b, P); return b; };
  A.eukalyptus = () => { const b = zweig(0, 0, (b, P) => { const n = fein > .45 ? 11 : 8; for (let i = 0; i < n; i++) { const k = .04 + .95 * i / n, g = 1 - .58 * k; for (let j = 0; j < 2; j++) { const M = new T.Matrix4().makeTranslation(...P(k)).multiply(lage(j * Math.PI + i * 1.45 + zz(-.3, .3), .012, 0, zz(.75, 1.35), zz(-.5, .5))), t = zz(0, .6); blatt(b, M, { l: .165 * g, w: .078 * g, nu: 5, nv: 4, form: u => u < .06 ? .12 : Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, .02 + u * .98)))), bieg: zz(-.7, .5), mulde: 2, kraus: .006, a: t * .5, e: .4 + t, ao: [.65, 1], li: .4 }); } }
      for (let j = 0; j < 3; j++) blatt(b, new T.Matrix4().makeTranslation(...P(.99)).multiply(lage(j * 2.1, 0, 0, .3)), { l: .07, w: .025, nu: 3, a: .5, e: 1, li: .4 }); }); stiel(b, .009, 0); return fertig(b); };
  A.silberblatt = () => { const b = zweig(0, 0, (b, P) => { for (let i = 0; i < 13; i++) { const k = .12 + .86 * i / 13, w = i * G, a = P(k), e = a.clone().add(new V(Math.sin(w) * .07, .035, Math.cos(w) * .07)); rohr(b, a, e, .003, .002, [.1, 1, .8, 0]); const M = new T.Matrix4().makeTranslation(...e).multiply(lage(w, 0, 0, zz(.25, .9), zz(-1.2, 1.2))), g = zz(.85, 1.15); blatt(b, M, { l: .15 * g, w: .056 * g, nu: 13, nv: 4, form: u => Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, .03 + u * .97)))), bieg: zz(-.2, .2), a: .2, e: .9, ao: [.85, 1], li: 1 }); } }); stiel(b, .007, 0); return fertig(b); };
  A.schleier = () => { const b = neu(), kugel = (p, g) => { const M = new T.Matrix4().makeTranslation(...p).multiply(new T.Matrix4().makeRotationX(zz(-.9, .9))).multiply(new T.Matrix4().makeRotationZ(zz(-.9, .9))); for (let j = 0; j < 5; j++) blatt(b, M.clone().multiply(lage(j * 1.2566, .001, 0, zz(.35, 1.1))), { l: .026 * g, w: .012 * g, nu: 2, bieg: -.6, a: .4, e: 1, ao: [.55, 1], li: .6 }); };
    const n = fein > .7 ? 9 : 6; for (let i = 0; i < n; i++) { const w = i * G, h = .12 + .3 * i / n, a = new V(0, h * .7, 0), c = new V(Math.sin(w) * zz(.12, .2), h + zz(.12, .2), Math.cos(w) * zz(.12, .2)); rohr(b, a, c, .003, .002, [0, 1, .8, 0]); for (let j = 0; j < 6; j++) { const e = c.clone().add(new V(zz(-.09, .09), zz(.02, .11), zz(-.09, .09))); rohr(b, c, e, .0017, .0012, [0, 1, .9, 0]); kugel(e, zz(.8, 1.15)); } } rohr(b, new V(), new V(0, .32, 0), .005, .003, [0, 1, .8, 0], 4); stiel(b, .006, 2, .1); return fertig(b); };
  A.gras = () => { const b = neu(); for (let i = 0; i < 5; i++) blatt(b, lage(i * G, .004, -.1, zz(.05, .35)), { l: zz(.4, .75), w: .0055, nu: 6, form: u => (1 - u) ** .5, bieg: zz(.2, 1.1), a: .1, e: .9, ao: [.6, 1], li: .5 });
    for (let i = 0; i < viel(40); i++) { const k = i / 40, w = i * G, r = .055 * (1 - k); dreh(b, [[.001, 0], [.0055, .01], [0, .024]], 3, () => [.6, 0, .9, .4], 0, 0, lage(w, r, .28 + .3 * k, .4)); } rohr(b, new V(), new V(0, .58, 0), .003, .001, [.3, 0, .8, 0]); stiel(b, .004, 0); return fertig(b); };
  return A;
};

// Gemeinsamer Werkstoff aller Blüten (und passender Schattenstoff). Je Stück: iS = Stiellänge, Biegung x/z, Wind-Versatz   iZ = hängt?, Alter   iA/iB/iC Farben
window.BlumenStoff = (T, U) => {
  const kopf = `attribute vec4 aF; attribute vec2 aU; attribute float aS; attribute vec4 iS; attribute vec2 iZ;
    uniform float uZeit, uDecke, uWind; uniform vec4 uLoch, uHand; uniform vec2 uZug;\n`;
  const lage = `vec3 transformed=position; { float L=iS.x; transformed+=vec3(iS.y*L*aS*aS,-L*aS,iS.z*L*aS*aS);
    vec3 w=(instanceMatrix*vec4(transformed,1.)).xyz, o=vec3(0.); vec3 wo=instanceMatrix[3].xyz;
    if(iZ.x>.001){ float tief=max(0.,uDecke-w.y), kn=tief*tief/(1.+tief);
      o.xz+=uWind*kn*vec2(sin(uZeit*.9+iS.w+wo.x*.7),.6*cos(uZeit*.73+iS.w*1.7+wo.z*.6));
      o.xz+=uZug*kn*(.7+.3*sin(iS.w*3.));
      vec2 d=wo.xz-uLoch.xy; d.x*=uLoch.w; float a=length(d)+1e-4, r=uLoch.z; if(r>.01){ float s=max(0.,sqrt(a*a+r*r)-a); vec2 e=d/a*s; e.x/=uLoch.w; o.xz+=e; }
      vec3 h=w-uHand.xyz; float n=exp(-dot(h.xz,h.xz)*2.2-h.y*h.y*.8)*uHand.w; o.xz+=normalize(h.xz+1e-4)*n*min(kn,1.);
      o*=iZ.x; }
    mat3 m=mat3(instanceMatrix); transformed+=(o*m)/max(dot(m[0],m[0]),1e-6); }\n`;
  const stoff = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .78, metalness: 0 });
  stoff.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = kopf + 'attribute vec3 iA,iB,iC; varying vec4 vF; varying vec2 vU; varying vec3 vA,vB,vC; varying float vAlt,vStiel;\n' + s.vertexShader.replace('#include <begin_vertex>', lage + 'vF=aF; vU=aU; vA=iA; vB=iB; vC=iC; vAlt=iZ.y; vStiel=aS;');
    s.fragmentShader = `uniform vec3 uSonne, uSonneF; varying vec4 vF; varying vec2 vU; varying vec3 vA,vB,vC; varying float vAlt,vStiel;
      float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float ra(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }\n` + s.fragmentShader
      .replace('#include <color_fragment>', `float nah=1.-smoothstep(.25,1.1,max(fwidth(vU.y)*13.,fwidth(vU.x)*4.)); float ader=mix(.5,ra(vec2(vU.y*13.+vA.r*40.,vU.x*2.6)),nah), fleck=ra(vU*vec2(3.,2.)*2.+vB.rg*50.);
        vec3 fb=mix(vA,vB,smoothstep(0.,1.,vF.x)); fb=mix(fb,vC,vF.y); fb*=.82+.3*ader; float welk=vAlt*smoothstep(.55,1.05,vU.x+.5*fleck-.12)*(1.-vF.y); fb=mix(fb,fb*vec3(.62,.44,.27)+vec3(.03,.018,.006),welk*.75);
        diffuseColor.rgb=fb;`)
      .replace('#include <normal_fragment_maps>', `{ float hgt=ader*.5*nah*(1.-vF.y*.6); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); float dx=dFdx(hgt),dy=dFdy(hgt); vec3 r1=cross(py,normal),r2=cross(normal,px); float de=dot(px,r1); vec3 g=sign(de)*(dx*r1+dy*r2); normal=normalize(max(abs(de),1e-9)*normal-.006*(.4+vAlt)*g); }`)
      .replace('#include <aomap_fragment>', `float ao=vF.z; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*.6; reflectedLight.directDiffuse*=mix(1.,ao,.75); reflectedLight.directSpecular*=ao;
        float durch=pow(saturate(dot(-normal,uSonne)),1.)*vF.w; reflectedLight.directDiffuse+=diffuseColor.rgb*(fb*.6+.4)*uSonneF*durch*ao*.3;
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*fb*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*.5*ao;`);
  };
  const tief = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  tief.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = kopf + s.vertexShader.replace('#include <begin_vertex>', lage); };
  return { stoff, tief };
};
