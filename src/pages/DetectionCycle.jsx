import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

// Deux graphes qui ne diffèrent que par l'arête D–G : avec elle, B–D–G–E forme un cycle.
const NODES = [
  { id: "A", x: 300, y: 60  },
  { id: "B", x: 170, y: 190 },
  { id: "C", x: 430, y: 190 },
  { id: "D", x: 80,  y: 330 },
  { id: "E", x: 260, y: 330 },
  { id: "F", x: 430, y: 330 },
  { id: "G", x: 170, y: 460 },
];

const BASE_EDGES = [["A","B"], ["A","C"], ["B","D"], ["B","E"], ["C","F"], ["E","G"]];

function makeGraph(edges) {
  const adj = Object.fromEntries(NODES.map(n => [n.id, []]));
  for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
  for (const id in adj) adj[id].sort();
  return { edges, adj };
}

const GRAPHS = {
  cycle:   { label: "Avec cycle", ...makeGraph([...BASE_EDGES, ["D","G"]]) },
  noCycle: { label: "Sans cycle", ...makeGraph(BASE_EDGES) },
};

const START = "A";

// Parcours en profondeur récursif : un voisin déjà visité qui n'est pas
// le parent du sommet courant signale un cycle (graphe non orienté).
function buildSteps(graph) {
  const steps = [];
  const visited = new Set();
  const finished = new Set();
  const stack = [];   // pile d'appels : [{ s, p }]
  const tree = [];    // arêtes empruntées par le parcours

  const snap = (o) => ({
    stack: stack.map(f => ({ ...f })), visited: new Set(visited), finished: new Set(finished),
    tree: [...tree], current: null, neighbor: null, cycle: [], ...o,
  });
  const fmt = (p) => (p === null ? "None" : `"${p}"`);

  steps.push(snap({
    phase: "init",
    description: `On lance explorer("${START}", None). Le principe : dans un graphe non orienté, retomber sur un sommet déjà visité qui n'est pas celui d'où l'on vient signifie qu'il existe un second chemin vers lui, donc un cycle.`,
  }));

  function explorer(s, p) {
    stack.push({ s, p });
    visited.add(s);
    if (p !== null) tree.push([p, s]);
    steps.push(snap({
      phase: "call", current: s,
      description: `Appel explorer("${s}", ${fmt(p)}) : on marque "${s}" visité. Ses voisins : ${graph.adj[s].join(", ")}.`,
    }));

    for (const v of graph.adj[s]) {
      if (!visited.has(v)) {
        steps.push(snap({
          phase: "descend", current: s, neighbor: v,
          description: `"${v}" n'est pas visité → appel récursif explorer("${v}", "${s}").`,
        }));
        if (explorer(v, s)) return true;
      } else if (v !== p) {
        const names = stack.map(f => f.s);
        const cycle = names.slice(names.indexOf(v));
        steps.push(snap({
          phase: "cycle", current: s, neighbor: v, cycle,
          description: `"${v}" est déjà visité et ce n'est pas le parent de "${s}" (${fmt(p)}). On a atteint "${v}" par deux chemins différents : cycle ${[...cycle, v].join(" → ")} !`,
        }));
        return true;
      } else {
        steps.push(snap({
          phase: "parent", current: s, neighbor: v,
          description: `"${v}" est déjà visité, mais c'est le parent de "${s}" : c'est l'arête par laquelle on vient d'arriver. Pas de cycle ici.`,
        }));
      }
    }

    stack.pop();
    finished.add(s);
    const caller = stack.length ? stack[stack.length - 1].s : null;
    steps.push(snap({
      phase: "return", current: caller,
      description: `Tous les voisins de "${s}" sont traités sans trouver de cycle : explorer("${s}") renvoie False${caller ? ` et on revient dans explorer("${caller}")` : ""}.`,
    }));
    return false;
  }

  const found = explorer(START, null);
  const last = steps[steps.length - 1];
  steps.push(snap({
    phase: "done", stack: found ? last.stack : [], cycle: last.cycle,
    description: found
      ? `True remonte de chaque appel jusqu'au premier : le graphe contient un cycle (${[...last.cycle, last.cycle[0]].join(" → ")}).`
      : `Le premier appel renvoie False : tous les sommets ont été visités sans jamais retomber sur un sommet déjà vu autrement que par son parent. Le graphe n'a pas de cycle, c'est un arbre.`,
  }));

  return steps;
}

