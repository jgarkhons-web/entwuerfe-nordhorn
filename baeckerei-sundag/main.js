const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const now = new Date();
const thisYear = now.getFullYear();
const day = now.getDay(); // 0 = Sonntag
const dayNames = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
document.querySelector('[data-yr]').textContent = thisYear;

/* branch finder: today's hours for each branch, one branch visible at a time */
const fmt = (h) => (h ? `${h[0].replace(/^0/, '')} – ${h[1]} Uhr` : 'geschlossen');
const panels = [...document.querySelectorAll('.panel')];
panels.forEach((p) => {
  const h = JSON.parse(p.dataset.hours);
  const today = day === 0 ? h.so : day === 6 ? h.sa : h.wk;
  const out = p.querySelector('[data-today]');
  out.textContent = fmt(today);
  out.classList.toggle('is-closed', !today);
  p.querySelector('[data-dayname]').textContent = `, ${dayNames[day]}`;
  p.querySelectorAll('[data-days]').forEach((r) => r.classList.toggle('is-today', r.dataset.days.split(',').includes(String(day))));
});
const picks = [...document.querySelectorAll('.pick')];
const current = document.querySelector('[data-current]');
function choose(btn, animate) {
  picks.forEach((b) => b.setAttribute('aria-pressed', b === btn));
  const panel = document.getElementById(btn.getAttribute('aria-controls'));
  panels.forEach((p) => p.classList.toggle('is-active', p === panel));
  current.textContent = panel.querySelector('.panel__name').firstChild.textContent.trim();
  if (animate && !calm) {
    gsap.fromTo(current, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
    gsap.fromTo(panel.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out' });
  }
  ScrollTrigger.refresh();
}
picks.forEach((b) => b.addEventListener('click', () => choose(b, true)));
choose(picks[0], false);

/* history: the "Heute" entry carries the current year */
const nowItem = document.querySelector('[data-now]');
nowItem.dataset.y = thisYear;
document.querySelector('[data-now-year]').textContent = `Heute, ${thisYear}`;

if (!calm) {
  /* smooth scrolling (Lenis) driving ScrollTrigger */
  const lenis = new Lenis({ anchors: { offset: -70 }, lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* intro: branch buttons drop in like price tags */
  gsap.from('.finder__q', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out' });
  gsap.from('.pick', { y: -14, opacity: 0, duration: 0.5, stagger: 0.03, ease: 'back.out(2)', delay: 0.25 });
  gsap.from('.panel.is-active', { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', delay: 0.5 });

  /* signature: the year counts from 1891 up to today while you scroll */
  const yearEl = document.querySelector('[data-year-count]');
  const items = [...document.querySelectorAll('.time__list li')];
  const counter = { y: 1891 };
  gsap.to(counter, { y: thisYear, ease: 'none',
    scrollTrigger: { trigger: '.time', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    onUpdate: () => {
      const y = Math.round(counter.y);
      yearEl.textContent = y;
      items.forEach((li) => li.classList.toggle('is-on', +li.dataset.y <= y));
    } });
  items[0].classList.add('is-on');

  /* catalogue rows arrive like trays being filled */
  document.querySelectorAll('.cat__grid').forEach((g) =>
    gsap.from(g.children, { y: 50, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 85%' } }));
  gsap.from('.kk', { y: 40, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.card__grid', start: 'top 85%' } });
  gsap.from('.craft__facts div', { y: 24, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.craft__facts', start: 'top 88%' } });
  gsap.fromTo('.cafe > img', { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cafe', start: 'top bottom', end: 'center center', scrub: true } });
}

/* form: required fields filled before the mail app opens */
document.querySelectorAll('.form').forEach((form) => form.addEventListener('submit', (e) => {
  const empty = [...form.querySelectorAll('[required]')].filter((f) => !f.value.trim());
  form.querySelectorAll('[required]').forEach((f) => f.setAttribute('aria-invalid', empty.includes(f)));
  form.querySelector('.form__error').hidden = !empty.length;
  if (empty.length) { e.preventDefault(); empty[0].focus(); }
}));

addEventListener('load', () => ScrollTrigger.refresh());
