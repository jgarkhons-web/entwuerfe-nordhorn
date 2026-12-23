// Jeansstoff, Garn, Stiche und die ganze Hose. Braucht three.klassisch.js und buehne.js.
// Köperbindung 3/1: Kettfaden (blau) liegt über drei Schussfäden (weiß) und taucht unter dem vierten, je Reihe um eins versetzt. Das ergibt die Diagonale.
window.Stoff = (b, { klein = false } = {}) => {
  const T = THREE, { sin, cos, PI, min, max, abs, sqrt, exp, floor, hypot } = Math, KACHEL = 10.4; // 64 Fäden = 10,4 Einheiten
  const klemm = x => min(1, max(0, x)), weich = (a, e, x) => { x = klemm((x - a) / (e - a)); return x * x * (3 - 2 * x); };

  // ---- Gewebekachel einmal auf der Grafikkarte zeichnen: rg Neigung, b Helligkeit, a Schussfaden sichtbar
  const px = klein ? 1024 : 2048, rt = new T.WebGLRenderTarget(px, px, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: min(klein ? 4 : 12, b.r.capabilities.getMaxAnisotropy()), depthBuffer: false });
  const backe = () => {
    const s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ blending: T.NoBlending, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; const float N=64.;
      float h(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*17.); }
      float nz(float x,float s,float w){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(vec2(mod(i,w),s)),h(vec2(mod(i+1.,w),s)),f); }
      vec3 web(vec2 p){ // Höhe, Schuss oben, Fadenton
        float H=-1.,S=0.,F=1.;
        for(int a=-1;a<2;a++){ float i=floor(p.x)+float(a), im=mod(i,N), w=(nz(p.y*.5,im+3.,N*.5)-.5)*.22, d=p.x-i-.5-w, br=.5+.13*nz(p.y*.25,im+90.,N*.25);
          float k=mod(floor(p.y)-i,4.)+fract(p.y), l=(k-1.)/3.; if(k<.86) l=(k+3.)/3.; float kr=k>=.86&&k<4.?pow(max(0.,sin(3.14159*clamp((k-.86)/3.14,0.,1.))),.38):0.;
          float q=sqrt(max(0.,1.-d*d/br/br)), y=q*(.30+.70*kr)-(1.-kr)*.55; y+=.05*sin(6.283*(p.y*1.5+d*1.7))*q; if(q>0.&&y>H){ H=y; S=0.; F=.80+.42*h(vec2(im,7.))*(.6+.8*nz(p.y*.5,im+40.,N*.5)); } }
        for(int a=-1;a<2;a++){ float j=floor(p.y)+float(a), jm=mod(j,N), w=(nz(p.x*.5,jm+200.,N*.5)-.5)*.2, d=p.y-j-.5-w, i=floor(p.x), k=mod(j-i,4.), kr=k<.5?pow(max(0.,sin(3.14159*fract(p.x))),.5):0.;
          float q=sqrt(max(0.,1.-d*d/.27)), y=q*(.12+.46*kr)-(1.-kr)*.5; y+=.04*sin(6.283*(p.x*1.5-d*1.7))*q; if(q>0.&&y>H){ H=y; S=1.; F=.86+.2*h(vec2(jm,11.)); } }
        return vec3(H,S,F); }
      void main(){ vec2 p=v*N; float e=.045; vec3 c=web(p); float hx=web(p+vec2(e,0.)).x-c.x, hy=web(p+vec2(0.,e)).x-c.x; vec2 n=-vec2(hx,hy)/e*.34; n/=sqrt(1.+dot(n,n));
        gl_FragColor=vec4(n*.5+.5,clamp((.30+.70*smoothstep(-.55,.85,c.x))*c.z*.7,0.,1.),c.y); }` }));
    s.add(q); const k = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); b.r.setRenderTarget(rt); b.r.render(s, k); b.r.setRenderTarget(null); q.geometry.dispose(); q.material.dispose();
  };
  backe(); b.r.domElement.addEventListener('webglcontextrestored', backe);

  // ---- Stoff-Werkstoff. Attribut web = (quer, längs, Abrieb) in Einheiten; Rückseite zeigt von selbst mehr Weiß.
  const denim = ({ dunkel = 0x0a1b4a, hell = 0x2f66c4, weiss = 0xd3dcec, wasch = .12, mass = 1, fisch = 0, abrieb = 1, tiefe = 1 } = {}) => {
    const U = { uWeb: { value: rt.texture }, uD: { value: new T.Color(dunkel) }, uH: { value: new T.Color(hell) }, uW: { value: new T.Color(weiss) }, uP: { value: new T.Vector4(wasch, mass / KACHEL, fisch, abrieb) }, uSchub: { value: new T.Vector2() }, uTiefe: { value: tiefe } };
    const m = new T.MeshPhysicalMaterial({ roughness: .88, metalness: 0, side: T.DoubleSide, ...(klein ? {} : { sheen: .12, sheenRoughness: .5, sheenColor: new T.Color(0x5f8fe0) }) }); m.U = U;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec3 web; varying vec3 vWeb;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWeb=web;');
      s.fragmentShader = `uniform sampler2D uWeb; uniform vec3 uD,uH,uW; uniform vec4 uP; uniform vec2 uSchub; uniform float uTiefe; varying vec3 vWeb; vec4 gW;
        float hh(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*17.); }
        float rr(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }\n` + s.fragmentShader
        .replace('#include <color_fragment>', `vec2 wp=vWeb.xy+uSchub, wq=wp; if(uP.z>0.) wq.x=abs(mod(wp.x,uP.z*2.)-uP.z); gW=texture2D(uWeb,wq*uP.y);
          float schuss=gl_FrontFacing?gW.a:1.-gW.a*.86, hl=gW.b/.7, ab=clamp(vWeb.z*uP.w,0.,1.5)*(.45+1.1*rr(wp*vec2(.9,1.25))), wo=rr(wp*.11)*.6+rr(wp*.33+9.)*.4, fa=rr(vec2(wp.x*4.1,wp.y*.16));
          float wa=clamp(uP.x+(wo-.5)*.55+ab*.55,0.,1.); vec3 bl=mix(uD,uH,wa); bl=mix(bl,uW,smoothstep(.62,1.08,hl)*(wa*.12+ab*.42)); bl*=.80+.40*fa;
          if(!gl_FrontFacing) hl=.55+hl*.45; diffuseColor.rgb=mix(bl,uW*(.62+.30*wa),schuss*(gl_FrontFacing?.58:.92))*(.16+.76*hl);`)
        .replace('#include <normal_fragment_maps>', `{ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vWeb.xy),s1=dFdy(vWeb.xy); vec3 a1=cross(q1,normal),a0=cross(normal,q0),tt=a1*s0.x+a0*s1.x,bb=a1*s0.y+a0*s1.y;
          float de=max(dot(tt,tt),dot(bb,bb)),sk=de==0.?0.:inversesqrt(de)*(gl_FrontFacing?1.:-1.); vec2 nn=(gW.rg*2.-1.)*uTiefe; if(uP.z>0.&&mod(wp.x,uP.z*2.)<uP.z) nn.x=-nn.x; normal=normalize(tt*sk*nn.x+bb*sk*nn.y+normal*sqrt(max(.05,1.-dot(nn,nn)))); }`);
    };
    return m;
  };

  // ---- Gitter: nu Spalten, nv Reihen, Lagen setzt der Aufrufer. ring = erste und letzte Spalte sind dieselbe Stelle.
  const gitter = (nu, nv, { um = false, ring = false } = {}) => {
    const g = new T.BufferGeometry(), P = new Float32Array(nu * nv * 3), n = new Float32Array(nu * nv * 3), W = new Float32Array(nu * nv * 3), ix = new Uint32Array((nu - 1) * (nv - 1) * 6); let k = 0;
    for (let v = 0; v < nv - 1; v++) for (let u = 0; u < nu - 1; u++) { const a = v * nu + u, c = a + nu; ix.set(um ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c], k); k += 6; }
    for (const [name, a] of [['position', P], ['normal', n], ['web', W]]) { const x = new T.BufferAttribute(a, 3); x.setUsage(T.DynamicDrawUsage); g.setAttribute(name, x); } g.setIndex(new T.BufferAttribute(ix, 1));
    const z = um ? -1 : 1;
    return { g, P, W, nu, nv, fertig(web = true) {
      for (let v = 0, i = 0; v < nv; v++) for (let u = 0; u < nu; u++, i += 3) {
        const l = (v * nu + (u ? u - 1 : ring ? nu - 2 : 0)) * 3, r = (v * nu + (u < nu - 1 ? u + 1 : ring ? 1 : u)) * 3, o = ((v ? v - 1 : 0) * nu + u) * 3, w = ((v < nv - 1 ? v + 1 : v) * nu + u) * 3;
        const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[w] - P[o], by = P[w + 1] - P[o + 1], bz = P[w + 2] - P[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, c = ax * by - ay * bx, h = z / (hypot(x, y, c) || 1);
        n[i] = x * h; n[i + 1] = y * h; n[i + 2] = c * h;
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; if (web) g.attributes.web.needsUpdate = true;
    } };
  };
  const netz = (g, m, schatten = true) => { const x = new T.Mesh(g.g || g, m); x.castShadow = x.receiveShadow = schatten; x.frustumCulled = false; return x; };

  // ---- Garn: dreifach gezwirnter Faden entlang von Punkten, jederzeit neu legbar
  const faden = (n, dick, { seg = klein ? 8 : 12, drall = 3.2 } = {}) => {
    const t = gitter(seg + 1, n, { ring: true }), a = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), up = new T.Vector3();
    t.lege = (pts, r = dick) => { up.set(.13, .2, 1); let lang = 0;
      for (let i = 0; i < n; i++) { const p = pts[i], q = pts[min(i + 1, n - 1)], o = pts[max(i - 1, 0)]; d.subVectors(q, o); if (d.lengthSq() < 1e-10) d.set(0, 1, 0); d.normalize(); a.copy(up).addScaledVector(d, -up.dot(d)); if (a.lengthSq() < 1e-4) a.set(d.y, -d.x, 0); a.normalize(); up.copy(a); c.crossVectors(d, a); if (i) lang += hypot(p.x - o.x, p.y - o.y, p.z - o.z);
        for (let s = 0; s <= seg; s++) { const w = s / seg * 2 * PI, h = r * (1 + .15 * cos(3 * w - lang * drall)), k = (i * (seg + 1) + s) * 3; for (let e = 0; e < 3; e++) t.P[k + e] = p.getComponent(e) + (a.getComponent(e) * cos(w) + c.getComponent(e) * sin(w)) * h; } }
      t.fertig(false); return t; };
    return t;
  };
  const garn = (farbe = 0xff6a00) => new T.MeshPhysicalMaterial({ color: farbe, roughness: .5, sheen: klein ? 0 : .6, sheenRoughness: .4, sheenColor: new T.Color(farbe).lerp(new T.Color(0xffffff), .5) });

  // ---- Stich: liegt in x-Richtung, Bogen nach +y, taucht an beiden Enden in den Stoff
  const stichForm = (L = .98, r = .15, fein = 1) => { const n = max(6, (klein ? 11 : 18) * fein | 0), s = max(5, (klein ? 7 : 11) * fein | 0), t = faden(n, r, { seg: s, drall: 9 / L }), p = [];
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; p.push(new T.Vector3(x * L / 2, r * (1.15 - 2.1 * x ** 6), 0)); } t.lege(p); t.g.deleteAttribute('web'); return t.g; };
  // Stiche als Instanzen: setze(i, ort, richtung, senkrechte, groesse)
  const stiche = (zahl, form, stoff) => {
    const m = new T.InstancedMesh(form, stoff, zahl), M = new T.Matrix4(), z = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const f = new T.Color(); for (let i = 0; i < zahl; i++) m.setColorAt(i, f.setScalar(.86 + .2 * ((i * 7919 % 97) / 97)));
    m.setze = (i, p, ri, no, s = 1) => { x.copy(ri).normalize(); y.copy(no).addScaledVector(x, -no.dot(x)).normalize(); z.crossVectors(x, y); M.makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z.multiplyScalar(s)); M.setPosition(p); m.setMatrixAt(i, M); };
    m.weg = i => { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); }; m.fertig = n => { if (n !== undefined) m.count = n; m.instanceMatrix.needsUpdate = true; }; return m;
  };
  return { T, KACHEL, denim, gitter, netz, faden, garn, stichForm, stiche, weich, klemm, kachel: rt.texture };
};
