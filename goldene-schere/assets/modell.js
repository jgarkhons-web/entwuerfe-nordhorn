// Laedt ein mit pack.py gepacktes Modell und stellt jedes Teil einzeln beweglich bereit. Braucht three.klassisch.js und buehne.js.
//   const m = await Modell(b, window.MODELL, { eigene: { Glas: new THREE.MeshPhysicalMaterial({...}) } });
//   m.liste: [{ name, art, nr, p, q, s }]  Ruhelage je Teil    m.setze(teil, pos, quat, groesse)    m.fertig() nach allen setze()
//   m.U.uLos 0 = zusammengebaut, 1 = einzeln (blendet die gebackene Verdeckung um)    m.U.uNebel rgba, m.U.uWeite nah/fern
//   m.U.uF[i] Farbe+Rauheit, m.U.uG[i] Metall/Lack/Korn/Rille; Reihenfolge wie m.stoffe
window.Modell = async (b, M, { eigene = {}, gravur = null } = {}) => {
  const T = window.THREE, { szene } = b;
  const roh = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(M.daten), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  M.daten = null;
  // ---- Netze entpacken
  const netz = k => {
    const { o, n, i, lo, sk } = M.netze[k], p = new Float32Array(n * 3), no = new Int8Array(n * 4), z = new Uint8Array(n * 4), ix = new Uint32Array(i); let q = o;
    for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < n; j++) { s = (s + roh[q + j] + (roh[q + n + j] << 8)) & 65535; p[j * 3 + c] = lo[c] + s * sk; } q += 2 * n; }
    for (let j = 0; j < n; j++) { const y = -p[j * 3 + 1]; p[j * 3 + 1] = p[j * 3 + 2]; p[j * 3 + 2] = y; no[j * 4] = roh[q + j]; no[j * 4 + 1] = roh[q + 2 * n + j]; no[j * 4 + 2] = -(roh[q + n + j] << 24 >> 24); } q += 3 * n;
    for (let c = 0; c < 3; c++) { for (let j = 0; j < n; j++) z[j * 4 + c] = roh[q + j]; q += n; }
    let uv; if (M.netze[k].uv) { uv = new Uint16Array(n * 2); for (let c = 0; c < 2; c++) { for (let j = 0; j < n; j++) uv[j * 2 + c] = roh[q + j] + (roh[q + n + j] << 8); q += 2 * n; } }
    let s = 0; for (let j = 0; j < i; j++) { s = (s + roh[q + j] + (roh[q + i + j] << 8) + (roh[q + 2 * i + j] << 16)) & 0xffffff; ix[j] = s; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 4, true)); g.setAttribute('zusatz', new T.BufferAttribute(z, 4)); if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
  };

  // ---- Ein Werkstoff fuer alles, Eigenschaften je Materialnummer
  const W = M.stoffe.map(m => [[...m.farbe, m.rau], [m.metall, m.lack, m.korn, m.rille]]);
  const K = 32, korn = new Uint8Array(K ** 3); let saat = 7; for (let i = 0; i < korn.length; i++) { saat = saat * 48271 % 2147483647; korn[i] = saat & 255; }
  const tex = new T.Data3DTexture(korn, K, K, K); tex.format = T.RedFormat; tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const U = { uF: { value: W.map(w => new T.Vector4(...w[0])) }, uG: { value: W.map(w => new T.Vector4(...w[1])) }, uKorn: { value: tex }, uLos: { value: 0 }, uNebel: { value: new T.Vector4(0, 0, 0, 0) }, uWeite: { value: new T.Vector2(10, 20) }, uGrav: { value: gravur } };
  const nr = n => M.stoffe.findIndex(m => m.name === n);
  const stoff = new T.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .16, metalness: 1, roughness: .5 });
  stoff.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 zusatz; uniform float uLos; flat varying int vStoff; varying float vZu; varying vec3 vO, vNO; varying mat3 vMat;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vStoff=int(zusatz.x+.5); vZu=mix(zusatz.z,zusatz.y,uLos)/255.; vO=position; vNO=normal; vMat=normalMatrix;
      #ifdef USE_INSTANCING
        vMat=normalMatrix*mat3(instanceMatrix);
      #endif`);
    s.fragmentShader = `uniform vec4 uF[${W.length}]; uniform vec4 uG[${W.length}]; uniform highp sampler3D uKorn; uniform vec4 uNebel; uniform vec2 uWeite; flat varying int vStoff; varying float vZu; varying vec3 vO, vNO; varying mat3 vMat; uniform sampler2D uGrav;\n#define GRAV ${nr('Gravur')}\n#define HORN ${nr('Horn')}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `vec4 wF=uF[vStoff], wG=uG[vStoff]; float ruhe=mix(.18,1.,smoothstep(0.,.08,wG.z)), grob=(texture(uKorn,vO*.19).r-.5)*ruhe, fein=(texture(uKorn,vO*.9).r-.5)*ruhe;
        float stirn=smoothstep(.6,.9,abs(dot(normalize(vNormal),normalize(vMat[0])))), rille=mix(texture(uKorn,vO*vec3(5.,.13,.13)).r,texture(uKorn,vO*vec3(.05,4.,.09)).r,stirn)-.5; diffuseColor.rgb=wF.rgb*(1.+grob*.09+fein*.05);
        // Gravur: Rot = Relief, Gruen = Emaille, Blau = gestochene Linie; Feld 132 x 33 mm um den Drehpunkt, nur auf der Aussenseite
        float seite=vO.z<0.?-1.:1., emaille=0., stich=0.; vec2 gu=vec2(vO.x,vO.y*seite)*20./vec2(132.,33.)+.5, ge=1.1/vec2(textureSize(uGrav,0)); vec3 gt=texture2D(uGrav,gu).rgb; vec2 gn=vec2(texture2D(uGrav,gu+vec2(ge.x,0.)).r-texture2D(uGrav,gu-vec2(ge.x,0.)).r,texture2D(uGrav,gu+vec2(0.,ge.y)).r-texture2D(uGrav,gu-vec2(0.,ge.y)).r);
        float gda=(vStoff==GRAV&&vNO.z*seite>.25&&gu.x>0.&&gu.x<1.&&gu.y>0.&&gu.y<1.)?1.:0.; emaille=gt.g*gda; stich=gt.b*gda; gn*=gda;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.002,.085,.05),emaille)*(1.-.82*stich);
        if(vStoff==HORN){ float h1=texture(uKorn,vO*vec3(.028,.12,.12)+.31).r, h2=texture(uKorn,vO*vec3(.07,.5,.5)).r, hm=h1*.62+h2*.38;
          diffuseColor.rgb=mix(vec3(.018,.007,.004),vec3(.40,.135,.032),smoothstep(.36,.60,hm)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.40,.15),.65*smoothstep(.60,.76,hm)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(wF.a*(1.+grob*.16+fein*.22+rille*wG.w*mix(.9,.4,stirn))+(1.-vZu)*.12,.05,1.); roughnessFactor=mix(roughnessFactor,.1,emaille); roughnessFactor=mix(roughnessFactor,.6,stich);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=wG.x*(1.-emaille);')
      .replace('#include <normal_fragment_maps>', `if(wG.z>0.){ vec3 q=vO*2.3; float e=.012, h=texture(uKorn,q).r; vec3 g=vec3(texture(uKorn,q+vec3(e,0,0)).r,texture(uKorn,q+vec3(0,e,0)).r,texture(uKorn,q+vec3(0,0,e)).r)-h;
        g=vMat*g; normal=normalize(normal-wG.z*1.1*(g-dot(g,normal)*normal)); }
        if(vStoff==GRAV){ vec3 g2=vMat*vec3(gn.x,gn.y*seite,0.); normal=normalize(normal-.55*(g2-dot(g2,normal)*normal)); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=max(wG.y,emaille);')
      .replace('#include <aomap_fragment>', `float zu=clamp(vZu*1.12,0.,1.); zu*=zu; float zs=clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+zu,exp2(-16.*material.roughness-1.))-1.+zu,0.,1.);
        reflectedLight.indirectDiffuse*=zu; reflectedLight.indirectSpecular*=mix(zs,zu,.5); reflectedLight.directDiffuse*=mix(1.,zu,.5); reflectedLight.directSpecular*=mix(1.,zu,.6);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=zu;
        #endif`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uNebel.rgb,uNebel.a*smoothstep(uWeite.x,uWeite.y,vViewPosition.z));');
  };


  const gruppen = {}, alles = new T.Group(), liste = [], netze = {}; szene.add(alles);
  for (const [name, k, p, q, s] of M.teile) (gruppen[k] ||= []).push({ name, art: name.replace(/[._]?\d+$/, ''), nr: +(name.match(/\d+$/) || [0])[0], p: new T.Vector3(...p), q: new T.Quaternion(...q), s: new T.Vector3(...s) });
  for (const [k, ts] of Object.entries(gruppen)) {
    const g = netz(k), eig = eigene[M.stoffe[g.getAttribute('zusatz').getX(0)]?.name], m = new T.InstancedMesh(g, eig || stoff, ts.length);
    m.castShadow = m.receiveShadow = !eig?.transparent; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); alles.add(m); netze[k] = m;
    ts.forEach((t, i) => liste.push(Object.assign(t, { m, i })));
  }
  const mat = new T.Matrix4(), setze = (t, p = t.p, q = t.q, s = t.s) => t.m.setMatrixAt(t.i, mat.compose(p, q, s));
  const fertig = () => { for (const k in netze) netze[k].instanceMatrix.needsUpdate = true; };
  liste.forEach(t => setze(t)); fertig();
  return { liste, netze, alles, stoff, U, stoffe: M.stoffe, info: M.info, setze, fertig };
};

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
