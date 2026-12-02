# Design system

The page is a chip seen in a layout editor. Every visual decision should come
from that world (layer palettes, stipple fills, placement rows, vias, datasheet
typography), not from generic landing-page kits. `docs/BRIEF.md` wins where it
is explicit; this file decides everything the brief leaves open.

## Principles

1. **One loud thing.** The hero (WebGL floorplan + name as routed traces) is the
   memorable moment. Everything below is quiet, rectilinear and disciplined.
2. **Structure is information.** A device only appears if it encodes something
   real: layer swatches identify layers, the side rail shows depth in the stack,
   the timeline is a real sequence. No decorative eyebrows, numbering or grids.
3. **Layout-editor vocabulary.** Layers are identified by stipple pattern _and_
   colour (never colour alone), as in a real layer palette. Standard cells share
   a height and vary in width. Vias are small squares with a cross.
4. **Datasheet typography.** Condensed headings, plain body, mono only for real
   data: layer names, coordinates, numbers, code.

## Colour

Dark is the default ("die under the microscope"). Light is a photomask: cool
quartz glass with chrome — deliberately _not_ cream/paper.

| Token        | Dark      | Light     | Role                                        |
| ------------ | --------- | --------- | ------------------------------------------- |
| `bg`         | `#0c0d0e` | `#e6eaec` | substrate / quartz                          |
| `surface`    | `#141618` | `#dce1e4` | panels                                      |
| `raised`     | `#1b1e21` | `#f2f4f5` | inputs, hover                               |
| `line`       | `#2a2e33` | `#b9c1c6` | borders, rails                              |
| `text`       | `#e4e2dc` | `#121518` | body                                        |
| `muted`      | `#9b9d9f` | `#4c545b` | secondary text (AA on bg and surface)       |
| `gold`       | `#d6ad55` | `#7a5a0c` | primary accent: pads, bond wires, focus     |
| `copper`     | `#c08a6a` | `#8a4f33` | metal: traces, rules (lines, not big fills) |
| `signal`     | `#86aecf` | `#2d5b80` | the one cool colour: signals, links, active |

- Saturation stays moderate (signal is a steel blue, not neon cyan).
- No gradients on surfaces, no glows/halos except light emitted by the WebGL
  traces themselves. No gradient text.
- Copper is a line colour; it never fills large areas (avoids the clay-accent look).

## Type

- **IBM Plex Sans Condensed** 600 — headings (datasheet voice). Plex has
  semiconductor lineage, and the condensed width is what makes it distinct.
- **IBM Plex Sans** 400/500 — body, ~17px, line-height 1.6, max 68ch.
- **IBM Plex Mono** 400 — layer names, numbers, code, terminal. Never for prose.
- **Noto Sans TC / JP** — subset at build time (`npm run fonts`) to only the
  characters the content uses.
- Scale (rem): 0.8125 / 0.9375 / 1.0625 / 1.25 / 1.625 / 2.25 / 3.25 / clamp(3.5–6) hero.
- Sentence case everywhere. No all-caps labels, no wide tracking, no italics.
- No single-word colour/italic accent inside headlines.

## Layout

- Desktop: a fixed left **stack rail** (section navigation) is
  the only persistent chrome besides a slim top bar. Content column starts at a
  consistent left edge; text is left-aligned, never centred blocks.
- Each section header = heading + layer swatch (decoration only). Visible labels are
  plain words; layer names never appear as text.
- Mobile: rail collapses to a thin top progress strip showing the current layer.
- Avoid: three identical cards in a row, nested cards, big-number hero metrics,
  bento grids, side-stripe cards, soft drop shadows.
- Radius: 2px for small geometry (cells, chips), 6px for panels. Nothing round
  unless it is a real circle (dots on the map).

## Section swatches (decoration)

| Section    | Layer     | Stipple       | Colour  |
| ---------- | --------- | ------------- | ------- |
| Hero       | M6        | solid         | gold    |
| About      | M5        | dense 45° hatch | copper |
| Experience | M4        | cross hatch   | copper  |
| AI × EDA   | M3        | sparse dots   | signal  |
| Projects   | M2        | 135° hatch    | signal  |
| Skills     | M1        | horizontal    | muted   |
| Contact    | Substrate | dense dots    | muted   |

## Motion

- One orchestrated moment: the hero trace draw on load.
- Everything else answers a scroll position or an action: vias conduct as a job
  enters view, counters run once, the rail updates. No generic fade-up on every
  section, no bouncing, no pulsing status dots, no hover animations on every card.
- Easing `cubic-bezier(0.22, 1, 0.36, 1)`; colour/opacity 200–300ms; animate
  only transform and opacity. `prefers-reduced-motion` turns all of it off.

## Copy (UI chrome)

- Plain verbs, sentence case, no exclamation marks, no "→" suffixes, no
  "Learn more". Buttons say what happens ("Copy email", "Download PDF").
- Avoid joining meta with middle dots and spaced em dashes in UI strings; use
  them only where the brief specifies the exact string.
