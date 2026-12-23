// Garn und Gewebe: gezwirntes Garn mit drei Strängen, Leinwandbindung mit Relief, abstehende Fasern. Braucht three.klassisch.js.
window.Faser = (b, { klein = false } = {}) => {
  const T = window.THREE, { r } = b, KACHEL = 2.4, FL = 9; // Kachel = 16 Fäden, also 1,5 mm je Faden
  const RAUSCH = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n`;
  const U = { uFarben: { value: [0x1f35d6, 0x8f9be8, 0x1b1d2b, 0xb45a12, 0xf2bd3c, 0xe9e4d6].map(f => new T.Color(f)) }, uGrund: { value: new T.Color(0xeef0ee) }, uNebel: { value: new T.Vector3(50, 90, 0) }, uFl: { value: Array.from({ length: FL }, () => new T.Matrix4()) }, uFlaum: { value: 1 } };
  const NEBEL = '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uGrund,uNebel.z*smoothstep(uNebel.x,uNebel.y,length(vViewPosition)));';

  const HAAR = `varying vec3 vFa,vViewPosition; varying float vA; uniform vec3 uGrund,uNebel; uniform float uHell,uFlaum; void main(){ gl_FragColor=vec4((vFa*1.15+.12)*uHell,vA*.75*uFlaum*(1.-uNebel.z*smoothstep(uNebel.x,uNebel.y,length(vViewPosition))));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;

  // ---- Eine Kachel Leinen: Neigung xy, Höhe, Helligkeit. Einmal gerechnet, danach nur noch gelesen
  const g = klein ? 1024 : 2048, tuch = new T.WebGLRenderTarget(g, g, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: klein ? 4 : 12, depthBuffer: false });
  { const s = new T.Scene(), m = new T.ShaderMaterial({ vertexShader: 'varying vec2 vP; void main(){vP=uv*16.;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 vP;\n${RAUSCH}
      float zu(float k,float s){return h1(vec2(k*1.7+s,s*3.1+.7));}
      float well(float a,float k,float s){a*=.39270;return sin(a+zu(k,s)*6.28)*.5+sin(a*2.+zu(k,s+1.)*6.28)*.32+sin(a*5.+zu(k,s+2.)*6.28)*.18;}
      // d quer, a längs, k Fadennummer, v Vorzeichen der Bindung → Höhe, Ton
      vec2 faden(float q,float a,float s,float v){float k=mod(floor(q),16.),am=mod(a,16.); float d=fract(q)-.5-.07*well(am,k,s), w=.43+.055*well(am,k,s+5.)+.05*(zu(k,s+9.)-.5); float x=d/w; if(abs(x)>1.)return vec2(-1.,0.);
        float z=v*.30*cos(3.14159*(a-.5)+3.14159*k)+.36*sqrt(1.-x*x); float ph=x*2.6+am*2.*3.14159*.75; float zug=vn(vec2(x*7.+am*1.3+k*31.,am*2.2+s*17.)); z+=.030*sin(ph*3.)+.055*(zug-.5); return vec2(z,.80+.16*zug+.13*(zu(k,s+3.)-.5)+.06*well(am,k,s+7.));}
      vec2 H(vec2 p){vec2 u=faden(p.x,p.y,1.,1.),w=faden(p.y,p.x,20.,-1.);return u.x>w.x?u:w;}
      void main(){vec2 c=H(vP);const float e=.022;float hx=max(H(vP+vec2(e,0)).x,-.32)-max(H(vP-vec2(e,0)).x,-.32),hy=max(H(vP+vec2(0,e)).x,-.32)-max(H(vP-vec2(0,e)).x,-.32);
        float h=clamp((max(c.x,-.32)+.32)/1.05,0.,1.);vec2 n=clamp(-vec2(hx,hy)/(2.*e),-2.2,2.2);n/=sqrt(1.+dot(n,n));
        gl_FragColor=vec4(n,h,(c.x<-.4?.5:c.y)*mix(.42,1.,smoothstep(.0,.62,h)));}` });
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); r.setRenderTarget(tuch); r.render(s, new T.Camera()); r.setRenderTarget(null); m.dispose(); }

  // ---- Stoff. Netze brauchen das Attribut lein (Zentimeter auf dem Stoff). tief: echtes Relief mit Verdeckung und Eigenschatten
  const lein = ({ farbe = 0xf1ece0, tief = false, glut = null, seite = T.FrontSide, relief = 1 } = {}) => {
    const m = new T.MeshStandardMaterial({ roughness: .92, metalness: 0, side: seite }), u = m.userData.u = { uTuch: { value: tuch.texture }, uStoff: { value: farbe.isColor ? farbe : new T.Color(farbe) }, uGlut: { value: glut || new T.Color(0) }, uRelief: { value: relief }, uGrund: U.uGrund, uNebel: U.uNebel };
    m.defines = { ...m.defines, ...(tief ? { TIEF: 1 } : {}) }; m.customProgramCacheKey = () => 'lein' + tief;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = 'attribute vec2 lein; varying vec2 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=lein;');
      s.fragmentShader = `varying vec2 vL; uniform sampler2D uTuch; uniform vec3 uStoff,uGlut,uGrund,uNebel; uniform float uRelief;\n${RAUSCH}` + s.fragmentShader.replace('#include <normal_fragment_maps>', `
        vec2 kx=dFdx(vL)/${KACHEL},ky=dFdy(vL)/${KACHEL},ku=vL/${KACHEL}; ku+=.012*vec2(sin(vL.y*.83)+sin(vL.y*.31+1.),sin(vL.x*.71)+sin(vL.x*.37+2.));
        vec3 q1=dFdx(-vViewPosition),q2=dFdy(-vViewPosition),a1=cross(q2,normal),a0=cross(normal,q1),Tn=normalize(a1*kx.x+a0*ky.x+1e-9),Bn=normalize(a1*kx.y+a0*ky.y+1e-9); float eig=1.;
        #ifdef TIEF
          float dicht=max(length(kx),length(ky))*2048., nah=1.-smoothstep(3.,9.,dicht); const float HC=.105/${KACHEL};
          if(nah>0.){ vec3 v=normalize(vViewPosition); v=vec3(dot(v,Tn),dot(v,Bn),max(dot(v,normal),.13)); int n=int(mix(34.,10.,v.z)); vec2 dl=-v.xy/v.z*HC*nah/float(n); float dh=1./float(n),hs=1.,ha=1.,h=textureGrad(uTuch,ku,kx,ky).z;
            for(int i=0;i<34;i++){ if(i>=n||h>=hs)break; ha=h; hs-=dh; ku+=dl; h=textureGrad(uTuch,ku,kx,ky).z; }
            float w=(h-hs)/max(1e-4,(h-hs)+(hs+dh-ha)); ku-=dl*clamp(w,0.,1.); h=textureGrad(uTuch,ku,kx,ky).z;
            vec3 l=directionalLights[0].direction; l=vec3(dot(l,Tn),dot(l,Bn),max(dot(l,normal),.2)); vec2 sl=l.xy/l.z*HC; float zu=0.; for(int i=1;i<7;i++){float k=float(i)*.11; zu=max(zu,textureGrad(uTuch,ku+sl*k,kx,ky).z-h-k);} eig=1.-nah*.62*smoothstep(.0,.16,zu); }
        #endif
        vec4 tu=textureGrad(uTuch,ku,kx,ky); float fl=vn(vL*.55)*.5+vn(vL*1.9)*.3+vn(vL*7.)*.2;
        diffuseColor.rgb=uStoff*mix(1.,tu.w*1.27,uRelief)*(.93+.14*fl)*eig;
        vec3 roh=normal; normal=normalize(roh*sqrt(max(.05,1.-dot(tu.xy,tu.xy)))+(Tn*tu.x+Bn*tu.y)*uRelief*faceDirection);
        totalEmissiveRadiance+=uGlut*(.55+.6*tu.w);`)
        .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*pow(1.-saturate(dot(roh,normalize(vViewPosition))),4.)*.10;\n#include <opaque_fragment>').replace('#include <dithering_fragment>', NEBEL); };
    return m; };

  // ---- Garn. Drei Vertex-Arten: STICH (Instanz je Stich), LANG (Bahn aus Textur), FEST (fertiges Netz)
  const VERT = art => `#include <common>
    varying vec2 vC; varying float vS,vR,vTon; varying vec3 vT,vQ,vU; varying vec3 vFa; uniform vec3 uFarben[6];
    ${art === 'STICH' ? `attribute vec4 iA,iB,iN; attribute vec3 iC; uniform float uN; uniform mat4 uFl[${FL}];` : art === 'LANG' ? 'uniform sampler2D uBahn; uniform vec4 uTeil; uniform vec3 uEigen; uniform vec4 uHeft;' : 'attribute vec3 aT,aU; attribute float aS; attribute vec2 aC; uniform vec3 uEigen; uniform float uDicke;'}
    void garn(out vec3 P,out vec3 No){ vec3 Tg,Q,O,C; float ra;
    ${art === 'STICH' ? `mat4 M=uFl[int(iC.x+.5)]; float da=uN-iN.w, g=step(0.,da), lo=1.-smoothstep(0.,5.,da); vec3 D=iB.xyz-iA.xyz,n=iN.xyz; float L=length(D),u=position.x,q=2.*u-1.; ra=iA.w*g;
      float hh=iB.w+lo*lo*L*.75, tp=ra*.72+hh*(1.-q*q), e=q*q*abs(q), p=mix(tp,-ra*1.7,e), dp=(-hh*4.*q)*(1.-e)-(tp+ra*1.7)*6.*q*abs(q);
      C=iA.xyz+D*u+n*p; Tg=normalize(D+n*dp); Q=normalize(cross(n,D)); O=cross(Tg,Q); vS=u*L+iC.z*7.; vTon=iC.z; vFa=uFarben[int(iC.y+.5)]*(.93+.14*iC.z);
      C=(M*vec4(C,1.)).xyz; mat3 R=mat3(M); Tg=R*Tg; Q=R*Q; O=R*O; if(g<.5) C=vec3(0.,-60.,0.);`
    : art === 'LANG' ? `float w=mix(uTeil.x,uTeil.y,position.x)*511.; int k=int(min(floor(w),510.)); float f=w-float(k); vec4 a=mix(texelFetch(uBahn,ivec2(k,0),0),texelFetch(uBahn,ivec2(k+1,0),0),f); C=a.xyz; vS=a.w; Tg=normalize(texelFetch(uBahn,ivec2(k+1,0),0).xyz-texelFetch(uBahn,ivec2(k,0),0).xyz+vec3(1e-7));
      Q=mix(texelFetch(uBahn,ivec2(k,1),0).xyz,texelFetch(uBahn,ivec2(k+1,1),0).xyz,f); Q=normalize(Q-Tg*dot(Q,Tg)); O=cross(Tg,Q); ra=uTeil.z*smoothstep(0.,.004,position.x)*smoothstep(1.,.996,position.x); vTon=.5; vFa=uEigen;
      if(uHeft.x>0.&&vS>uHeft.y&&vS<uHeft.z){ float z=abs(fract((vS-uHeft.y)/uHeft.x)-.5)*2.; ra*=sqrt(smoothstep(.70,.58,z)); }`
    : 'C=position; Tg=aT; O=aU; Q=cross(O,Tg); ra=0.; vS=aS; vTon=.5; vFa=uEigen;'}
      vec2 c=${art === 'FEST' ? 'aC' : 'position.yz'}; vC=c; vR=${art === 'FEST' ? 'uDicke' : 'max(ra,1e-4)'}; float al=atan(c.y,c.x)-6.28318*vS/(vR*9.5); float lp=.80+.20*abs(cos(al*1.5));
      vec3 rd=Q*c.x+O*c.y; No=rd; P=C+rd*ra*lp; vT=Tg; vQ=Q; vU=O; }\n`;
  const einbau = (s, u, art, tiefe) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', VERT(art));
    if (tiefe) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed,nx; garn(transformed,nx);'); return; }
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 gP,objectNormal; garn(gP,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=gP; vT=normalMatrix*vT; vQ=normalMatrix*vQ; vU=normalMatrix*vU;');
    s.fragmentShader = `varying vec2 vC; varying float vS,vR,vTon; varying vec3 vT,vQ,vU,vFa; uniform vec3 uGrund,uNebel;\n${RAUSCH}` + s.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec2 c=normalize(vC); vec3 Tg=normalize(vT),Qg=normalize(vQ),Ug=normalize(vU),rd=normalize(Qg*c.x+Ug*c.y),um=normalize(-Qg*c.y+Ug*c.x);
      float dreh=vS/(vR*9.5),k=(atan(c.y,c.x)/6.28318-dreh)*3.,kk=fract(k),x=kk*2.-1.,nr=mod(floor(k),3.),nah=1.-smoothstep(.16,.5,fwidth(dreh)*3.),fn=1.-smoothstep(.05,.16,fwidth(dreh)*3.);
      // Fasern liegen im Strang fast längs zur Garnachse
      float la=vS/vR,fa=vn(vec2(x*7.+nr*17.+la*.42,la*.42+vTon*91.)),fb=vn(vec2(x*17.+nr*7.+la*.55,la*.7+vTon*37.)),fc=vn(vec2(x*41.+nr*3.+la*1.1,la*1.05+vTon*53.)),ganz=1.-smoothstep(.02,.075,fwidth(dreh)*3.);
      float kipp=x*1.12*nah+((fa-.5)*.8+(fb-.5)*.95)*fn+(fc-.5)*1.15*ganz; normal=normalize(rd*cos(kipp)+um*sin(kipp)+Tg*((fb-.5)*.3*fn+(fc-.5)*.3*ganz));
      float rille=mix(.80,1.-.72*smoothstep(.45,1.,abs(x)),nah),unten=mix(.42,1.,smoothstep(-.85,.25,c.y));
      diffuseColor.rgb=mix(vFa,vec3(.92,.90,.86),.05*fn+.10*smoothstep(.62,.95,fc)*ganz)*rille*unten*mix(1.,.62+.34*fa+.44*fb,fn)*mix(1.,.72+.56*fc,ganz);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <opaque_fragment>', `float rn=1.-saturate(dot(normal,normalize(vViewPosition))); outgoingLight+=(vFa*.8+.10)*rn*rn*rn*.62*rille*(reflectedLight.directDiffuse.g+reflectedLight.indirectDiffuse.g+.02)/max(.04,diffuseColor.g)*.55;\n#include <opaque_fragment>`).replace('#include <dithering_fragment>', NEBEL); };
  const garnStoff = (art, u) => { u = { uFarben: U.uFarben, uFl: U.uFl, uGrund: U.uGrund, uNebel: U.uNebel, ...u }; const m = new T.MeshStandardMaterial({ roughness: .72, metalness: 0, envMapIntensity: .75 }); m.onBeforeCompile = s => einbau(s, u, art); m.customProgramCacheKey = () => 'garn' + art;
    const d = new T.MeshDepthMaterial(); d.onBeforeCompile = s => einbau(s, u, art, true); d.customProgramCacheKey = () => 'garntiefe' + art; return { m, d, u }; };
  const schlauch = (n, seg, G = T.BufferGeometry, enden = false) => { const p = [], ix = []; for (let i = 0; i <= n; i++) { let u = i / n; if (enden) u = u - Math.sin(u * 2 * Math.PI) * -.0 / 6; for (let j = 0; j <= seg; j++) { const a = j / seg * 2 * Math.PI; p.push(u, Math.cos(a), Math.sin(a)); if (i < n && j < seg) { const e = i * (seg + 1) + j; ix.push(e, e + 1, e + seg + 1, e + 1, e + seg + 2, e + seg + 1); } } }
    const g = new G(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  const netz = (g, s, schatten = true) => { const o = new T.Mesh(g, s.m); o.customDepthMaterial = s.d; o.castShadow = schatten; o.receiveShadow = true; o.frustumCulled = false; b.szene.add(o); return o; };

  // Stiche: [{a:[x,y,z], b:[x,y,z], n:[..], r, h, fl, f, nr}]
  const stiche = L => { const g = schlauch(klein ? 9 : 15, klein ? 8 : 12, T.InstancedBufferGeometry), n = L.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), N = new Float32Array(n * 4), C = new Float32Array(n * 3);
    L.forEach((s, i) => { A.set([...s.a, s.r], i * 4); B.set([...s.b, s.h || 0], i * 4); N.set([...s.n, s.nr], i * 4); C.set([s.fl || 0, s.f || 0, (i * .61803) % 1], i * 3); });
    g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); g.setAttribute('iN', new T.InstancedBufferAttribute(N, 4)); g.setAttribute('iC', new T.InstancedBufferAttribute(C, 3)); g.instanceCount = n;
    const s = garnStoff('STICH', { uN: { value: 1e6 } }), o = netz(g, s); o.stand = s.u.uN;
    const lg = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(2, 2), E = new Float32Array(n * 8), K = new Float32Array(n * 4); lg.setIndex(pl.index); lg.setAttribute('position', pl.attributes.position); L.forEach((s, i) => [s.a, s.b].forEach((p, k) => { E.set([...p, s.r], (i * 2 + k) * 4); K.set([s.fl || 0, s.nr], (i * 2 + k) * 2); })); lg.setAttribute('iE', new T.InstancedBufferAttribute(E, 4)); lg.setAttribute('iK', new T.InstancedBufferAttribute(K, 2)); lg.instanceCount = n * 2;
    const loch = new T.Mesh(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uFl: U.uFl, uNebel: U.uNebel, uN: s.u.uN }, vertexShader: `attribute vec4 iE; attribute vec2 iK; uniform mat4 uFl[${FL}]; uniform float uN; varying vec2 vQ; varying float vA,vW; void main(){ vQ=position.xy; vA=smoothstep(0.,.5,uN-iK.y); vec4 mv=viewMatrix*uFl[int(iK.x+.5)]*vec4(iE.xyz+vec3(position.xy*iE.w*1.9,.016),1.); vW=length(mv.xyz); gl_Position=projectionMatrix*mv; gl_Position.z-=.0003*gl_Position.w; }`,
      fragmentShader: 'varying vec2 vQ; varying float vA,vW; uniform vec3 uNebel; void main(){ float d=length(vQ),a=vA*(.22*smoothstep(1.,.2,d)+.28*smoothstep(.6,.3,d))*(1.-uNebel.z*smoothstep(uNebel.x,uNebel.y,vW)); if(a<.01)discard; gl_FragColor=vec4(.10,.08,.10,a); }' })); loch.frustumCulled = false; loch.renderOrder = -1; o.add(loch); return o; };

  // Langer Faden; bahn(Punkte) legt ihn neu, teil(von, bis) zeigt ein Stück
  const lang = (farbe, dicke, ringe = klein ? 260 : 520) => { const d = new Float32Array(512 * 2 * 4), t = new T.DataTexture(d, 512, 2, T.RGBAFormat, T.FloatType); t.needsUpdate = true;
    const u = { uBahn: { value: t }, uTeil: { value: new T.Vector4(0, 1, dicke, 0) }, uEigen: { value: farbe }, uHeft: { value: new T.Vector4(0, 0, 0, 0) } }, o = netz(schlauch(ringe, klein ? 7 : 10), garnStoff('LANG', u)); o.u = u;
    const P = new T.Vector3(), V = new T.Vector3(), Tg = new T.Vector3(), Q = new T.Vector3();
    o.bahn = pts => { const c = new T.CatmullRomCurve3(pts, false, 'centripetal'); let s = 0; const roh = []; for (let i = 0; i < 512; i++) roh.push(c.getPoint(i / 511, new T.Vector3()));
      const l = [0]; for (let i = 1; i < 512; i++) l[i] = l[i - 1] + roh[i].distanceTo(roh[i - 1]); const ges = l[511]; let k = 0; Q.set(.31, .2, .93);
      for (let i = 0; i < 512; i++) { const z = ges * i / 511; while (k < 510 && l[k + 1] < z) k++; P.lerpVectors(roh[k], roh[k + 1], Math.min(1, (z - l[k]) / Math.max(1e-6, l[k + 1] - l[k]))); Tg.subVectors(roh[k + 1], roh[k]).normalize(); Q.addScaledVector(Tg, -Q.dot(Tg)); if (Q.lengthSq() < 1e-5) Q.set(Tg.y, -Tg.x, .01); Q.normalize(); d.set([P.x, P.y, P.z, z], i * 4); d.set([Q.x, Q.y, Q.z, 0], (512 + i) * 4); }
      t.needsUpdate = true; o.laenge = ges; return ges; };
    o.flaum = n => fadenflaum(o, n);
    o.punkt = (q, ziel = new T.Vector3()) => { const i = Math.max(0, Math.min(511, Math.round(q * 511))) * 4; return ziel.set(d[i], d[i + 1], d[i + 2]); };
    return o; };

  // Fasern am langen Faden: wurzeln auf der Bahn und wandern mit
  const fadenflaum = (o, n) => { const g = new T.InstancedBufferGeometry(), S = 6, v = [], ix = [], a = new Float32Array(n * 4); for (let i = 0; i <= S; i++) { v.push(i / S, -1, 0, i / S, 1, 0); if (i < S) { const e = i * 2; ix.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
    for (let i = 0; i < n; i++) a.set([(i + Math.random()) / n, Math.random() * 6.283, .03 + .10 * Math.random() ** 2, Math.random()], i * 4); g.setAttribute('iU', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, ...o.u, uHell: U.uHell ||= { value: 1 } }, vertexShader: `attribute vec4 iU; uniform sampler2D uBahn; uniform vec4 uTeil; uniform vec3 uEigen; varying vec3 vFa,vViewPosition; varying float vA;
      void main(){ float w=mix(uTeil.x,uTeil.y,iU.x)*511.,u=position.x,l=iU.z; int k=int(min(floor(w),510.)); vec3 A=texelFetch(uBahn,ivec2(k,0),0).xyz,B=texelFetch(uBahn,ivec2(k+1,0),0).xyz,Tg=normalize(B-A+vec3(1e-7)),Q=texelFetch(uBahn,ivec2(k,1),0).xyz,O=cross(Tg,Q),rd=Q*cos(iU.y)+O*sin(iU.y),qu=cross(Tg,rd); float z=(iU.w-.5)*2.4,y=(fract(iU.w*7.)-.5)*1.6;
      vec3 P=mix(A,B,fract(w))+rd*(uTeil.z*.85+l*u*(1.-.4*u))+Tg*l*z*u+qu*l*y*u*u,D=rd*(1.-.8*u)+Tg*z+qu*y*2.*u; vec4 mv=modelViewMatrix*vec4(P,1.); vec3 s=normalize(cross(normalize(mat3(modelViewMatrix)*D),mv.xyz)); float px=-mv.z*.00042,b=max(.0032,px); vA=clamp(.0032/px,0.,1.)*(1.-u*u*.75); mv.xyz+=s*position.y*b*.5; vViewPosition=-mv.xyz; vFa=uEigen; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: HAAR }); const h = new T.Mesh(g, m); h.frustumCulled = false; o.add(h); return h; };

  // Garnwicklung einer Rolle als festes Netz (nur die sichtbare Außenhälfte des Garns)
  const wicklung = (R, y0, y1, ra) => { const p = [], t = [], u = [], s = [], c = [], ix = [], seg = klein ? 40 : 72, zug = (R0, a0, wdg, f) => { const N = Math.round(wdg * seg), J = 7; let l = 0; for (let i = 0; i <= N; i++) { const a = a0 + i / seg * 2 * Math.PI, [y, dr] = f(i / N, a), Ru = R0 + dr; l += Ru * 2 * Math.PI / seg; for (let j = 0; j <= J; j++) { const w = -.35 + j / J * 3.84, cq = Math.cos(w), sq = Math.sin(w), rr = Ru + sq * ra; p.push(rr * Math.cos(a), y - cq * ra, rr * Math.sin(a)); t.push(-Math.sin(a), 0, Math.cos(a)); u.push(Math.cos(a), 0, Math.sin(a)); s.push(l); c.push(cq, sq); if (i < N && j < J) { const e = p.length / 3 - 1; ix.push(e, e + J + 1, e + 1, e + 1, e + J + 1, e + J + 2); } } } };
    const n = Math.floor((y1 - y0) / (ra * 1.93)); zug(R, 0, n, (q, a) => [y0 + ra + q * (y1 - y0 - 2 * ra) + .012 * Math.sin(a * .37) + .01 * Math.sin(a * 1.71), .016 * Math.sin(a * .83) + .014 * Math.sin(a * .29)]);
    zug(R + ra * 1.45, 1, 2.4, q => [y0 + .5 + q * (y1 - y0 - 1), -.02 * Math.sin(q * 9)]); zug(R + ra * 1.5, 4, 1.7, q => [y1 - .35 - q * (y1 - y0 - .9), 0]);
    const g = new T.BufferGeometry(); [['position', p, 3], ['aT', t, 3], ['aU', u, 3], ['aS', s, 1], ['aC', c, 2], ['normal', u, 3]].forEach(([k, d, i]) => g.setAttribute(k, new T.Float32BufferAttribute(d, i))); g.setIndex(ix); return g; };
  const festesGarn = (g, farbe, dicke) => { const s = garnStoff('FEST', { uEigen: { value: farbe }, uDicke: { value: dicke } }); s.m.side = T.DoubleSide; return netz(g, s); };

  // Abstehende Fasern: feine Bänder, immer zur Kamera gedreht. [{p:[3 Punkte], fl, f, nr, w}]
  const flaum = (L, uN) => { const g = new T.InstancedBufferGeometry(), S = 6, v = [], ix = []; for (let i = 0; i <= S; i++) { v.push(i / S, -1, 0, i / S, 1, 0); if (i < S) { const e = i * 2; ix.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix);
    const a = [0, 1, 2].map(() => new Float32Array(L.length * 3)), c = new Float32Array(L.length * 4), lo = new Float32Array(L.length); L.forEach((h, i) => { h.p.forEach((q, k) => a[k].set(q, i * 3)); c.set([h.fl || 0, h.f, h.nr ?? -1e3, h.w || .006], i * 4); lo[i] = h.h || 0; }); g.setAttribute('iH', new T.InstancedBufferAttribute(lo, 1)); a.forEach((q, k) => g.setAttribute('p' + k, new T.InstancedBufferAttribute(q, 3))); g.setAttribute('iC', new T.InstancedBufferAttribute(c, 4)); g.instanceCount = L.length;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, uN, uHell: U.uHell ||= { value: 1 } }, vertexShader: `attribute vec3 p0,p1,p2; attribute vec4 iC; attribute float iH; uniform mat4 uFl[${FL}]; uniform vec3 uFarben[6]; uniform float uN; varying vec3 vFa,vViewPosition; varying float vA;
      void main(){ float u=position.x,q=1.-u; mat4 M=uFl[int(iC.x+.5)]; float da=uN-iC.z,lo=1.-smoothstep(0.,5.,da); vec3 P=p0*q*q+p1*2.*u*q+p2*u*u+vec3(0.,0.,iH*lo*lo),D=(p1-p0)*q+(p2-p1)*u; vec4 mv=viewMatrix*M*vec4(P,1.); vec3 d=normalize(mat3(viewMatrix)*mat3(M)*D); vec3 s=normalize(cross(d,mv.xyz)); float px=-mv.z*.00042; float w=max(iC.w,px); vA=clamp(iC.w/px,.0,1.)*(1.-u*u*.75)*smoothstep(0.,.4,da)*(iC.y>4.5?.55:1.); mv.xyz+=s*position.y*w*.5; vViewPosition=-mv.xyz; vFa=uFarben[int(iC.y+.5)]; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: HAAR });
    const o = new T.Mesh(g, m); o.frustumCulled = false; b.szene.add(o); return o; };

  // Holz: Buche mit Jahren und kurzen dunklen Spiegeln. ring: Maserung läuft im Kreis
  const holz = (ring, farbe = 0xd9a878) => { const m = new T.MeshStandardMaterial({ roughness: .5 }); m.customProgramCacheKey = () => 'holz' + ring; m.onBeforeCompile = s => { Object.assign(s.uniforms, { uH: { value: new T.Color(farbe) }, uGrund: U.uGrund, uNebel: U.uNebel }); s.vertexShader = 'attribute vec4 zusatz; varying vec3 vO; varying float vZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vZ=zusatz.y/255.;');
      s.fragmentShader = `varying vec3 vO; varying float vZ; uniform vec3 uH,uGrund,uNebel;\n${RAUSCH}` + s.fragmentShader.replace('#include <color_fragment>', `${ring ? 'float la=atan(vO.z,vO.x)*9.4; vec2 qu=vec2(length(vO.xz),vO.y*1.0);' : 'float la=vO.y; vec2 qu=vec2(length(vO.xz+vec2(2.6,.7))*1.0,atan(vO.z,vO.x));'}
        float ja=vn(vec2(qu.x*${ring ? '7.+qu.y*5.' : '5.'}+vn(vec2(la*.16,qu.y))*1.6,la*.13)), fe=vn(vec2(qu.x*46.+qu.y*31.,la*1.5)), sp=smoothstep(.74,.9,vn(vec2(qu.x*21.+qu.y*17.+3.,la*3.4)));
        diffuseColor.rgb=uH*(.80+.30*ja)*(.90+.18*fe)*(1.-.30*sp)*mix(.45,1.,vZ*vZ); float gH=(fe-.5)*.1+sp*.12;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+gH;').replace('#include <dithering_fragment>', NEBEL); }; return m; };
  return { U, lein, stiche, lang, wicklung, festesGarn, flaum, holz, FL };
};
