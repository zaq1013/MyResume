/** Tiny entry point: decides what to load, and keeps heavy code off the critical path. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Current section (rail on desktop, label in the header on mobile).
const now = document.querySelector<HTMLElement>('[data-layer-now]');
const rail = document.querySelectorAll<HTMLElement>('[data-rail]');
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      for (const a of rail) {
        if (a.dataset.rail === e.target.id) {
          a.setAttribute('aria-current', 'true');
          if (now) now.textContent = a.dataset.label ?? '';
        } else a.removeAttribute('aria-current');
      }
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
document.querySelectorAll('main > section[id]').forEach((s) => io.observe(s));

if (!still) {
  // Motion only reacts to scrolling and pointing, so it loads on the first of either.
  const events = ['pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'];
  const wake = () => {
    for (const e of events) removeEventListener(e, wake);
    void import('./motion').then((m) => m.initMotion());
  };
  for (const e of events) addEventListener(e, wake, { passive: true });

  const idle = (fn: () => void) =>
    'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300);
  const start = () =>
    idle(() => {
      const host = document.querySelector<HTMLElement>('[data-hero-canvas]');
      if (host && matchMedia('(min-width: 1024px) and (pointer: fine)').matches) {
        import('~/components/islands/hero-canvas')
          .then((m) => m.mountHero(host, document.querySelector('.hero-field')))
          .catch(() => undefined); // no WebGL: the static routing stays
      }
    });
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}
