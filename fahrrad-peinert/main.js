const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger);
const sp = document.querySelector('.speichen');
for (let i = 0; i < 36; i++) { const a = i * 10 * Math.PI / 180, b = a + (i % 2 ? .5 : -.5); const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  l.setAttribute('x1', 200 + Math.cos(b) * 16); l.setAttribute('y1', 200 + Math.sin(b) * 16); l.setAttribute('x2', 200 + Math.cos(a) * 166); l.setAttribute('y2', 200 + Math.sin(a) * 166); sp.append(l); }
const naht = document.getElementById('naht');
const fit = () => naht.style.height = document.documentElement.scrollHeight + 'px';
fit(); addEventListener('resize', fit);

if (!still) {
  const lenis = new Lenis({ anchors: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  // Signatur 1: das Rad dreht sich mit dem Scrolltempo
  let rot = 0;
  lenis.on('scroll', e => { rot += e.velocity * 1.2; gsap.set('.rad', { rotate: rot }); });
  gsap.from('.rad', { x: '60vw', rotate: 720, duration: 2, ease: 'power3.out' });
  gsap.from('h1, .lead, .stich, .hero .mono', { y: 40, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', delay: .3 });
  // Signatur 2: eine Naht wird beim Scrollen über die ganze Seite genäht
  
  const mask = { v: 0 };
  naht.style.clipPath = 'inset(0 0 100% 0)';
  gsap.to(mask, { v: 100, ease: 'none', scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: true }, onUpdate: () => naht.style.clipPath = `inset(0 0 ${100 - mask.v}% 0)` });
  gsap.to('.laufband span', { xPercent: -100, ease: 'none', scrollTrigger: { trigger: '.werkstatt', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.utils.toArray('.karte, .ablauf div, .kontakt h2').forEach(el => gsap.from(el, { y: 50, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
}
