// Kamerafahrt: Stuetzpunkte [t, zielX, zielY, zielZ, abstand, drehung, hoehe, neigung (Grad), versatzX, versatzY], weich verbunden (monotone Hermite-Kurve, kein Ueberschwingen)
window.Fahrt = punkte => t => {
  let i = 0; while (i < punkte.length - 2 && t > punkte[i + 1][0]) i++;
  const a = punkte[i], c = punkte[i + 1], h = c[0] - a[0], x = Math.max(0, Math.min(1, (t - a[0]) / h)), v = punkte[i - 1], n = punkte[i + 2];
  const steig = (p, m, q, k) => { if (!p || !q) return 0; const d0 = (m[k] - p[k]) / (m[0] - p[0]), d1 = (q[k] - m[k]) / (q[0] - m[0]); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); };
  return a.slice(1).map((_, j) => { const k = j + 1, m0 = steig(v, a, c, k) * h, m1 = steig(a, c, n, k) * h, x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * a[k] + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * c[k] + (x3 - x2) * m1; });
};
window.stelleKamera = (kamera, [x, y, z, ab, dr, ho, ne, vx = 0, vy = 0], w, h) => {
  const G = Math.PI / 180, c = Math.cos(ho * G); kamera.up.set(0, 1, 0); kamera.position.set(x + ab * c * Math.sin(dr * G), y + ab * Math.sin(ho * G), z + ab * c * Math.cos(dr * G)); kamera.lookAt(x, y, z); kamera.rotateZ(ne * G);
  kamera.setViewOffset(w, h, -vx * w, -vy * h, w, h);
};
