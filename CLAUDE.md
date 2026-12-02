# Project conventions

- Spec: `docs/BRIEF.md` (local only, not in the repo). Visual decisions: `docs/DESIGN.md`. Read both before changing UI.
- **Confidentiality is a hard rule.** Add no company information beyond the résumé JSON: no process nodes, foundries, IP part numbers, internal code names, paths, servers or colleague names.
- The published name is "Jimmy Hsieh" only. Never add another form of the name to the site, files or commits.
- Résumé text lives only in `src/data/resume.*.json`; interface text in `src/i18n/ui.*.ts`. The three languages must stay in sync (`tests/unit/resume.test.ts`).
- Every internal URL goes through `withBase()` or `absoluteUrl()`. Never hard-code a leading `/`.
- Colours come from the tokens in `src/styles/global.css`; keep WCAG AA in both themes.
- After changing any CJK text run `npm run fonts`.
- Motion: must be off under `prefers-reduced-motion`; never hide content until an animation runs.
- Heavy client code is loaded with dynamic `import()`; keep initial JS under 150 KB gzip.
- Traffic numbers come from the data; never invent or extrapolate.
- Commits: Conventional Commits. Before committing: `npm run lint && npm run check && npm test && npm run build:prod && npm run test:e2e`.
