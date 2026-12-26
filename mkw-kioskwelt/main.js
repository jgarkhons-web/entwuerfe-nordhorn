const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('[data-year]').textContent = new Date().getFullYear();

/* live status from the opening hours (Mo–Sa 7–20, So 10–15); shortcut: ignores public holidays, the receipt says so */
const HOURS = { 0: [10, 15], 1: [7, 20], 2: [7, 20], 3: [7, 20], 4: [7, 20], 5: [7, 20], 6: [7, 20] };
function openState(now) {
  const [o, c] = HOURS[now.getDay()], h = now.getHours() + now.getMinutes() / 60;
  if (h >= o && h < c) return { open: true, text: `STATUS: GEÖFFNET BIS ${c}:00` };
  const next = h < o ? `HEUTE AB ${o}:00` : `MORGEN AB ${HOURS[(now.getDay() + 1) % 7][0]}:00`;
  return { open: false, text: `STATUS: GESCHLOSSEN · ${next}` };
}
console.assert(openState(new Date(2026, 11, 7, 8)).open && !openState(new Date(2026, 11, 6, 16)).open, 'opening hours check');
function renderStatus() {
  const s = openState(new Date());
  document.querySelectorAll('[data-status]').forEach((el) => {
    el.classList.toggle('is-open', s.open); el.classList.toggle('is-closed', !s.open); el.textContent = s.text;
  });
  document.querySelectorAll('.week [data-day]').forEach((d) => d.classList.toggle('is-today', +d.dataset.day === new Date().getDay()));
}
renderStatus(); setInterval(renderStatus, 60000);

if (!calm) {
  const lenis = new Lenis({ anchors: { offset: -70 }, lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* signature: the window tiles drop in like stickers slapped onto the glass */
  gsap.from('.window .tile', {
    y: -140, rotation: () => gsap.utils.random(-14, 14), scale: 1.08, opacity: 0,
    duration: 0.9, ease: 'back.out(1.6)', stagger: { each: 0.08, from: 'random' }, clearProps: 'transform,opacity'
  });

  /* tape runs by itself */
  gsap.to('.tape__row', { xPercent: -50, repeat: -1, duration: 22, ease: 'none' });

  /* shelf labels and other stickers get slapped on as you scroll */
  gsap.from('.labels li', { y: -60, rotation: () => gsap.utils.random(-8, 8), opacity: 0, duration: 0.7, ease: 'back.out(1.8)', stagger: 0.06, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.labels', start: 'top 80%' } });
  gsap.from('.youth__badge', { scale: 2, rotation: 20, opacity: 0, duration: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: '.youth', start: 'top 80%' } });
  gsap.from('.receipt', { yPercent: -40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.hours', start: 'top 75%' } });
  gsap.from('.photo', { rotation: 10, y: 60, opacity: 0, duration: 0.9, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.visit', start: 'top 80%' } });
  document.querySelectorAll('.heading').forEach((h) => gsap.from(h, { x: -30, opacity: 0, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }));
}

/* form: required fields filled before the mail app opens */
document.querySelectorAll('.form').forEach((form) => form.addEventListener('submit', (e) => {
  const empty = [...form.querySelectorAll('[required]')].filter((f) => !f.value.trim());
  form.querySelectorAll('[required]').forEach((f) => f.setAttribute('aria-invalid', empty.includes(f)));
  form.querySelector('.form__error').hidden = !empty.length;
  if (empty.length) { e.preventDefault(); empty[0].focus(); }
}));

addEventListener('load', () => ScrollTrigger.refresh());
