// Viele Fäden (Haare, Borsten) als Instanzen eines dünnen Röhrchens. Braucht three.klassisch.js.
// glsl liefert drei Funktionen über die Fadenlänge s (0 Wurzel, 1 Spitze): vec3 ort(s), float breite(s), vec3 farbe(s).
window.Faden = (n, { seg = 14, seiten = 3, attribute, uniforms, glsl, rau = .4, schatten = true }) => {
  const T = window.THREE, g = new T.InstancedBufferGeometry(), p = [], nn = [], ix = [];
  for (let i = 0; i <= seg; i++) for (let j = 0; j < seiten; j++) { const w = 2 * Math.PI * j / seiten, c = Math.cos(w), s = Math.sin(w); p.push(c, i / seg, s); nn.push(c, 0, s); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < seiten; j++) { const a = i * seiten + j, b = i * seiten + (j + 1) % seiten; ix.push(a, b, a + seiten, b, b + seiten, a + seiten); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setIndex(ix); g.instanceCount = n;
  let kopf = 'varying vec3 vFarbe, vZug; float sq(float x){ return x*x; }\n';
  for (const [k, [feld, gr]] of Object.entries(attribute)) { g.setAttribute(k, new T.InstancedBufferAttribute(feld, gr)); kopf += `attribute ${gr > 1 ? 'vec' + gr : 'float'} ${k};\n`; }
  const lage = 'float fs=position.y; vec3 fp=ort(fs), ft=normalize(ort(fs+.02)-fp), fa=normalize(cross(ft,vec3(1.,.013,.007))), fb=cross(ft,fa), fr=fa*position.x+fb*position.z;';
  const setze = (s, tiefe) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = kopf + glsl + '\n' + s.vertexShader;
    if (tiefe) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', lage + ' vec3 transformed=fp+fr*breite(fs);');
    else {
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', lage + ' vec3 objectNormal=fr; vFarbe=farbe(fs); vZug=normalMatrix*ft;').replace('#include <begin_vertex>', 'vec3 transformed=fp+fr*breite(fs);');
      s.fragmentShader = 'varying vec3 vFarbe, vZug;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vFarbe;')
        .replace('#include <emissivemap_fragment>', `vec3 zug=normalize(vZug), hv=normalize(normalize((viewMatrix*vec4(-.42,.58,.70,0.)).xyz)+normalize(vViewPosition)); float quer=1.-dot(zug,hv)*dot(zug,hv); // Glanz läuft quer über das Haar, nicht um das Röhrchen
          totalEmissiveRadiance+=vFarbe*(.55*pow(quer,14.)+.9*pow(quer,90.));`);
    }
  };
  const stoff = new T.MeshStandardMaterial({ roughness: rau, envMapIntensity: .55 }); stoff.onBeforeCompile = s => setze(s); stoff.customProgramCacheKey = () => glsl; // sonst teilen sich alle Haarsätze ein Programm
  const m = new T.Mesh(g, stoff); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = schatten;
  if (schatten) { m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.customDepthMaterial.onBeforeCompile = s => setze(s, true); m.customDepthMaterial.customProgramCacheKey = () => 'T' + glsl; }
  return m;
};
// Wiederholbarer Zufall 0..1, damit jede Ansicht gleich aussieht
window.Zufall = (saat = 7) => () => (saat = saat * 48271 % 2147483647) / 2147483647;
