# Visualiseur d'algorithmes NSI

Outil pédagogique interactif pour visualiser des algorithmes et structures de données du programme de Terminale NSI, avec mise en évidence du code Python correspondant.

## Contenu disponible

**Parcours de graphes**
- BFS — Parcours en Largeur (Breadth-First Search)
- DFS — Parcours en Profondeur (Depth-First Search)

**Structures de données**
- Stack — La Pile (LIFO)
- Queue — La File (FIFO)

**Parcours séquentiel d'un tableau**
- Recherche d'Occurrence — Parcours séquentiel
- Recherche d'un Extremum — Maximum / Minimum

**Recherche textuelle**
- Boyer-Moore — Recherche de Motif

## Algorithmes à connaître

Voici la liste stricte et exhaustive des algorithmes inscrits au Bulletin Officiel (BO) du programme de NSI, qu'il faut savoir comprendre, tracer et implémenter en Python pour le Baccalauréat.

### Classe de Première

**1. Parcours séquentiel d'un tableau**
* Recherche d'une occurrence.
* Recherche d'un extremum (minimum ou maximum).
* Calcul d'une moyenne.

**2. Algorithmes de tri (complexité quadratique)**
* Tri par sélection.
* Tri par insertion.

**3. Algorithmique avancée (bases)**
* **Recherche dichotomique :** Recherche d'une valeur dans un tableau trié.
* **Algorithmes gloutons :** Résolution approchée de problèmes d'optimisation (ex: problème du rendu de monnaie, problème du sac à dos).
* **Intelligence Artificielle :** Algorithme des *k* plus proches voisins (k-NN).

---

### Classe de Terminale

**1. Méthode "Diviser pour régner"**
* Tri fusion.
* Rotation d'une image bitmap d'un quart de tour.

**2. Programmation dynamique**
* Résolution de problèmes avec mémorisation pour éviter les calculs redondants (ex: rendu de monnaie exact, alignement de séquences).

**3. Recherche textuelle**
* Algorithme de Boyer-Moore pour la recherche d'un motif dans un texte.

**4. Algorithmes sur les Arbres Binaires et ABR**
* Calcul de la taille et de la hauteur d'un arbre.
* Parcours d'arbres en profondeur (préfixe, infixe, suffixe/postfixe).
* Parcours d'arbres en largeur.
* Recherche d'une clé dans un Arbre Binaire de Recherche (ABR).
* Insertion d'une clé dans un ABR.

**5. Algorithmes sur les Graphes**
* Parcours en profondeur (DFS).
* Parcours en largeur (BFS).
* Repérage de la présence de cycles dans un graphe.
* Recherche de chemin (souvent lié à l'algorithme de Dijkstra via l'étude du protocole de routage OSPF).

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
