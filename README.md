# jimmy-site

Personal site of Jimmy Hsieh, software engineer (internal tools and automation): https://zaq1013.github.io/MyResume/

English, Chinese and Japanese pages, the PDF résumés and the social cards are all generated from one JSON file per language.

## Architecture

```mermaid
flowchart LR
  JSON["src/data/resume.{en,zh,ja}.json"] --> Z["zod schema<br/>(invalid data fails the build)"]
  Z --> P["Astro pages<br/>/, /zh/, /ja/"]
  Z --> R["/print/ routes"]
  Z --> T["resume-{lang}.json<br/>(terminal mode)"]
  R -->|Playwright| PDF["resume-{lang}.pdf<br/>og-{lang}.png"]
  P -->|"lazy, desktop"| GL["OGL hero shader"]
  P -->|"lazy, motion allowed"| M["GSAP + Lenis"]
  P -->|on demand| O["palette / terminal"]
  P --> D["dist/"]
  PDF --> D
  D -->|"GitHub Actions, after CI"| GH["GitHub Pages"]
```

## Development

Node 22 or newer.

```sh
npm ci
npx playwright install chromium
npm run dev          # http://localhost:4321/MyResume/
```

| Command | What it does |
| --- | --- |
| `npm run build` | Preview build (placeholders allowed, no PDF) |
| `npm run build:prod` | Placeholder check, build, PDFs and social cards |
| `npm run lint` / `npm run check` / `npm test` | ESLint + Prettier / types / unit tests |
| `npm run test:e2e` | Playwright + axe against `astro preview` |
| `npm run lighthouse` | Lighthouse CI (mobile, at least 95 in every category) |
| `npm run fonts` | Rebuild the CJK font subsets after changing text |
| `npm run worldmap` | Rebuild the dotted world map |

## Editing content

Change `src/data/resume.*.json`, run `npm run fonts`, then `npm test`. Write `[ ]` for a number you do not have yet; production builds fail while one remains.

## Moving to a custom domain

1. Add `public/CNAME` containing the domain, for example `example.dev`.
2. In `astro.config.mjs`, change the defaults to `SITE_URL = 'https://example.dev'` and `BASE_PATH = '/'`. In `playwright.config.ts`, `lighthouserc.cjs` and `scripts/build-pdf.ts`, change the `/MyResume` default to `/`, or set both variables as `env` in `ci.yml` instead.
3. Update the "This website" URL in the three JSON files.
4. DNS: for a subdomain, a `CNAME` record to `zaq1013.github.io`. For an apex domain, `A` records to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153.
5. Repository Settings, Pages: set the custom domain, wait for the DNS check, then turn on Enforce HTTPS (`.dev` requires HTTPS).

The 2023 site is preserved on branch `legacy-2023` and tag `v1-legacy`.
