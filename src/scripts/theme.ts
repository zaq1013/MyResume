/** Theme switch: circular reveal from the trigger via the View Transitions API. */
export function toggleTheme(origin?: { x: number; y: number }): void {
  const root = document.documentElement;
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  const apply = () => {
    root.dataset.theme = next;
    try {
      localStorage.setItem(root.dataset.edition === 'report' ? 'theme-report' : 'theme', next);
    } catch {
      // private mode: the switch still works for this page view
    }
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('startViewTransition' in document)) {
    apply();
    return;
  }
  const { x, y } = origin ?? { x: innerWidth / 2, y: 0 };
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(apply);
  vt.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        {
          duration: 500,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      ),
    )
    .catch(() => undefined);
}
