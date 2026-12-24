---
name: roy-a13
theme: Dark Editorial Showcase (Obsidian & Crimson)
stack: Static HTML + CSS + Vanilla JS
---

# DESIGN.md — Portfolio (`roy-a13`)

## 1. Visual Theme & Atmosphere
High-contrast dark editorial portfolio with crisp typography, monospace telemetry accents, and smooth scroll-driven transitions.

## 2. Colours & Palette Roles
- **Canvas (`--bg`):** `#0b0c0e` (`color-scheme: dark`)
- **Surface 1 (`--surface-1`):** `rgba(20, 21, 23, 0.9)`
- **Surface 2 (`--surface-2`):** `rgba(28, 30, 34, 0.96)`
- **Border (`--border` / `--border-strong`):** `rgba(246, 244, 239, 0.12)` / `rgba(246, 244, 239, 0.28)`
- **Ink (`--ink`):** `#f6f4ef`
- **Muted (`--muted`):** `#9699a2`
- **Accent (`--accent` / `--accent-dim`):** `#ff4d4d` / `rgba(255, 77, 77, 0.14)`

## 3. Typography Rules
- **Display (`--font-display`):** `'Space Grotesk', system-ui, -apple-system, sans-serif`
- **Body (`--font-body`):** `'Inter', system-ui, -apple-system, sans-serif` (`clamp(0.9375rem, 0.9rem + 0.18vw, 1rem)`, `line-height: 1.5`)
- **Mono (`--font-mono`, `.mono`):** `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace`

## 4. Layout & Standardised Spacing
- **Container (`.container`):** `max-width: clamp(1240px, 84vw, 1520px)`, `padding: 0 24px`, centred.
- Keep horizontal overflow locked (`overflow-x: hidden`).

## 5. Component Stylings & Elevation
- **Preloader (`.preloader`):** Fixed full-viewport `#0b0c0e` overlay with cubic-bezier slide-up transition (`0.72s cubic-bezier(0.77, 0, 0.175, 1)`).
- **SVG Marks (`.ar-logo-svg`):** `forced-color-adjust: none` to preserve exact brand colours.
- Standardised focus and hover states should highlight `--border-strong` or `--accent`.

## 6. Do's and Don'ts
- **Do** keep `user-select: none` on shell UI while allowing text selection inside interactive inputs or copyable blocks.
- **Don't** introduce light-mode-only surfaces or unstyled native tooltips/modals.
