// Tiefenunschärfe für die Nahaufnahme: Szene in ein Zwischenbild, dann Unschärfekreise je nach Abstand zur Schärfeebene.
window.Linse = (b, { proben = 48 } = {}) => {
  const T = window.THREE, { r, szene, kamera } = b, gr = new T.Vector2(); let z = null;
  const m = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { uB: { value: null }, uT: { value: null }, uPix: { value: new T.Vector2() }, uNF: { value: new T.Vector2() }, uFokus: { value: 1 }, uMax: { value: 10 } },
    vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D uB; uniform highp sampler2D uT; uniform vec2 uPix,uNF; uniform float uFokus,uMax; varying vec2 v;
      float weit(vec2 p){ float d=textureLod(uT,p,0.).r; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
      float kreis(float w){ return min(uMax,abs(1.-uFokus/w)*uMax*3.2); }
      void main(){ float w=weit(v), k=kreis(w), st=uMax*uMax/${(proben * 2).toFixed(1)}, ra=st*.6+.6, n=1., a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832; vec4 c=textureLod(uB,v,0.);
        for(int i=0;i<${proben};i++){ if(ra>uMax)break; vec2 p=v+vec2(cos(a),sin(a))*uPix*ra; float q=weit(p), s=kreis(q); if(q>w)s=min(s,k*2.); vec4 e=min(textureLod(uB,p,0.),vec4(6.)); c+=mix(c/n,e,smoothstep(ra-.7,ra+.7,s)); n+=1.; a+=2.39996; ra+=st/ra; }
        c/=n; gl_FragColor=vec4(c.rgb/max(c.a,.001),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*c.a,c.a); }`
  }), s2 = new T.Scene(), k2 = new T.Camera(); s2.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); s2.children[0].frustumCulled = false;
  return (fokus, staerke) => {
    r.getDrawingBufferSize(gr);
    if (!z || z.width !== gr.x || z.height !== gr.y) { z?.dispose(); z = new T.WebGLRenderTarget(gr.x, gr.y, { type: T.HalfFloatType, samples: 4 }); z.depthTexture = new T.DepthTexture(gr.x, gr.y, T.UnsignedIntType); m.uniforms.uB.value = z.texture; m.uniforms.uT.value = z.depthTexture; m.uniforms.uPix.value.set(1 / gr.x, 1 / gr.y); }
    m.uniforms.uNF.value.set(kamera.near, kamera.far); m.uniforms.uFokus.value = fokus; m.uniforms.uMax.value = Math.max(.01, staerke * gr.y * .016);
    r.setRenderTarget(z); r.setClearColor(0, 0); r.clear(); r.render(szene, kamera); r.setRenderTarget(null); r.render(s2, k2);
  };
};
