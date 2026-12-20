import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

// Graphe pondéré non orienté. Les poids sont choisis pour que le chemin direct
// ne soit pas toujours le plus court (A→B coûte 4, mais A→C→B coûte 3).
const NODES = [
  { id: "A", x: 60,  y: 200 },
  { id: "B", x: 210, y: 70  },
  { id: "C", x: 210, y: 330 },
  { id: "D", x: 390, y: 70  },
  { id: "E", x: 390, y: 330 },
  { id: "F", x: 540, y: 200 },
];

const EDGES = [
  ["A", "B", 4], ["A", "C", 2], ["B", "C", 1], ["B", "D", 5], ["C", "D", 8],
  ["C", "E", 10], ["D", "E", 2], ["D", "F", 6], ["E", "F", 2],
];

const ADJ = Object.fromEntries(NODES.map(n => [n.id, []]));
for (const [a, b, w] of EDGES) { ADJ[a].push([b, w]); ADJ[b].push([a, w]); }
for (const id in ADJ) ADJ[id].sort(([x], [y]) => x.localeCompare(y));

const START = "A";
const fmt = (d) => (d === Infinity ? "∞" : String(d));

function buildSteps() {
  const steps = [];
  const dist = Object.fromEntries(NODES.map(n => [n.id, Infinity]));
  const pred = { [START]: null };
  const done = new Set();
  dist[START] = 0;

  const add = (o) => steps.push({
    dist: { ...dist }, pred: { ...pred }, done: new Set(done),
    current: null, neighbor: null, ...o,
  });

  add({
    phase: "init",
    description: `Toutes les distances valent ∞ sauf celle du départ : dist[${START}] = 0. Tous les sommets sont à traiter.`,
  });

  while (done.size < NODES.length) {
    const u = NODES.map(n => n.id).filter(id => !done.has(id))
      .sort((x, y) => dist[x] - dist[y] || x.localeCompare(y))[0];
    done.add(u);
    add({
      phase: "select", current: u,
      description: `Parmi les sommets à traiter, "${u}" a la plus petite distance provisoire (${fmt(dist[u])}). Aucun autre chemin ne peut faire mieux, car les poids sont positifs : sa distance est définitive.`,
    });

    for (const [v, w] of ADJ[u]) {
      const alt = dist[u] + w;
      if (alt < dist[v]) {
        const before = dist[v];
        dist[v] = alt;
        pred[v] = u;
        add({
          phase: "update", current: u, neighbor: v,
          description: `Passer par "${u}" pour aller à "${v}" coûte ${dist[u]} + ${w} = ${alt} < ${fmt(before)} : on améliore, dist[${v}] = ${alt} et pred[${v}] = ${u}.`,
        });
      } else {
        add({
          phase: "skip", current: u, neighbor: v,
          description: done.has(v)
            ? `"${v}" est déjà traité : sa distance ${dist[v]} est définitive (${dist[u]} + ${w} = ${alt} n'est pas plus petit).`
            : `Passer par "${u}" pour aller à "${v}" coûte ${dist[u]} + ${w} = ${alt} ≥ ${dist[v]} : ce n'est pas mieux, on ne change rien.`,
        });
      }
    }
  }

  add({
    phase: "done",
    description: `Tous les sommets sont traités. Les arêtes surlignées (pred) forment l'arbre des plus courts chemins depuis ${START}. Par exemple, pour F : ${pathTo(pred, "F").join(" → ")} (distance ${dist.F}).`,
  });
  return steps;
}

function pathTo(pred, target) {
  const path = [];
  for (let s = target; s !== null && s !== undefined; s = pred[s]) path.unshift(s);
  return path;
}

const STEPS = buildSteps();

const CODE_LINES = [
  "def dijkstra(graphe, depart):",
  "    dist = {s: float('inf') for s in graphe}",
  "    dist[depart] = 0",
  "    pred = {depart: None}",
  "    a_traiter = set(graphe)",
  "    while a_traiter:",
  "        u = min(a_traiter, key=lambda s: dist[s])",
  "        a_traiter.remove(u)              # distance définitive",
  "        for v, poids in graphe[u].items():",
  "            if dist[u] + poids < dist[v]:",
  "                dist[v] = dist[u] + poids",
  "                pred[v] = u",
  "    return dist, pred",
];

