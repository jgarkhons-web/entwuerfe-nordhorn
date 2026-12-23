// Mitmachen: Kratzer direkt am Lack wegpolieren. Zweite kleine Bühne, teilt sich Türhaut und Poliermaschine mit der großen.
window.Politur = (feld, a, { klein }) => {
  const T = window.THREE, L = window.Lack, canvas = feld.querySelector('canvas'), b = window.Buehne(canvas, { maxDpr: klein ? 1.5 : 2, sicht: 26, schatten: false }); if (!b) return null;
  b.r.toneMapping = T.NeutralToneMapping; b.r.toneMappingExposure = .95; b.studio([[[0, 9, 3], [14, 1.6], 9], [[0, 3, 12], [16, 1], 9], [[0, 7, 12], [16, 1], 9], [[-12, 4, 2], [1.4, 9], 9], [[12, 4, 3], [1.4, 9], 8]], 0x6d747c); b.szene.environmentIntensity = .95;
  const licht = new T.DirectionalLight(0xffffff, 1.8); licht.position.set(-6, 17, 15); b.szene.add(licht);
  const U = L.uniforms(); U.uDelle.value = U.uKratz.value = 0;
  // Kratzerbild: feine Riefen in Bögen, dazu ein paar tiefe
  const kb = klein ? 1024 : 2048, kc = document.createElement('canvas'); kc.width = kb; kc.height = Math.round(kb * 4.2 / 7.4); const k = kc.getContext('2d'), tex = new T.CanvasTexture(kc); tex.anisotropy = 4; U.uRitz.value = tex;
  let saat = 5; const z = () => (saat = saat * 48271 % 2147483647) / 2147483647, f = kb / 2048;
  const kratze = () => { k.fillStyle = '#000'; k.fillRect(0, 0, kc.width, kc.height); k.lineCap = 'round';
    const linie = (x, y, l, w, bo, br, he) => { const dx = Math.cos(w) * l / 2, dy = Math.sin(w) * l / 2; k.strokeStyle = `rgba(255,255,255,${he})`; k.lineWidth = br * f; k.beginPath(); k.moveTo(x - dx, y - dy); k.quadraticCurveTo(x - dy * bo, y + dx * bo, x + dx, y + dy); k.stroke(); };
    for (let i = 0; i < 260; i++) linie(z() * kc.width, z() * kc.height, (60 + z() * 420) * f, -.5 + z() * .9 + (z() > .8 ? 1.3 : 0), z() * .5 - .25, .9 + z() * .9, .16 + z() * .4);
    for (let n = 0; n < 7; n++) { const x = (.12 + .76 * z()) * kc.width, y = (.15 + .7 * z()) * kc.height, w = -.55 + z() * .5, bo = z() * .3 - .15, l = (420 + z() * 620) * f; for (let i = 0; i < 5; i++) linie(x + (z() - .5) * 26 * f, y + (z() - .5) * 26 * f, l * (.4 + .6 * z()), w + (z() - .5) * .03, bo, i ? 1.2 + z() * 1.4 : 4.2, i ? .5 : 1); }
    k.strokeStyle = '#000'; k.lineWidth = 8 * f; k.strokeRect(0, 0, kc.width, kc.height); tex.needsUpdate = true; };
  const mc = document.createElement('canvas'); mc.width = 384; mc.height = 256; const m = mc.getContext('2d'), mt = new T.CanvasTexture(mc); U.uMaske.value = mt;
  const haut = new T.Mesh(a.haut.geometry, L.stoff(U, 'haut', { politur: true })); b.szene.add(haut);
  const E = new T.Matrix4(), teile = {}; for (const n of ['Schutzleiste', 'Leistenchrom', 'Schwamm', 'Maschine']) { const t = a.m.liste.find(t => t.name === n), x = teile[n] = new T.InstancedMesh(t.m.geometry, a.m.stoff, 1); x.frustumCulled = false; x.setMatrixAt(0, E.compose(t.p, t.q, t.s)); b.szene.add(x); }
  let w = 1, h = 1, an = false; const V = new T.Vector3(), R = new T.Vector3(), q = new T.Quaternion(), d = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), EINS = new T.Vector3(1, 1, 1);
  b.beiGroesse = (x, y) => { w = x; h = y; b.r.getDrawingBufferSize(U.uBild.value); stelleKamera(b.kamera, [-.95, 3.35, -.2, Math.min(9.2, 5.9 * w / h / .4617 / 1.02) * (w / h < 1 ? 1.28 : 1), -8, 5, 0, 0, 0], w, h); b.kamera.updateMatrixWorld(); }; b.beiGroesse(canvas.clientWidth, canvas.clientHeight);
  const ort = (x, y) => { V.set(x * 2 - 1, 1 - y * 2, .5).unproject(b.kamera); R.copy(V).sub(b.kamera.position); let s = 0; for (let i = 0, ze = -.2; i < 3; i++) { s = (ze - b.kamera.position.z) / R.z; ze = L.flaeche(b.kamera.position.x + R.x * s, b.kamera.position.y + R.y * s); } return [b.kamera.position.x + R.x * s, b.kamera.position.y + R.y * s]; };
  // Fortschritt über ein grobes Raster
  const SX = 28, SY = 18, raster = new Uint8Array(SX * SY), radius = () => { const o = ort(.5, .5); V.set(o[0] + .8, o[1], L.flaeche(...o)).project(b.kamera); return (V.x + 1) / 2 - .5; };
  const tupf = (x, y) => { const r = radius(), rx = r * mc.width, ry = r * w / h * mc.height; m.save(); m.translate(x * mc.width, y * mc.height); m.scale(rx, ry); const g = m.createRadialGradient(0, 0, 0, 0, 0, 1.05); g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(.7, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); m.fillStyle = g; m.fillRect(-1.1, -1.1, 2.2, 2.2); m.restore();
    for (let j = 0; j < SY; j++) for (let i = 0; i < SX; i++) { const dx = ((i + .5) / SX - x) / r, dy = ((j + .5) / SY - y) / (r * w / h); if (dx * dx + dy * dy < .8 && raster[j * SX + i] < 3) raster[j * SX + i]++; } mt.needsUpdate = true; };
  const p = { b, ziel: [.62, .5], ist: [.62, .5], druck: 0, dreh: 0 };
  p.anteil = () => raster.reduce((s, v) => s + (v > 1 ? 1 : v * .6), 0) / raster.length;
  p.neu = () => { m.fillStyle = '#000'; m.fillRect(0, 0, mc.width, mc.height); raster.fill(0); mt.needsUpdate = true; kratze(); b.wecke(); };
  p.regler = v => { m.fillStyle = '#000'; m.fillRect(0, 0, mc.width, mc.height); raster.fill(0); const x = v * 1.12 - .06; const g = m.createLinearGradient((x - .06) * mc.width, 0, (x + .06) * mc.width, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); m.fillStyle = g; m.fillRect(0, 0, mc.width, mc.height); for (let i = 0; i < raster.length; i++) if ((i % SX + .5) / SX < v) raster[i] = 3; mt.needsUpdate = true; p.ziel = [Math.max(.08, Math.min(.92, x)), .5 + .22 * Math.sin(v * 26)]; b.wecke(); };
  p.ganz = () => { m.fillStyle = '#fff'; m.fillRect(0, 0, mc.width, mc.height); raster.fill(3); mt.needsUpdate = true; b.wecke(); };
  // Zug von der letzten zur neuen Stelle in kleinen Tupfern
  p.reibe = (x, y) => { const [ax, ay] = p.ziel, r = radius() * .3, n = Math.max(1, Math.min(40, Math.ceil(Math.hypot((x - ax), (y - ay) * h / w) / r))); for (let i = 1; i <= n; i++) tupf(ax + (x - ax) * i / n, ay + (y - ay) * i / n); p.ziel = [x, y]; b.wecke(); };
  let vor = 0;
  p.maschine = true;
  b.zeichne = t => { const dt = Math.min(60, t - (vor || t)); vor = t; const e = 1 - Math.exp(-dt / 55); p.ist = p.ist.map((v, i) => v + (p.ziel[i] - v) * e); p.druck += ((p.lauf ? 1 : 0) - p.druck) * (1 - Math.exp(-dt / 160)); p.dreh += dt * .02 * p.druck;
    U.uZug.value.set(0, Math.sin(t * .0005) * .25); const [x, y] = ort(p.ist[0] + (p.lauf ? 0 : Math.sin(t * .0011) * .006), p.ist[1]), n = L.senk(x, y, .3); V.set(x, y, L.flaeche(x, y)).addScaledVector(n, .02 + .5 * (1 - p.druck)); q.setFromUnitVectors(Z, n); q.multiply(d.setFromAxisAngle(Z, w / h < 1 ? -.35 : -.8));
    const s = p.maschine ? EINS : R.set(1e-5, 1e-5, 1e-5); teile.Maschine.setMatrixAt(0, E.compose(V, q, s)); q.multiply(d.setFromAxisAngle(Z, p.dreh)); teile.Schwamm.setMatrixAt(0, E.compose(V, q, s)); teile.Maschine.instanceMatrix.needsUpdate = teile.Schwamm.instanceMatrix.needsUpdate = true; U.uWerk.value.set(x, y, .85, p.maschine ? .35 + .65 * p.druck : 0);
    const ruht = Math.abs(p.ziel[0] - p.ist[0]) + Math.abs(p.ziel[1] - p.ist[1]) < .001; if (p.leise && ruht && p.druck < .01) { vor = 0; return false; } return true; };
  p.neu(); b.wecke(); return p;
};
