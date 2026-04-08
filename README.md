# Visualiseur d'algorithmes NSI

Outil pédagogique interactif pour visualiser pas à pas des algorithmes classiques du programme de Terminale NSI, avec mise en évidence du code Python correspondant.

## Algorithmes disponibles

**Parcours de graphes**
- BFS — Parcours en Largeur (Breadth-First Search)
- DFS — Parcours en Profondeur (Depth-First Search)

## Fonctionnalités

- Visualisation pas-à-pas sur un graphe non orienté avec cycles
- Graphe rendu en SVG avec code couleur selon l'état de chaque nœud
- Panneau d'état : structure de données (file/pile) et sommets visités en temps réel
- Code Python synchronisé : la ligne en cours d'exécution est surlignée à chaque étape
- Explications détaillées en français à chaque étape
- Navigation clavier (touches fléchées ou espace)
- Thème clair/sombre selon les préférences système

## Installation

```bash
npm install
npm run dev
```

## Commandes

```bash
npm run dev      # Serveur de développement (HMR)
npm run build    # Build de production
npm run preview  # Aperçu du build de production
npm run lint     # ESLint
```

## Ajouter un algorithme

1. Ajouter une entrée dans `src/algorithms.js` (`available: true`, `category: "..."`)
2. Créer `src/pages/MonAlgo.jsx` sur le modèle de `BFS.jsx`
3. Ajouter `<Route path="mon-algo" element={<MonAlgo />} />` dans `src/App.jsx`

## Stack

- React 19 + Vite + React Router
- Aucune dépendance UI externe — styles inline, SVG natif
