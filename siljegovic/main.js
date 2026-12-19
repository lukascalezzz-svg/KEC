gsap.registerPlugin(ScrollTrigger);

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = matchMedia('(hover: none)').matches;

/* ---------- split text into chars (keeps words together) ---------- */
$$('.split').forEach(el => {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map(w =>
    `<span style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`
  ).join(' ');
});

/* ---------- smooth scroll ---------- */
let lenis;
if (!reduce) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (id.length < 2) return;
  const t = $(id); if (!t) return;
  e.preventDefault();
  closeMenu();
  lenis ? lenis.scrollTo(t, { offset: id === '#top' ? 0 : -20 }) : t.scrollIntoView({ behavior: 'smooth' });
}));

/* ---------- preloader → hero intro ---------- */
document.body.classList.add('loading');
const toothPath = $('.loader__tooth path');
const len = toothPath.getTotalLength();
gsap.set(toothPath, { strokeDasharray: len, strokeDashoffset: len });

const heroChars = $$('.hero__title .ch');
gsap.set(heroChars, { yPercent: 115, rotate: 6 });
gsap.set('.tooth3d', { scale: .4, opacity: 0, rotation: -25 });
gsap.set(['.chip', '.hero__top > *', '.hero__lead', '.hero__cta', '.scrollhint', '.nav'], { opacity: 0, y: 24 });
gsap.set('.hero__bgword', { yPercent: 40, opacity: 0 });

const counter = { v: 0 };
const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
intro
  .to(toothPath, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0)
  .to(counter, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => $('.loader__count span').textContent = Math.round(counter.v) }, 0)
  .to('.loader__tooth', { fill: '#fff', duration: .4 }, 1.4)
  .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, 1.85)
  .add(() => { document.body.classList.remove('loading'); lenis && lenis.start(); $('.loader').style.display = 'none'; }, 2.9)
  .to('.hero__bgword', { yPercent: 0, opacity: 1, duration: 1.8 }, 2.2)
  .to(heroChars, { yPercent: 0, rotate: 0, duration: 1.3, stagger: .028 }, 2.3)
  .to('.tooth3d', { scale: 1, opacity: 1, rotation: 0, duration: 1.8, ease: 'elastic.out(1,.7)' }, 2.45)
  .to(['.nav', '.hero__top > *', '.hero__lead', '.hero__cta', '.scrollhint'], { opacity: 1, y: 0, duration: 1, stagger: .06 }, 2.7)
  .to('.chip', { opacity: 1, y: 0, duration: 1, stagger: .15, ease: 'back.out(2)' }, 3.0);
$('.loader').style.clipPath = 'inset(0 0 0% 0)';
if (reduce) intro.progress(1);

/* ---------- tooth: float, orbit, mouse tilt, scroll exit ---------- */
gsap.set('.orbit', { xPercent: -50, yPercent: -50, rotationX: 72 });
gsap.to('.orbit--a', { rotationZ: 360, duration: 26, repeat: -1, ease: 'none' });
gsap.to('.orbit--b', { rotationZ: -360, duration: 40, repeat: -1, ease: 'none' });
gsap.to('.tooth3d__svg', { y: -18, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
gsap.to('.chip--a', { y: -10, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 3.6 });
gsap.to('.chip--b', { y: 10, duration: 3.1, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 3.6 });

if (!isTouch) {
  const rx = gsap.quickTo('.tooth3d__svg', 'rotationX', { duration: .9, ease: 'power3' });
  const ry = gsap.quickTo('.tooth3d__svg', 'rotationY', { duration: .9, ease: 'power3' });
  const tx = gsap.quickTo('.hero__bgword', 'x', { duration: 1.4, ease: 'power3' });
  addEventListener('mousemove', e => {
    const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
    ry(nx * 40); rx(-ny * 30); tx(-nx * 60);
  });
}

gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } })
  .to('.tooth3d', { yPercent: -60, scale: .7, rotation: 25, ease: 'none' }, 0)
  .to('.hero__title .l1', { xPercent: -12, ease: 'none' }, 0)
  .to('.hero__title .l3', { xPercent: 12, ease: 'none' }, 0)
  .to('.hero__bgword', { yPercent: -30, opacity: .3, ease: 'none' }, 0);

