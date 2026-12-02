/** Terminal mode. All résumé data comes from the page's own JSON payload. */
type Project = { name: string; url?: string; items?: { name: string; url: string }[] };
type Data = { name: string; title: string; email: string; projects: Project[] };

const HELP = [
  'help              list commands',
  'whoami            who is this',
  'ls projects       list projects',
  'cat resume.json   print the résumé data',
  'open <project>    open a project by number or name',
  'clear             clear the screen',
  'exit              close the terminal',
];

export function initTerminal(dialog: HTMLDialogElement): { toggle: () => void } {
  const out = dialog.querySelector<HTMLElement>('[data-out]')!;
  const form = dialog.querySelector('form')!;
  const input = dialog.querySelector<HTMLInputElement>('input')!;
  const { welcome = '', notFound = '', src = '' } = dialog.dataset;
  const history: string[] = [];
  let at = 0;
  let cache: Promise<Data> | undefined;
  let rawText = '';

  const load = () =>
    (cache ??= fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((text) => {
        rawText = text;
        const r = JSON.parse(text);
        return { name: r.basics.name, title: r.basics.title, email: r.basics.email, projects: r.projects };
      })
      .catch((e: unknown) => {
        cache = undefined;
        throw e;
      }));

  const print = (text: string) => {
    const line = document.createElement('div');
    line.textContent = text;
    out.append(line);
    out.scrollTop = out.scrollHeight;
  };

  const links = (p: Project[]) =>
    p.flatMap((x) => (x.items ?? [{ name: x.name, url: x.url }]).map((i) => ({ name: i.name, url: i.url })));

  async function exec(line: string) {
    const [cmd = '', ...rest] = line.trim().split(/\s+/);
    const arg = rest.join(' ');
    if (cmd === '') return;
    if (cmd === 'help') return HELP.forEach(print);
    if (cmd === 'clear') return out.replaceChildren();
    if (cmd === 'exit') return dialog.close();
    if (cmd === 'whoami') {
      const d = await load();
      return [d.name, d.title, d.email].forEach(print);
    }
    if (cmd === 'ls' && (arg === 'projects' || arg === '')) {
      const d = await load();
      return links(d.projects).forEach((l, i) => print(`${i + 1}  ${l.name}${l.url ? `  ${l.url}` : ''}`));
    }
    if (cmd === 'cat' && arg === 'resume.json') {
      await load();
      return print(rawText);
    }
    if (cmd === 'open' && arg) {
      const list = links((await load()).projects);
      const hit = list[Number(arg) - 1] ?? list.find((l) => l.name.toLowerCase().includes(arg.toLowerCase()));
      if (!hit?.url) return print(`open: ${arg}: no link`);
      print(hit.url);
      window.open(hit.url, '_blank', 'noopener');
      return;
    }
    print(`${line.trim()}: ${notFound}`);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const line = input.value;
    input.value = '';
    print(`$ ${line}`);
    if (line.trim()) history.push(line);
    at = history.length;
    exec(line).catch((err: unknown) => print(`error: ${err instanceof Error ? err.message : String(err)}`));
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[at] ?? '';
  });
  dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  return {
    toggle() {
      if (dialog.open) return dialog.close();
      if (!out.childElementCount) print(welcome);
      dialog.showModal();
      input.focus();
    },
  };
}
