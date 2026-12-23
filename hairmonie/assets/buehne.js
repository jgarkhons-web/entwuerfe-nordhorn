// 3D-Bühne für Three.js (klassische Skripte, läuft auch bei file://). Reihenfolge: three.klassisch.js, modell.js, buehne.js, eigene Szene.
// Gezeichnet wird nur, wenn sich etwas ändert (wecke()) oder b.dauer = true ist, nie außerhalb des Bildschirms.
window.Buehne = (canvas, { maxDpr = 2, schatten = true, sicht = 35 } = {}) => {
  const T = window.THREE;
  let r;
  try { r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { canvas.classList.add('ohne-3d'); return null; } // Seite zeigt dann ihr Standbild
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = schatten; r.shadowMap.type = T.PCFShadowMap;
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(sicht, 1, .05, 200);
  // Studio-Umgebung aus Lichtflächen, damit Metall, Glas und Lack echte Spiegelungen haben
  const studio = (flaechen = [[[0, 6, 2], [6, 3], 9], [[-6, 2, 1], [2, 5], 5], [[6, 1, -2], [2, 6], 4]], grund = 0x777777) => {
    const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: grund, side: T.BackSide })));
    for (const [p, g, k, f = 0xffffff] of flaechen) { const m = new T.Mesh(new T.PlaneGeometry(...g), new T.MeshBasicMaterial({ color: new T.Color(f).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); }
    const g = new T.PMREMGenerator(r); szene.environment = g.fromScene(s, .03).texture; g.dispose();
  };
  // Auflösung: scharf starten, bei anhaltend langsamen Bildern stufenweise senken
  let stufe = 1, langsam = 0, letzte = 0, rahmen = 0, sichtbar = true, w = 0, h = 0;
  const b = { r, szene, kamera, studio, zeichne: null, dauer: false, get stufe() { return stufe; } };
  const groesse = () => { w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(Math.max(devicePixelRatio || 1, 1.5), maxDpr, Math.sqrt(8.3e6 / (w * h))) * stufe); r.setSize(w, h, false); kamera.aspect = w / h;
    // niedriges Handy (Browserleiste sichtbar): Modell kleiner und höher, sonst liegt es unter dem Text
    const kurz = w < 600 && h > w ? Math.min(1, Math.max(0, (2.05 - h / w) / .4)) : 0; kamera.zoom = 1 - .22 * kurz;
    kurz ? kamera.setViewOffset(w, h, 0, h * .075 * kurz, w, h) : kamera.clearViewOffset(); kamera.updateProjectionMatrix(); b.beiGroesse?.(w, h); };
  const bild = t => {
    rahmen = 0; if (!sichtbar || document.hidden) { letzte = 0; return; }
    const d = t - letzte; if (letzte) { langsam = d > 24 ? langsam + 1 : Math.max(0, langsam - 2); if (langsam > 14 && stufe > .5) { stufe = Math.max(.5, stufe - .2); langsam = 0; groesse(); } }
    letzte = t; const weiter = b.zeichne?.(t); b.male ? b.male() : r.render(szene, kamera); canvas.classList.add('bereit');
    if (weiter || b.dauer) wecke(); else letzte = 0;
  };
  function wecke() { if (!rahmen) rahmen = requestAnimationFrame(bild); }
  b.wecke = wecke;
  new ResizeObserver(() => { groesse(); wecke(); }).observe(canvas);
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar) wecke(); }, { rootMargin: '10%' }).observe(canvas);
  document.addEventListener('visibilitychange', wecke);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.classList.remove('bereit'); });
  canvas.addEventListener('webglcontextrestored', wecke);
  studio(); groesse(); return b;
};
