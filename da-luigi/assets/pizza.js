// Pizza und Belag, komplett im Browser erzeugt. Ein Netz aus acht Stuecken, das von der Teigkugel zur gebackenen Pizza wird.
//   const p = Pizza(b);  p.U: uForm 0 Kugel .. 1 Scheibe, uFlug Flattern, uZeit, uSosse, uKaese (geschmolzen), uBack, uBlasen, uStueck (Matrix des Stuecks 0)
//   const l = Belag(b);  l.salami(anzahl) usw. liefert InstancedMesh; l.arten
(() => {
  const RAUSCH = `
    float h1(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08; }`;
  window.RAUSCH = RAUSCH;
  const zufall = s => () => (s = s * 48271 % 2147483647) / 2147483647; window.Zufall = zufall;
  const R = 1.6, KR = .42; // Halbmesser Pizza und Kugel

  // Platz der Mozzarella-Stuecke; der Schmelzbereich im Shader benutzt dieselben Stellen
  const w = zufall(77), KAESE = [];
  for (let v = 0; KAESE.length < 19 && v < 4000; v++) { const a = w() * 6.283, r = Math.sqrt(w()) * 1.08, x = r * Math.cos(a), z = r * Math.sin(a), g = .15 + w() * .1; if (KAESE.every(k => Math.hypot(k[0] - x, k[1] - z) > .37)) KAESE.push([x, z, g]); }

  window.Pizza = b => {
    const T = THREE;
    // ---- Karten einmal auf der Grafikkarte rechnen: A Kaesefeld, Blasen, Flecken, Feinrauschen   B Fruchtfleisch, grob, Poren, Mehl
    const karte = innen => {
      const z = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
      z.texture.anisotropy = 8;
      const m = new T.ShaderMaterial({ uniforms: { uK: { value: KAESE.map(k => new T.Vector3(...k)) } }, vertexShader: 'varying vec2 q; void main(){ q=position.xy*2.; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `varying vec2 q; uniform vec3 uK[${KAESE.length}]; ${RAUSCH}
          float zellen(vec2 p,float dichte,float saat){ vec2 i=floor(p); float m=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); float a=h1(vec3(c,saat)), g=h1(vec3(c,saat+3.)); if(a>dichte) continue; vec2 o=c+.5+(vec2(h1(vec3(c,saat+1.)),h1(vec3(c,saat+2.)))-.5)*.7; float r=mix(.28,.72,g*g), d=length(p-o)/r; m=max(m,sqrt(max(0.,1.-d*d))*mix(.45,1.,g)); } return m; }
          void main(){ float rho=length(q); ${innen} }`, depthTest: false });
      const s = new T.Scene(), n = new T.Mesh(new T.PlaneGeometry(2, 2), m); n.frustumCulled = false; s.add(n); const ton = b.r.toneMapping; b.r.toneMapping = T.NoToneMapping; b.r.setRenderTarget(z); b.r.render(s, b.kamera); b.r.setRenderTarget(null); b.r.toneMapping = ton; m.dispose(); return z.texture;
    };
    const A = karte(`vec2 v=q+(vec2(fbm(vec3(q*3.,1.)),fbm(vec3(q*3.,9.)))-.5)*.34; float f=0.; for(int i=0;i<${KAESE.length};i++){ float d=length(v-uK[i].xy)/uK[i].z; f+=exp(-d*d*.42); }
        f*=.86+.3*fbm(vec3(q*7.,4.)); f*=smoothstep(1.3,1.1,rho+.12*(fbm(vec3(q*4.,2.))-.5));
        float rand=smoothstep(1.22,1.34,rho), bl=max(zellen(q*3.1,.62,1.),.55*zellen(q*7.3+4.,.6,5.))*mix(.0,1.,rand)+.42*zellen(q*4.7+2.,.16,8.)*(1.-rand);
        vec2 qv=q+(vec2(vn(vec3(q*9.,1.)),vn(vec3(q*9.,5.)))-.5)*.11; float fl=max(zellen(qv*4.6+9.,.55,11.),max(.85*zellen(qv*9.7,.42,13.),.7*zellen(qv*19.,.3,17.)));
        gl_FragColor=vec4(f,bl,fl,fbm(vec3(q*11.,3.)));`);
    const B = karte('gl_FragColor=vec4(pow(1.-abs(2.*fbm(vec3(q*15.,2.))-1.),2.)*.6+.4*vn(vec3(q*34.,1.)),fbm(vec3(q*2.2,5.)),vn(vec3(q*62.,1.)),fbm(vec3(q*5.,8.)));');

    const U = { uA: { value: A }, uB: { value: B }, uForm: { value: 1 }, uFlug: { value: 0 }, uZeit: { value: 0 }, uSosse: { value: 0 }, uKaese: { value: 0 }, uBack: { value: 0 }, uBlasen: { value: 0 }, uMehl: { value: 1 }, uStups: { value: 0 }, uFeuer: { value: 0 }, uHaeng: { value: 0 }, uStueck: { value: new T.Matrix4() } };

    // ---- Profil: oben Mitte -> Rand -> unten Mitte, dazu die Kugel mit gleicher Zeilenzahl
    const prof = [], e = [1.435, .118, .165, .118];
    for (let i = 0; i <= 40; i++) { const r = 1.285 * i / 40; prof.push([r, .062 + .004 * Math.max(0, r - 1.1) * 10, 0, 1, 0]); }
    for (let i = 1; i <= 34; i++) { const a = (207 - 297 * i / 34) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), n = Math.hypot(c / e[2], s / e[3]); prof.push([e[0] + e[2] * c, e[1] + e[3] * s, c / e[2] / n, s / e[3] / n, 0]); }
    for (let i = 1; i <= 12; i++) prof.push([1.435 * (1 - i / 12), 0, 0, -1, 1]);
    let s = 0; prof.forEach((p, i) => { if (i) s += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]); p.push(p[4] ? p[0] : s); });
    const lang = prof.reduce((m, p) => p[4] ? m : Math.max(m, p[5]), 0), letzte = prof.length - 1;
    const NT = 34, sch = [], kug = [], zus = [], pos = [], ix = [], W = Math.PI / 4;
    const kugel = i => { const p = prof[i], a = p[4] ? Math.PI * (.6 + .4 * (1 - p[0] / 1.435)) : Math.PI * .6 * p[5] / lang, c = Math.cos(a), y = KR * .9 * c; return [KR * 1.03 * Math.sin(a), Math.max(0, KR * .86 + y), Math.sin(a), c]; };
    const ecke = (d, k, th, sw, art) => { sch.push(...d); kug.push(...k); zus.push(th, sw, art); pos.push(d[0] * Math.cos(th), d[1], d[0] * Math.sin(th)); };
    for (let i = 0; i <= letzte; i++) for (let j = 0; j <= NT; j++) { const p = prof[i]; ecke(p.slice(0, 4), kugel(i), W * j / NT, p[5], p[4]); }
    for (let i = 0; i < letzte; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, c = a + NT + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); }
    // Schnittflaechen links und rechts am Stueck
    const oben = r => r < 1.285 ? .062 : e[1] + e[3] * Math.sqrt(Math.max(0, 1 - ((r - e[0]) / e[2]) ** 2)), unten = r => r < 1.435 ? 0 : e[1] - e[3] * Math.sqrt(Math.max(0, 1 - ((r - e[0]) / e[2]) ** 2)), VR = 60, VH = 5;
    for (const [th, sg] of [[0, -1], [W, 1]]) { const an = pos.length / 3; for (let i = 0; i <= VR; i++) for (let j = 0; j <= VH; j++) { const r = 1.6 * i / VR, v = j / VH, y = unten(r) + (oben(r) - unten(r)) * v; ecke([r, y, sg, 9], [r * .12, .3 + v * .1, sg, 9], th, r < 1.285 ? r : r + .1, 2 + v); }
      for (let i = 0; i < VR; i++) for (let j = 0; j < VH; j++) { const a = an + i * (VH + 1) + j, c = a + VH + 1; sg > 0 ? ix.push(a, a + 1, c, a + 1, c + 1, c) : ix.push(a, c, a + 1, a + 1, c, c + 1); } }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(sch, 4)); g.setAttribute('aK', new T.Float32BufferAttribute(kug, 4)); g.setAttribute('aZ', new T.Float32BufferAttribute(zus, 3)); g.setAttribute('aNr', new T.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5, 6, 7]), 1)); g.setIndex(ix); g.instanceCount = 8;

    const KOPF = `attribute vec4 aS, aK; attribute vec3 aZ; attribute float aNr; uniform sampler2D uA, uB; uniform float uForm, uFlug, uZeit, uBlasen, uKaese, uBack, uStups, uHaeng; uniform mat4 uStueck;
      vec3 punkt(float th, vec2 p){ float ro=p.x/1.6, m=uForm, f=uFlug*ro*ro;
        float r=p.x*(1.+m*(.012*sin(3.*th+1.)+.008*sin(7.*th+2.)+.005*sin(13.*th))+f*.07*sin(2.*th+uZeit*1.7)+uStups*.10*sin(p.y*9.));
        float y=p.y*(1.-uStups*.22)+f*(-.42+.17*sin(2.*th-uZeit*2.3)+.08*sin(5.*th+uZeit*3.1)*ro+.05*sin(3.*th+uZeit*4.));
        return vec3(r*cos(th),y,r*sin(th)); }
      void teig(out vec3 P,out vec3 N,out vec3 Tr,out vec3 Tt,out vec2 Q){ float th=aZ.x+aNr*.78539816, m=uForm; bool wand=aZ.z>1.5; vec2 p=mix(aK.xy,aS.xy,m); Q=aZ.y*vec2(cos(th),sin(th));
        vec2 n=wand?vec2(0.,1.):normalize(mix(aK.zw,aS.zw,m)+1e-4), t=vec2(n.y,-n.x); float e=.012; P=punkt(th,p);
        Tr=(punkt(th,p+t*e)-P)/e; float rr=max(p.x,.03); Tt=(punkt(th+e/rr,p)-P)/e*(rr/max(p.x,.03)); Tr=normalize(Tr); Tt=normalize(Tt+vec3(-sin(th),0.,cos(th))*1e-3); N=normalize(cross(Tt,Tr));
        if(wand) N=aS.z*vec3(-sin(th),0.,cos(th));
        float hub=wand?clamp(aZ.z-2.,0.,1.):1.-aZ.z; vec4 a=textureLod(uA,Q*.25+.5,1.5); float rand=smoothstep(1.24,1.4,aZ.y);
        vec3 auf=wand?vec3(0.,1.,0.):N; P+=auf*hub*m*(a.g*uBlasen*(.03+.10*rand)+rand*(uBlasen*.05*(textureLod(uB,Q*.25+.5,3.).g-.35)*2.));
        if(aNr<.5){ float hg=1.-min(p.x/1.6,1.); P.y-=uHaeng*hg*hg; N=normalize(N-vec3(cos(th),0.,sin(th))*uHaeng*hg*1.25); P=(uStueck*vec4(P,1.)).xyz; mat3 d=mat3(uStueck); N=d*N; Tr=d*Tr; Tt=d*Tt; } }`;
    const stoff = new T.MeshPhysicalMaterial({ roughness: .8, clearcoat: 1, clearcoatRoughness: .22 });
    stoff.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = KOPF + 'varying vec3 vTr, vTt, vRoh; varying vec2 vQ; varying float vArt;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 P,objectNormal,Tr,Tt; teig(P,objectNormal,Tr,Tt,vQ); vTr=normalMatrix*Tr; vTt=normalMatrix*Tt; vArt=aZ.z; vRoh=vec3(aS.xy,aZ.x);').replace('#include <begin_vertex>', 'vec3 transformed=P;');
      s.fragmentShader = `uniform sampler2D uA,uB; uniform float uForm,uSosse,uKaese,uBack,uBlasen,uMehl,uFeuer; varying vec3 vTr,vTt,vRoh; varying vec2 vQ; varying float vArt;
        const float STEIG=.27, WEITE=28.6;
        float sosse(vec2 q,float gn,out float kamm){ float ro=length(q), th=atan(q.y,q.x); if(th<0.) th+=6.2831853; float voll=uSosse*WEITE, k=floor(ro/STEIG-th/6.2831853+.5), ph=th+6.2831853*k; if(ph<0.) ph+=6.2831853; float d=abs(ro-STEIG*ph/6.2831853), alt=voll-ph;
          kamm=1.-pow(min(1.,d/(STEIG*.5)),2.); float breit=STEIG*mix(.26,.72,smoothstep(0.,5.5,alt)); float c=smoothstep(breit,breit-.035,d+(gn-.45)*.06)*smoothstep(0.,.10,alt*max(ro,.12));
          c=max(c,smoothstep(.97,1.,uSosse)*step(ro,1.21)); return c*smoothstep(1.27,1.235,ro+(gn-.45)*.16); }
        float hoehe(vec2 q,out float so,out float ka,out vec4 a,out vec4 b){ a=texture2D(uA,q*.25+.5); b=texture2D(uB,q*.25+.5); float ro=length(q), kamm=0., rand=smoothstep(1.2,1.34,ro); so=uSosse>0.?sosse(q,b.g,kamm):0.;
          float th=mix(1.35,.30,uKaese); ka=smoothstep(th,th+.16,a.r)*step(.001,uKaese); float dick=smoothstep(th,th+1.1,a.r);
          float teig=a.g*uBlasen*(.02+.05*rand)+a.a*mix(.010,.022,uBack)+b.b*.0025; float s=so*(.018+.012*b.r+.016*kamm*(1.-.4*uBack));
          return mix(teig+s,teig*.45+s*.35+.020+.05*dick+.007*a.b*uBack+.004*a.a,ka); }\n` + s.fragmentShader
        .replace('#include <color_fragment>', `float so,ka,s2,k2; vec4 a,bb,a2,b2; bool istOben=vArt<.5; vec2 q=vQ; float H=hoehe(q,so,ka,a,bb); if(!istOben){ so=0.; ka=0.; }
          float ro=length(q), rand=istOben?smoothstep(1.2,1.36,ro):0., feuer=1.+uFeuer*.6*smoothstep(1.,-1.6,q.x);
          vec3 roh=mix(vec3(.86,.72,.50),vec3(.93,.83,.66),bb.a)*(1.-.10*a.a); float mehl=smoothstep(.42,.62,bb.a+.25*(bb.b-.5))*uMehl*(1.-uBack); roh=mix(roh,vec3(.96,.93,.87),mehl*.75);
          float br=clamp(uBack*feuer*(.30+.95*rand*(.35+a.g*.8+.5*bb.g)+.25*a.g),0.,1.4); vec3 geb=mix(roh,vec3(.80,.50,.20),smoothstep(0.,.45,br)); geb=mix(geb,vec3(.50,.215,.055),smoothstep(.42,.98,br)); 
          float fl=a.b*(.55+.65*a.g+.35*rand)*feuer, sw=mix(1.3,.56,uBack); float hof=smoothstep(sw-.24,sw+.06,fl)*uBack, kohle=smoothstep(sw+.02,sw+.17,fl)*uBack; geb=mix(geb,vec3(.23,.085,.025),hof*.85); geb=mix(geb,vec3(.030,.018,.013),kohle*.95);
          vec3 F=geb; 
          vec3 tom=mix(vec3(.70,.052,.012),vec3(.44,.022,.008),bb.r*.75)*(1.-.25*uBack); tom=mix(tom,vec3(.83,.16,.02),.35*smoothstep(.62,.8,bb.b)*(1.-uBack*.5)); F=mix(F,tom,so);
          float duenn=1.-smoothstep(.0,.42,a.r-mix(1.35,.30,uKaese)); vec3 mz=mix(vec3(.93,.88,.76),vec3(.93,.76,.46),uBack*.75*(.4+.6*bb.a)); mz=mix(mz,vec3(.90,.42,.13),duenn*.55*uBack+duenn*.2); float bk=smoothstep(.62,.95,a.b*(.6+.7*bb.a)+.15*a.a)*uBack; mz=mix(mz,vec3(.50,.22,.06),bk*.8); mz=mix(mz,vec3(.13,.05,.02),smoothstep(.93,1.1,a.b*(.6+.7*bb.a)+.15*a.a)*uBack*.7); F=mix(F,mz,ka);
          float rauF=mix(mix(.86,.62,uBack),.92,mehl); rauF=mix(rauF,.34-.08*bb.r,so); rauF=mix(rauF,.33+.25*bk+.1*a.a,ka); float lackF=max(so*.75,ka*.6)*(1.-.4*bk)+.12*uBack*rand*(1.-kohle);
          if(vArt>1.5){ float hh=vArt-2.; vec2 kq=vec2(vRoh.x,vRoh.y*1.4); float po=texture2D(uB,kq*1.3+vRoh.z).b*.5+texture2D(uA,kq*.9+vRoh.z).a*.7; F=mix(vec3(.90,.76,.50),vec3(.62,.41,.19),smoothstep(.45,.75,po)); F=mix(F,geb*.7,smoothstep(.16,.02,hh)+smoothstep(.9,1.,hh)*step(1.27,vRoh.x)); float d=step(vRoh.x,1.24); F=mix(F,vec3(.55,.05,.015),d*smoothstep(.58,.66,hh)*smoothstep(.98,.8,hh)); F=mix(F,vec3(.92,.76,.48),d*smoothstep(.76,.84,hh)); rauF=.75; lackF=d*.4*step(.6,hh); }
          else if(vArt>.5){ F=mix(roh,vec3(.66,.36,.13),uBack*.85); F=mix(F,vec3(.05,.03,.02),smoothstep(.35,.75,a.b)*uBack*.9); }
          diffuseColor.rgb=F;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rauF,.05,1.);')
        .replace('#include <normal_fragment_maps>', `if(istOben){ float e=.0055; vec2 di=ro>1e-3?q/ro:vec2(1.,0.), qu=vec2(-di.y,di.x); float hr=hoehe(q+di*e,s2,k2,a2,b2)-H, ht=hoehe(q+qu*e,s2,k2,a2,b2)-H; vec3 nn=normalize(normal)-(hr*normalize(vTr)+ht*normalize(vTt))/e*mix(.35,1.,uForm); normal=normalize(nn); }`)
        .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=lackF;')
        // weiches Durchscheinen von Teig und Kaese
        .replace('#include <opaque_fragment>', `float weichB=(1.-so*(1.-ka))*(1.-.75*uBack*(1.-ka))*(1.-.5*uFeuer); outgoingLight+=F*weichB*(.055+.10*pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.));\n#include <opaque_fragment>`);
    };
    const netz = new T.Mesh(g, stoff); netz.frustumCulled = false; netz.castShadow = netz.receiveShadow = true;
    const tiefe = new T.MeshDepthMaterial(); tiefe.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = KOPF + s.vertexShader.replace('#include <begin_vertex>', 'vec3 P,N_,Tr,Tt; vec2 Q; teig(P,N_,Tr,Tt,Q); vec3 transformed=P-N_*.01;'); }; netz.customDepthMaterial = tiefe;
    const gruppe = new T.Group(); gruppe.add(netz); b.szene.add(gruppe);
    return { gruppe, netz, U, KAESE, stoff, kopf: x => { const ph = x * 28.6, r = .27 * ph / 6.2831853; return [Math.min(r, 1.21) * Math.cos(ph), Math.min(r, 1.21) * Math.sin(ph)]; } };
  };

  // ================= Belag: jede Zutat ein eigenes Netz mit gerechneter Oberflaeche
  window.Belag = b => {
    const T = THREE, U = { uBack: { value: 0 } };
    const stoff = (farbe, o = {}, hoch = '') => { const m = new T.MeshPhysicalMaterial({ roughness: .5, clearcoat: .3, clearcoatRoughness: .25, side: T.DoubleSide, ...o });
      m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vO; varying float vI; varying mat3 vM; varying vec2 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vT=uv; vI=0.; vM=normalMatrix;\n#ifdef USE_INSTANCING\nvI=fract(float(gl_InstanceID)*.618034+.1); vM=normalMatrix*mat3(instanceMatrix);\n#endif');
        s.fragmentShader = 'uniform float uBack; varying vec3 vO; varying float vI; varying mat3 vM; varying vec2 vT;' + RAUSCH + `float hoch(vec3 p){ ${hoch || 'return 0.;'} }\n` + s.fragmentShader.replace('#include <color_fragment>', `vec3 F=vec3(.5); float rau=roughness; vec3 p=vO, pi=vO+vI*17.; ${farbe} diffuseColor.rgb=F;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rau;')
          .replace('#include <normal_fragment_maps>', hoch ? 'float h0=hoch(vO); float e=.004; vec3 gr=vM*(vec3(hoch(vO+vec3(e,0,0)),hoch(vO+vec3(0,e,0)),hoch(vO+vec3(0,0,e)))-h0)/e; normal=normalize(normal-(gr-dot(gr,normal)*normal));' : '').replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;').replace('#include <opaque_fragment>', 'outgoingLight+=F*.05;\n#include <opaque_fragment>'); };
      return m; };
    // Netz aus f(u,v) -> [x,y,z]; zuU/zuV: Naht verschmelzen fuer glatte Normalen
    const netz = (nu, nv, f, naht = false) => { const p = [], t = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); t.push(i / nu, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, c = a + nv + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals();
      if (naht) { const n = g.getAttribute('normal'); for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), c = a + nv, v = new T.Vector3().fromBufferAttribute(n, a).add(new T.Vector3().fromBufferAttribute(n, c)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(c, v.x, v.y, v.z); } } return g; };
    const { sin, cos, PI, sqrt, abs, max, min, pow } = Math, TAU = PI * 2, glatt = (a, c, x) => { x = max(0, min(1, (x - a) / (c - a))); return x * x * (3 - 2 * x); };
    const rohr = (nu, nv, bahn, rad) => netz(nu, nv, (u, v) => { const e = .001, p = bahn(u), n = bahn(u + e), d = new T.Vector3(n[0] - p[0], n[1] - p[1], n[2] - p[2]).normalize(), s = new T.Vector3(0, 1, 0).cross(d).normalize(), h = d.clone().cross(s), [ra, rb] = rad(u, v), a = v * TAU; return [p[0] + s.x * cos(a) * ra + h.x * sin(a) * rb, p[1] + s.y * cos(a) * ra + h.y * sin(a) * rb, p[2] + s.z * cos(a) * ra + h.z * sin(a) * rb]; }, true);
    const scheibe = (r, d, woelb, wackel = 0) => netz(16, 48, (u, v) => { const a = v * TAU, k = u < .45 ? u / .45 : u < .55 ? 1 : (1 - u) / .45, o = u < .5, rr = r * min(1, k) * (1 + wackel * (sin(a * 3 + 1) * .6 + sin(a * 5) * .4)); return [rr * cos(a), (o ? d : 0) + (u > .45 && u < .55 ? 0 : 0) + woelb * pow(rr / r, 3), rr * sin(a)]; }, true);
    const blatt = (l, br, form, kr, welle = 0) => netz(26, 12, (u, v) => { const q = v * 2 - 1, w = br * form(u), x = (u - .5) * l; return [x, kr * (-pow(u - .45, 2) * 1.6 + .5 * q * q * w / br) + welle * sin(u * 17 + q * 3) * abs(q) * .5, q * w]; });
    const eifo = u => pow(sin(PI * pow(u, .72)), .85) + .02, rauke = u => .10 + (u > .22 ? .9 : .05) * (.42 + .58 * pow(abs(sin(PI * (u * 3.2 - .15))), 1.6)) * sin(PI * min(1, max(0, (u - .12) / .9))) * (u > .72 ? 1.5 : 1);
    const klumpen = (sx, sy, sz, st, saat) => { const f = (x, y, z) => sin(x * 7 + saat) * sin(y * 6 + saat * 2) * sin(z * 8 + 1) + .5 * sin(x * 15 + z * 11 + saat); return netz(18, 26, (u, v) => { const a = u * PI, c = v * TAU, x = sin(a) * cos(c), y = cos(a), z = sin(a) * sin(c), r = 1 + st * f(x, y, z); return [x * r * sx, y * r * sy, z * r * sz]; }, true); };
    const ader = 'float q=abs(vT.y*2.-1.), ri=abs(fract((vT.x*7.-q*1.7))-.5);', aderH = 'return .0025*fbm(p*20.);';

    const Z = {
      mozzarella: () => [klumpen(1, .62, .9, .13, 2.2), stoff('F=mix(vec3(.93,.90,.82),vec3(.97,.95,.90),fbm(pi*4.)); F=mix(F,vec3(.94,.80,.52),uBack*.7); rau=.36+.2*fbm(pi*9.);', { clearcoat: .5 }, 'return .05*fbm(vec3(p.x*3.,p.y*9.,p.z*3.)+vI*9.);')],
      basilikum: () => [blatt(.62, .19, eifo, .34, .012), stoff(ader + 'F=mix(vec3(.035,.17,.022),vec3(.10,.32,.05),fbm(pi*5.)); F=mix(F,vec3(.22,.42,.12),(1.-smoothstep(.0,.07,q))*.7+(1.-smoothstep(.0,.09,ri))*.28); F*=mix(1.,.55,uBack); rau=.42;', { clearcoat: .35 }, 'return .012*vn(p*22.)+.01*fbm(p*9.);')],
      rucola: () => [blatt(.78, .13, rauke, .30, .02), stoff(ader + 'F=mix(vec3(.05,.20,.025),vec3(.13,.36,.05),fbm(pi*5.)); F=mix(F,vec3(.40,.52,.20),(1.-smoothstep(.0,.12,q))*.8);', { roughness: .48, clearcoat: .25 }, aderH)],
      spinat: () => [blatt(.5, .19, eifo, .2, .06), stoff(ader + 'F=mix(vec3(.018,.085,.015),vec3(.05,.19,.03),fbm(pi*6.)); F=mix(F,vec3(.16,.30,.08),(1.-smoothstep(.0,.08,q))*.6);', { roughness: .4, clearcoat: .5 }, 'return .02*fbm(p*14.);')],
      salami: () => [scheibe(.215, .018, .022, .015), stoff('float r=length(p.xz)/.215; vec2 c=floor(pi.xz*34.); float sp=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 k=c+vec2(x,y); float h=h1(vec3(k,3.)); if(h>.52)continue; vec2 o=(k+.5+(vec2(h1(vec3(k,4.)),h1(vec3(k,5.)))-.5)*.8)/34.; sp=max(sp,smoothstep(.013,.007,length(pi.xz-o)*(1.+h))); } F=mix(vec3(.42,.045,.028),vec3(.55,.09,.05),fbm(pi*16.)); F=mix(F,vec3(.86,.60,.46),sp*.85); F=mix(F,vec3(.20,.03,.02),smoothstep(.93,.98,r)); F*=mix(1.,.8,uBack*r); rau=.38+.2*sp;', { clearcoat: .55 }, 'return .006*fbm(p*30.);')],
      schinken: () => [netz(20, 14, (u, v) => { const x = u - .5, z = v - .5; return [x * .46 * (1 + .12 * sin(z * 9)), .035 * sin(x * 17 + z * 4) + .03 * sin(z * 13 + x * 3) + .03, z * .34 * (1 + .16 * sin(x * 8 + 1))]; }), stoff('F=mix(vec3(.80,.33,.27),vec3(.90,.50,.42),fbm(pi*vec3(5.,5.,14.))); float ra=min(min(vT.x,1.-vT.x),min(vT.y,1.-vT.y)); F=mix(vec3(.92,.76,.66),F,smoothstep(.0,.07,ra)); F=mix(F,vec3(.55,.22,.13),uBack*.35*smoothstep(.15,.0,ra));', { roughness: .4, clearcoat: .5 }, 'return .01*fbm(p*vec3(12.,12.,40.));')],
      champignon: () => { const s = new T.Shape(); s.moveTo(-.045, -.16); s.quadraticCurveTo(-.06, -.05, -.05, .0); s.quadraticCurveTo(-.17, -.045, -.185, .02); s.bezierCurveTo(-.18, .16, -.08, .19, 0, .19); s.bezierCurveTo(.08, .19, .18, .16, .185, .02); s.quadraticCurveTo(.17, -.045, .05, 0); s.quadraticCurveTo(.06, -.05, .045, -.16); s.quadraticCurveTo(0, -.19, -.045, -.16);
        const g = new T.ExtrudeGeometry(s, { depth: .022, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, curveSegments: 14 }); g.rotateX(-PI / 2); return [g, stoff('float la=smoothstep(.028,.0,abs(p.z*-1.-.012-abs(p.x)*.12))*step(.045,abs(p.x))*step(abs(p.x),.165); F=mix(vec3(.80,.70,.55),vec3(.90,.83,.70),fbm(pi*9.)); F=mix(F,vec3(.20,.11,.07),la*.85); float ra=length(vec2(p.x,(-p.z)*1.05)); F=mix(F,vec3(.50,.34,.20),smoothstep(.17,.195,ra)*.8); F=mix(F,F*vec3(.82,.62,.40),uBack*.6);', { roughness: .55, clearcoat: .2 }, 'return .004*fbm(p*26.);')]; },
      olive: () => [rohr(40, 14, u => [.062 * cos(u * TAU), .035, .062 * sin(u * TAU)], () => [.029, .034]), stoff('F=mix(vec3(.018,.014,.018),vec3(.055,.03,.035),fbm(pi*14.));', { roughness: .25, clearcoat: .8 })],
      zwiebel: () => [rohr(40, 10, u => { const a = u * TAU * .86; return [.17 * cos(a) * (1 + .06 * sin(a * 2)), .02 + .02 * sin(a * 2 + 1), .15 * sin(a)]; }, u => [.010, .024 * glatt(0, .06, u) * glatt(1, .94, u) + .002]), stoff('F=mix(vec3(.86,.78,.80),vec3(.38,.05,.17),smoothstep(-.1,.75,sin(vT.y*6.283+3.1)*.8+.3*(fbm(pi*10.)-.5)));', { roughness: .28, clearcoat: .7 })],
      peperoni: () => [rohr(48, 12, u => { const a = u * TAU, r = .105 * (1 + .07 * sin(a * 3)); return [r * cos(a), .025, r * sin(a)]; }, () => [.013, .026]), stoff('F=mix(vec3(.22,.36,.03),vec3(.42,.52,.07),fbm(pi*8.));', { roughness: .25, clearcoat: .8 })],
      kirschtomate: () => [netz(26, 40, (u, v) => { const a = v * TAU, k = u < .4 ? u / .4 : cos((u - .4) / .6 * PI / 2); return [.125 * k * cos(a), u < .4 ? .105 - .006 * k * k : .1 * (1 - sin((u - .4) / .6 * PI / 2)), .118 * k * sin(a)]; }, true), stoff('float r=length(p.xz)/.122, a=atan(p.z,p.x); float ka=smoothstep(.16,.26,abs(fract(a/2.0944+vI)-.5))*smoothstep(.20,.34,r)*smoothstep(.84,.72,r); F=vec3(.62,.045,.018); if(p.y>.092){ F=mix(vec3(.78,.13,.05),vec3(.70,.20,.05),ka); vec2 k=floor(pi.xz*60.); F=mix(F,vec3(.90,.62,.28),ka*step(.62,h1(vec3(k,1.)))*smoothstep(.5,.2,length(fract(pi.xz*60.)-.5))); F=mix(F,vec3(.60,.04,.015),smoothstep(.88,.94,r)); }', { roughness: .22, clearcoat: 1, clearcoatRoughness: .08 })],
      thunfisch: () => [klumpen(.13, .055, .085, .22, 5.1), stoff('F=mix(vec3(.56,.36,.24),vec3(.80,.62,.47),fbm(pi*vec3(8.,8.,34.)));', { roughness: .6, clearcoat: .25 }, 'return .016*fbm(p*vec3(12.,12.,60.));')],
      feta: () => [klumpen(.085, .07, .08, .16, 8.3), stoff('F=mix(vec3(.90,.88,.82),vec3(.97,.96,.93),fbm(pi*20.)); F=mix(F,vec3(.86,.68,.42),uBack*.4*fbm(pi*9.));', { roughness: .8, clearcoat: 0 }, 'return .016*fbm(p*34.);')],
      ananas: () => { const s = new T.Shape(); s.moveTo(-.055, -.1); s.lineTo(.055, -.1); s.lineTo(.12, .1); s.quadraticCurveTo(0, .15, -.12, .1); const g = new T.ExtrudeGeometry(s, { depth: .05, bevelThickness: .014, bevelSize: .014, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-PI / 2); return [g, stoff('F=mix(vec3(.90,.58,.06),vec3(.96,.74,.20),fbm(vec3(p.x*60.,p.y*8.,p.z*7.)+vI)); F=mix(F,vec3(.62,.28,.04),uBack*.4*fbm(pi*8.));', { roughness: .32, clearcoat: .7 }, 'return .008*fbm(vec3(p.x*50.,p.y*9.,p.z*8.));')]; },
      lachs: () => [netz(44, 14, (u, v) => { const z = (v - .5) * .27 * (1 + .1 * sin(u * 9)), x = (u - .5) * .62; return [x * .82 + .05 * sin(u * 9), .05 + .062 * sin(u * 13 + z * 5) * (1 - .3 * v), z + .03 * sin(u * 8)]; }), stoff('float st=fract(vT.x*6.5+.55*pow(abs(vT.y-.5)*2.,1.4)+.12*vn(pi*9.)); float li=smoothstep(.13,.04,abs(st-.5)); F=mix(vec3(.90,.20,.055),vec3(.96,.34,.12),fbm(pi*8.)); F=mix(F,vec3(.96,.70,.52),li*.8);', { roughness: .3, clearcoat: .7 }, 'return .006*fbm(p*30.);')],
      scampi: () => { const n = 46, bahn = u => { const a = -.5 + u * 4.05, r = .165 - .035 * u; return [r * cos(a), .062, r * sin(a)]; }, rad = u => { const seg = (u * 6.2) % 1, k = .062 * (1 - .52 * u) * glatt(-.06, .1, u) * (1 + .11 * (1 - seg)) * (u > .9 ? 1 - (u - .9) * 5 : 1); return [k * .92, k]; }; const g = rohr(n * 2, 18, bahn, rad), p = [...g.getAttribute('position').array], t = [...g.getAttribute('uv').array], ix = [...g.index.array];
        // Schwanzfaecher
        for (const d of [-.7, -.25, .25, .7]) { const c = p.length / 3, e = bahn(.965), a0 = -.5 + 4.05 * .965 + PI / 2 + d; for (let i = 0; i <= 8; i++) for (const q of [-1, 0, 1]) { const u = i / 8, l = .13 * u, br = .024 * sin(PI * min(1, u * .8 + .12)) * q; p.push(e[0] + cos(a0) * l - sin(a0) * br, e[1] - .02 + .03 * u + (q ? 0 : .008), e[2] + sin(a0) * l + cos(a0) * br); t.push(1.2 + u, q); } for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { const a = c + i * 3 + j; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
        const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(p, 3)); f.setAttribute('uv', new T.Float32BufferAttribute(t, 2)); f.setIndex(ix); f.computeVertexNormals();
        return [f, stoff('float se=fract(vT.x*6.2); F=mix(vec3(.93,.56,.40),vec3(.90,.27,.10),smoothstep(.55,.02,se)*.85*(.5+.7*fbm(pi*12.))); F=mix(F,vec3(.95,.74,.60),smoothstep(.35,.65,sin(vT.y*6.283-1.57)*.5+.5)*.5); if(vT.x>1.1) F=mix(vec3(.88,.24,.08),vec3(.60,.08,.03),vT.x-1.2);', { roughness: .27, clearcoat: .8 }, 'return .006*fbm(p*36.);')]; },
    };
    const fertig = {}, bau = (art, anzahl) => { const [g, m] = fertig[art] ||= Z[art](), n = new T.InstancedMesh(g, m, anzahl); n.frustumCulled = false; n.castShadow = n.receiveShadow = true; n.instanceMatrix.setUsage(T.DynamicDrawUsage); n.name = art; b.szene.add(n); return n; };
    // Tomate mit Stielansatz (eine Gruppe)
    const tomate = r => { const gr = new T.Group(), g = netz(44, 72, (u, v) => { const a = u * PI, c = v * TAU, s = sin(a), rip = 1 + .045 * cos(c * 6 + .4) * pow(s, .6) * (.4 + .6 * cos(a) ** 2) + .02 * sin(c * 2 + 1), k = s * rip, y = cos(a) * .82 - .16 * Math.exp(-pow(a / .28, 2)) + .05 * Math.exp(-pow((PI - a) / .2, 2)); return [k * cos(c) * r, y * r, k * sin(c) * r]; }, true);
      const m = new T.Mesh(g, stoff(`float o=smoothstep(.4,.95,p.y/${r.toFixed(3)}); F=mix(vec3(.62,.022,.010),vec3(.70,.07,.012),fbm(p*5.)); F=mix(F,vec3(.62,.16,.03),o*.35); F=mix(F,vec3(.85,.30,.12),smoothstep(.68,.74,h1(floor(p*90.)))*.10);`, { roughness: .26, clearcoat: 1, clearcoatRoughness: .05 })); m.castShadow = m.receiveShadow = true; gr.add(m);
      const kelch = stoff('F=mix(vec3(.05,.16,.02),vec3(.14,.30,.05),fbm(p*20.));', { roughness: .6, clearcoat: .1 }); for (let i = 0; i < 6; i++) { const l = new T.Mesh(netz(14, 6, (u, v) => { const q = v * 2 - 1, br = .13 * sin(PI * min(1, u * .82 + .18)) * r; return [u * r * .78, r * (.70 - .30 * u * u + .16 * sin(u * 5 + i)) + br * q * q * .3, q * br]; }), kelch); l.rotation.y = i * TAU / 6 + .15 * sin(i * 5); l.castShadow = true; gr.add(l); }
      const st = new T.Mesh(rohr(12, 10, u => [.10 * r * u * u, r * (.62 + .44 * u), 0], u => [.055 * r * (1 + .5 * pow(u, 4)), .055 * r * (1 + .5 * pow(u, 4))]), kelch); st.castShadow = true; gr.add(st); b.szene.add(gr); return gr; };
    return { bau, tomate, U, arten: Object.keys(Z), stoff, netz, rohr };
  };
})();
