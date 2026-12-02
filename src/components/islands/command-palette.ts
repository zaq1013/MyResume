/** Command palette: native <dialog> (focus trap, Esc, inert page) + ARIA combobox. */
import { toggleTheme } from '~/scripts/theme';

export function initPalette(dialog: HTMLDialogElement): { open: () => void } {
  const input = dialog.querySelector<HTMLInputElement>('input')!;
  const empty = dialog.querySelector<HTMLElement>('[data-empty]')!;
  const groups = [...dialog.querySelectorAll<HTMLElement>('[role=group]')];
  const options = [...dialog.querySelectorAll<HTMLElement>('[role=option]')];
  let active = 0;

  const visible = () => options.filter((o) => !o.hidden);
  const paint = () => {
    const list = visible();
    active = list.length ? (active + list.length) % list.length : 0;
    for (const o of options) o.setAttribute('aria-selected', String(o === list[active]));
    const cur = list[active];
    if (cur) {
      input.setAttribute('aria-activedescendant', cur.id);
      cur.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
    empty.hidden = list.length > 0;
  };
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    for (const o of options) o.hidden = !(o.textContent ?? '').toLowerCase().includes(q);
    for (const g of groups) g.hidden = !g.querySelector('[role=option]:not([hidden])');
    active = 0;
    paint();
  };

  const run = (o: HTMLElement | undefined) => {
    if (!o) return;
    dialog.close();
    const { action, value = '' } = o.dataset;
    if (action === 'section') document.querySelector<HTMLAnchorElement>(`[data-rail="${value}"]`)?.click();
    else if (action === 'lang')
      document.querySelector<HTMLAnchorElement>(`[data-lang-link][hreflang="${value}"]`)?.click();
    else if (action === 'theme') toggleTheme();
    else if (action === 'pdf') window.open(value, '_blank', 'noopener');
    else if (action === 'copy') document.querySelector<HTMLButtonElement>('[data-copy]')?.click();
    else if (action === 'terminal') document.dispatchEvent(new CustomEvent('terminal:open'));
  };

  input.addEventListener('input', filter);
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return; // IME: Enter confirms a candidate, not a command
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active += e.key === 'ArrowDown' ? 1 : -1;
      paint();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(visible()[active]);
    }
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
    const o = (e.target as Element).closest<HTMLElement>('[role=option]');
    if (o) run(o);
  });

  return {
    open() {
      if (dialog.open) return;
      input.value = '';
      dialog.showModal();
      filter();
      input.focus();
    },
  };
}
