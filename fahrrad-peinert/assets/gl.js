// Mini-WebGL: ein Vollbild-Fragment-Shader auf einem <canvas>. Keine Bibliothek, keine Lizenzfragen.
// Uniforms: u_t (Sekunden), u_res (Pixel), u_mouse (0..1, weich nachgezogen), u_scroll (0..1 Seite), u_vel (Scrolltempo, |0..1|)
// Hilfsfunktionen im Shader: hash(), noise(), fbm()
window.glScene = function (canvas, frag, opts = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) { canvas.style.display = 'none'; return null; }
  const head = `precision highp float;uniform float u_t,u_scroll,u_vel;uniform vec2 u_res,u_mouse;${opts.head || ''}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); } return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, head + frag));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), extra = opts.uniforms || {};
  const st = { mouse: [.5, .5], ziel: [.5, .5], vel: 0 };
  const dpr = Math.min(devicePixelRatio || 1, opts.dpr || 1.5);
  function size() { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height); }
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); st.ziel = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; });
  let sichtbar = true; new IntersectionObserver(([e]) => sichtbar = e.isIntersecting).observe(canvas);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now();
  function draw(t) {
    st.mouse[0] += (st.ziel[0] - st.mouse[0]) * .06; st.mouse[1] += (st.ziel[1] - st.mouse[1]) * .06;
    const h = document.documentElement, sc = h.scrollTop / Math.max(1, h.scrollHeight - innerHeight);
    gl.uniform1f(U('u_t'), t); gl.uniform2f(U('u_res'), canvas.width, canvas.height); gl.uniform2f(U('u_mouse'), st.mouse[0], st.mouse[1]);
    gl.uniform1f(U('u_scroll'), sc); gl.uniform1f(U('u_vel'), st.vel);
    for (const k in extra) gl.uniform1f(U(k), extra[k]());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (still) { let n = 0; (function bild() { draw(opts.stillTime || 3); if (++n < 3) requestAnimationFrame(bild); })(); addEventListener('resize', () => draw(opts.stillTime || 3)); return st; } // ein einzelnes Bild geht verloren, deshalb drei
  (function loop() { if (sichtbar) draw((performance.now() - t0) / 1000); st.vel *= .94; requestAnimationFrame(loop); })();
  return st;
};
