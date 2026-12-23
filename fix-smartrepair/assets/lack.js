// Autolack als eigener Werkstoff: Türhaut als Formel, Klarlack spiegelt eine gerechnete Lackierkabine (Strahl gegen Raum, darum bleiben Streifen messerscharf),
// darunter Metallic-Flitter. Schaden, Schliff, Grundierung, Farbe, Klarlack, Politur und Wasser sind Masken aus wenigen Reglern (reine Funktion von t).
(() => {
  const T = window.THREE;
  // ---- Türform, gleich wie flaeche() in modell.py und hoehe() im Shader
  const gurt = x => 6.75 + .055 * x, klemm = x => Math.max(0, Math.min(1, x));
  const flaeche = (x, y) => {
    const d = y - 5.25 - .05 * x, p = .5 * (d + Math.sqrt(d * d + .0012)), m = p - d; let z = -.020 * (y - 2.6) ** 2 - .0055 * x * x - .10 * p - .17 * (1 - Math.exp(-m / .32));
    z += .15 / (1 + Math.exp((y - 1 - .03 * x) / .13)) - .3 * Math.max(0, 1 - y / .75) ** 2;
    const q = klemm(1 - ((x - 3.1) / 1.12) ** 2 - ((y - 6.08) / .46) ** 2); return z - .36 * q * q * (3 - 2 * q);
  };
  const senk = (x, y, e = .004) => new T.Vector3(flaeche(x - e, y) - flaeche(x + e, y), flaeche(x, y - e) - flaeche(x, y + e), 2 * e).normalize();
  const rand = (x0, a, l, r, v) => y => x0 - v * a * Math.sin(Math.PI * Math.min(1, y / l)) + v * (y < r ? r - Math.sqrt(Math.max(0, r * r - (r - y) ** 2)) : 0);
  const links = rand(-5.35, .10, 6.7, .75, 1), rechts = rand(5.2, .10, 7.2, .55, -1);

  // Haut mit umgelegter Falzkante. Attribut falz: 0 = Formel-Normale, 1 = Normale vom Eckpunkt
  const haut = (nx = 200, ny = 170) => {
    const P = [], N = [], F = [], I = [], zeile = nx + 1, reihen = [];
    for (let j = 0; j < 12; j++) reihen.push(.75 * (1 - Math.cos(j / 12 * Math.PI / 2)) / 6.75);
    for (let j = 0; j <= ny; j++) reihen.push(.75 / 6.75 + (1 - .75 / 6.75) * j / ny);
    const ort = (i, s) => { const yy = s * 6.75, a = links(yy), c = rechts(yy), x = a + (c - a) * i / nx; return [x, s * gurt(x)]; };
    reihen.forEach((s, j) => { for (let i = 0; i <= nx; i++) { const [x, y] = ort(i, s); P.push(x, y, flaeche(x, y)); N.push(...senk(x, y)); F.push(0); if (i && j) { const k = j * zeile + i; I.push(k - 1 - zeile, k - zeile, k, k - 1 - zeile, k, k - 1); } } });
    const R = [], J = reihen.length - 1; for (let i = 0; i <= nx; i++) R.push(ort(i, 0)); for (let j = 1; j <= J; j++) R.push(ort(nx, reihen[j])); for (let i = nx - 1; i >= 0; i--) R.push(ort(i, 1)); for (let j = J - 1; j > 0; j--) R.push(ort(0, reihen[j]));
    const n = R.length, ringe = [[0, 0], [.35, 0], [.8, 0], [1.2, 0], [1.57, 0], [2.1, 0], [2.6, 0], [3.14, 0], [3.14, .8]], r = .055, v0 = P.length / 3;
    R.forEach(([x, y], i) => { const a = R[(i + 1) % n], b = R[(i + n - 1) % n], t = new T.Vector3(a[0] - b[0], a[1] - b[1], 0).normalize(), aus = new T.Vector3(t.y, -t.x, 0), m = senk(x, y);
      for (const [w, ein] of ringe) { const no = m.clone().multiplyScalar(Math.cos(w)).addScaledVector(aus, Math.sin(w)).normalize(), z = flaeche(x, y);
        P.push(x + aus.x * (Math.sin(w) * r - ein), y + aus.y * (Math.sin(w) * r - ein), z - r * (1 - Math.cos(w))); N.push(no.x, no.y, no.z); F.push(1); } });
    const q = ringe.length; for (let i = 0; i < n; i++) for (let k = 0; k < q - 1; k++) { const a = v0 + i * q + k, b = v0 + (i + 1) % n * q + k; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('falz', new T.Float32BufferAttribute(F, 1)); g.setIndex(I); return g;
  };

  // ---- Bahn der Werkzeuge: vier Züge über die Stelle; Shader und Werkzeug nutzen dieselbe
  const BAHN = { x: -1.25, y: 3.3, hx: 1.75, hy: .9 };
  const bahn = s => { s = klemm(s) * 4; const i = Math.min(3, Math.floor(s)), f = s - i, v = i % 2 ? -1 : 1, zug = k => BAHN.y + BAHN.hy * (1 - 2 * (Math.max(0, Math.min(3, k)) + .5) / 4), g = f > .88 ? (f - .88) / .24 : f < .12 ? (f + .12) / .24 - 1 : 0, w = klemm(Math.abs(g)), k = w * w * (3 - 2 * w);
    return [BAHN.x + v * BAHN.hx * (2 * f - 1), g >= 0 ? zug(i) + (zug(i + 1) - zug(i)) * k : zug(i) + (zug(i - 1) - zug(i)) * k]; };

  // Kratzer: Anfang, Ende | Breite, Tiefe (1 = bis Grundierung), Bogen
  const KR = [[-3.28, 2.62, .72, 4.02, .034, 1, .10], [-3.05, 2.56, .30, 3.70, .017, .7, .07], [-2.75, 2.92, -.2, 3.98, .012, .45, .12], [-1.9, 2.55, .82, 3.36, .020, .9, -.06], [-2.5, 3.95, -1.35, 2.62, .010, .35, -.05], [-.9, 4.12, .35, 2.7, .009, .3, .06], [-3.1, 3.5, -1.7, 3.72, .012, .5, .03], [-1.0, 2.45, .6, 2.62, .010, .3, .02]];

  const uniforms = () => ({ uZeit: { value: 0 }, uAn: { value: new T.Vector4(1, 1, 1, 1) }, uHell: { value: 1 }, uWand: { value: 1 }, uLinie: { value: 0 }, uZug: { value: new T.Vector2() }, uDelle: { value: 1 }, uKratz: { value: 1 }, uGang: { value: new T.Vector4(0, 0, 0, 0) }, uPol: { value: 0 }, uNass: { value: 0 },
    uRuhe: { value: new T.Vector4(1, 0, .2, .6) }, uRuheS: { value: 0 }, uBild: { value: new T.Vector2(1, 1) }, uWerk: { value: new T.Vector4(0, 0, 0, 0) }, uLoch: { value: new T.Vector4(0, 0, .8, 0) }, uK: { value: KR.map(k => new T.Vector4(...k.slice(0, 4))) }, uKp: { value: KR.map(k => new T.Vector3(...k.slice(4))) }, uRitz: { value: null }, uMaske: { value: null } });

  const KOPF = `uniform float uZeit,uHell,uWand,uLinie,uDelle,uKratz,uPol,uNass,uRuheS; uniform vec4 uAn,uGang,uRuhe,uWerk,uLoch; uniform vec2 uZug,uBild; uniform vec4 uK[${KR.length}]; uniform vec3 uKp[${KR.length}]; uniform sampler2D uRitz,uMaske;
  varying vec3 vW,vNW; varying float vFalz,vZu2;
  float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
  float rausch(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  vec2 g2(vec2 i){ float a=h1(i)*6.2832; return vec2(cos(a),sin(a)); }
  float welle(vec2 p){ vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(g2(i),f),dot(g2(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(g2(i+vec2(0,1)),f-vec2(0,1)),dot(g2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y); }
  float band(float v,float m,float h,float w){ return smoothstep(h+w,h-w,abs(v-m)); }
  // Lackierkabine: Strahl gegen Quader, Leuchtstoffröhren an Stirnwand, Decke und Seiten
  float roehre(float y,float m,float h,float w){ return band(y,m,h,w)*(1.-.75*band(y,m,h*.13,w)); }
  vec3 kabine(vec3 p,vec3 r,float u){
    vec3 lo=vec3(-19.,-1.8,-14.),hi=vec3(19.,17.,24.),t3=max((lo-p)/r,(hi-p)/r); float t=min(t3.x,min(t3.y,t3.z)); vec3 q=p+r*t; float w=u*t+.012; w=max(w,min(length(fwidth(q)),1.5)*.75); vec3 k; float s=0.;
    if(t3.y<=t){ if(r.y>0.){ float z=q.z+uZug.y; k=vec3(.44,.48,.54); s=(roehre(z,3.,.7,w)+roehre(z,9.,.7,w)*uAn.y+roehre(z,15.,.7,w)*uAn.w+roehre(z,20.5,.7,w)*uAn.z)*band(q.x,0.,16.,w+.2); }
      else { k=mix(vec3(.20,.23,.29),vec3(.44,.48,.55),smoothstep(22.,3.,q.z)); k*=1.-.6*smoothstep(2.6,.2,q.z)*band(q.x,0.,5.5,1.6); } }
    else { float y=q.y+uZug.y,l=t3.z<=t?q.x+uZug.x:q.z+uZug.x*.6; k=mix(vec3(.20,.23,.29),vec3(.40,.45,.53),smoothstep(-1.8,15.,q.y));
      s=roehre(y,1.7,.24,w)*uAn.x*.8+roehre(y,4.6,.36,w)*uAn.y+roehre(y,8.8,.5,w)*uAn.z+roehre(y,13.4,.6,w)*uAn.w; s*=1.-.92*band(abs(fract(l/11.)-.5)*11.,5.5,.14,w);
      s=mix(s,1.2*smoothstep(.5+w*.8,.5-w*.8,abs(fract(y*.62)-.5)/.62*1.35),uLinie); if(r.z<0.)s*=.35; }
    return k*uWand+vec3(.95,.98,1.)*s*36.*uHell;
  }
  // weiches Raumlicht fuer die Metallic-Schicht, ohne harte Kanten
  float raum(vec3 r){ float e=r.y/max(.25,length(r.xz)),a=(e-.03)/.17,c=(e-.38)/.30; return (.13+.62*exp(-a*a)*(uAn.x+uAn.y)*.5+.95*exp(-c*c)*(uAn.z+uAn.w)*.5+.9*smoothstep(.45,2.,e))*(r.z<0.?.55+.45*exp(r.z*4.):1.)*uHell; }
  float hoehe(vec2 p){ float d=p.y-5.25-.05*p.x,a=.5*(d+sqrt(d*d+.0012)),m=a-d,z=-.020*(p.y-2.6)*(p.y-2.6)-.0055*p.x*p.x-.10*a-.17*(1.-exp(-m/.32));
    z+=.15/(1.+exp((p.y-1.-.03*p.x)/.13)); float b=max(0.,1.-p.y/.75); z-=.3*b*b; vec2 g=(p-vec2(3.1,6.08))/vec2(1.12,.46); float q=clamp(1.-dot(g,g),0.,1.); z-=.36*q*q*(3.-2.*q);
    if(uDelle!=0.){ vec2 o=p-vec2(-1.3,3.32),e=vec2(o.x*.95+o.y*.31,o.y*.95-o.x*.31)/vec2(.80,.46),f=(p-vec2(-.86,3.16))/vec2(.26,.16),k2=(p-vec2(-1.85,3.55))/vec2(.5,.34); float l=dot(e,e); z-=uDelle*(.088*exp(-l)-.012*exp(-(l-2.6)*(l-2.6)*.8)+.026*exp(-dot(f,f))+.020*exp(-dot(k2,k2)));} return z; }
  // Anteil einer Stelle, über den ein Werkzeug bis zum Fortschritt s schon gelaufen ist
  float strich(vec2 p,float s,float r,float w){ float frei=1.; for(int i=0;i<4;i++){ float f=clamp(s*4.-float(i),0.,1.); if(f<=0.)break; float v=mod(float(i),2.)<.5?1.:-1.,y=${BAHN.y.toFixed(3)}+${BAHN.hy.toFixed(3)}*(1.-2.*(float(i)+.5)/4.),a=-v*${BAHN.hx.toFixed(3)},b=a+2.*v*${BAHN.hx.toFixed(3)}*f; vec2 q=vec2(p.x-(${BAHN.x.toFixed(3)}),p.y-y); q.x-=clamp(q.x,min(a,b),max(a,b)); frei*=1.-smoothstep(r+w,r-w,length(q)); } return 1.-frei; }
  // Wassertropfen: xy = Neigung, z = Deckung, w = Höhe
  vec4 perlen(vec2 p,float g,float menge,float px){ vec4 o=vec4(0); vec2 c=floor(p/g); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 k=c+vec2(i,j),z=h2(k+7.3),m=(k+.5+(z-.5)*.75)*g; float n=h1(k+31.7); if(n>menge)continue; float r=g*(.13+.36*z.x*z.x)*smoothstep(0.,.12,menge-n); vec2 d=p-m; d.y*=.88+.12*z.y; d.x*=1.+.25*(z.y-.5); d+=d.yx*.12*(z-.5); float l=length(d)/r; if(l>=1.)continue; float ra=smoothstep(1.,1.-min(.9,px/r*1.5),l); o=vec4(d/r,ra,sqrt(1.-l*l)); } return o; }
  `;

  const stoff = (U, art = 'teil', { politur = false } = {}) => {
    const durch = art === 'klar' || art === 'glas', m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6, metalness: 0, transparent: durch, depthWrite: !durch });
    m.customProgramCacheKey = () => 'lack' + art + politur; m.defines = { STANDARD: '', ['ART_' + art.toUpperCase()]: '', ...(politur ? { POLITUR: '' } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = `varying vec3 vW,vNW; varying float vFalz,vZu2;\n#ifdef ART_HAUT\nattribute float falz;\n#else\nattribute vec4 zusatz;\n#endif\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wo=vec4(transformed,1.); vec3 wn=objectNormal;
        #ifdef USE_INSTANCING
          wo=instanceMatrix*wo; wn=mat3(instanceMatrix)*wn;
        #endif
        vW=(modelMatrix*wo).xyz; vNW=mat3(modelMatrix)*wn;
        #ifdef ART_HAUT
          vFalz=falz; vZu2=1.;
        #else
          vFalz=1.; vZu2=zusatz.z/255.;
        #endif`);
      s.fragmentShader = KOPF + s.fragmentShader
        .replace('#include <color_fragment>', `
        vec2 p=vW.xy; float px=length(fwidth(p))*.7; vec3 V=normalize(cameraPosition-vW), Ng=normalize(vNW); if(dot(Ng,V)<0.)Ng=-Ng;
        float glanz=1.,trueb=0.,metal=1.,zu=vZu2,riss=0.,kern=0.,rau=.55; vec3 farbe=vec3(.0,.105,1.),tief=vec3(.0,.012,.26); vec2 neig=vec2(0); vec4 tr=vec4(0);
        #ifdef ART_HAUT
          float e=.005; vec3 nf=normalize(vec3(hoehe(p-vec2(e,0))-hoehe(p+vec2(e,0)),hoehe(p-vec2(0,e))-hoehe(p+vec2(0,e)),2.*e)); Ng=normalize(mix(nf,Ng,step(.001,vFalz)));
          // Verdeckung an Leiste, Griff, Schloss und Fensterkante
          float li=abs(p.y-1.72-.02*p.x)-.24; zu*=mix(1.,.3+.7*smoothstep(-.02,.16,li),band(p.x,0.,4.9,.05)); zu*=.4+.6*smoothstep(0.,.35,6.70+.055*p.x-p.y);
          vec2 gr=(p-vec2(3.1,6.08))/vec2(1.45,.33); zu*=.38+.62*smoothstep(.72,1.25,length(gr)); zu*=.35+.65*smoothstep(.25,.38,length(p-vec2(4.6,6.14)));
          vec2 zo=abs(p-vec2(${BAHN.x},${BAHN.y}));
          if(vFalz<.001&&zo.x<2.9&&zo.y<1.75){
            float ra=rausch(p*3.1)*.6+rausch(p*9.)*.3+rausch(p*31.)*.1, dd=length((p-vec2(${BAHN.x},${BAHN.y}))/vec2(1.95,.98))+(ra-.5)*.34;
            if(uKratz>0.){ for(int i=0;i<${KR.length};i++){ vec2 a=uK[i].xy,ab=uK[i].zw-a; float L=length(ab),h=clamp(dot(p-a,ab)/(L*L),0.,1.); vec2 q=p-a-ab*h,no=vec2(-ab.y,ab.x)/L; float d=dot(q,no)-uKp[i].z*4.*h*(1.-h), ende=length(q-no*dot(q,no)); if(abs(d)>.12||ende>.01)continue;
                float hl=h*L,sp=rausch(vec2(hl*17.,float(i)*9.)),fr=rausch(vec2(hl*75.,d*260.+float(i))),b=uKp[i].x*(.2+.8*pow(sin(3.1416*h),.6))*(.6+.6*sp),w=max(px,.0009),v=d/b*sign(no.y+.001);
                float c=smoothstep(b+w,b-w,abs(d))*min(1.,1.6*b/w)*smoothstep(0.,.02,h)*smoothstep(1.,.98,h), saum=smoothstep(b*2.6,b*.9,abs(d))*step(.0,sin(3.1416*h)-.02)*smoothstep(.42,.8,fr)*uKp[i].y*min(1.,b/w*.6);
                float licht=smoothstep(.55,-.75,v); riss=max(riss,max(c*(.22+.78*licht)*(.45+.55*uKp[i].y),saum*.75)); kern=max(kern,c*smoothstep(.0,.8,v)*uKp[i].y*min(1.,b/w*.8)); neig+=no*clamp(d/b,-1.,1.)*c*.35; }
              // Schramme: viele feine Riefen nebeneinander
              vec2 q=(p-vec2(-.55,3.02)); q=vec2(q.x*.94+q.y*.33,q.y*.94-q.x*.33); float sf=smoothstep(1.,.35,length(q/vec2(.95,.2))+(rausch(vec2(q.x*5.,q.y*60.))-.5)*.9), ri=rausch(vec2(q.x*2.2,q.y*95.)); riss=max(riss,sf*smoothstep(.45,.75,ri)*.6*mix(1.,.6,smoothstep(.004,.02,px))); neig.y+=sf*(ri-.5)*.5; 
              riss*=uKratz; kern*=uKratz; neig*=uKratz; }
            float sch=strich(p,uGang.x,.44,.10+.08*ra); 
            if(sch>0.){ float ab=sch*smoothstep(1.12,.25,dd)*(.55+.45*smoothstep(.2,1.,uGang.x)); float st=smoothstep(.60,.66,ab),gd=smoothstep(.43,.49,ab),fb=smoothstep(.27,.32,ab), kreisel=rausch(p*vec2(70.,64.)+3.*vec2(sin(p.y*17.),cos(p.x*17.)));
              farbe=mix(farbe,vec3(.075,.20,.50),sch*(1.-fb)*.8); farbe=mix(farbe,vec3(.012,.06,.42),fb); farbe=mix(farbe,vec3(.40,.41,.42),gd); farbe=mix(farbe,vec3(.52,.54,.57),st); farbe*=.86+.28*kreisel; metal=mix(metal,.35,sch); metal=mix(metal,0.,gd); metal=mix(metal,.85,st); tief=mix(tief,farbe*.5,gd);
              glanz=mix(glanz,.07,smoothstep(0.,.3,sch)); trueb=mix(trueb,.5,sch); rau=mix(rau,.8,sch); neig+=sch*(vec2(kreisel,rausch(p*61.+9.))-.5)*.10; float wg=1.-smoothstep(0.,.45,sch); riss*=wg; kern*=wg; }
            float gu=strich(p,uGang.y,.30,.26)*smoothstep(1.32,1.08,dd); if(gu>0.){ farbe=mix(farbe,vec3(.36,.375,.39)*(.97+.06*rausch(p*90.)),gu); tief=mix(tief,vec3(.16,.17,.18),gu); metal=mix(metal,0.,gu); glanz=mix(glanz,.06,gu); trueb=mix(trueb,.6,gu); rau=mix(rau,.9,gu); }
            float fa=strich(p,uGang.z,.50,.26); fa=smoothstep(.05,.7,fa); if(fa>0.){ farbe=mix(farbe,vec3(.0,.105,1.),fa); tief=mix(tief,vec3(.0,.012,.26),fa); metal=mix(metal,1.,fa); glanz=mix(glanz,.12,smoothstep(0.,.3,fa*sch)); trueb=mix(trueb,.35,fa*sch); neig*=1.-fa; }
            float kl=smoothstep(0.,.55,strich(p,uGang.w,.62,.22)), po=smoothstep(.0,.6,strich(p,uPol,.66,.2)); if(kl>0.){ glanz=mix(glanz,1.,kl); trueb=mix(trueb,.035,kl)*(1.-po); float ho=kl*(1.-po); if(ho>0.){ vec2 o=p*30.; float n0=welle(o); neig+=ho*.0075*vec2(welle(o+vec2(.1,0))-n0,welle(o+vec2(0,.1))-n0)/.1; } }
          }
          #ifdef POLITUR
            vec2 bi=gl_FragCoord.xy/uBild, ku=(p-vec2(-4.9,1.2))/vec2(7.4,4.2); float ma=texture2D(uMaske,bi).r, kz=texture2D(uRitz,ku).r*smoothstep(.75,.25,ma), ma2=1.-smoothstep(.1,.8,ma);
            riss=kz; trueb=max(trueb,.16*ma2); neig+=ma2*.006*(vec2(rausch(p*vec2(5.,46.)),rausch(p*vec2(46.,5.)+5.))-.5)+kz*.10*(h2(floor(p*120.))-.5);
          #endif
          if(uNass>0.&&vFalz<.001){ float fern=smoothstep(.012,.005,px); tr=perlen(p,.15,uNass*(.16+.46*fern),px); if(tr.z<=0.){ tr=perlen(p+3.7,.062,uNass*.5*fern,px); }
            vec4 sh=perlen(p+vec2(0.,.022),.15,uNass*(.16+.46*fern),px*4.); if(tr.z<=0.)zu*=1.-.5*sh.z*smoothstep(.0,.6,sh.w); }
          if(uLoch.w>0.){ vec2 q=abs(p-uLoch.xy)-uLoch.z+.05; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.05; zu*=mix(1.,smoothstep(-.02,.5,d)*.75+.25,uLoch.w*step(0.,d)); farbe*=1.-uLoch.w*smoothstep(px,-px,d); tief*=1.-uLoch.w*smoothstep(px,-px,d); glanz*=1.-uLoch.w*smoothstep(px,-px,d); }
        #endif
        #ifdef ART_GLAS
          float hg=p.y-6.75-.055*p.x; Ng=normalize(vec3(.012*p.x+.02,.17+.048*hg,1.));
        #endif
        #ifdef ART_FARBE
          glanz=.10; trueb=.3;
        #endif
        zu*=1.-uWerk.w*.6*smoothstep(uWerk.z*1.45,uWerk.z*.8,length(p-uWerk.xy));
        vec3 N=normalize(Ng+vec3(neig,0.)); vec3 Nk=N; if(tr.z>0.)Nk=normalize(Ng*max(.35,tr.w)+vec3(tr.xy,0.)*.85);
        diffuseColor.rgb=mix(farbe*.12,farbe,1.-metal);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rau;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;')
        .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(N,0.)).xyz);')
        .replace('#include <emissivemap_fragment>', `
        float nv=clamp(dot(N,V),0.,1.); vec3 R=reflect(-V,N),Rk=reflect(-V,Nk); 
        // Ruhezone hinter der Schrift
        vec2 bu=gl_FragCoord.xy/uBild; float ruhe=1.-uRuheS*smoothstep(uRuhe.w,uRuhe.z,dot(bu,uRuhe.xy)+(uRuhe.x<0.||uRuhe.y<0.?1.:0.));
        // Metallic-Schicht: breiter Glanz plus Flitter, Zellgröße folgt der Bildauflösung
        float li2=max(0.,log2(max(px*1.25,.0045)/.0045)),l0=floor(li2); vec3 blitz=vec3(0);
        #ifndef ART_GLAS
        for(int i=0;i<2;i++){ float g=.0045*exp2(l0+float(i)); vec2 c=floor((abs(Ng.z)>.5?p:(abs(Ng.x)>.5?vW.yz:vW.xz))/g+.37*float(i)); vec2 z=h2(c)-.5; vec3 nf=normalize(N+vec3(z*.55,0.)); float a=h1(c+91.); blitz+=(i==0?1.-fract(li2):fract(li2))*kabine(vW,reflect(-V,nf),.05)*pow(a,7.)*.20*(1.-.65*smoothstep(.012,.03,px)); }
        #endif
        vec3 schicht=mix(tief,farbe,smoothstep(.05,.8,nv)); float he=1.02*(1.-exp(-raum(R)*metal*1.35)); float az=metal*smoothstep(.35,.95,he); vec3 aus=mix(schicht,schicht+vec3(.0,.085,.0)*farbe.b,az)*he+mix(farbe,vec3(.25,.5,1.),.35)*blitz*metal*(1.-.8*max(riss,trueb));
        aus=mix(aus,vec3(.70,.78,.90)*(.2+.8*uHell),min(1.,riss*1.15)); aus=mix(aus,vec3(.035,.045,.075),kern*.85);
        // Klarlack
        float nk=clamp(dot(Nk,V),0.,1.),fr=.045+.955*pow(1.-nk,5.); vec3 sp=kabine(vW,Rk,trueb*.35+.0015);
        if(uWerk.w>0.){ vec3 zw=vec3(uWerk.xy,uWerk.z+.9)-vW; float al=max(0.,dot(zw,Rk)); float dw=length(zw-Rk*al); sp=mix(sp,vec3(.10,.13,.2),uWerk.w*.92*smoothstep(uWerk.z*1.15,uWerk.z*.75,dw)); }
        if(tr.z>0.){ float un=smoothstep(-.7,.9,-tr.y); aus=mix(aus,farbe*(.10+1.15*un*un)*(.35+.65*uHell)+vec3(.02,.10,.25)*un,tr.z*.85); aus*=mix(1.,.55+.45*smoothstep(0.,.45,tr.w),tr.z); fr=mix(fr,.03+.6*pow(1.-nk,3.),tr.z); }
        float dampf=1.-riss*.75-kern*.2;
        #if defined(ART_KLAR)||defined(ART_GLAS)
          aus=vec3(0.);
        #endif
        #ifdef ART_FARBE
          aus*=2.6;
        #endif
        vec3 klar=sp*fr*glanz*dampf; totalEmissiveRadiance+=(aus*(1.-fr*glanz)/(1.+klar.g*1.6)+klar)*zu*ruhe; diffuseColor.rgb*=ruhe;
        #ifdef ART_KLAR
          float ka=smoothstep(.55,.95,abs(Ng.x)+abs(Ng.y)); diffuseColor.rgb=vec3(.0); totalEmissiveRadiance+=mix(vec3(.02,.05,.10),vec3(.35,.62,1.)*.55,ka); diffuseColor.a=mix(.16,.62,ka)+.6*min(1.,fr*glanz*dot(sp,vec3(.05)));
        #endif
        #ifdef ART_GLAS
          diffuseColor.rgb=vec3(.01,.03,.05); diffuseColor.a=.10+.85*clamp(fr*2.+dot(klar,vec3(.33)),0.,1.);
        #endif`)
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=zu*(.35+.65*uHell); reflectedLight.indirectSpecular*=zu*.35; reflectedLight.directSpecular*=.3;');
    };
    return m;
  };
  window.Lack = { gurt, flaeche, senk, haut, bahn, BAHN, uniforms, stoff };
})();
