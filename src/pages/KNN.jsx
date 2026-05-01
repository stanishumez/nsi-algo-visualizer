import { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext } from "react-router-dom";

// ── Données d'entraînement (coordonnées dans l'espace SVG 0-400 × 0-300) ──
const TRAINING_DATA = [
  { id: 0,  x: 75,  y: 70,  classe: "A" },
  { id: 1,  x: 125, y: 55,  classe: "A" },
  { id: 2,  x: 95,  y: 125, classe: "A" },
  { id: 3,  x: 160, y: 85,  classe: "A" },
  { id: 4,  x: 145, y: 148, classe: "A" },
  { id: 5,  x: 60,  y: 115, classe: "A" },
  { id: 6,  x: 195, y: 68,  classe: "A" },
  { id: 7,  x: 110, y: 170, classe: "A" },
  { id: 8,  x: 270, y: 180, classe: "B" },
  { id: 9,  x: 315, y: 155, classe: "B" },
  { id: 10, x: 248, y: 235, classe: "B" },
  { id: 11, x: 335, y: 220, classe: "B" },
  { id: 12, x: 295, y: 258, classe: "B" },
  { id: 13, x: 355, y: 185, classe: "B" },
  { id: 14, x: 282, y: 138, classe: "B" },
];

const DEFAULT_QUERY = { x: 210, y: 162 };
const DEFAULT_K     = 3;
const CLASS_COLORS  = { A: "#60a5fa", B: "#f472b6" };
const CLASS_BG      = { A: "#1e3a5f", B: "#500724" };

