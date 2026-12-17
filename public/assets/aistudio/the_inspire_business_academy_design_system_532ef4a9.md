---
name: "The Inspire Business Academy — Sadiqabad"
description: "Bilingual English and Urdu (Nastaliq RTL) educational platform design system with high-trust navy, academy blue, and warm gold accents."
---

## Overview

The Inspire Business Academy — Sadiqabad design system balances approachable educational clarity with institutional trust. Built for public visitors, students, and academy administrators in Sadiqabad, the interface uses generous whitespace, crisp card surfaces, clear typographic hierarchy, and restrained semantic accents. English is the default language, with a genuine right-to-left Urdu mode rendered in Noto Nastaliq Urdu.

- **Style:** Corporate / Modern educational web and portal UI.
- **Polarity:** Light mode across public website, Student Portal, and Admin Panel.
- **Constraints:** No glassmorphism (`backdrop-blur`), no decorative gradients on headings, no fabricated statistics, and no emoji used as navigation icons.

## Colors

The palette preserves the academy's core tokens: deep **Navy** (`#14233B`) for brand authority and dark navigation, **Academy Blue** (`#2D63D8`) for primary interactive actions, and **Warm Gold** (`#F2B544`) for achievement highlights and key callouts, set over a cool **Page Background** (`#F6F8FC`) and crisp **Surface** (`#FFFFFF`) cards.

```yaml
colors:
  navy: "#14233B"
  on-navy: "#FFFFFF"
  primary: "#2D63D8"
  on-primary: "#FFFFFF"
  primary-soft: "#EEF0FF"
  on-primary-soft: "#14233B"
  warm-gold: "#F2B544"
  on-warm-gold: "#14233B"
  warm-gold-soft: "#FFEED9"
  on-warm-gold-soft: "#422C00"
  background: "#F6F8FC"
  on-background: "#172033"
  surface: "#FFFFFF"
  on-surface: "#172033"
  surface-subtle: "#F0F4FA"
  on-surface-subtle: "#172033"
  muted: "#5B677D"
  border: "#E3E9F2"
  success: "#18865D"
  on-success: "#FFFFFF"
  success-soft: "#E7F5EF"
  on-success-soft: "#0E5238"
  warning: "#B7791F"
  on-warning: "#121F35"
  warning-soft: "#FEF5E7"
  on-warning-soft: "#6E470B"
  danger: "#C23D4B"
  on-danger: "#FFFFFF"
  danger-soft: "#FDECEF"
  on-danger-soft: "#7A1C26"
```

## Typography

English copy uses **Inter** for clean UI legibility and tabular figures (`Rs.1000/-`, WPM, timers, and Plus Codes). Urdu mode switches copy to **Noto Nastaliq Urdu** with increased line-height and `dir="rtl"` layout mirroring while keeping phone numbers, URLs, and Plus Codes in natural LTR. Technical identifiers and verification codes use **Red Hat Mono**.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  urdu-body:
    fontFamily: "Noto Nastaliq Urdu"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  urdu-heading:
    fontFamily: "Noto Nastaliq Urdu"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop layouts use a 1280px-ready container with max-width `1200px` for public pages and a persistent sidebar + utility top bar for Student and Admin workspaces. Mobile layouts (~390px) use a single-column stack with compact header, drawer or bottom navigation, large tap targets, and zero horizontal overflow.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on crisp `1px` borders (`#E3E9F2`), subtle background contrast between `#F6F8FC` and `#FFFFFF` cards, and restrained ambient shadows on elevated cards and modals. Avoid heavy drop shadows or frosted glass blurs.

## Shapes

Medium rounded corners (`12px`–`16px` on cards and panels, `8px` on buttons and form inputs, `9999px` on status pills and language switches) create a modern, approachable educational feel.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and understated, honoring `prefers-reduced-motion` and animating only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Practical, respectful, transparent, and encouraging. Never invent statistics, testimonials, email addresses, or unconfigured fees/durations.
- **Bilingual Switch:** Visible `EN / اردو` toggle in every public, student, and admin header.
- **Sample Data:** Clearly labeled as illustrative sample/demo data where shown.
- **Currency & Time:** Use `Rs.1000/-` format for PKR and Asia/Karachi (`PKT`) for all schedules.

## Components

Each exported screen in `screens/01–30` (Desktop and Mobile) is self-contained and implements the shared Academy component patterns directly using the semantic Tailwind tokens above (the canvas ZIP export bundles `DESIGN.md` alongside the 60 screen files):

- **Badges & Status Pills:** Rounded-full (`9999px`) pills using `primary-soft`, `warm-gold-soft`, `success-soft`, `warning-soft`, and `danger-soft` with matching high-contrast `on-*-soft` text.
- **Buttons:** Minimum `40px`–`44px` tap targets (`min-h-[44px]`), `8px` radius (`rounded-DEFAULT`), primary solid `bg-primary text-on-primary`, and secondary `border border-border bg-surface-subtle text-navy`.
- **Cards:** Crisp `bg-surface` (`#FFFFFF`) containers with `1px` `border-border` (`#E3E9F2`), `12px`–`16px` radius (`rounded-lg` / `rounded-xl`), and generous internal padding (`16px`–`24px`).
- **Form Inputs & Selectors:** `min-h-[44px]` height, `1px` `border-border`, `8px` radius, clear `label-lg` labels above each control, and `dir="ltr"` on phone, date, time, and technical code inputs.
- **Navigation & Tabs:** Persistent dark `bg-navy` sidebar (`w-64`) on Desktop Student/Admin screens, sticky `h-16` top bars with `EN / اردو` language toggle, and fixed 5-item bottom navigation bars on Mobile portal screens.

