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

Pages with options (preset, mode, n…) compute steps with `useMemo` from that option and reset the step to 0 when it changes. Pages with a text/number `<input>` ignore arrow keys when `e.target.tagName === "INPUT"`.

**Adding an algorithm:** create the page, add its `<Route>` in `App.jsx`, add its entry in `algorithms.js`, update the README tables. A new `category` also needs a short label in `CATEGORY_SHORT` (`Layout.jsx`). The nav bar is full at 11 menus: reuse an existing short label (as « Traitement de données en tables » shares « Tableaux ») rather than adding a 12th menu, or check the bar does not overflow at `NAV_BREAKPOINT`.

**One page, two routes:** `HauteurArbre` (hauteur/taille), `ArbreBinaireRecherche` (recherche/insertion) and `TableDonnees` (recherche/tri) take a `mode` prop. Their routes must pass a distinct `key`, otherwise React keeps the previous route's state when navigating between them.

## Pages

Grouped by nav menu. Every algorithm of the Première and Terminale NSI programmes is covered; Dijkstra and Tri rapide are extras (hors programme strict).

| Menu | Pages (`src/pages/`) |
|---|---|
| Graphes | `BFS`, `DFS`, `RechercheChemin` (BFS + parents, target chosen by clicking a node), `DetectionCycle` (recursive DFS, graph with/without cycle), `Dijkstra` |
| Structures | `Stack`, `Queue`, `FileDeuxPiles` (operations can be appended), `RepresentationsGraphe` (adjacency matrix ↔ successor lists) |
| Tableaux | `ExtremumSearch`, `OccurrenceSearch`, `Moyenne`, `TableDonnees` (CSV table: search with and/or/not, sort with `sorted`/`key`) |
| Recherche | `RechercheDichotomique` |
| Tris | `TriInsertion`, `TriSelection`, `TriFusion`, `TriRapide` (Lomuto partition, sorted input = worst case) |
| Texte | `BoyerMoore` |
| Arbres | `BFSArbre`, `HauteurArbre` (hauteur + taille), `ParcoursArbre` (préfixe/infixe/suffixe), `ArbreBinaireRecherche` (search + insert, inserted keys persist) |
| Gloutons | `RenduMonnaie`, `SacADos` |
| IA | `KNN` |
| Dynamique | `RenduMonnaieDynamique` (compared with greedy), `AlignementSequences` (score matrix + traceback) |
| Récursivité | `Recursivite` (factorielle/Fibonacci call tree), `RotationImage` (quarter turn by quadrants, in place) |

**Styling** — inline styles in JSX, colors from the theme tokens `T`. `src/index.css` / `src/App.css` only hold global resets.

**Language** — UI text, explanations and Python code are in French (target audience: Première / Terminale NSI students).

## License

MIT — see `LICENSE`.
