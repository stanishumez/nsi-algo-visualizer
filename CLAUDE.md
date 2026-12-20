# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server (Vite HMR)
npm run build    # Production build
npm run preview  # Build + local preview with Wrangler
npm run lint     # ESLint
npm run deploy   # Build + deploy to Cloudflare (Workers static assets)
```

No test suite is configured.

## Architecture

React 19 + React Router 7 app built with Vite, deployed on Cloudflare via `wrangler` (SPA fallback in `wrangler.jsonc`).

- `src/App.jsx` — route table; every page is nested under `Layout`.
- `src/Layout.jsx` — nav (one dropdown per short label in `CATEGORY_SHORT`, so several categories can share a menu; level filter; hamburger under `NAV_BREAKPOINT`) and light/dark theme (follows `prefers-color-scheme`). Passes `{ T, dark }` to pages via `<Outlet context>`.
- `src/algorithms.js` — central registry (`id`, `label`, `path`, `category`, `level`, `available`…) used by the nav and the home page.
- `src/themes.js` — `THEMES.dark` / `THEMES.light` color tokens.
- `src/pages/*.jsx` — one self-contained page per algorithm.

**Page pattern** (each page in `src/pages/`):

1. `buildSteps(input)` — runs the algorithm and returns an array of step objects (`phase`, state snapshot, French `description`).
2. `CODE_LINES` (Python source shown to students) + `PHASE_LINES` mapping each phase to highlighted lines; `PHASE_COLORS` / `PHASE_LABELS` for the phase badge.
3. Component holds `stepIndex` in `useState`, reads theme with `useOutletContext()`, and wires keyboard navigation (← → Space) in `useEffect`.

**Adding an algorithm:** create the page, add its `<Route>` in `App.jsx`, add its entry in `algorithms.js`, update the README tables.

**One page, two routes:** `HauteurArbre` (hauteur/taille), `ArbreBinaireRecherche` (recherche/insertion) and `TableDonnees` (recherche/tri) take a `mode` prop. Their routes must pass a distinct `key`, otherwise React keeps the previous route's state when navigating between them.

**Styling** — inline styles in JSX, colors from the theme tokens `T`. `src/index.css` / `src/App.css` only hold global resets.

**Language** — UI text, explanations and Python code are in French (target audience: Première / Terminale NSI students).

## License

MIT — see `LICENSE`.
