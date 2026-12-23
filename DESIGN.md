---
name: "lakshmicrafts.sj — Dark Crimson Editorial"
description: "Obsidian-to-crimson editorial design system with warm cream ink, ember accents, Newsreader serif headlines, and Inter UI typography."
---

## Overview

**lakshmicrafts.sj** is a boutique Indian visual design and editing studio specializing in heirloom wedding album design, precision photo retouching, brand logos, campaign posters, and monthly design retainers. The interface pairs a moody obsidian-and-blood-crimson editorial atmosphere with warm cream typography and molten ember highlights, evoking a darkroom and printmaking studio where human craft and tactile detail take center stage.

The design style blends **Minimalism** and **High-Contrast Editorial** luxury: generous dark negative space, hairline borders, pill-shaped actions, and crisp serif-and-sans typographic hierarchy.

## Colors

The palette is anchored in deep obsidian (`#0C0303`) and blood-crimson (`#4E100A`), paired with warm cream (`#EDE7DF`) for primary ink and high-contrast pill buttons, soft bone (`#D2C7BE`) for supporting copy, and molten ember (`#FF6E35`) used sparingly for active states, status indicators, and key accents.

- **Primary (`#EDE7DF`):** Warm editorial cream used for primary pill CTAs and focal highlights against dark surfaces.
- **Ember (`#FF6E35`):** Molten orange accent reserved for active navigation states, live proofing pins, and key highlights.
- **Crimson (`#4E100A`):** Deep studio crimson for subtle radial depth, featured showcase panels, and editorial cards.
- **Surfaces:** Layered dark neutrals stepping outward from `#0C0303` canvas to `#180A09`, `#220D0B`, and `#2B1210` containers.

```yaml
colors:
  primary: "#EDE7DF"
  on-primary: "#140706"
  primary-container: "#381815"
  on-primary-container: "#EDE7DF"
  secondary: "#FF6E35"
  on-secondary: "#140706"
  secondary-container: "#4E100A"
  on-secondary-container: "#EDE7DF"
  ember: "#FF6E35"
  on-ember: "#140706"
  crimson: "#4E100A"
  on-crimson: "#EDE7DF"
  background: "#0C0303"
  on-background: "#EDE7DF"
  surface: "#140706"
  on-surface: "#EDE7DF"
  surface-container-lowest: "#0C0303"
  surface-container-low: "#1A0908"
  surface-container: "#240D0B"
  surface-container-high: "#301310"
  surface-container-highest: "#3D1916"
  on-surface-variant: "#D2C7BE"
  outline: "#A88A80"
  outline-variant: "#4A2A27"
  success: "#6EE7B7"
  on-success: "#062E1F"
  warning: "#FBBF24"
  on-warning: "#2E1C02"
  error: "#FCA5A5"
  on-error: "#3B0808"
```

## Typography

**Newsreader** (editorial serif) carries all display headlines, page titles, brand wordmarks, and key metrics with tight `-0.02em` tracking. **Inter** (geometric sans-serif) handles navigation, body copy, pricing tables, and UI labels, with `tabular-nums` applied to all INR (`₹`) figures, turnaround times, and metrics.

```yaml
typography:
  display-lg:
    fontFamily: "Newsreader"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 62px
    letterSpacing: -1.1px
  display-lg-mobile:
    fontFamily: "Newsreader"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.6px
  display-md:
    fontFamily: "Newsreader"
    fontSize: 42px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.8px
  display-md-mobile:
    fontFamily: "Newsreader"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Newsreader"
    fontSize: 30px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Newsreader"
    fontSize: 24px
    fontWeight: 500
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Newsreader"
    fontSize: 20px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 300
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.8px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 1px
```

## Layout & Spacing

Desktop layouts use a **Fixed-Max-Width Grid** (`max-w-7xl`, 12-column responsive grid) with generous horizontal breathing room (`page-margin`: 32px desktop, 20px mobile). Mobile layouts (`390px`) collapse multi-column grids to single-column vertical stacks with comfortable touch targets. Spacing adheres to a strict 4px/8px base rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 56px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is expressed through **tonal dark-crimson surface stepping** (`surface-container-lowest` → `surface-container-low` → `surface-container`) paired with crisp **low-contrast hairline borders** (`outline-variant`). Heavy drop shadows are avoided; interactive cards brighten their border toward `ember` on hover.

## Shapes

Interactive buttons and status/filter chips are **full pills** (`9999px`). Content cards, pricing tables, and proofing frames use generous `16px–22px` rounded corners (`lg` and `xl`) to soften the dark editorial grid.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and tactile. Button hovers and chip toggles respond within `150ms–250ms` using `cubic-bezier(0.22, 1, 0.36, 1)`. Transitions animate `transform`, `opacity`, and `border-color`/`background-color` only, respecting `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Confident, direct, craft-focused, and transparent. Avoid agency buzzwords ("elevate", "seamlessly", "reimagine"); speak concretely about spreads, clipping paths, turnaround hours, and INR pricing.
- **Capitalisation:** Title Case for primary display headlines and page titles; Sentence case for body copy, form labels, and table cells.
- **Currency & Numbers:** All pricing is shown in Indian Rupees (`₹`) with Indian comma grouping where applicable (e.g., `₹40`, `₹6,500`, `₹25,000/mo`) and `tabular-nums`.
- **Action Labels:** Verb-first, outcome-specific (`Start a project`, `Explore wedding albums`, `Approve batch`, `View full rate card`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
