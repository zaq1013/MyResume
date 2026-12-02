/** Scroll-driven motion. Loaded lazily, and never under prefers-reduced-motion. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

function onceInView(els: Iterable<Element>, run: (el: HTMLElement) => void) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        run(e.target as HTMLElement);
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  for (const el of els) io.observe(el);
}

function countUp(el: HTMLElement) {
  const to = Number(el.dataset.count);
  const { prefix = '', suffix = '' } = el.dataset;
  const final = el.textContent;
  const fmt = new Intl.NumberFormat(document.documentElement.lang);
  const state = { n: 0 };
  // Assistive tech should read the value, not the animation.
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', final?.trim() ?? '');
  gsap.to(state, {
    n: to,
    duration: 1.4,
    ease: 'power3.out',
    onUpdate: () => (el.textContent = prefix + fmt.format(Math.round(state.n)) + suffix),
    onComplete: () => {
      el.textContent = final;
      el.removeAttribute('role');
      el.removeAttribute('aria-label');
    },
  });
}

/** Shuffles the title's own characters, so no glyph outside the font subset appears. */
function scramble(el: HTMLElement) {
  const final = el.textContent ?? '';
  const chars = [...final];
  const pool = chars.filter((c) => c.trim());
  el.setAttribute('aria-label', final.trim());
  const start = performance.now();
  const step = (now: number) => {
    const done = Math.floor(((now - start) / 450) * chars.length);
    if (done >= chars.length) {
      el.textContent = final;
      el.removeAttribute('aria-label');
      return;
    }
    el.textContent = chars
      .map((c, i) => (i < done || !c.trim() ? c : pool[Math.floor(Math.random() * pool.length)]))
      .join('');
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function pointerEffects() {
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.18);
      y((e.clientY - r.top - r.height / 2) * 0.28);
    });
    el.addEventListener('pointerleave', () => {
      x(0);
      y(0);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.4, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.4, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 5);
      rx(((e.clientY - r.top) / r.height - 0.5) * -5);
    });
    el.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
    });
  });

  // Layout-editor crosshair that trails the (still visible) system cursor.
  const cursor = document.createElement('div');
  cursor.className = 'crosshair';
  cursor.setAttribute('aria-hidden', 'true');
  document.body.append(cursor);
  const cx = gsap.quickTo(cursor, 'x', { duration: 0.18, ease: 'power3.out' });
  const cy = gsap.quickTo(cursor, 'y', { duration: 0.18, ease: 'power3.out' });
  addEventListener(
    'pointermove',
    (e) => {
      cursor.classList.add('is-on');
      cx(e.clientX);
      cy(e.clientY);
      const hit = (e.target as Element | null)?.closest?.('a,button,summary,[tabindex]');
      cursor.classList.toggle('is-hit', Boolean(hit));
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
}

export function initMotion(): void {
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('motion');

  const lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Only things still below the fold animate; nothing visible is ever hidden.
  const below = (el: Element) => el.getBoundingClientRect().top > innerHeight;
  onceInView([...document.querySelectorAll('[data-count]')].filter(below), countUp);
  onceInView([...document.querySelectorAll('[data-scramble]')].filter(below), scramble);

  gsap.fromTo(
    '[data-conduct]',
    { scaleY: 0 },
    {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: '[data-timeline]', start: 'top 70%', end: 'bottom 70%', scrub: 0.4 },
    },
  );
  document.querySelectorAll<HTMLElement>('[data-job]').forEach((job) => {
    ScrollTrigger.create({
      trigger: job,
      start: 'top 70%',
      onEnter: () => job.classList.add('is-on'),
      onLeaveBack: () => job.classList.remove('is-on'),
    });
  });
  // <details> change the page height.
  document
    .querySelectorAll('details')
    .forEach((d) => d.addEventListener('toggle', () => ScrollTrigger.refresh()));

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) pointerEffects();
}
