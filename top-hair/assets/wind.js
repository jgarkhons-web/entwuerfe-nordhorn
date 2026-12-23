// Alles, was im Luftstrom hängt: Haar, Luftlinien, Papierstreifen, Stoffbahn, Sprühnebel. Bewegung rechnet die Grafikkarte.
(() => {
  const T = window.THREE, V3 = (...a) => new T.Vector3(...a), zufall = s => () => (s = s * 48271 % 2147483647) / 2147483647;
  // Band aus n Stücken: position.x = Seite (-1/1), position.y = Weg entlang (0..1); dazu je Exemplar vier Zahlen
  const band = (n, anzahl, saat, anlage) => {
    const g = new T.InstancedBufferGeometry(), p = [], ix = [], z = zufall(saat), a = new Float32Array(anzahl * 4);
    for (let i = 0; i <= n; i++) { p.push(-1, i / n, 0, 1, i / n, 0); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    for (let i = 0; i < anzahl; i++) a.set(anlage(i, z), i * 4);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setIndex(ix); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = anzahl; return g;
  };
  const netz = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; return o; };

  // ---------- Haar: a = quer(-1..1), tief(-1..1), Zufall, Zufall
  const KURVE = {
    wind: `vec3 kurve(float s){
      float L=uLang*(.7+.3*a.z), x=s*L, g=floor(a.x*4.5+a.w*.9), k=s*sqrt(s);
      float fall=(1.-uWind)*1.42*smoothstep(0.,.5,s+.12);
      vec3 p=vec3(x*cos(fall),-x*sin(fall),0.);
      float auf=1.+s*uAuf; vec2 q=vec2(a.y*uDicke*sqrt(max(0.,1.-a.x*a.x*.8)),a.x*uBreit)*auf;
      q+=vec2(sin(g*2.4),cos(g*4.1))*.16*k*uBoe; q+=(vec2(a.w,a.z)-.5)*.22*k*uBoe;
      q.x+=k*uBoe*(sin(x*1.35-uZeit*4.2+a.x*.8)*.30+sin(x*2.9-uZeit*7.1+g*1.7)*.11+sin(x*6.3-uZeit*11.+a.z*6.3)*.025);
      q.y+=k*uBoe*(sin(x*1.1-uZeit*3.4+1.7+a.y)*.24+sin(x*3.3-uZeit*6.3+g*2.9)*.09);
      float w=x*uLockenzahl+g*1.9+a.w*.7-uZeit*.6*uWind, r=uLocke*smoothstep(.04,.4,s);
      q+=vec2(cos(w),sin(w))*r;
      return p+vec3(-q.x*sin(-fall)*.0,q.x,q.y); }`,
    // von oben kommend auf die Rundbürste gewickelt (Achse X, Mitte im Ursprung)
    wickel: `vec3 kurve(float s){
      float d=s*uLang, R0=.292+.016*a.y, D=uLang-uWinkel*R0, R=R0+.018*max(0.,uWinkel/6.2832);
      float ax=a.x*uBreit+(a.w-.5)*.02, h=max(0.,D-d); vec3 p;
      if(d<D){ float o=h/max(D,.01); float eng=smoothstep(.35,1.,o); p=vec3(ax*mix(1.,.62,eng)+sin(h*4.+a.x*3.+uZeit*.9)*.03*o*(1.-eng)+(a.w-.5)*.05*sin(o*3.14), h, R+.05*a.y*(1.+.8*sin(o*3.14))+sin(o*3.14)*(.16+.05*sin(a.x*5.+uZeit*.8))+sin(h*9.+a.z*6.3+a.x*4.)*.008); }
      else { float w=(d-D)/R0, r=R-(R-R0)*w/max(uWinkel,.01)+(a.z-.5)*.006; p=vec3(ax+sin(w*.5+a.w*6.)*.006,-sin(w)*r,cos(w)*r); }
      return p; }`
  };
  window.Haar = ({ anzahl = 2200, stuecke = 56, modus = 'wind', saat = 11, dick = .0062 } = {}) => {
    const g = band(stuecke, anzahl, saat, (i, z) => { const u = z() * 2 - 1, v = z() * 2 - 1; return [u, v, z(), z()]; });
    const u = { uZeit: { value: 0 }, uLang: { value: 4 }, uWind: { value: 1 }, uBoe: { value: 1 }, uAuf: { value: 1.1 }, uDicke: { value: .1 }, uBreit: { value: .3 }, uLocke: { value: 0 }, uLockenzahl: { value: 5 }, uWinkel: { value: 6 },
      uDick: { value: dick }, uPunkt: { value: .001 }, uA: { value: new T.Color(0xd8321a) }, uB: { value: new T.Color(0xf08a72) }, uC: { value: new T.Color(0x2b83cf) }, uL1: { value: V3(-.35, .8, .5).normalize() }, uL2: { value: V3(.8, .25, .5).normalize() }, uHell: { value: 1 }, uTon: { value: 0 } };
    const kopf = `attribute vec4 a; uniform float uZeit,uLang,uWind,uBoe,uAuf,uDicke,uBreit,uLocke,uLockenzahl,uWinkel,uDick,uPunkt; varying vec4 vA; varying float vS,vQ; varying vec3 vT,vB,vV;\n${KURVE[modus]}
      void main(){ float s=position.y,e=.006; vec3 p=kurve(s), t=normalize(kurve(min(1.,s+e))-kurve(max(0.,s-e))+1e-6); vec4 mv=modelViewMatrix*vec4(p,1.); vec3 tv=normalize((modelViewMatrix*vec4(t,0.)).xyz);
      bool gerade=projectionMatrix[3][3]>.5; vec3 v=gerade?vec3(0,0,1):normalize(-mv.xyz); vec3 b=normalize(cross(tv,v)+1e-5); float w=uDick*(.65+.7*a.w)*(1.-.75*s*s*s); w=max(w,gerade?0.:-mv.z*uPunkt);
      mv.xyz+=b*w*position.x; gl_Position=projectionMatrix*mv; vA=a; vS=s; vQ=position.x; vT=tv; vB=b; vV=v; }`;
    const m = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: kopf, fragmentShader: `uniform vec3 uA,uB,uC,uL1,uL2; uniform float uHell,uTon; varying vec4 vA; varying float vS,vQ; varying vec3 vT,vB,vV;
      float glanz(vec3 t,vec3 l,float n){ vec3 h=normalize(l+vV); float d=dot(t,h); return pow(max(0.,1.-d*d),n); }
      void main(){ vec3 l1=normalize((viewMatrix*vec4(uL1,0.)).xyz), l2=normalize((viewMatrix*vec4(uL2,0.)).xyz), n=normalize(vB*vQ*.9+vV*sqrt(1.-vQ*vQ*.8)), t=normalize(vT+n*(vA.z-.5)*.22);
      float s=clamp(vS*1.05+(vA.w-.5)*.16+uTon,0.,1.); vec3 f=s<.5?mix(uA,uB,smoothstep(0.,1.,s*2.)):mix(uB,uC,smoothstep(0.,1.,s*2.-1.));
      f*=.72+.56*vA.z; float str=abs(fract(vA.x*4.5+vA.w*.9)-.5)*2.;
      float tief=mix(.34,1.,smoothstep(-.95,.6,${modus === 'wind' ? 'vA.x*.6+vA.y*.75' : 'vA.y+.35'}))*mix(1.,.72,str*str)*mix(.55,1.,smoothstep(0.,.08,vS));
      float d1=sqrt(max(0.,1.-dot(t,l1)*dot(t,l1)))*(.45+.55*max(0.,dot(n,l1))), d2=sqrt(max(0.,1.-dot(t,l2)*dot(t,l2)))*(.4+.6*max(0.,dot(n,l2)));
      vec3 c=f*tief*(.34+d1*.95+d2*.4)*uHell+ (vec3(1.,.95,.92)*glanz(t,l1,90.)*.42+mix(f,vec3(1.),.35)*glanz(normalize(t+n*.14),l1,22.)*.34+vec3(.85,.94,1.)*glanz(t,l2,60.)*.22)*tief*uHell;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const o = netz(g, m); o.customDepthMaterial = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: kopf, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }); o.castShadow = true; o.u = u; return o;
  };

  // ---------- Luftlinien: laufen als kurze Striche von uVon nach uBis, heiß nach kalt
  window.Luft = (anzahl = 170, stuecke = 34) => {
    const u = { uZeit: { value: 0 }, uStark: { value: 1 }, uVon: { value: 1.72 }, uBis: { value: 9 }, uR0: { value: new T.Vector2(.36, .03) }, uR1: { value: new T.Vector2(1.25, .8) }, uHeiss: { value: new T.Color(0xff4a26) }, uKalt: { value: new T.Color(0x2d8fdd) }, uDick: { value: .011 }, uKaltAb: { value: .5 } };
    const o = netz(band(stuecke, anzahl, 5, (i, z) => { const w = z() * 6.283, r = Math.sqrt(z()); return [Math.cos(w) * r, Math.sin(w) * r, z(), z()]; }), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: `attribute vec4 a; uniform float uZeit,uVon,uBis,uDick; uniform vec2 uR0,uR1; varying float vA,vX,vQ;
      vec3 weg(float x){ float k=x*x*(3.-2.*x)*.35+x*.65; vec2 r=mix(uR0,uR1,k); float X=mix(uVon,uBis,x), f=x*1.3; return vec3(X, a.x*r.x+f*(sin(X*1.5-uZeit*3.+a.z*6.)*.09+sin(X*.7-uZeit*1.7+a.x*3.)*.13), a.y*r.y+f*sin(X*1.2-uZeit*2.3+a.w*6.)*.12); }
      void main(){ float lauf=fract(uZeit*(.32+.26*a.z)+a.w), l=.10+.16*a.z, x=lauf*(1.+l)-l+position.y*l; float y=clamp(x,0.,1.); vec3 p=weg(y), t=weg(min(1.,y+.01))-weg(max(0.,y-.01)); vec4 mv=modelViewMatrix*vec4(p,1.);
      vec3 b=normalize(cross((modelViewMatrix*vec4(t,0.)).xyz,-mv.xyz)); mv.xyz+=b*uDick*(.4+a.z)*position.x*smoothstep(0.,.75,position.y); gl_Position=projectionMatrix*mv;
      vA=smoothstep(0.,.8,position.y)*smoothstep(1.,.7,x)*step(0.,x)*step(x,1.)*smoothstep(0.,.04,x); vX=y; vQ=position.x; }`,
      fragmentShader: `uniform float uStark,uKaltAb; uniform vec3 uHeiss,uKalt; varying float vA,vX,vQ; void main(){ gl_FragColor=vec4(mix(uHeiss,uKalt,smoothstep(uKaltAb-.35,uKaltAb+.25,vX)),vA*uStark*(1.-vQ*vQ*.7));
      #include <colorspace_fragment>
      }` })); o.renderOrder = 3; o.u = u; return o;
  };

  // Standardwerkstoff mit eigener Biegung: ort(s,seite) liefert den Punkt, Normale aus Nachbarpunkten
  const biege = (stoff, u, kopf, tiefe) => {
    const bau = s => { Object.assign(s.uniforms, u); s.vertexShader = kopf + s.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 P0=ort(position.xy); float eE=.004; vec3 Pa=ort(position.xy+vec2(eE*4.,0.))-ort(position.xy-vec2(eE*4.,0.)), Pb=ort(position.xy+vec2(0.,eE))-ort(position.xy-vec2(0.,eE)); vec3 objectNormal=normalize(cross(Pa,Pb)+1e-7);`)
      .replace('#include <begin_vertex>', `${tiefe ? 'vec3 P0=ort(position.xy);' : ''} vec3 transformed=P0; vF=farbe();`);
      s.fragmentShader = 'varying vec3 vF;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vF;'); };
    stoff.onBeforeCompile = bau; return stoff;
  };

  // ---------- Papierstreifen an der Düse: a = Höhe am Schlitz, Seite, Zufall, Farbe
  window.Papier = (anzahl = 26, stuecke = 60) => {
    const u = { uZeit: { value: 0 }, uWind: { value: 1 }, uLang: { value: 3.2 }, uBoe: { value: 1 } }, kopf = `attribute vec4 a; uniform float uZeit,uWind,uLang,uBoe; varying vec3 vF;
      vec3 ort(vec2 q){ float s=clamp(q.y,0.,1.), L=uLang*(.62+.38*a.z), x=s*L, k=pow(s,1.3);
        float fall=(1.-uWind)*1.5*smoothstep(-.02,.34,s), dreh=(sin(a.z*9.+x*1.6-uZeit*2.2)*.9+a.w*2.)*k*1.1;
        vec3 p=vec3(x*cos(fall),-x*sin(fall),0.); float y0=a.x*.37;
        p.y+=y0*(1.+k*1.1*uWind)+k*uBoe*(sin(x*2.1-uZeit*6.+a.z*7.)*.17+sin(x*4.3-uZeit*9.+a.x*5.)*.06); p.z+=a.y*(.066+k*.5)+k*uBoe*(sin(x*1.8-uZeit*5.+a.w*7.)*.24+sin(x*4.9-uZeit*8.3+a.z*4.)*.07);
        float w=.034; vec3 quer=vec3(sin(fall)*cos(dreh)*.6,cos(dreh),sin(dreh)); return p+quer*w*q.x; }
      vec3 farbe(){ float f=a.w*4.; return f<1.?vec3(.93,.13,.05):f<2.?vec3(.96,.97,.98):f<3.?vec3(.30,.68,.90):vec3(.98,.42,.28); }\n`;
    const o = netz(band(stuecke, anzahl, 23, (i, z) => [(i / (anzahl - 1)) * 2 - 1, i % 2 ? 1 : -1, z(), ((i * 7) % 4 + .5) / 4]), biege(new T.MeshPhysicalMaterial({ side: T.DoubleSide, roughness: .55, clearcoat: .35, clearcoatRoughness: .4 }), u, kopf));
    o.customDepthMaterial = biege(new T.MeshDepthMaterial({ side: T.DoubleSide }), u, kopf, true); o.castShadow = o.receiveShadow = true; o.u = u; return o;
  };

  // ---------- Stoffbahn: weht als Blende durchs Bild (liegt vor der Kamera). uWeg -1..1, bei 0 deckt sie alles
  window.Stoff = (nx = 150, ny = 46) => {
    const g = new T.PlaneGeometry(2, 2, nx, ny), u = { uZeit: { value: 0 }, uWeg: { value: -1 }, uB: { value: 2 }, uH: { value: 1 }, uF1: { value: new T.Color(0xf4452a) }, uF2: { value: new T.Color(0x0f4f95) }, uMitte: { value: new T.Color(0xffd9cf) }, uHell: { value: 1 } }, kopf = `uniform float uZeit,uWeg,uB,uH; uniform float uHell; uniform vec3 uF1,uF2,uMitte; varying vec3 vF;
      float zF; vec3 ort(vec2 q){ float x=q.x*1.75, y=q.y; float rand=smoothstep(.55,1.,abs(q.x)); vec3 p=vec3((x+uWeg*3.05+ (y*.24) + sin(y*2.6+uZeit*2.+q.x*2.)*.09*rand)*uB, (y*1.34+sin(x*2.2-uZeit*2.6)*.07)*uH, 0.);
        float f=x*7.6-uZeit*3.4+y*1.3+sin(y*1.9+x*1.3)*1.1, g=x*15.-uZeit*5.+y*3.4+sin(y*3.1)*1.4; float si=sin(f*.5), falte=1.08-pow(si*si+.035,.38); zF=falte*.8+.1*sin(g)+.12*sin(f*1.93+y*2.6); p.z=(falte*.3+sin(f*1.93+y*2.6)*.035+sin(g)*.02+sin(x*2.1-uZeit*1.9+y*.7)*.16)*uB*.6; p.x+=(cos(f)*.05+cos(g)*.008)*uB; return p; }
      vec3 farbe(){ float k=.5-position.x*.5+position.y*.12; return uHell*mix(.42,1.12,smoothstep(-.05,.62,zF))*(k<.5?mix(uF1,uMitte,smoothstep(.18,.5,k)):mix(uMitte,uF2,smoothstep(.5,.8,k))); }\n`;
    const o = netz(g, biege(new T.MeshPhysicalMaterial({ side: T.DoubleSide, roughness: .42, sheen: 1, sheenRoughness: .35, sheenColor: new T.Color(0xffd9cc), clearcoat: .15, clearcoatRoughness: .5 }), u, kopf)); o.u = u; o.renderOrder = 9; return o;
  };

  // ---------- Sprühnebel: glitzernde Tröpfchen im Kegel ab (0,0,0) nach +X
  window.Nebel = (anzahl = 1500) => {
    const g = new T.BufferGeometry(), z = zufall(77), p = new Float32Array(anzahl * 3), a = new Float32Array(anzahl * 4);
    for (let i = 0; i < anzahl; i++) { const w = z() * 6.283, r = Math.sqrt(z()); a.set([Math.cos(w) * r, Math.sin(w) * r, z(), z()], i * 4); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 4));
    const u = { uZeit: { value: 0 }, uStark: { value: 1 }, uGross: { value: 1 }, uWeit: { value: 6 } };
    const o = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: `attribute vec4 a; uniform float uZeit,uGross,uWeit; varying float vA; varying vec3 vC;
      void main(){ float l=fract(a.z+uZeit*(.05+.07*a.w)), x=pow(l,1.15)*uWeit; vec3 p=vec3(x,a.x*x*.27-l*l*.7+sin(x*1.7-uZeit*1.4+a.z*6.)*.16*l,a.y*x*.27+sin(x*1.3-uZeit+a.w*6.)*.2*l);
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float bl=pow(.5+.5*sin(uZeit*(3.+a.w*6.)+a.z*40.),7.); gl_PointSize=uGross*(.018+.045*a.w*a.w+.085*bl*step(.66,a.w))/-mv.z; vA=smoothstep(0.,.05,l)*smoothstep(1.,.45,l)*(.18+1.3*bl); vC=mix(vec3(.55,.82,1.),vec3(1.,.55,.42),step(.86,a.z)); }`,
      fragmentShader: `uniform float uStark; varying float vA; varying vec3 vC; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.)discard; float stern=max(0.,1.-abs(q.x*q.y)*60.)*(1.-r); gl_FragColor=vec4(vC*(exp(-r*5.)+stern*.5)*vA*uStark,1.); }` }));
    o.frustumCulled = false; o.renderOrder = 4; o.u = u; return o;
  };
})();
