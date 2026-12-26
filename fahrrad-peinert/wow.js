{
gsap.registerPlugin(ScrollTrigger);
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const intro = document.querySelector('.intro');
function decode(el) { // Text entschlüsselt sich Zeichen für Zeichen
  const ziel = el.innerHTML, roh = el.textContent, zeichen = '#%&/<>=+*0123456789ABCDEFXYZ';
  let f = 0; const n = roh.length;
  (function step() { f += .6; let i = 0;
    el.textContent = roh.replace(/\S/g, ch => (i++ < f ? ch : zeichen[Math.random() * zeichen.length | 0]));
    if (f < n) requestAnimationFrame(step); else el.innerHTML = ziel; })();
}
const h1 = document.querySelector('h1');
if (ruhig) intro.remove(); else {
  gsap.globalTimeline.pause();
  const pz = intro.querySelector('.o'), t0 = performance.now();
  (function zaehl() { const p = Math.min(1, (performance.now() - t0) / 1500); pz.textContent = `KETTE SPANNEN … ${String(Math.round(p * 100)).padStart(3, '0')} %`; if (p < 1) requestAnimationFrame(zaehl); })();
  intro.addEventListener('animationend', e => { if (e.animationName === 'auf2') { intro.remove(); gsap.globalTimeline.resume(); decode(h1); } });
}

// Shader: Blaupause mit Messlupe – das Raster wölbt sich unter der Maus, Messringe mit Skala, Scanlinie
glScene(document.querySelector('.hero .shader'), `
void main(){
  vec2 px=gl_FragCoord.xy; vec2 m=u_mouse*u_res; vec2 d=px-m; float r=length(d);
  float R=min(u_res.x,u_res.y)*.22; float lens=smoothstep(R,0.,r);
  vec2 q=px-d*lens*.45;
  vec2 g=abs(fract(q/12.)-.5)*12.; float gitter=1.-smoothstep(.0,1.2,min(g.x,g.y));
  vec2 G=abs(fract(q/60.)-.5)*60.; float gross=1.-smoothstep(.0,1.5,min(G.x,G.y));
  float a=gitter*.07*(1.+lens*2.)+gross*.12*(.4+lens);
  vec3 c=vec3(.07);
  float ring=0.; for(int i=1;i<4;i++){ float rr=R*float(i)*.36; ring+=1.-smoothstep(.0,1.3,abs(r-rr)); }
  float ang=atan(d.y,d.x); float tick=step(.92,fract(ang*36./6.2832))*(1.-smoothstep(.0,1.,abs(r-R*1.08)-6.));
  float ro=(ring*.8+tick)*smoothstep(R*1.4,R*1.1,r);
  float scan=1.-smoothstep(.0,2.,abs(px.y-u_res.y*fract(u_t*.12)));
  vec3 orange=vec3(1.,.3,0.);
  vec3 col=c*a; float al=a;
  col+=orange*ro*.8; al+=ro*.8; col+=orange*scan*.35; al+=scan*.35;
  gl_FragColor=vec4(col,min(al,1.));
}`);

// Fadenkreuz-Cursor mit Koordinaten
if (matchMedia('(hover:hover)').matches) {
  const fx = document.querySelector('.fk-x'), fy = document.querySelector('.fk-y'), lab = document.querySelector('.fk-label');
  addEventListener('pointermove', e => {
    fx.style.transform = `translateY(${e.clientY}px)`; fy.style.transform = `translateX(${e.clientX}px)`;
    lab.style.left = e.clientX + 'px'; lab.style.top = e.clientY + 'px';
    lab.textContent = `X ${String(e.clientX).padStart(4, '0')} · Y ${String(Math.round(e.clientY + scrollY)).padStart(5, '0')}`;
  });
}

}

addEventListener('pointermove', () => document.documentElement.classList.add('maus'), { once: true });
