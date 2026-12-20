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
| Tri Rapide (hors programme strict) | O(n log n) moyen — O(n²) pire cas | Terminale | `/tri-rapide` |

### Parcours séquentiel d'un tableau
| Algorithme | Niveau | Route |
|---|---|---|
| Recherche d'un extremum (max/min) | Première | `/extremum-search` |
| Recherche d'occurrence | Première | `/occurrence-search` |
| Calcul de la moyenne | Première | `/moyenne` |

### Traitement de données en tables
| Algorithme | Niveau | Route |
|---|---|---|
| Recherche dans une table (critères and / or / not) | Première | `/table-recherche` |
| Tri d'une table suivant une colonne (`sorted`, `key`) | Première | `/table-tri` |

### Recherche dans un tableau
| Algorithme | Niveau | Route |
|---|---|---|
| Recherche dichotomique | Première | `/recherche-dichotomique` |

### Structures de données
| Structure | Niveau | Route |
|---|---|---|
| Pile (Stack — LIFO) | Terminale | `/stack` |
| File (Queue — FIFO) | Terminale | `/queue` |
| File implémentée avec deux piles | Terminale | `/file-deux-piles` |
| Représentations d'un graphe (matrice ↔ listes) | Terminale | `/representations-graphe` |

### Algorithmes gloutons
| Algorithme | Niveau | Route |
|---|---|---|
| Rendu de monnaie | Première | `/rendu-monnaie` |
| Problème du sac à dos | Première | `/sac-a-dos` |

### Programmation dynamique
| Algorithme | Niveau | Route |
|---|---|---|
| Rendu de monnaie optimal | Terminale | `/rendu-monnaie-dynamique` |
| Alignement de séquences | Terminale | `/alignement-sequences` |

### Récursivité et diviser pour régner
| Algorithme | Niveau | Route |
|---|---|---|
| Récursivité — factorielle, Fibonacci, pile d'appels | Terminale | `/recursivite` |
| Rotation d'une image d'un quart de tour | Terminale | `/rotation-image` |

Le tri fusion, autre exemple de « diviser pour régner », est rangé avec les tris.

### Recherche textuelle
| Algorithme | Niveau | Route |
|---|---|---|
| Boyer-Moore | Terminale | `/boyer-moore` |

### Intelligence artificielle
| Algorithme | Niveau | Route |
|---|---|---|
| k-NN — k plus proches voisins | Première | `/knn` |

---

## Couverture des programmes

D'après les programmes officiels de spécialité NSI.

### Première

Tout l'algorithmique du programme de Première est couvert, y compris le traitement de données en tables.

### Terminale

Tout l'algorithmique du programme de Terminale est couvert.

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
.
├── src/
│   ├── main.jsx               # Point d'entrée (BrowserRouter)
│   ├── App.jsx                # Routes
│   ├── Layout.jsx             # Barre de menus (un menu par libellé court) + thème clair/sombre
│   ├── algorithms.js          # Registre central : id, label, route, catégorie, niveau
│   ├── themes.js              # Tokens de couleur clair/sombre
│   └── pages/                 # Une page autonome par algorithme
│       ├── Home.jsx
│       │
│       │   # Graphes
│       ├── BFS.jsx
│       ├── DFS.jsx
│       ├── RechercheChemin.jsx
│       ├── DetectionCycle.jsx
│       ├── Dijkstra.jsx
│       │
│       │   # Structures
│       ├── Stack.jsx
│       ├── Queue.jsx
│       ├── FileDeuxPiles.jsx
│       ├── RepresentationsGraphe.jsx
│       │
│       │   # Tableaux
│       ├── ExtremumSearch.jsx
│       ├── OccurrenceSearch.jsx
│       ├── Moyenne.jsx
│       ├── TableDonnees.jsx          # recherche et tri (prop mode)
│       │
│       │   # Recherche
│       ├── RechercheDichotomique.jsx
│       │
│       │   # Tris
│       ├── TriInsertion.jsx
│       ├── TriSelection.jsx
│       ├── TriFusion.jsx
│       ├── TriRapide.jsx
│       │
│       │   # Texte
│       ├── BoyerMoore.jsx
│       │
│       │   # Arbres
│       ├── BFSArbre.jsx
│       ├── HauteurArbre.jsx          # hauteur et taille (prop mode)
│       ├── ParcoursArbre.jsx
│       ├── ArbreBinaireRecherche.jsx # recherche et insertion (prop mode)
│       │
│       │   # Gloutons
│       ├── RenduMonnaie.jsx
│       ├── SacADos.jsx
│       │
│       │   # IA
│       ├── KNN.jsx
│       │
│       │   # Dynamique
│       ├── RenduMonnaieDynamique.jsx
│       ├── AlignementSequences.jsx
│       │
│       │   # Récursivité
│       ├── Recursivite.jsx
│       └── RotationImage.jsx
├── public/                    # favicon et icônes
├── docs/screenshot.png        # Capture affichée dans ce README
├── wrangler.jsonc             # Déploiement Cloudflare Workers (fichiers statiques)
├── CLAUDE.md                  # Guide du dépôt pour Claude Code
└── LICENSE                    # MIT
```

## Licence

[MIT](LICENSE) © 2026 Stanis Humez — libre réutilisation, y compris en classe.
