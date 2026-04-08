# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server (Vite HMR)
npm run build    # Production build
npm run preview  # Preview production build
npm run lint     # ESLint
```

No test suite is configured.

## Architecture

Single-component React 19 app built with Vite. The entire application lives in `src/App.jsx` (~392 lines) — no routing, no external state management, no component decomposition.

**Data flow in `App.jsx`:**

1. **Graph definition** (top of file) — hardcoded nodes (A–H) with SVG coordinates, edges, and an adjacency list.
2. **`buildSteps()`** — runs BFS at startup and returns an array of step objects. Each step captures: `visited`, `queue`, `current`, `neighbor`, `phase`, and a French-language `description`. Phases: `init`, `enqueue`, `dequeue`, `visit`, `enqueue_neighbor`, `skip`, `done`.
3. **Component** — holds a single `stepIndex` in `useState`. Renders the SVG graph and info panels by reading `steps[stepIndex]`. Keyboard navigation (arrow keys, spacebar) is wired via `useEffect`.

**Styling** — almost entirely inline styles in JSX. `src/index.css` and `src/App.css` exist but contain only global resets/defaults. Node and edge colors are computed by small helper functions (`nodeColor`, `nodeBorder`, `edgeColor`, etc.) that map step phase to color values.

**Language** — UI text and algorithm explanations are in French (target audience: French Terminale NSI students).
