const { gsap, ScrollTrigger, SplitText, Lenis } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
document.querySelector('[data-year]').textContent = new Date().getFullYear();

/* smooth scrolling (Lenis) driving ScrollTrigger */
if (!calm) {
  const lenis = new Lenis({ anchors: true, lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* nav turns solid after the first screen */
const nav = document.querySelector('.nav');
ScrollTrigger.create({ start: 80, onToggle: (s) => nav.classList.toggle('is-solid', s.isActive) });

if (calm) {
  document.querySelector('.manifest__text').classList.add('is-calm');
} else {
  /* intro: the title rises line by line, the photo settles */
  const lines = [...document.querySelectorAll('.hero__title .line')];
  lines.forEach((l) => (l.innerHTML = `<span style="display:inline-block">${l.innerHTML}</span>`));
  gsap.timeline()
    .from('.hero__img img', { scale: 1.25, duration: 2.4, ease: 'expo.out' })
    .from(lines.map((l) => l.firstChild), { yPercent: 115, rotate: 3, duration: 1.4, stagger: 0.1, ease: 'expo.out' }, 0.2)
    .from(['.hero__eyebrow', '.hero__foot', '.nav'], { y: 24, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }, 0.7);

  /* hero: scrolling drives toward the car while the words lift away */
  gsap.to('.hero__img img', { scale: 1.35, xPercent: -6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } });
  gsap.to('.hero__content', { yPercent: -20, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '50% top', scrub: true } });

  /* manifest: words light up one by one */
  const words = new SplitText('.manifest__text', { type: 'words', wordsClass: 'w' });
  gsap.to(words.words, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.manifest', start: 'top 70%', end: 'bottom 60%', scrub: true } });

  /* headings rise out of a mask */
  document.querySelectorAll('main h2').forEach((h) => {
    SplitText.create(h, { type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.2, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } }) });
  });

  /* stock: the cars drive sideways on a desktop */
  gsap.matchMedia().add('(min-width: 901px)', () => {
    const track = document.querySelector('.stock__track');
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.stock', pin: '.stock__pin', start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true } });
    gsap.to('.stock__bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.stock', start: 'top top', end: () => '+=' + dist(), scrub: true } });
  });

  /* brand marquee: runs by itself, faster while you scroll */
  const loop = gsap.to('.marquee__row', { xPercent: -50, repeat: -1, duration: 28, ease: 'none' });
  ScrollTrigger.create({ trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate: (s) => gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 300, 6), duration: 0.2, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1 }) }) });

  /* services and workshop */
  gsap.from('.svc', { y: 60, opacity: 0, duration: 1.1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.services__grid', start: 'top 80%' } });
  gsap.fromTo('.shop__img img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.shop__img', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.tags li', { y: 20, opacity: 0, duration: 0.6, stagger: 0.04, ease: 'power3.out', scrollTrigger: { trigger: '.tags', start: 'top 85%' } });

  /* visit: the photograph opens like a curtain */
  gsap.fromTo('.visit__img', { clipPath: 'inset(20% 16% 20% 16% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', ease: 'none',
    scrollTrigger: { trigger: '.visit__img', start: 'top 90%', end: 'center 55%', scrub: true } });
  gsap.fromTo('.visit__img img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.visit__img', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* footer name */
  const big = new SplitText('.footer__big', { type: 'chars', mask: 'chars' });
  gsap.from(big.chars, { yPercent: 100, duration: 1.4, stagger: 0.05, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 85%' } });
}

/* magnetic buttons */
if (finePointer && !calm) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, .4)' }), y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, .4)' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.3); y((e.clientY - r.top - r.height / 2) * 0.3); });
    el.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

/* forms: required fields filled before the mail app opens */
document.querySelectorAll('.form').forEach((form) => form.addEventListener('submit', (e) => {
  const empty = [...form.querySelectorAll('[required]')].filter((f) => !f.value.trim());
  form.querySelectorAll('[required]').forEach((f) => f.setAttribute('aria-invalid', empty.includes(f)));
  form.querySelector('.form__error').hidden = !empty.length;
  if (empty.length) { e.preventDefault(); empty[0].focus(); }
}));

addEventListener('load', () => ScrollTrigger.refresh());