function euclidean(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function buildSteps(data, query, k) {
  const steps = [];
  const computed   = []; // ids computed so far
  const distMap    = {}; // id → dist

  steps.push({
    phase: "init",
    computed: [], computing: -1,
    sortedDists: [], neighbors: [],
    vote: {}, predicted: null,
    description: `Initialisation : ${data.length} points d'entraînement (Classe A et Classe B). Cliquez dans le graphique pour repositionner le point requête (◆). On cherchera les k=${k} plus proches voisins.`,
  });

  // ── Calcul des distances une par une ──
  for (const pt of data) {
    const d = Math.round(euclidean(pt, query) * 10) / 10;
    computed.push(pt.id);
    distMap[pt.id] = d;
    const dx = Math.round(pt.x - query.x);
    const dy = Math.round(pt.y - query.y);
    steps.push({
      phase: "compute",
      computed: [...computed], computing: pt.id,
      sortedDists: [], neighbors: [],
      vote: {}, predicted: null,
      description: `Distance vers P${pt.id} (Classe ${pt.classe}) :\n√((${pt.x}−${query.x})² + (${pt.y}−${query.y})²)\n= √(${dx * dx} + ${dy * dy}) ≈ ${d}`,
    });
  }

  // ── Tri ──
  const sortedDists = data
    .map(pt => ({ id: pt.id, classe: pt.classe, dist: distMap[pt.id] }))
    .sort((a, b) => a.dist - b.dist);

  steps.push({
    phase: "sort",
    computed: data.map(d => d.id), computing: -1,
    sortedDists: [...sortedDists], neighbors: [],
    vote: {}, predicted: null,
    description: `Tri des ${data.length} distances par ordre croissant. On va retenir les ${k} premiers.`,
  });

  // ── Sélection des k voisins ──
  const neighbors = sortedDists.slice(0, k).map(d => d.id);
  const kthDist   = sortedDists[k - 1].dist;

  steps.push({
    phase: "select",
    computed: data.map(d => d.id), computing: -1,
    sortedDists: [...sortedDists], neighbors,
    kthDist,
    vote: {}, predicted: null,
    description: `Sélection des k=${k} plus proches voisins (dans le cercle de rayon ${kthDist}). Les voisins sont : ${neighbors.map(id => `P${id}`).join(", ")}.`,
  });

  // ── Vote ──
  const vote = {};
  for (const id of neighbors) {
    const classe = data.find(d => d.id === id).classe;
    vote[classe] = (vote[classe] || 0) + 1;
  }
  steps.push({
    phase: "vote",
    computed: data.map(d => d.id), computing: -1,
    sortedDists: [...sortedDists], neighbors,
    kthDist,
    vote: { ...vote }, predicted: null,
    description: `Vote à la majorité parmi les ${k} voisins : ${Object.entries(vote).map(([c, v]) => `Classe ${c} = ${v} vote${v > 1 ? "s" : ""}`).join(", ")}.`,
  });

  // ── Résultat ──
  const predicted = Object.entries(vote).sort((a, b) => b[1] - a[1])[0][0];
  steps.push({
    phase: "result",
    computed: data.map(d => d.id), computing: -1,
    sortedDists: [...sortedDists], neighbors,
    kthDist,
    vote: { ...vote }, predicted,
    description: `Prédiction : le point requête (${query.x}, ${query.y}) est classé en Classe ${predicted} avec ${vote[predicted]} vote${vote[predicted] > 1 ? "s" : ""} sur ${k}.`,
  });

  return steps;
}

const CODE_LINES = [
  "def knn(données, requête, k):",
  "    distances = []",
  "    for point in données:",
  "        d = distance_euclidienne(point, requête)",
  "        distances.append((d, point.classe))",
  "    distances.sort(key=lambda x: x[0])",
  "    voisins = distances[:k]",
  "    votes = {}",
  "    for dist, classe in voisins:",
  "        votes[classe] = votes.get(classe, 0) + 1",
  "    return max(votes, key=votes.get)",
  "",
  "def distance_euclidienne(p1, p2):",
  "    return ((p1.x-p2.x)**2 + (p1.y-p2.y)**2) ** 0.5",
];

const PHASE_LINES = {
  init:    [1],
  compute: [3, 4, 5, 13, 14],
  sort:    [6],
  select:  [7],
  vote:    [8, 9, 10],
  result:  [11],
};

const PHASE_COLORS = {
  init:    "#64748b",
  compute: "#f59e0b",
  sort:    "#60a5fa",
  select:  "#a78bfa",
  vote:    "#f472b6",
  result:  "#22c55e",
};

const PHASE_LABELS = {
  init:    "Initialisation",
  compute: "Calcul des distances",
  sort:    "Tri par distance",
  select:  `Sélection des k voisins`,
  vote:    "Vote à la majorité",
  result:  "Prédiction",
};

// ── Composant graphique SVG ──────────────────────────────────────────────────
function ScatterPlot({ data, query, current, T, onClickSvg }) {
  const { phase, computed, computing, neighbors, kthDist } = current;
  const showRadius = (phase === "select" || phase === "vote" || phase === "result") && kthDist != null;

  const ptStyle = (pt) => {
    const isComputing = computing === pt.id;
    const isNeighbor  = neighbors.includes(pt.id);
    const isComputed  = computed.includes(pt.id);
    const base = CLASS_COLORS[pt.classe];
    if (phase === "init") return { fill: base, stroke: base, opacity: 1, r: 7 };
    if (isComputing)      return { fill: CLASS_BG[pt.classe], stroke: "#f59e0b", opacity: 1, r: 8 };
    if (isNeighbor)       return { fill: base, stroke: "#fff", opacity: 1, r: 9 };
    if (isComputed)       return { fill: base, stroke: base, opacity: 0.85, r: 7 };
    return { fill: "transparent", stroke: base, opacity: 0.3, r: 7 };
  };

  const computingPt = computing >= 0 ? data.find(d => d.id === computing) : null;

  return (
    <svg
      viewBox="0 0 420 310"
      style={{ width: "100%", cursor: "crosshair", display: "block" }}
      onClick={onClickSvg}
    >
      {/* Fond et axes */}
      <rect x={30} y={10} width={375} height={270} fill={T.pageBg} rx={6} />
      <line x1={30} y1={280} x2={405} y2={280} stroke={T.cardBorder} strokeWidth={1} />
      <line x1={30} y1={10}  x2={30}  y2={280} stroke={T.cardBorder} strokeWidth={1} />
      <text x={210} y={305} textAnchor="middle" fontSize={10} fill={T.textSecondary} fontFamily="monospace">Caractéristique 1</text>
      <text x={12} y={160} textAnchor="middle" fontSize={10} fill={T.textSecondary} fontFamily="monospace" transform="rotate(-90,12,160)">Caractéristique 2</text>

      {/* Graduations légères */}
      {[80, 160, 240, 320, 400].map(x => (
        <line key={x} x1={x} y1={10} x2={x} y2={280} stroke={T.cardBorder} strokeWidth={0.4} strokeDasharray="3,4" />
      ))}
      {[55, 110, 165, 220, 275].map(y => (
        <line key={y} x1={30} y1={y} x2={405} y2={y} stroke={T.cardBorder} strokeWidth={0.4} strokeDasharray="3,4" />
      ))}

      {/* Cercle de rayon kthDist autour du point requête */}
      {showRadius && (
        <circle
          cx={query.x} cy={query.y} r={kthDist}
          fill="none"
          stroke="#a78bfa"
          strokeWidth={1.5}
          strokeDasharray="6,4"
          opacity={0.6}
        />
      )}

      {/* Ligne vers le point en cours de calcul */}
      {computingPt && (
        <>
          <line
            x1={query.x} y1={query.y}
            x2={computingPt.x} y2={computingPt.y}
            stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="5,4"
          />
          <text
            x={(query.x + computingPt.x) / 2 + 6}
            y={(query.y + computingPt.y) / 2 - 6}
            fontSize={9} fill="#f59e0b" fontFamily="monospace"
          >
            {current.sortedDists.length === 0
              ? (() => {
                  const idx = current.computed.indexOf(computing);
                  const d = idx >= 0 ? (Math.round(euclidean(computingPt, query) * 10) / 10) : "";
                  return d;
                })()
              : ""
            }
          </text>
        </>
      )}

      {/* Anneaux de surbrillance des voisins */}
      {neighbors.map(id => {
        const pt = data.find(d => d.id === id);
        return (
          <circle key={`ring-${id}`}
            cx={pt.x} cy={pt.y} r={14}
            fill="none"
            stroke="#a78bfa"
            strokeWidth={2}
            opacity={0.6}
          />
        );
      })}

      {/* Points d'entraînement */}
      {data.map(pt => {
        const s = ptStyle(pt);
        return (
          <g key={pt.id}>
            <circle
              cx={pt.x} cy={pt.y} r={s.r}
              fill={s.fill} stroke={s.stroke}
              strokeWidth={computing === pt.id ? 2.5 : 1.5}
              opacity={s.opacity}
              style={{ transition: "opacity 0.2s, r 0.2s" }}
            />
            <text x={pt.x + 9} y={pt.y + 4} fontSize={8} fill={CLASS_COLORS[pt.classe]} fontFamily="monospace" opacity={s.opacity}>P{pt.id}</text>
          </g>
        );
      })}

      {/* Point requête (◆) */}
      <polygon
        points={`${query.x},${query.y - 11} ${query.x + 9},${query.y} ${query.x},${query.y + 11} ${query.x - 9},${query.y}`}
        fill="#1e1b4b" stroke="#a78bfa" strokeWidth={2}
      />
      <text x={query.x + 13} y={query.y + 4} fontSize={9} fill="#c4b5fd" fontFamily="monospace" fontWeight="bold">Requête</text>
    </svg>
  );
}

// ── Tableau de distances ─────────────────────────────────────────────────────
function DistanceTable({ sortedDists, neighbors, k, data, T }) {
  if (sortedDists.length === 0) return null;
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "monospace", fontSize: 12 }}>
        <thead>
          <tr style={{ color: T.textSecondary, fontSize: 10, letterSpacing: 2 }}>
            <th style={{ padding: "4px 8px", textAlign: "left", fontWeight: 400, textTransform: "uppercase" }}>Rang</th>
            <th style={{ padding: "4px 8px", textAlign: "left", fontWeight: 400, textTransform: "uppercase" }}>Point</th>
            <th style={{ padding: "4px 8px", textAlign: "left", fontWeight: 400, textTransform: "uppercase" }}>Classe</th>
            <th style={{ padding: "4px 8px", textAlign: "right", fontWeight: 400, textTransform: "uppercase" }}>Distance</th>
          </tr>
        </thead>
        <tbody>
          {sortedDists.map((d, i) => {
            const isNeighbor = neighbors.includes(d.id);
            const isKth = i === k - 1 && neighbors.length > 0;
            return (
              <tr key={d.id} style={{
                background: isNeighbor ? `${CLASS_BG[d.classe]}` : "transparent",
                borderBottom: isKth ? `2px dashed #a78bfa44` : `1px solid ${T.cardBorder}22`,
              }}>
                <td style={{ padding: "5px 8px", color: T.textSecondary }}>{i + 1}</td>
                <td style={{ padding: "5px 8px", color: T.textPrimary }}>P{d.id}</td>
                <td style={{ padding: "5px 8px" }}>
                  <span style={{ color: CLASS_COLORS[d.classe], fontWeight: 700 }}>Classe {d.classe}</span>
                </td>
                <td style={{ padding: "5px 8px", textAlign: "right", color: isNeighbor ? CLASS_COLORS[d.classe] : T.textSecondary, fontWeight: isNeighbor ? 700 : 400 }}>
                  {d.dist}
                  {isNeighbor && <span style={{ marginLeft: 4, fontSize: 10 }}>✓</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Composant principal ──────────────────────────────────────────────────────
export default function KNN() {
  const { T } = useOutletContext();
  const svgRef = useRef(null);

  const [k,       setK]       = useState(DEFAULT_K);
  const [query,   setQuery]   = useState(DEFAULT_QUERY);
  const [steps,   setSteps]   = useState(() => buildSteps(TRAINING_DATA, DEFAULT_QUERY, DEFAULT_K));
  const [stepIdx, setStepIdx] = useState(0);

  const rebuild = useCallback((q, kVal) => {
    setSteps(buildSteps(TRAINING_DATA, q, kVal));
    setStepIdx(0);
  }, []);

  const handleK = (kVal) => { setK(kVal); rebuild(query, kVal); };

  const handleSvgClick = useCallback((e) => {
    const svg  = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const scaleX = 420 / rect.width;
    const scaleY = 310 / rect.height;
    const x = Math.round(Math.max(35, Math.min(400, (e.clientX - rect.left) * scaleX)));
    const y = Math.round(Math.max(15, Math.min(275, (e.clientY - rect.top)  * scaleY)));
    const q = { x, y };
    setQuery(q);
    rebuild(q, k);
  }, [k, rebuild]);

  const next = useCallback(() => setStepIdx(s => Math.min(s + 1, steps.length - 1)), [steps.length]);
  const prev = useCallback(() => setStepIdx(s => Math.max(s - 1, 0)), []);

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft")                    { e.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev]);

  const current    = steps[stepIdx];
  const progress   = steps.length > 1 ? (stepIdx / (steps.length - 1)) * 100 : 100;
  const phaseColor = PHASE_COLORS[current.phase];
  const activeLines = PHASE_LINES[current.phase] ?? [];

  const showTable = ["sort", "select", "vote", "result"].includes(current.phase);
  const showComputed = current.phase === "compute";

  const inputStyle = {
    padding: "8px 12px", borderRadius: 7,
    border: `1px solid ${T.cardBorder}`,
    background: T.pageBg, color: T.textPrimary,
    fontFamily: "'Courier New', monospace", fontSize: 14,
    outline: "none",
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            k plus proches voisins
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>k-NN</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Terminale NSI · apprentissage supervisé · classification par vote majoritaire des k voisins les plus proches
          </div>
        </div>

        {/* Complexité */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Complexité</div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {[
              { cas: "Entraînement",    valeur: "O(1)",   detail: "Aucun apprentissage — on mémorise simplement les données", color: "#22c55e" },
              { cas: "Prédiction",      valeur: "O(n·d)", detail: "n points, d dimensions — calcul de toutes les distances", color: "#f59e0b" },
              { cas: "Espace mémoire",  valeur: "O(n·d)", detail: "Toutes les données doivent rester en mémoire", color: "#a78bfa" },
              { cas: "Choix de k",      valeur: "k impair", detail: "Évite les égalités dans le vote (k=1, 3, 5…)", color: "#60a5fa" },
            ].map(({ cas, valeur, detail, color }) => (
              <div key={cas} style={{ flex: "1 1 140px" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 2 }}>{cas}</div>
                <div style={{ fontSize: 17, fontWeight: 700, fontFamily: "monospace", color }}>{valeur}</div>
                <div style={{ fontSize: 11, color: T.textSecondary, marginTop: 2 }}>{detail}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, padding: "10px 12px", background: T.pageBg, borderRadius: 7, fontSize: 12, color: T.textBody, lineHeight: 1.6 }}>
            <strong style={{ color: T.textPrimary }}>Particularité :</strong> le k-NN est un algorithme <strong style={{ color: T.textPrimary }}>paresseux</strong> (lazy learning) — il ne construit aucun modèle à l'entraînement. Toute la charge de calcul est reportée à la prédiction. Plus k est petit, plus le classifieur est sensible au bruit ; plus k est grand, plus les frontières s'adoucissent.
          </div>
        </div>

        {/* Contrôle k */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20, display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>Valeur de k</div>
            <div style={{ display: "flex", gap: 8 }}>
              {[1, 3, 5, 7].map(kv => (
                <button
                  key={kv}
                  onClick={() => handleK(kv)}
                  style={{
                    padding: "7px 18px", borderRadius: 7, fontWeight: 700, fontSize: 15,
                    fontFamily: "monospace", cursor: "pointer",
                    border: `2px solid ${kv === k ? "#a78bfa" : T.cardBorder}`,
                    background: kv === k ? "#3b0764" : T.pageBg,
                    color: kv === k ? "#c4b5fd" : T.textSecondary,
                  }}
                >
                  {kv}
                </button>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 12, color: T.textSecondary, lineHeight: 1.5 }}>
            Cliquez dans le graphique pour repositionner le point requête ◆
          </div>
        </div>

        {/* Contrôles navigation */}
        <div style={{ marginBottom: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div style={{ width: "100%", background: T.progressBg, borderRadius: 999, height: 4, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg, #3b82f6, #8b5cf6)", borderRadius: 999, transition: "width 0.3s" }} />
          </div>
          <div style={{ fontSize: 12, color: T.textSecondary }}>Étape {stepIdx + 1} / {steps.length}</div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
            <button onClick={() => setStepIdx(0)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>⏮ Début</button>
            <button onClick={prev} disabled={stepIdx === 0} style={{ background: stepIdx === 0 ? T.btnPrevDisabled.bg : T.btnPrevEnabled.bg, border: `1px solid ${stepIdx === 0 ? T.btnPrevDisabled.border : T.btnPrevEnabled.border}`, color: stepIdx === 0 ? T.btnPrevDisabled.color : T.btnPrevEnabled.color, borderRadius: 8, padding: "10px 24px", cursor: stepIdx === 0 ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace" }}>← Préc.</button>
            <button onClick={next} disabled={stepIdx === steps.length - 1} style={{ background: stepIdx === steps.length - 1 ? T.btnNextDisabled.bg : "linear-gradient(135deg, #2563eb, #7c3aed)", border: "none", color: stepIdx === steps.length - 1 ? T.btnNextDisabled.color : "#fff", borderRadius: 8, padding: "10px 28px", cursor: stepIdx === steps.length - 1 ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace", boxShadow: stepIdx === steps.length - 1 ? "none" : "0 0 20px #3b82f644" }}>Suiv. →</button>
            <button onClick={() => setStepIdx(steps.length - 1)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>Fin ⏭</button>
          </div>
          <div style={{ fontSize: 11, color: T.textSecondary, letterSpacing: 1 }}>← → ou Espace pour naviguer</div>
        </div>

        {/* Contenu principal */}
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

          {/* Graphique */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "2 1 340px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 8, textTransform: "uppercase" }}>Espace des données</div>
            <ScatterPlot
              ref={svgRef}
              data={TRAINING_DATA}
              query={query}
              current={current}
              T={T}
              onClickSvg={handleSvgClick}
            />
            {/* Légende */}
            <div style={{ marginTop: 10, display: "flex", gap: 16, flexWrap: "wrap" }}>
              {Object.entries(CLASS_COLORS).map(([cls, color]) => (
                <div key={cls} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 12, height: 12, borderRadius: "50%", background: color }} />
                  <span style={{ fontSize: 11, color: T.textBody }}>Classe {cls}</span>
                </div>
              ))}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 12, height: 12, background: "#1e1b4b", border: "2px solid #a78bfa", transform: "rotate(45deg)" }} />
                <span style={{ fontSize: 11, color: T.textBody }}>Point requête</span>
              </div>
            </div>
          </div>

          {/* Panneau droit */}
          <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>

            {/* Phase */}
            <div style={{ background: T.cardBg, border: `1px solid ${phaseColor}44`, borderLeft: `3px solid ${phaseColor}`, borderRadius: 8, padding: "12px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
              <div style={{ color: phaseColor, fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
            </div>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: T.textBody, whiteSpace: "pre-line" }}>{current.description}</p>
            </div>

            {/* Vote / résultat */}
            {(current.phase === "vote" || current.phase === "result") && (
              <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Votes</div>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  {Object.entries(current.vote).map(([cls, v]) => (
                    <div key={cls} style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 2 }}>Classe {cls}</div>
                      <div style={{ fontSize: 28, fontWeight: 700, color: CLASS_COLORS[cls], fontFamily: "monospace" }}>{v}</div>
                    </div>
                  ))}
                </div>
                {current.predicted && (
                  <div style={{ marginTop: 14, padding: "10px 12px", background: CLASS_BG[current.predicted], border: `2px solid ${CLASS_COLORS[current.predicted]}`, borderRadius: 8, textAlign: "center" }}>
                    <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 4 }}>PRÉDICTION</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: CLASS_COLORS[current.predicted], fontFamily: "monospace" }}>Classe {current.predicted}</div>
                  </div>
                )}
              </div>
            )}

            {/* Points calculés (phase compute) */}
            {showComputed && (
              <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", maxHeight: 160, overflowY: "auto" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>Distances calculées</div>
                {current.computed.map(id => {
                  const pt = TRAINING_DATA.find(d => d.id === id);
                  const d  = Math.round(euclidean(pt, query) * 10) / 10;
                  return (
                    <div key={id} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: `1px solid ${T.cardBorder}22`, fontSize: 12, fontFamily: "monospace" }}>
                      <span style={{ color: CLASS_COLORS[pt.classe] }}>P{id} ({pt.classe})</span>
                      <span style={{ color: T.textSecondary }}>{d}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Tableau de distances */}
        {showTable && (
          <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>
              Distances triées {current.neighbors.length > 0 ? `— k=${k} voisins sélectionnés` : ""}
            </div>
            <DistanceTable
              sortedDists={current.sortedDists}
              neighbors={current.neighbors}
              k={k}
              data={TRAINING_DATA}
              T={T}
            />
          </div>
        )}

        {/* Code Python */}
        <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Code Python</div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
            {CODE_LINES.map((line, i) => {
              const lineNum  = i + 1;
              const isActive = activeLines.includes(lineNum);
              return (
                <div key={i} style={{
                  display: "flex", alignItems: "center",
                  background: isActive ? `${phaseColor}28` : "transparent",
                  borderLeft: `3px solid ${isActive ? phaseColor : "transparent"}`,
                  borderRadius: "0 4px 4px 0",
                  transition: "background 0.25s, border-color 0.25s",
                  minHeight: "1.9em",
                }}>
                  <span style={{ minWidth: 36, paddingLeft: 8, color: T.textSecondary, fontSize: 11, userSelect: "none", flexShrink: 0 }}>{lineNum}</span>
                  <span style={{ paddingLeft: 4, paddingRight: 16, color: isActive ? T.textPrimary : T.textBody, whiteSpace: "pre" }}>{line || " "}</span>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