/* ---------- nav hide/show ---------- */
let lastY = 0;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: self => {
    const y = self.scroll();
    $('.nav').classList.toggle('is-hidden', y > lastY && y > 200 && !document.body.classList.contains('menu-open'));
    lastY = y;
  }
});

/* ---------- mobile menu ---------- */
const menuTl = gsap.timeline({ paused: true })
  .to('.menu', { clipPath: 'circle(150% at calc(100% - 46px) 46px)', duration: .9, ease: 'expo.inOut' })
  .from('.menu a', { y: 60, opacity: 0, stagger: .05, duration: .6, ease: 'expo.out' }, .4);
function closeMenu() { if (document.body.classList.contains('menu-open')) { document.body.classList.remove('menu-open'); menuTl.reverse(); } }
$('.nav__burger').addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  open ? menuTl.play() : menuTl.reverse();
});

/* ---------- generic reveals ---------- */
$$('.reveal').forEach(el => gsap.from(el, {
  y: 60, opacity: 0, duration: 1.2, ease: 'expo.out',
  scrollTrigger: { trigger: el, start: 'top 88%' }
}));
$$('.reveal-scale').forEach(el => gsap.from(el, {
  scale: .86, opacity: 0, borderRadius: 80, duration: 1.4, ease: 'expo.out',
  scrollTrigger: { trigger: el, start: 'top 85%' }
}));

/* ---------- facts counters ---------- */
$$('.fact').forEach((f, i) => {
  const num = $('[data-count]', f);
  const end = +num.dataset.count;
  const from = end > 100 ? end - 40 : 0;
  gsap.from(f, { y: 40, opacity: 0, duration: 1, delay: i * .08, ease: 'expo.out', scrollTrigger: { trigger: '.facts', start: 'top 85%' } });
  const o = { v: from };
  gsap.to(o, {
    v: end, duration: 1.8, ease: 'power3.out', delay: i * .08,
    scrollTrigger: { trigger: '.facts', start: 'top 85%' },
    onUpdate: () => num.textContent = Math.round(o.v)
  });
});

