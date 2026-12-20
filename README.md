# NSI · Algo Visualizer

Visualiseur interactif d'algorithmes pour les élèves de **Première et Terminale NSI**.  
Chaque algorithme est décomposé pas à pas, avec le code Python synchronisé, des explications en français et un bloc de complexité.

**[Voir le site →](https://nsi-algo-visualizer.stanis-643.workers.dev/)** — déployé sur **Cloudflare Workers**, navigation clavier (← → Espace).

![Visualisation pas à pas du parcours en largeur (BFS)](docs/screenshot.png)

---

## Algorithmes implémentés

### Parcours de graphes
| Algorithme | Niveau | Route |
|---|---|---|
| BFS — Parcours en largeur | Terminale | `/bfs` |
| DFS — Parcours en profondeur | Terminale | `/dfs` |
| Recherche d'un chemin | Terminale | `/recherche-chemin` |
| Détection d'un cycle | Terminale | `/detection-cycle` |
| Dijkstra — Plus court chemin pondéré (hors programme strict) | Terminale | `/dijkstra` |

### Arbres, arbres binaires et ABR
| Algorithme | Niveau | Route |
|---|---|---|
| BFS Arbre — Parcours en largeur | Terminale | `/bfs-arbre` |
| Hauteur d'un arbre binaire | Terminale | `/hauteur-arbre` |
| Taille d'un arbre binaire | Terminale | `/taille-arbre` |
| Parcours préfixe / infixe / suffixe | Terminale | `/parcours-profondeur-arbre` |
| Recherche dans un ABR | Terminale | `/abr-recherche` |
| Insertion dans un ABR | Terminale | `/abr-insertion` |

### Tris
| Algorithme | Complexité pire cas | Niveau | Route |
|---|---|---|---|
| Tri par Insertion | O(n²) — O(n) meilleur cas | Première | `/tri-insertion` |
| Tri par Sélection | O(n²) dans tous les cas | Première | `/tri-selection` |
| Tri Fusion | O(n log n) garanti | Terminale | `/tri-fusion` |

### Parcours séquentiel d'un tableau
| Algorithme | Niveau | Route |
|---|---|---|
| Recherche d'un extremum (max/min) | Première | `/extremum-search` |
| Recherche d'occurrence | Première | `/occurrence-search` |
| Calcul de la moyenne | Première | `/moyenne` |

### Recherche dans un tableau
| Algorithme | Niveau | Route |
|---|---|---|
| Recherche dichotomique | Première | `/recherche-dichotomique` |

### Structures de données
| Structure | Niveau | Route |
|---|---|---|
| Pile (Stack — LIFO) | Terminale | `/stack` |
| File (Queue — FIFO) | Terminale | `/queue` |

### Algorithmes gloutons
| Algorithme | Niveau | Route |
|---|---|---|
| Rendu de monnaie | Première | `/rendu-monnaie` |
| Problème du sac à dos | Première | `/sac-a-dos` |

### Recherche textuelle
| Algorithme | Niveau | Route |
|---|---|---|
| Boyer-Moore | Terminale | `/boyer-moore` |

### Intelligence artificielle
| Algorithme | Niveau | Route |
|---|---|---|
| k-NN — k plus proches voisins | Première | `/knn` |

---

## Algorithmes à implémenter

D'après les programmes officiels de spécialité NSI.

### Première

Tout l'algorithmique du programme de Première est couvert.

| Rubrique | Algorithme | Notes |
|---|---|---|
| Traitement de données en tables | Recherche dans une table, tri suivant une colonne | Optionnel : le programme autorise une fonction de tri intégrée |

### Terminale

| Rubrique | Algorithme | Notes |
|---|---|---|
| Programmation dynamique | Rendu de monnaie optimal | Contraste avec la version gloutonne |
| Programmation dynamique | Alignement de séquences | Exemple cité par le programme |
| Diviser pour régner | Rotation d'une image d'un quart de tour | Exemple cité, coût en mémoire constant |
| Structures de données | File implémentée avec deux piles | Distinguer interface et implémentation |
| Structures de données | Matrice d'adjacence ↔ listes de successeurs | Passer d'une représentation à une autre |

### Hors programme strict

| Algorithme | Notes |
|---|---|
| Récursivité — pile d'appels | Factorielle, Fibonacci… |
| Tri rapide (Quicksort) | Notion de pivot, O(n log n) en moyenne |

---

## Stack technique

- **React 19** + **React Router 7**
- **Vite 8** (build + HMR)
- **Cloudflare Workers** (fichiers statiques) — déploiement via `wrangler`
- Styles entièrement en inline JSX — pas de framework CSS
- Thème clair/sombre automatique (`prefers-color-scheme`)

## Commandes

```bash
npm run dev      # Serveur de développement (Vite HMR)
npm run build    # Build de production
npm run preview  # Aperçu local du build (Wrangler)
npm run lint     # ESLint
```

## Structure

```
src/
├── App.jsx             # Routes
├── Layout.jsx          # Nav dropdowns + thème clair/sombre
├── algorithms.js       # Registre central (id, label, route, catégorie, available)
├── themes.js           # Tokens de couleur clair/sombre
└── pages/
    ├── Home.jsx
    ├── BFS.jsx
    ├── DFS.jsx
    ├── RechercheChemin.jsx
    ├── DetectionCycle.jsx
    ├── Dijkstra.jsx
    ├── BFSArbre.jsx
    ├── HauteurArbre.jsx      # hauteur et taille (prop mode)
    ├── ParcoursArbre.jsx
    ├── ArbreBinaireRecherche.jsx  # recherche et insertion (prop mode)
    ├── TriInsertion.jsx
    ├── TriSelection.jsx
    ├── TriFusion.jsx
    ├── ExtremumSearch.jsx
    ├── OccurrenceSearch.jsx
    ├── Moyenne.jsx
    ├── RechercheDichotomique.jsx
    ├── Stack.jsx
    ├── Queue.jsx
    ├── RenduMonnaie.jsx
    ├── SacADos.jsx
    ├── BoyerMoore.jsx
    └── KNN.jsx
```

## Licence

[MIT](LICENSE) © 2026 Stanis Humez — libre réutilisation, y compris en classe.
