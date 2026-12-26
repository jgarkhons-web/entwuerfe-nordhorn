const { gsap, ScrollTrigger, SplitText, Lenis } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('[data-year]').textContent = new Date().getFullYear();

/* opening note under the board: only says what the bar itself publishes (Fr + Sa from 19:00) */
const day = new Date().getDay();
document.querySelector('[data-status]').textContent =
  day === 5 || day === 6 ? 'Heute ist Open Bar, ab 19 Uhr seid ihr willkommen.' : 'Nächste Open Bar: Freitag ab 19 Uhr.';

/* smooth scrolling (Lenis) driving ScrollTrigger */
if (!calm) {
  const lenis = new Lenis({ anchors: true, lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const nav = document.querySelector('.nav');
ScrollTrigger.create({ start: 80, onToggle: (s) => nav.classList.toggle('is-solid', s.isActive) });

/* elevator indicator: E, then 1 to 5 as the floors pass */
const num = document.querySelector('.lift__num'), dots = [...document.querySelectorAll('.lift__dots li')], liftName = document.querySelector('.lift__name');
let current = 'E';
function setFloor(n, name) {
  if (String(n) === current) return;
  const up = (n === 'E' ? 0 : n) > (current === 'E' ? 0 : +current);
  current = String(n);
  dots.forEach((d, i) => d.classList.toggle('on', n !== 'E' && i < n));
  liftName.textContent = name;
  const i = num.firstElementChild; i.textContent = n;
  if (!calm) gsap.fromTo(i, { yPercent: up ? 100 : -100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', overwrite: true });
}
if (!calm) {
  /* intro: the five letters ride up, the light stripe switches on */
  const word = new SplitText('.hero__word [aria-hidden]', { type: 'chars', mask: 'chars' });
  gsap.timeline()
    .from(word.chars, { yPercent: 110, duration: 1.3, stagger: 0.07, ease: 'expo.out' }, 0.1)
    .from('.hero .beam', { scaleX: 0, duration: 1.4, ease: 'power3.inOut' }, 0.3)
    .from(['.hero__base > *', '.nav', '.lift'], { y: 20, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.8);

  /* leaving the ground floor: the word lifts away */
  gsap.to('.hero__word', { yPercent: -35, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* signature: the view from the tower drives sideways while the floor is pinned */
  const img = document.querySelector('.pano__img'), frame = document.querySelector('.pano__frame');
  const dist = () => Math.max(0, img.offsetWidth - frame.offsetWidth);
  gsap.timeline({ scrollTrigger: { trigger: '.pano', pin: true, start: 'top top', end: () => '+=' + Math.max(innerHeight * 1.2, dist() * 1.4), scrub: 0.8, invalidateOnRefresh: true } })
    .fromTo(img, { x: 0 }, { x: () => -dist(), ease: 'none', duration: 1 })
    .from('.pano__text > *', { y: 40, opacity: 0, stagger: 0.08, duration: 0.3 }, 0.05);

  /* floors: numbers rise, photos open upward like lift doors, stripes light up */
  document.querySelectorAll('.floor > .beam, .footer > .beam').forEach((b) =>
    gsap.from(b, { scaleX: 0, duration: 1.4, ease: 'power3.inOut', scrollTrigger: { trigger: b, start: 'top 90%' } }));
  document.querySelectorAll('.floor__grid').forEach((g) => {
    gsap.from(g.querySelector('.floor__n'), { yPercent: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 75%' } });
    gsap.from(g.querySelectorAll('.floor__body > *'), { y: 30, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 70%' } });
    const fig = g.querySelector('.floor__img');
    gsap.fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', scrollTrigger: { trigger: g, start: 'top 70%' } });
    gsap.fromTo(fig.querySelector('img'), { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.from('.voucher__list li', { y: 20, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '.voucher', start: 'top 75%' } });
  gsap.fromTo('.visit__tower img', { yPercent: -16 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.visit__tower', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.board div', { x: -24, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.board', start: 'top 80%' } });

  const big = new SplitText('.footer__big', { type: 'chars', mask: 'chars' });
  gsap.from(big.chars, { yPercent: 100, duration: 1.2, stagger: 0.06, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 85%' } });
}

/* floor triggers come after the pinned panorama so their positions include the pin */
document.querySelectorAll('[data-floor]').forEach((f) => {
  const n = +f.dataset.floor;
  ScrollTrigger.create({ trigger: f, start: 'top 55%', end: 'bottom 55%',
    onToggle: (s) => { if (s.isActive) setFloor(n, f.dataset.name); else if (n === 1 && s.direction < 0) setFloor('E', 'Eingang'); } });
});


/* form: required fields filled before the mail app opens */
document.querySelectorAll('.form').forEach((form) => form.addEventListener('submit', (e) => {
  const empty = [...form.querySelectorAll('[required]')].filter((f) => !f.value.trim());
  form.querySelectorAll('[required]').forEach((f) => f.setAttribute('aria-invalid', empty.includes(f)));
  form.querySelector('.form__error').hidden = !empty.length;
  if (empty.length) { e.preventDefault(); empty[0].focus(); }
}));

addEventListener('load', () => ScrollTrigger.refresh());
