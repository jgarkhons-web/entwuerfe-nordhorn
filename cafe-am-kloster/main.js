const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('[data-year]').textContent = new Date().getFullYear();

/* open right now? Wed–Sun 9:30–17:00, Mon/Tue closed (from the café's own page). Uses German time. */
function openState(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).map((x) => [x.type, x.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  const min = +p.hour * 60 + +p.minute;
  if (day === 1 || day === 2) return { day, open: false, text: 'Heute ist Ruhetag. Ab Mittwoch um 9:30 Uhr sind wir wieder für Sie da.' };
  if (min < 570) return { day, open: false, text: 'Heute öffnen wir um 9:30 Uhr.' };
  if (min < 1020) return { day, open: true, text: min < 840 ? 'Heute bis 17 Uhr geöffnet, Kuchen außer Haus noch bis 14 Uhr.' : 'Heute bis 17 Uhr geöffnet.' };
  return { day, open: false, text: day === 0 ? 'Für heute geschlossen. Ab Mittwoch um 9:30 Uhr wieder geöffnet.' : 'Für heute geschlossen. Morgen ab 9:30 Uhr wieder geöffnet.' };
}
// self-check: Monday is a rest day, Wednesday 10:00 (CET) is open, Sunday 18:00 is closed
console.assert(!openState(new Date('2026-12-07T10:00:00+01:00')).open);
console.assert(openState(new Date('2026-12-09T10:00:00+01:00')).open);
console.assert(!openState(new Date('2026-12-13T18:00:00+01:00')).open);
const st = openState();
document.querySelector('[data-today]').textContent = st.text;
document.querySelector(`.hours [data-day="${st.day}"]`)?.classList.add('is-today');

/* slow, soft scrolling */
if (!calm) {
  const lenis = new Lenis({ anchors: { offset: -70 }, lerp: 0.06 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const nav = document.querySelector('.nav');
ScrollTrigger.create({ start: 60, onToggle: (s) => nav.classList.toggle('is-solid', s.isActive) });

if (!calm) {
  /* ornaments draw themselves: paths have pathLength=1, so one dash value fits all (it inherits into <use>) */
  gsap.set('.draw', { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.to('.hero__sprig', { strokeDashoffset: 0, duration: 3.2, ease: 'sine.inOut', delay: 0.2 });
  gsap.utils.toArray('.rule').forEach((r) => gsap.to(r, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: r, start: 'top 92%', end: 'top 55%', scrub: 2 } }));

  /* the name settles in very slowly */
  gsap.from('.hero__title', { opacity: 0, letterSpacing: '0.09em', duration: 2.8, ease: 'sine.out', delay: 0.3 });
  gsap.from(['.hero__sub', '.hero__links'], { opacity: 0, y: 12, duration: 2, stagger: 0.3, ease: 'sine.out', delay: 1.1 });

  /* photos come into focus as they reach the middle of the screen */
  document.querySelectorAll('.soften').forEach((f) => {
    const img = f.querySelector('img');
    const first = f.classList.contains('hero__band');
    gsap.fromTo(img, { '--blur': '16px', '--zoom': 1.08 }, { '--blur': '0px', '--zoom': 1, ease: 'none',
      scrollTrigger: first ? undefined : { trigger: f, start: 'top 95%', end: 'center 55%', scrub: 1.5 },
      duration: first ? 3.2 : undefined, delay: first ? 0.6 : 0 });
  });

  /* the text of each section fades up gently */
  gsap.utils.toArray('.intro, .offer h2, .item, .notice, .occasions > *:not(.frame), .visit > *:not(.rule)').forEach((el) => {
    gsap.from(el, { opacity: 0, y: 18, duration: 1.8, ease: 'sine.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
}

/* form: required fields filled before the mail app opens */
document.querySelectorAll('.form').forEach((form) => form.addEventListener('submit', (e) => {
  const empty = [...form.querySelectorAll('[required]')].filter((f) => !f.value.trim());
  form.querySelectorAll('[required]').forEach((f) => f.setAttribute('aria-invalid', empty.includes(f)));
  form.querySelector('.form__error').hidden = !empty.length;
  if (empty.length) { e.preventDefault(); empty[0].focus(); }
}));

addEventListener('load', () => ScrollTrigger.refresh());
