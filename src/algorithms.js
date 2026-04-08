export const ALGORITHMS = [
  {
    id: "bfs",
    label: "Parcours en Largeur",
    sublabel: "BFS",
    path: "/bfs",
    description: "Exploration d'un graphe niveau par niveau à l'aide d'une file d'attente.",
    category: "Parcours de graphes",
    available: true,
  },
  {
    id: "dfs",
    label: "Parcours en Profondeur",
    sublabel: "DFS",
    path: "/dfs",
    description: "Exploration récursive d'un graphe en suivant chaque branche jusqu'au bout.",
    category: "Parcours de graphes",
    available: true,
  },
  {
    id: "dijkstra",
    label: "Plus Court Chemin",
    sublabel: "Dijkstra",
    path: "/dijkstra",
    description: "Calcul du chemin le plus court depuis une source dans un graphe pondéré.",
    category: "Parcours de graphes",
    available: false,
  },
];
