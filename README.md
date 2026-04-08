# Visualiseur d'algorithmes NSI

Outil pédagogique interactif pour visualiser des algorithmes et structures de données du programme de Terminale NSI, avec mise en évidence du code Python correspondant.

## Contenu disponible

**Parcours de graphes**
- BFS — Parcours en Largeur (Breadth-First Search)
- DFS — Parcours en Profondeur (Depth-First Search)

**Structures de données**
- Stack — La Pile (LIFO)
- Queue — La File (FIFO)

**Recherche textuelle**
- Boyer-Moore — Recherche de Motif

## Fonctionnalités

**Visualiseurs pas-à-pas** (BFS, DFS)
- Graphe rendu en SVG avec code couleur selon l'état de chaque nœud
- Panneau d'état : file/pile de l'algorithme et sommets visités en temps réel
- Code Python synchronisé : la ligne en cours d'exécution est surlignée à chaque étape
- Navigation clavier (touches fléchées ou espace)

**Visualiseurs interactifs** (Pile, File)
- Interaction libre : empiler/dépiler, enfiler/défiler avec une valeur quelconque
- Mise en évidence du code Python selon la dernière opération effectuée
- Panneau état en temps réel (taille, tête/sommet, est_vide())
- Journal des dernières opérations

**Commun**
- Explications détaillées en français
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

## Ajouter une page

1. Ajouter une entrée dans `src/algorithms.js` (`available: true`, `category: "..."`)
2. Créer `src/pages/MaPage.jsx` — modèle pas-à-pas : `BFS.jsx`, modèle interactif : `Stack.jsx`
3. Ajouter `<Route path="ma-page" element={<MaPage />} />` dans `src/App.jsx`

## Stack technique

- React 19 + Vite + React Router
- Aucune dépendance UI externe — styles inline, SVG natif