const PHASE_LINES = {
  init:   [2, 3, 4, 5],
  select: [6, 7, 8],
  update: [9, 10, 11, 12],
  skip:   [9, 10],
  done:   [13],
};

const PHASE_LABELS = {
  init:   "Initialisation",
  select: "Choisir le plus proche",
  update: "Relâcher : amélioration",
  skip:   "Relâcher : pas mieux",
  done:   "Terminé ✓",
};

const TREE_COLOR = "#22d3ee";

const PHASE_COLORS = {
  init:   "#64748b",
  select: "#f59e0b",
  update: "#a78bfa",
  skip:   "#f43f5e",
  done:   TREE_COLOR,
};

function nodeColor(id, step, T) {
  const { phase, current, neighbor, done, dist } = step;
  if (id === neighbor) return phase === "update" ? "#a78bfa" : "#f43f5e";
  if (id === current) return "#f59e0b";
  if (done.has(id)) return "#4ade80";
  if (dist[id] !== Infinity) return "#60a5fa";
  return T.nodeUnvisited;
}

function edgeStyle(a, b, step, T) {
  const { phase, current, neighbor, pred } = step;
  if ((current === a && neighbor === b) || (current === b && neighbor === a)) {
    return { color: phase === "update" ? "#a78bfa" : "#f43f5e", width: 4 };
  }
  if (pred[a] === b || pred[b] === a) {
    return phase === "done" ? { color: TREE_COLOR, width: 5 } : { color: T.edgeVisited, width: 3 };
  }
  return { color: T.edgeDefault, width: 2 };
}

