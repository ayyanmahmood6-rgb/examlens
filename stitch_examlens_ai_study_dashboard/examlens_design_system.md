---
name: "ExamLens Design System"
description: "Clean, high-contrast light-mode SaaS design system for ExamLens, an AI-powered university past-paper analyzer and exam prep platform."
---

## Overview

ExamLens is an AI-powered university past-paper analyzer and exam preparation platform designed for students who want focused, high-yield study insights without visual clutter. The interface follows a **Minimalist Corporate SaaS** aesthetic: a crisp cool-slate canvas (`#F8FAFC`), pure white elevated cards (`#FFFFFF`) framed by subtle 1px hairline borders, and high-contrast typography in **Inter**. Color is used with strict semantic discipline—deep indigo-blue (`#4F46E5`) anchors primary actions and navigation, emerald (`#10B981`) signals topic mastery, and rose (`#F43F5E`) with amber (`#F59E0B`) highlights weak topics that need immediate practice.

## Colors

The palette preserves ExamLens's crisp light-mode SaaS hierarchy and semantic topic indicators:

- **Primary (`#4F46E5`):** Indigo-blue accent for primary CTAs, active navigation states, and key data bars. Paired with `#FFFFFF` text for high contrast.
- **Strong Topics (`emerald` / `#10B981`):** Indicates mastered topics and strong exam readiness. Darker emerald (`#006C49`) is used for text inside soft emerald containers (`#ECFDF5`).
- **Weak Topics (`rose` / `#F43F5E` & `amber` / `#F59E0B`):** Highlights low-accuracy topics below 60% mastery. Darker rose (`#BC0B3B`) and amber (`#855300`) are used for text inside soft tinted alert pills (`#FFECEC`, `#FFEEDE`).
- **Surfaces & Neutrals:** `#F8FAFC` page canvas (`surface`), `#FFFFFF` card surfaces (`surface-card`), `#0F172A` primary ink (`on-surface`), `#475569` secondary ink (`on-surface-variant`), and `#E2E8F0` hairline borders (`outline-variant`).

```yaml
colors:
  primary: "#4F46E5"
  on-primary: "#FFFFFF"
  primary-container: "#E2DFFF"
  on-primary-container: "#1D00A5"
  primary-soft: "#F2EFFF"
  on-primary-soft: "#3323CC"
  emerald: "#10B981"
  on-emerald: "#002113"
  emerald-container: "#ECFDF5"
  on-emerald-container: "#006C49"
  rose: "#F43F5E"
  on-rose: "#1E1E1E"
  rose-container: "#FFECEC"
  on-rose-container: "#BC0B3B"
  amber: "#F59E0B"
  on-amber: "#2A1700"
  amber-container: "#FFEEDE"
  on-amber-container: "#855300"
  surface: "#F8FAFC"
  on-surface: "#0F172A"
  surface-card: "#FFFFFF"
  on-surface-card: "#0F172A"
  surface-muted: "#F1F5F9"
  on-surface-muted: "#475569"
  on-surface-variant: "#475569"
  outline: "#64748B"
  outline-variant: "#E2E8F0"
```

## Typography

ExamLens uses **Inter** across all interface headlines, navigation, body copy, and data tables for crisp legibility at dense dashboard scales, paired with **Spline Sans Mono** for course codes, quotas, and tabular identifiers where monospace alignment aids scanning. All numeric KPIs, percentages, and table figures use `tabular-nums`.

```yaml
typography:
  display-sm:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-sm-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **Fixed Sidebar + Fluid Content Grid** on desktop (`1280px`+) and collapses the sidebar into a responsive slide-over drawer on mobile (`390px`). A strict `4px` / `8px` spacing scale governs all internal card padding (`20px`–`24px`), grid gaps (`20px`–`24px`), and section rhythms (`24px`).

- **Desktop Shell:** `260px` fixed left sidebar (`surface-card` with right `outline-variant` 1px border) + fluid main column (`surface` `#F8FAFC`) with a `64px`–`72px` top header bar.
- **KPI Summary Row:** 4-column equal-height CSS Grid (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`).
- **Main Content Grid:** 2-column asymmetric split (`grid-cols-1 lg:grid-cols-12`, 65% / 35% via `lg:col-span-8` and `lg:col-span-4` or `65fr / 35fr` grid).
- **Mobile Adaptation:** Single-column stacking (`grid-cols-1`), compact header with hamburger menu trigger, and horizontally scrollable data table wrapper.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  card-pad: 20px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **Low-Contrast Outlines + Whisper-Soft Ambient Shadows**:

- **Cards & Panels:** Pure white (`#FFFFFF`) with a crisp `1px solid #E2E8F0` (`border-outline-variant`) border and a subtle ambient shadow (`0 1px 2px 0 rgba(15, 23, 42, 0.04)`).
- **Interactive Hover:** Cards and table rows respond with a soft border tint (`#C3C0FF` or `#CBD5E1`) rather than heavy drop shadows.
- **No Glassmorphism or Heavy Drop Shadows:** All surfaces remain opaque and crisp to preserve data legibility.

## Shapes

The shape language is clean and approachable, using consistent medium-to-large corner radii:

- **Cards & Tables:** `12px` (`rounded-md`) or `16px` (`rounded-lg`) for primary dashboard containers.
- **Buttons & Inputs:** `8px` (`rounded`) for standard CTAs, search inputs, and dropdowns; `9999px` (`rounded-full`) for status badges, quota progress tracks, and "Practice Now" pill buttons.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and responsive. Button hover states, sidebar link transitions, and table row highlights complete in `120ms` using `ease-out`. Progress bars and chart fills animate smoothly on load (`300ms`) without looping or decorative bounce.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Clear, academic-focused, encouraging, and data-driven. Avoids hype or buzzwords.
- **Capitalisation:** Title Case for navigation items, KPI labels, and primary CTA buttons (`Upload Past Paper`, `Generate High-Yield Practice Quiz`); Sentence case for helper copy and alert descriptions.
- **Numbers & Dates:** Percentages rounded to whole numbers (`42%`, `48%`), counts paired with concrete units (`12 PDFs`, `184 Questions`), and dates formatted concisely (`Oct 24, 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