/* ---------- marquee (reacts to scroll velocity) ---------- */
const mq = gsap.to('.marquee__track', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
ScrollTrigger.create({
  trigger: '.marquee', start: 'top bottom', end: 'bottom top',
  onUpdate: self => {
    const v = self.getVelocity() / 300;
    gsap.to(mq, { timeScale: gsap.utils.clamp(-4, 4, 1 + v), duration: .3, overwrite: true });
    gsap.to(mq, { timeScale: 1, duration: 1, delay: .3 });
  }
});

/* ---------- services: horizontal pinned scroll ---------- */
const mm = gsap.matchMedia();
mm.add('(min-width: 641px)', () => {
  const track = $('.services__track');
  const dist = () => track.scrollWidth - innerWidth;
  const tween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.services__pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true }
  });
  $$('.svc', track).forEach(card => {
    gsap.from(card, {
      rotate: 6, y: 80, opacity: .3, ease: 'power2.out',
      scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 55%', scrub: true }
    });
    gsap.from($('.svc__icon', card), {
      rotate: -90, scale: .5, ease: 'back.out(2)',
      scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 90%', end: 'left 50%', scrub: true }
    });
  });
});
mm.add('(max-width: 640px)', () => {
  $$('.svc').forEach(card => gsap.from(card, { y: 80, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%' } }));
});

/* ---------- before / after slider ---------- */
const ba = $('.ba');
const setPos = p => ba.style.setProperty('--pos', gsap.utils.clamp(0, 100, p) + '%');
const posObj = { p: 50 };
let dragging = false;
const fromEvent = e => setPos((e.clientX - ba.getBoundingClientRect().left) / ba.offsetWidth * 100);
ba.addEventListener('pointerdown', e => { dragging = true; gsap.killTweensOf(posObj); ba.setPointerCapture(e.pointerId); fromEvent(e); });
ba.addEventListener('pointermove', e => dragging && fromEvent(e));
ba.addEventListener('pointerup', () => dragging = false);
ba.addEventListener('pointercancel', () => dragging = false);
const demo = () => gsap.timeline()
  .fromTo(posObj, { p: 50 }, { p: 85, duration: 1, ease: 'power2.inOut', onUpdate: () => setPos(posObj.p) })
  .to(posObj, { p: 15, duration: 1.4, ease: 'power2.inOut', onUpdate: () => setPos(posObj.p) })
  .to(posObj, { p: 50, duration: 1, ease: 'power2.inOut', onUpdate: () => setPos(posObj.p) });
ScrollTrigger.create({ trigger: ba, start: 'top 70%', once: true, onEnter: demo });

$$('.ba-tabs button').forEach(btn => btn.addEventListener('click', () => {
  $$('.ba-tabs button').forEach(b => b.classList.toggle('active', b === btn));
  const c = btn.dataset.case;
  gsap.timeline()
    .to('.ba img', { opacity: 0, scale: 1.06, duration: .35, ease: 'power2.in' })
    .add(() => { $('.ba__after').src = `img/${c}-posle.jpg`; $('.ba__before img').src = `img/${c}-pre.jpg`; })
    .to('.ba img', { opacity: 1, scale: 1, duration: .6, ease: 'expo.out' })
    .add(demo);
}));

/* ---------- veneer process: stacked pinned cards ---------- */
const steps = $$('.step');
gsap.set(steps.slice(1), { yPercent: 115, rotate: 4 });
const ptl = gsap.timeline({
  scrollTrigger: { trigger: '.process', start: 'top top', end: '+=' + innerHeight * 2.2, pin: true, scrub: 1 }
});
steps.slice(1).forEach((s, i) => {
  ptl.to(steps[i], { scale: .9, opacity: .35, filter: 'blur(2px)', duration: 1 }, i)
     .to(s, { yPercent: 0, rotate: 0, duration: 1, ease: 'power2.out' }, i);
});
ptl.to('.process__progress span', { scaleX: 1, ease: 'none', duration: steps.length - 1 }, 0);
gsap.from('.process__left > *', { y: 50, opacity: 0, stagger: .1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.process', start: 'top 70%' } });

/* ---------- doctor ---------- */
gsap.to('.doctor__ph', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.doctor', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.from('.doctor__card', { clipPath: 'inset(12% 6% 12% 6% round 60px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.doctor', start: 'top 80%' } });
gsap.from('.doctor__list li', { x: -30, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.doctor__list', start: 'top 90%' } });
gsap.from('.mono--xl', { rotate: -180, scale: .3, duration: 1.6, ease: 'elastic.out(1,.6)', scrollTrigger: { trigger: '.doctor', start: 'top 70%' } });

/* ---------- CTA ---------- */
gsap.from('.cta__title .ch', { yPercent: 110, stagger: .025, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.cta', start: 'top 70%' } });
gsap.from('.cta__phone', { scale: .7, opacity: 0, duration: 1.2, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.cta__phone', start: 'top 90%' } });
gsap.from('.cta__grid > div', { y: 40, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.cta__grid', start: 'top 92%' } });
gsap.from('.cta__map', { clipPath: 'inset(0 50% 0 50% round 20px)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '.cta__map', start: 'top 90%' } });

/* ---------- footer word ---------- */
const fb = $('.foot__big');
fb.innerHTML = [...fb.textContent].map(c => `<span style="display:inline-block">${c}</span>`).join('');
gsap.from('.foot__big span', { yPercent: 100, opacity: 0, stagger: .04, ease: 'expo.out', duration: 1.2, scrollTrigger: { trigger: '.foot', start: 'top 85%' } });

/* ---------- cursor + magnetic ---------- */
if (!isTouch) {
  const cur = $('.cursor');
  const cx = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' });
  const cy = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
  addEventListener('mousemove', e => { cx(e.clientX); cy(e.clientY); cur.style.opacity = 1; });
  $$('a, button, .ba').forEach(el => {
    el.addEventListener('mouseenter', () => cur.classList.add('is-big'));
    el.addEventListener('mouseleave', () => cur.classList.remove('is-big'));
  });
  $$('.magnetic').forEach(el => {
    const mx = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1,.4)' });
    const my = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      mx((e.clientX - r.left - r.width / 2) * .3);
      my((e.clientY - r.top - r.height / 2) * .4);
    });
    el.addEventListener('mouseleave', () => { mx(0); my(0); });
  });
}

addEventListener('load', () => ScrollTrigger.refresh());
