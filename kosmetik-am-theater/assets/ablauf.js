// Drehbuch als Zahlen: aus der Scrollstelle t (0..1) wird der ganze Bühnenzustand. Hochformat hat eine eigene Kamerafahrt.
window.Ablauf = ({ lin, klemm, weich, mix }) => {
  const MITTE = [0, .150, .288, .428, .568, .706, .850, 1], WECHSEL = [.074, .216, .356, .496, .636, .778, .926], PI = Math.PI, SECH = PI / 3;
  // Rundhorizont je Moment: Rand, Mitte
  const F = [[0x7d3336, 0xeeb29d], [0xdfaea8, 0xf9e4dd], [0xddc3aa, 0xfaeedf], [0xd8a39e, 0xf3d6cf], [0xb4716d, 0xe6b3ab], [0xe2bcaf, 0xfdefe4], [0x26050d, 0x741a2e], [0x54121f, 0xd68a7a]].map(f => f.map(lin));
  // Licht je Moment: haupt, kante, füll, rampe, umgebung, kegel, birnen
  const LI = [[2.9, 3, .35, .9, .5, .34, 1], [3.0, 2.6, .45, .1, .62, .10, 0], [2.9, 2.4, .42, .1, .60, .10, 0], [3.0, 2.8, .42, .1, .66, .16, 0], [2.9, 3, .4, .1, .68, .16, 0], [2.7, 3, .5, .1, .78, .08, 0], [3.1, 5, .25, .2, .52, .42, 0], [3.0, 3, .4, .9, .52, .34, 1]];
  const zeile = i => [...F[i][0], ...F[i][1], ...LI[i]];
  const licht = Fahrt(MITTE.flatMap((t, i) => i === 0 ? [[t, ...zeile(i)], [.03, ...zeile(i)]] : i === 7 ? [[.968, ...zeile(i)], [t, ...zeile(i)]] : [[t - .036, ...zeile(i)], [t + .036, ...zeile(i)]]));
  // Kamera: t, Ziel x y z, Abstand, Drehung, Höhe, Neigung, Versatz x y (Anteil des Bildes)
  // Bodenkante immer unter der Bildmitte, damit die Schrift ruhig auf der Wand steht
  const S = STAND, quer = Fahrt([[0, -1.2, 4.3, 0, 28.4, 0, 3.4, 0, 0, 0], [.040, -.3, 3.4, 2, 21, 5, 5, 0, .05, 0], [.110, .1, 2.15, S, 12.6, 14, 11, 0, .20, .02], [.168, .1, 2.15, S, 11.0, -9, 9, 0, .20, .03], [.216, 0, 1.6, S, 12, -4, 10, 0, .05, .05],
    [.250, .25, .85, S, 10.2, 16, 14, 0, .15, .19], [.306, .25, .85, S, 9.0, -10, 11, 0, .15, .20], [.356, 0, 1.6, S, 11.5, 0, 9, 0, 0, .06], [.396, -.4, 2.2, S, 12.4, -12, 7, 0, -.19, .03], [.450, -.45, 2.2, S, 11.0, 7, 5, 0, -.19, .03], [.496, 0, 2, S, 11.8, 0, 7, 0, 0, 0],
    [.535, 0, 2.0, S, 11.2, 24, 4, 0, .19, 0], [.592, 0, 2.05, S, 9.8, -12, 3, 0, .19, .01], [.636, 0, 2, S, 11.5, 0, 6, 0, 0, 0], [.668, 0, 2.3, S, 11.8, -8, 6, 0, -.19, 0], [.700, 0, 2.05, S, 8.2, 3, 4, 0, -.20, 0], [.722, 0, 2.35, S, 5.6, 8, 5, 0, -.20, 0], [.740, 0, 2.2, S, 6.0, 11, 6, 0, -.20, 0], [.778, 0, 2, S, 11.5, 4, 7, 0, 0, 0],
    [.812, 0, 2.2, S, 12.2, 10, 8, 0, .19, .02], [.880, 0, 2.3, S, 12.0, -8, 6, 0, .19, .03], [.926, .4, 2.8, 2, 16, -4, 7, 0, .05, 0], [1, 1.2, 4.3, 0, 28.4, 0, 3.4, 0, 0, 0]]);
  const hoch = Fahrt([[0, 0, 3.75, 2, 25, 0, 4, 0, 0, -.165], [.040, 0, 3.0, 2.6, 21, 3, 6, 0, 0, .04], [.110, .5, 1.9, S, 19, 10, 11, 0, 0, .20], [.168, .5, 1.95, S, 18, -8, 9, 0, 0, .20], [.216, 0, 1.4, S, 19.5, -4, 10, 0, 0, .22],
    [.250, .3, .8, S, 18, 13, 16, 0, 0, .22], [.306, .3, .8, S, 16.6, -10, 13, 0, 0, .22], [.356, 0, 1.4, S, 19.5, 0, 9, 0, 0, .22], [.396, -.3, 1.9, S, 17.4, -12, 7, 0, 0, .18], [.450, -.5, 1.95, S, 17.0, 7, 5, 0, 0, .21], [.496, 0, 2, S, 19.5, 0, 7, 0, 0, .20],
    [.535, 0, 1.9, S, 16.4, 24, 5, 0, 0, .19], [.592, 0, 1.9, S, 16.4, -12, 3, 0, 0, .22], [.636, 0, 2, S, 19.5, 0, 6, 0, .06, .23], [.668, 0, 2.2, S, 16.8, -8, 6, 0, .25, .22], [.700, 0, 2.1, S, 14.0, 3, 4, 0, .23, .17], [.722, 0, 2.2, S, 12.4, 8, 5, 0, .23, .17], [.740, 0, 2.1, S, 12.6, 11, 6, 0, .23, .17], [.778, 0, 2, S, 19.5, 4, 7, 0, 0, .20],
    [.812, 0, 2.1, S, 17.4, 10, 8, 0, 0, .17], [.880, 0, 2.4, S, 16.0, -8, 6, 0, 0, .17], [.926, 0, 2.8, 2, 20, -4, 6, 0, 0, .04], [1, 0, 3.75, 2, 25, 0, 4, 0, 0, -.165]]);
  // Gruppenbild im Prolog und zur Verbeugung (x, z), Reihenfolge Tiegel, Schale, Nagellack, Spiegel, Flakon, Pinsel
  const GRUPPE = [[2.05, 2.9], [.1, 3.05], [-1.9, 1.5], [-.6, -1], [.95, .1], [3.75, .3]], ENG = [[1.1, 2.6], [-.75, 3.5], [-1.75, 1.0], [-.9, -1.1], [.35, .2], [1.6, -.5]];
  const tat = (t, k) => klemm((t - (WECHSEL[k] + .012)) / .078);
  const spot = (w, x = 0) => [mix(-3, -4.5, w), mix(13, 10.5, w), mix(17, 13, w), x, mix(1.8, 1.6, w), mix(1.5, S, w), mix(.30, .235, w)];
  const scroll = (t, ver) => {
    const h = ver < 1.05; let winkel = mix(SECH / 2, 0, weich(.02, .09, t)); for (let k = 1; k < 6; k++) winkel += weich(WECHSEL[k] - .03, WECHSEL[k] + .03, t) * SECH; winkel += weich(.905, .985, t) * SECH / 2;
    const alle = Math.max(1 - weich(.036, .080, t), weich(.930, .972, t)), hub = MITTE.slice(1, 7).map((_, i) => Math.max(alle, (i ? weich(WECHSEL[i] - .034, WECHSEL[i] + .002, t) : 1) * (i < 5 ? 1 - weich(WECHSEL[i + 1] - .002, WECHSEL[i + 1] + .034, t) : 1)));
    const w = weich(.02, .08, t) * (1 - weich(.93, .985, t)), auf0 = weich(.008, .070, t), zu = weich(.952, 1, t);
    const auf = h ? [mix(.62, 1, auf0) - .42 * zu, mix(.62, 1, auf0) - .42 * zu] : [mix(.30, 1, auf0), mix(.94, 1, auf0) - .72 * zu], raff = h ? Math.max(1 - weich(.03, .09, t), weich(.945, .985, t)) : 0;
    let L = licht(t); const s3 = klemm((t - .410) / .048), farbe2 = [lin(0x430a18), lin(0x92223b)];
    // 3. Akt: der Strich malt den Prospekt bordeaux, danach geht es weich in den Farbton des 4. Akts
    if (t > .458 && t < .56) { const n = weich(.484, .530, t), von = [...farbe2[0], ...farbe2[1]], nach = [...F[4][0], ...F[4][1]]; L = L.slice(); for (let i = 0; i < 6; i++) L[i] = mix(von[i], nach[i], n); }
    const platz = (h ? ENG : GRUPPE).map(([x, z], i) => [t < .5 ? x : -x, z, t < .5 ? (i ? +(t < .13) : 1 - weich(.02, .09, t)) : i < 5 ? +(t > .92) : weich(.905, .985, t)]);
    return { winkel, hub, platz, vorn: Math.round(winkel / SECH) % 6, tat: [0, 1, 2, 3, 4, 5].map(k => tat(t, k) * (1 - weich(.93, .955, t))), auf, raff, zum: alle, haus: h ? 0 : -1.2 * (1 - weich(.02, .09, t)) + 1.2 * weich(.91, .975, t), weit: w, kam: (h ? hoch : quer)(t), licht: L, strich: t < .458 ? s3 : 0, farbe2, fleck: [0, 4, 8], nah: w, dreh: 0, spot: spot(w) };
  };
  // Wähler: Darsteller k steht vorn im Licht, die anderen warten im Halbdunkel; p 0..1 lässt ihn spielen
  const wahl = (winkel, k, p, ver, L) => { const h = ver < 1.05; return { winkel, hub: [1, 1, 1, 1, 1, 1], vorn: k, tat: [0, 1, 2, 3, 4, 5].map(i => i === k ? p : 0), auf: [1, 1], raff: 0, zum: 0, haus: 0, kam: h ? [0, 2.35, 1.6, 17.5, 0, 9, 0, 0, .02] : [0, 2.3, 1.6, 15.5, 0, 8, 0, 0, 0], licht: L, strich: 0, fleck: [0, 4, 7], nah: 1, dreh: 0, spot: [-3.5, 11.5, 13, 0, 1.4, S, .15] }; };
  // Eröffnung: s Sekunden seit Beginn verändern den Zustand bei t=0. Scheinwerfer sucht auf dem geschlossenen Samt, dann Rampe, dann Vorhang.
  const DAUER = 3.0, weg = Fahrt([[0, 5.2, 1.6], [.45, 4.4, 2.6], [.95, -3.4, 5.6], [1.30, -.9, 3.6], [1.60, -.4, 3.9], [3, -.4, 3.9]]);
  const auftakt = (Z, s, ver) => { if (s >= DAUER) return Z; const h = ver < 1.05, auf = weich(1.55, 2.95, s), an = weich(1.35, 2.7, s), [x, y] = weg(s), q = h ? .36 : 1, flack = s < .12 ? 0 : s < .19 ? .8 : s < .25 ? .15 : 1, L = Z.licht.slice(); const d = mix(.012, 1, an);
    for (let i = 0; i < 6; i++) L[i] *= mix(.02, 1, an); L[6] = mix(5.2 * flack, L[6], an); L[7] *= an; L[8] *= d; L[9] *= mix(.0, 1, weich(.9, 1.9, s)); L[10] *= mix(.035, 1, an); L[11] = mix(.95 * flack, L[11], an); L[12] = weich(.85, 1.9, s);
    const p = Z.spot, v = weich(1.30, 2.3, s), von = [-3, 13, 21, x * q - (h ? 0 : 1.0), y, 5.3, .072]; return { ...Z, licht: L, spot: p.map((e, i) => mix(von[i], e, v)), auf: Z.auf.map(a => a * auf) }; };
  return { MITTE, WECHSEL, scroll, wahl, auftakt, DAUER, licht: i => zeile(i), SECH };
};