export default function Dijkstra() {
  const { T } = useOutletContext();
  const [step, setStep] = useState(0);

  const next = useCallback(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), []);
  const prev = useCallback(() => setStep(s => Math.max(s - 1, 0)), []);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev]);

  const current = STEPS[step];
  const last = STEPS.length - 1;
  const progress = (step / last) * 100;
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };
  const cell = { padding: "4px 8px", textAlign: "center" };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Plus Court Chemin
          <span style={{ color: T.accent, marginLeft: 10 }}>Dijkstra</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>graphe pondéré à poids positifs · lien avec le routage OSPF (hors programme strict)</div>
      </div>

      {/* Contrôles */}
      <div style={{ marginBottom: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <div style={{ width: "100%", background: T.progressBg, borderRadius: 999, height: 4, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg, #3b82f6, #8b5cf6)", borderRadius: 999, transition: "width 0.3s" }}/>
        </div>
        <div style={{ fontSize: 12, color: T.textSecondary }}>Étape {step + 1} / {STEPS.length}</div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
          <button onClick={() => setStep(0)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>⏮ Début</button>
          <button onClick={prev} disabled={step === 0} style={{ background: step === 0 ? T.btnPrevDisabled.bg : T.btnPrevEnabled.bg, border: `1px solid ${step === 0 ? T.btnPrevDisabled.border : T.btnPrevEnabled.border}`, color: step === 0 ? T.btnPrevDisabled.color : T.btnPrevEnabled.color, borderRadius: 8, padding: "10px 24px", cursor: step === 0 ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace" }}>← Préc.</button>
          <button onClick={next} disabled={step === last} style={{ background: step === last ? T.btnNextDisabled.bg : "linear-gradient(135deg, #2563eb, #7c3aed)", border: "none", color: step === last ? T.btnNextDisabled.color : "#fff", borderRadius: 8, padding: "10px 28px", cursor: step === last ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace", boxShadow: step === last ? "none" : "0 0 20px #3b82f644" }}>Suiv. →</button>
          <button onClick={() => setStep(last)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>Fin ⏭</button>
        </div>
        <div style={{ fontSize: 11, color: T.textSecondary, letterSpacing: 1 }}>← → ou Espace pour naviguer</div>
      </div>

      {/* Contenu principal */}
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

        {/* Graphe */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 300px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Graphe pondéré · départ {START}</div>
          <svg viewBox="0 0 600 400" width="100%" style={{ display: "block", overflow: "visible" }}>
            {EDGES.map(([a, b, w]) => {
              const na = NODES.find(n => n.id === a);
              const nb = NODES.find(n => n.id === b);
              const { color, width } = edgeStyle(a, b, current, T);
              const mx = (na.x + nb.x) / 2, my = (na.y + nb.y) / 2;
              return (
                <g key={`${a}-${b}`}>
                  <line x1={na.x} y1={na.y} x2={nb.x} y2={nb.y} stroke={color} strokeWidth={width} strokeLinecap="round" style={{ transition: "stroke 0.3s" }} />
                  <rect x={mx - 13} y={my - 11} width={26} height={22} rx={6} fill={T.cardBg} stroke={color} strokeWidth={1} />
                  <text x={mx} y={my + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={T.textPrimary} fontFamily="'Courier New', monospace">{w}</text>
                </g>
              );
            })}
            {NODES.map(node => {
              const bg = nodeColor(node.id, current, T);
              const highlighted = node.id === current.current || node.id === current.neighbor;
              const d = current.dist[node.id];
              return (
                <g key={node.id}>
                  <circle cx={node.x} cy={node.y} r={28} fill={bg}
                    stroke={highlighted ? T.nodeBorderHighlight : T.nodeBorderDefault} strokeWidth={highlighted ? 3 : 1.5}
                    style={{ transition: "fill 0.3s, stroke 0.3s" }} />
                  <text x={node.x} y={node.y + 6} textAnchor="middle" fontSize={18} fontWeight={700}
                    fill={bg === T.nodeUnvisited ? T.nodeTextUnvisited : "#0f172a"} fontFamily="'Courier New', monospace">{node.id}</text>
                  <text x={node.x} y={node.y > 200 ? node.y + 50 : node.y - 38} textAnchor="middle" fontSize={14} fontWeight={700}
                    fill={current.done.has(node.id) ? "#4ade80" : T.accent} fontFamily="'Courier New', monospace">{fmt(d)}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Panneau droit */}
        <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>

          <div style={{ background: T.cardBg, border: `1px solid ${PHASE_COLORS[current.phase]}44`, borderLeft: `3px solid ${PHASE_COLORS[current.phase]}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
            <div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
          </div>

          <div style={{ ...panel, flex: 1 }}>
            <div style={panelTitle}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>

          <div style={panel}>
            <div style={panelTitle}>Distances</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "'Courier New', monospace", fontSize: 13, color: T.textBody }}>
              <thead>
                <tr style={{ color: T.textSecondary, fontSize: 11 }}>
                  <th style={cell}>sommet</th><th style={cell}>dist</th><th style={cell}>pred</th><th style={cell}>état</th>
                </tr>
              </thead>
              <tbody>
                {NODES.map(({ id }) => {
                  const hot = id === current.neighbor && current.phase === "update";
                  const isDone = current.done.has(id);
                  return (
                    <tr key={id} style={{ background: hot ? "#a78bfa33" : id === current.current ? "#f59e0b22" : "transparent", transition: "background 0.3s" }}>
                      <td style={{ ...cell, fontWeight: 700 }}>{id}</td>
                      <td style={{ ...cell, fontWeight: 700, color: isDone ? "#4ade80" : T.accent }}>{fmt(current.dist[id])}</td>
                      <td style={cell}>{id in current.pred ? (current.pred[id] ?? "None") : "—"}</td>
                      <td style={{ ...cell, fontSize: 11, color: isDone ? "#4ade80" : T.textSecondary }}>{isDone ? "définitif ✓" : "à traiter"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ ...panel, padding: "12px 16px" }}>
            <div style={{ ...panelTitle, marginBottom: 8 }}>Légende</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {[
                { bg: T.legendUnvisited.bg, border: T.legendUnvisited.border, label: "Distance encore infinie" },
                { bg: "#60a5fa", border: "#60a5fa", label: "Distance provisoire" },
                { bg: "#f59e0b", border: "#f59e0b", label: "Sommet choisi" },
                { bg: "#a78bfa", border: "#a78bfa", label: "Distance améliorée" },
                { bg: "#f43f5e", border: "#f43f5e", label: "Pas d'amélioration" },
                { bg: "#4ade80", border: "#4ade80", label: "Distance définitive" },
              ].map(({ bg, border, label }) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 14, height: 14, borderRadius: "50%", background: bg, border: `2px solid ${border}`, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: T.textBody }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Code Python */}
      <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
        <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Code Python</div>
        <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
          {CODE_LINES.map((line, i) => {
            const lineNum = i + 1;
            const isActive = PHASE_LINES[current.phase]?.includes(lineNum);
            const phaseColor = PHASE_COLORS[current.phase];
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
