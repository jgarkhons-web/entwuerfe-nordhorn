const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('[data-year]').textContent = new Date().getFullYear();

/* opening hours: mark today and say whether the shop is open right now (device time, holidays not known) */
const HOURS = { 0: [8.5, 12], 1: [6, 17], 2: [6, 17], 3: [6, 17], 4: [6, 17], 5: [6, 17], 6: [6, 14] };
const fmt = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
(() => {
  const now = new Date(), day = now.getDay(), t = now.getHours() + now.getMinutes() / 60;
  document.querySelectorAll('[data-day]').forEach((row) => row.classList.toggle('is-today', row.dataset.day.split(' ').includes(String(day))));
  const [open, close] = HOURS[day], status = document.querySelector('[data-status]');
  const isOpen = t >= open && t < close;
  status.classList.toggle('is-open', isOpen);
  status.textContent = isOpen ? `Jetzt geöffnet, heute bis ${fmt(close)} Uhr`
    : t < open ? `Jetzt geschlossen, heute ab ${fmt(open)} Uhr` : `Jetzt geschlossen, morgen ab ${fmt(HOURS[(day + 1) % 7][0])} Uhr`;
})();

/* split-flap: letters rattle through random signs, then settle from left to right */
const SIGNS = 'ABCDEFGHIJKLMNOPRSTUVZÄÖÜ0123456789';
function flap(el, duration = 0.9) {
  const final = el.dataset.final || (el.dataset.final = el.textContent);
  el.setAttribute('aria-label', final);
  const state = { p: 0 };
  return gsap.to(state, { p: 1, duration, ease: 'none',
    onUpdate: () => {
      const settled = Math.floor(state.p * final.length);
      el.textContent = [...final].map((c, i) => (i < settled || c === ' ' || !/\w|[ÄÖÜäöüß]/.test(c)) ? c : SIGNS[(Math.random() * SIGNS.length) | 0]).join('');
    },
    onComplete: () => (el.textContent = final) });
}

if (!calm) {
  /* smooth scrolling (Lenis) driving ScrollTrigger */
  const lenis = new Lenis({ anchors: { offset: -70 }, lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ticker runs by itself, faster while you scroll */
  const loop = gsap.to('.ticker__row', { xPercent: -50, repeat: -1, duration: 40, ease: 'none' });
  ScrollTrigger.create({ start: 0, end: 'max',
    onUpdate: (s) => gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 250, 8), duration: 0.2, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1 }) }) });

  /* intro: the board rows flip down one after another, names rattle into place, the pide slides onto the counter */
  const rows = gsap.utils.toArray('.board .row');
  const intro = gsap.timeline({ delay: 0.1 });
  intro.add(flap(document.querySelector('.board__title'), 0.8), 0)
    .from(rows, { rotateX: -95, opacity: 0, duration: 0.7, stagger: 0.09, ease: 'back.out(1.6)' }, 0.15);
  rows.forEach((r, i) => intro.add(flap(r.querySelector('.row__name'), 0.6), 0.2 + i * 0.09));
  intro.fromTo('.board__foot .stamp', { scale: 1.6, rotate: -14, opacity: 0 }, { scale: 1, rotate: -3, opacity: 1, duration: 0.45, ease: 'power4.in', clearProps: 'transform' }, 0.9)
    .from('.pide', { xPercent: -120, rotate: -25, duration: 1.2, ease: 'expo.out' }, 0.6)
    .from('.pide__bits circle, .pide__seeds ellipse', { scale: 0, transformOrigin: 'center', duration: 0.3, stagger: 0.02, ease: 'back.out(3)' }, 1.2);

  /* scrolling away, the rows fold shut like flaps */
  gsap.to(rows, { rotateX: 80, opacity: 0.25, ease: 'none', stagger: 0.05,
    scrollTrigger: { trigger: '.board__list', start: 'top 15%', end: 'bottom top', scrub: true } });
  gsap.to('.pide', { rotate: 6, xPercent: 12, ease: 'none', scrollTrigger: { trigger: '.counter', start: 'top 80%', end: 'bottom top', scrub: true } });

  /* party: the three lines slide in one by one */
  gsap.from('.party__title span', { xPercent: -30, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.party__title', start: 'top 80%' } });
  gsap.from('.occasions li', { y: 30, rotate: () => gsap.utils.random(-8, 8), opacity: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(2)', scrollTrigger: { trigger: '.occasions', start: 'top 88%' } });
  gsap.from('.form', { y: 60, rotate: 2, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.form', start: 'top 85%' } });

  /* times: the departure board flips row by row */
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.times__board', start: 'top 75%' } });
  tl.add(flap(document.querySelector('.times__title'), 0.7), 0)
    .from('.hours > div', { rotateX: -95, opacity: 0, duration: 0.6, stagger: 0.15, ease: 'back.out(1.6)' }, 0.1);
  document.querySelectorAll('.hours [data-flap]').forEach((el, i) => tl.add(flap(el, 0.7), 0.15 + Math.floor(i / 2) * 0.15));

  /* stamps thump down when they come into view */
  gsap.utils.toArray('.times .stamp, .form .stamp').forEach((s) =>
    gsap.fromTo(s, { scale: 1.5, rotate: -8, opacity: 0 }, { scale: 1, rotate: -2, opacity: 1, duration: 0.4, ease: 'power4.in', clearProps: 'transform', scrollTrigger: { trigger: s, start: 'top 92%' } }));

  /* footer name rises */
  gsap.from('.footer__big', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 85%' } });
}

/* form: required fields filled before the mail app opens */
document.querySelectorAll('.form').forEach((form) => form.addEventListener('submit', (e) => {
  const empty = [...form.querySelectorAll('[required]')].filter((f) => !f.value.trim());
  form.querySelectorAll('[required]').forEach((f) => f.setAttribute('aria-invalid', empty.includes(f)));
  form.querySelector('.form__error').hidden = !empty.length;
  if (empty.length) { e.preventDefault(); empty[0].focus(); }
}));

addEventListener('load', () => ScrollTrigger.refresh());