const CODE_LINES = [
  "def a_un_cycle(graphe, depart):",
  "    visites = set()",
  "",
  "    def explorer(sommet, parent):",
  "        visites.add(sommet)",
  "        for voisin in graphe[sommet]:",
  "            if voisin not in visites:",
  "                if explorer(voisin, sommet):",
  "                    return True",
  "            elif voisin != parent:",
  "                return True   # déjà visité, pas le parent → cycle",
  "        return False",
  "",
  "    return explorer(depart, None)",
];

// Phase → numéros de lignes à surligner (1-indexé)
const PHASE_LINES = {
  init:    [2, 14],
  call:    [4, 5],
  descend: [6, 7, 8],
  parent:  [6, 10],
  cycle:   [10, 11],
  return:  [12],
  done:    [14],
};

const PHASE_LABELS = {
  init:    "Initialisation",
  call:    "Appel récursif",
  descend: "Voisin non visité",
  parent:  "Voisin = parent",
  cycle:   "Cycle détecté !",
  return:  "Retour False",
  done:    "Terminé ✓",
};

const CYCLE_COLOR = "#f43f5e";

const PHASE_COLORS = {
  init:    "#64748b",
  call:    "#f59e0b",
  descend: "#a78bfa",
  parent:  "#94a3b8",
  cycle:   CYCLE_COLOR,
  return:  "#4ade80",
  done:    "#4ade80",
};

function nodeColor(id, step, T) {
  const { current, neighbor, stack, finished, cycle } = step;
  if (cycle.includes(id)) return CYCLE_COLOR;
  if (id === neighbor) return "#a78bfa";
  if (id === current) return "#f59e0b";
  if (stack.some(f => f.s === id)) return "#60a5fa";
  if (finished.has(id)) return "#4ade80";
  return T.nodeUnvisited;
}

function edgeColor(a, b, step, T) {
  const { current, neighbor, tree, cycle } = step;
  const same = (x, y) => (x === a && y === b) || (x === b && y === a);
  for (let i = 0; i < cycle.length; i++) {
    if (cycle.length > 1 && same(cycle[i], cycle[(i + 1) % cycle.length])) return CYCLE_COLOR;
  }
  if (same(current, neighbor)) return "#f59e0b";
  if (tree.some(([x, y]) => same(x, y))) return T.edgeVisited;
  return T.edgeDefault;
}

