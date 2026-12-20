import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./Layout.jsx";
import Home from "./pages/Home.jsx";
import BFS from "./pages/BFS.jsx";
import DFS from "./pages/DFS.jsx";
import RechercheChemin from "./pages/RechercheChemin.jsx";
import DetectionCycle from "./pages/DetectionCycle.jsx";
import Stack from "./pages/Stack.jsx";
import Queue from "./pages/Queue.jsx";
import BoyerMoore from "./pages/BoyerMoore.jsx";
import OccurrenceSearch from "./pages/OccurrenceSearch.jsx";
import ExtremumSearch from "./pages/ExtremumSearch.jsx";
import Moyenne from "./pages/Moyenne.jsx";
import HauteurArbre from "./pages/HauteurArbre.jsx";
import ParcoursArbre from "./pages/ParcoursArbre.jsx";
import ArbreBinaireRecherche from "./pages/ArbreBinaireRecherche.jsx";
import Dijkstra from "./pages/Dijkstra.jsx";
import RenduMonnaieDynamique from "./pages/RenduMonnaieDynamique.jsx";
import AlignementSequences from "./pages/AlignementSequences.jsx";
import RotationImage from "./pages/RotationImage.jsx";
import Recursivite from "./pages/Recursivite.jsx";
import TriRapide from "./pages/TriRapide.jsx";
import TableDonnees from "./pages/TableDonnees.jsx";
import FileDeuxPiles from "./pages/FileDeuxPiles.jsx";
import RepresentationsGraphe from "./pages/RepresentationsGraphe.jsx";
import TriInsertion from "./pages/TriInsertion.jsx";
import TriSelection from "./pages/TriSelection.jsx";
import TriFusion from "./pages/TriFusion.jsx";
import KNN from "./pages/KNN.jsx";
import BFSArbre from "./pages/BFSArbre.jsx";
import RenduMonnaie from "./pages/RenduMonnaie.jsx";
import SacADos from "./pages/SacADos.jsx";
import RechercheDichotomique from "./pages/RechercheDichotomique.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="bfs" element={<BFS />} />
        <Route path="dfs" element={<DFS />} />
        <Route path="recherche-chemin" element={<RechercheChemin />} />
        <Route path="detection-cycle" element={<DetectionCycle />} />
        <Route path="stack" element={<Stack />} />
        <Route path="queue" element={<Queue />} />
        <Route path="boyer-moore" element={<BoyerMoore />} />
        <Route path="occurrence-search" element={<OccurrenceSearch />} />
        <Route path="extremum-search" element={<ExtremumSearch />} />
        <Route path="moyenne" element={<Moyenne />} />
        <Route path="hauteur-arbre" element={<HauteurArbre key="hauteur" mode="hauteur" />} />
        <Route path="taille-arbre" element={<HauteurArbre key="taille" mode="taille" />} />
        <Route path="parcours-profondeur-arbre" element={<ParcoursArbre />} />
        <Route path="abr-recherche" element={<ArbreBinaireRecherche key="recherche" mode="recherche" />} />
        <Route path="abr-insertion" element={<ArbreBinaireRecherche key="insertion" mode="insertion" />} />
        <Route path="dijkstra" element={<Dijkstra />} />
        <Route path="rendu-monnaie-dynamique" element={<RenduMonnaieDynamique />} />
        <Route path="alignement-sequences" element={<AlignementSequences />} />
        <Route path="rotation-image" element={<RotationImage />} />
        <Route path="recursivite" element={<Recursivite />} />
        <Route path="tri-rapide" element={<TriRapide />} />
        <Route path="table-recherche" element={<TableDonnees key="recherche" mode="recherche" />} />
        <Route path="table-tri" element={<TableDonnees key="tri" mode="tri" />} />
        <Route path="file-deux-piles" element={<FileDeuxPiles />} />
        <Route path="representations-graphe" element={<RepresentationsGraphe />} />
        <Route path="tri-insertion" element={<TriInsertion />} />
        <Route path="tri-selection" element={<TriSelection />} />
        <Route path="tri-fusion" element={<TriFusion />} />
        <Route path="knn" element={<KNN />} />
        <Route path="bfs-arbre" element={<BFSArbre />} />
        <Route path="rendu-monnaie" element={<RenduMonnaie />} />
        <Route path="sac-a-dos" element={<SacADos />} />
        <Route path="recherche-dichotomique" element={<RechercheDichotomique />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