export default function DetectionCycle() {
  const { T } = useOutletContext();
  const [graphId, setGraphId] = useState("cycle");
  const [step, setStep] = useState(0);
  const graph = GRAPHS[graphId];
  const steps = useMemo(() => buildSteps(GRAPHS[graphId]), [graphId]);

  const next = useCallback(() => setStep(s => Math.min(s + 1, steps.length - 1)), [steps]);
  const prev = useCallback(() => setStep(s => Math.max(s - 1, 0)), []);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev]);

  const chooseGraph = (id) => { setGraphId(id); setStep(0); };

  const current = steps[step];
  const progress = (step / (steps.length - 1)) * 100;
  const last = steps.length - 1;
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Détection d'un Cycle
          <span style={{ color: T.accent, marginLeft: 10 }}>DFS récursif</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>graphe non orienté · un voisin déjà visité qui n'est pas le parent signale un cycle</div>
      </div>

      {/* Choix du graphe */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16 }}>
        {Object.entries(GRAPHS).map(([id, g]) => (
          <button key={id} onClick={() => chooseGraph(id)} style={{
            background: graphId === id ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
            color: graphId === id ? "#fff" : T.btnPrevEnabled.color,
            border: `1px solid ${graphId === id ? "transparent" : T.btnPrevEnabled.border}`,
            borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
          }}>{g.label}</button>
        ))}
      </div>

      {/* Contrôles */}
      <div style={{ marginBottom: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <div style={{ width: "100%", background: T.progressBg, borderRadius: 999, height: 4, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg, #3b82f6, #8b5cf6)", borderRadius: 999, transition: "width 0.3s" }}/>
        </div>
        <div style={{ fontSize: 12, color: T.textSecondary }}>Étape {step + 1} / {steps.length}</div>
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

        {/* SVG Graph */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 300px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Graphe — {graph.label.toLowerCase()}</div>
          <svg viewBox="0 0 520 530" width="100%" style={{ display: "block" }}>
            {[120,240,360,480].map(y => <line key={y} x1={0} y1={y} x2={520} y2={y} stroke={T.gridLine} strokeWidth={0.5}/>)}
            {[100,200,300,400].map(x => <line key={x} x1={x} y1={0} x2={x} y2={530} stroke={T.gridLine} strokeWidth={0.5}/>)}

            {graph.edges.map(([a, b]) => {
              const na = NODES.find(n => n.id === a);
              const nb = NODES.find(n => n.id === b);
              const col = edgeColor(a, b, current, T);
              return (
                <line key={`${a}-${b}`}
                  x1={na.x} y1={na.y} x2={nb.x} y2={nb.y}
                  stroke={col} strokeWidth={col === CYCLE_COLOR ? 5 : col === "#f59e0b" ? 3 : 2} strokeLinecap="round"
                  style={{ transition: "stroke 0.3s" }}
                />
              );
            })}

            {NODES.map(node => {
              const bg = nodeColor(node.id, current, T);
              const highlighted = node.id === current.current || node.id === current.neighbor;
              const tc = bg === T.nodeUnvisited ? T.nodeTextUnvisited : "#0f172a";
              return (
                <g key={node.id}>
                  <circle cx={node.x} cy={node.y} r={28}
                    fill={bg} stroke={highlighted ? T.nodeBorderHighlight : T.nodeBorderDefault} strokeWidth={highlighted ? 3 : 1.5}
                    style={{ transition: "fill 0.3s, stroke 0.3s" }}
                  />
                  <text x={node.x} y={node.y + 6} textAnchor="middle"
                    fontSize={18} fontWeight={700} fill={tc}
                    fontFamily="'Courier New', monospace"
                  >{node.id}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Panneau droit */}
        <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>

          {/* Phase */}
          <div style={{ background: T.cardBg, border: `1px solid ${PHASE_COLORS[current.phase]}44`, borderLeft: `3px solid ${PHASE_COLORS[current.phase]}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
            <div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
          </div>

          {/* Description */}
          <div style={{ ...panel, flex: 1 }}>
            <div style={panelTitle}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>

          {/* Pile d'appels */}
          <div style={panel}>
            <div style={panelTitle}>Pile d'appels</div>
            <div style={{ display: "flex", flexDirection: "column-reverse", gap: 4, minHeight: 32, fontFamily: "'Courier New', monospace", fontSize: 13 }}>
              {current.stack.length === 0
                ? <span style={{ color: T.textSecondary, fontStyle: "italic" }}>vide</span>
                : current.stack.map((f, i) => {
                    const s = i === current.stack.length - 1 ? T.queueFirst : T.queueRest;
                    return (
                      <div key={i} style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 6, padding: "3px 10px" }}>
                        explorer("{f.s}", {f.p === null ? "None" : `"${f.p}"`})
                      </div>
                    );
                  })
              }
            </div>
          </div>

          {/* Sommets visités */}
          <div style={panel}>
            <div style={panelTitle}>Sommets visités</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", minHeight: 32 }}>
              {current.visited.size === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>aucun</span>
                : [...current.visited].map(n => (
                    <div key={n} style={{ background: T.visitedChip.bg, color: T.visitedChip.color, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontSize: 15, border: `1px solid ${T.visitedChip.border}` }}>{n}</div>
                  ))
              }
            </div>
          </div>

          {/* Légende */}
          <div style={{ ...panel, padding: "12px 16px" }}>
            <div style={{ ...panelTitle, marginBottom: 8 }}>Légende</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {[
                { bg: T.legendUnvisited.bg, border: T.legendUnvisited.border, label: "Non visité" },
                { bg: "#f59e0b", border: "#f59e0b", label: "Appel en cours" },
                { bg: "#60a5fa", border: "#60a5fa", label: "Dans la pile d'appels" },
                { bg: "#a78bfa", border: "#a78bfa", label: "Voisin examiné" },
                { bg: "#4ade80", border: "#4ade80", label: "Exploration terminée" },
                { bg: CYCLE_COLOR, border: CYCLE_COLOR, label: "Cycle" },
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
                display: "flex",
                alignItems: "center",
                background: isActive ? `${phaseColor}28` : "transparent",
                borderLeft: `3px solid ${isActive ? phaseColor : "transparent"}`,
                borderRadius: "0 4px 4px 0",
                transition: "background 0.25s, border-color 0.25s",
                minHeight: "1.9em",
              }}>
                <span style={{ minWidth: 36, paddingLeft: 8, color: T.textSecondary, fontSize: 11, userSelect: "none", flexShrink: 0 }}>
                  {lineNum}
                </span>
                <span style={{ paddingLeft: 4, paddingRight: 16, color: isActive ? T.textPrimary : T.textBody, whiteSpace: "pre" }}>
                  {line || " "}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      </div>
    </div>
  );
}
