import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

// Vrai graphe avec cycles et arêtes transversales
const GRAPH = {
  nodes: [
    { id: "A", x: 300, y: 60  },  // sommet de départ (haut centre)
    { id: "B", x: 130, y: 180 },
    { id: "C", x: 470, y: 180 },
    { id: "D", x: 60,  y: 340 },
    { id: "E", x: 240, y: 340 },
    { id: "F", x: 370, y: 340 },
    { id: "G", x: 540, y: 340 },
    { id: "H", x: 300, y: 460 },
  ],
  edges: [
    ["A","B"], ["A","C"],
    ["B","D"], ["B","E"],
    ["C","F"], ["C","G"],
    ["D","E"],
    ["E","F"],
    ["F","H"], ["E","H"],
    ["G","H"],
    ["B","C"],
  ],
  adj: {
    A: ["B","C"],
    B: ["A","D","E","C"],
    C: ["A","F","G","B"],
    D: ["B","E"],
    E: ["B","D","F","H"],
    F: ["C","E","H"],
    G: ["C","H"],
    H: ["F","E","G"],
  }
};

function buildSteps(start) {
  const steps = [];
  const visited = new Set();
  const queue = [];
  const inQueue = new Set();

  steps.push({
    visited: new Set(), queue: [], current: null, processing: null, skipped: null,
    description: `Initialisation : on place le sommet de départ "${start}" dans la file d'attente.`,
    phase: "init", highlight: [],
  });

  queue.push(start);
  inQueue.add(start);

  steps.push({
    visited: new Set(visited), queue: [...queue], current: null, processing: null, skipped: null,
    description: `"${start}" est ajouté à la file. File : [${queue.join(", ")}].`,
    phase: "enqueue", highlight: [start],
  });

  while (queue.length > 0) {
    const node = queue[0];

    steps.push({
      visited: new Set(visited), queue: [...queue], current: node, processing: null, skipped: null,
      description: `On défile "${node}" (tête de file). On va examiner ses voisins.`,
      phase: "dequeue", highlight: [node],
    });

    queue.shift();
    inQueue.delete(node);
    visited.add(node);

    steps.push({
      visited: new Set(visited), queue: [...queue], current: node, processing: node, skipped: null,
      description: `"${node}" est marqué visité ✓. Voisins à examiner : ${GRAPH.adj[node].join(", ")}.`,
      phase: "visit", highlight: [node],
    });

    for (const neighbor of GRAPH.adj[node] || []) {
      if (visited.has(neighbor) || inQueue.has(neighbor)) {
        steps.push({
          visited: new Set(visited), queue: [...queue], current: node, processing: null, skipped: neighbor,
          description: `"${neighbor}" est déjà ${visited.has(neighbor) ? "visité" : "en file"} → on l'ignore. C'est ce qui évite les boucles infinies !`,
          phase: "skip", highlight: [node, neighbor],
        });
      } else {
        queue.push(neighbor);
        inQueue.add(neighbor);
        steps.push({
          visited: new Set(visited), queue: [...queue], current: node, processing: neighbor, skipped: null,
          description: `"${neighbor}" n'est pas encore visité → on l'ajoute à la file. File : [${queue.join(", ")}].`,
          phase: "enqueue_neighbor", highlight: [node, neighbor],
        });
      }
    }
  }

  steps.push({
    visited: new Set(visited), queue: [], current: null, processing: null, skipped: null,
    description: `File vide. Tous les sommets accessibles ont été visités dans l'ordre BFS : {${[...visited].join(", ")}}. Terminé !`,
    phase: "done", highlight: [...visited],
  });

  return steps;
}

const STEPS = buildSteps("A");

const CODE_LINES = [
  "def bfs(graphe, depart):",
  "    visites = []",
  "    file = [depart]",
  "",
  "    while file:",
  "        sommet = file.pop(0)       # défiler (tête de file)",
  "",
  "        if sommet not in visites:",
  "            visites.append(sommet) # marquer visité",
  "            for voisin in graphe[sommet]:",
  "                if voisin not in visites:",
  "                    file.append(voisin) # enfiler",
  "",
  "    return visites",
];

// Phase → numéros de lignes à surligner (1-indexé)
const PHASE_LINES = {
  init:             [2, 3],
  enqueue:          [3],
  dequeue:          [5, 6],
  visit:            [8, 9],
  enqueue_neighbor: [10, 11, 12],
  skip:             [10, 11],
  done:             [5, 14],
};

const PHASE_LABELS = {
  init:             "Initialisation",
  enqueue:          "Enfiler départ",
  dequeue:          "Défiler",
  visit:            "Marquer visité",
  enqueue_neighbor: "Enfiler voisin",
  skip:             "Ignorer (déjà vu)",
  done:             "Terminé ✓",
};

const PHASE_COLORS = {
  init:             "#64748b",
  enqueue:          "#60a5fa",
  dequeue:          "#f59e0b",
  visit:            "#4ade80",
  enqueue_neighbor: "#a78bfa",
  skip:             "#f43f5e",
  done:             "#4ade80",
};

function nodeColor(id, step, T) {
  const { visited, queue, current, processing, skipped, phase } = step;
  if (phase === "done") return "#4ade80";
  if (id === skipped) return "#f43f5e";
  if (id === processing && phase === "visit") return "#4ade80";
  if (id === current && phase === "dequeue") return "#f59e0b";
  if (id === processing && phase === "enqueue_neighbor") return "#a78bfa";
  if (visited.has(id)) return "#4ade80";
  if (queue.includes(id)) return "#60a5fa";
  return T.nodeUnvisited;
}

function nodeBorder(id, step, T) {
  return step.highlight.includes(id) ? T.nodeBorderHighlight : T.nodeBorderDefault;
}

function nodeTextColor(id, step, T) {
  const bg = nodeColor(id, step, T);
  return bg === T.nodeUnvisited ? T.nodeTextUnvisited : "#0f172a";
}

function edgeColor(a, b, step, T) {
  const { current, processing, skipped, visited } = step;
  const involves = (x, y) =>
    (current === x && (processing === y || skipped === y)) ||
    (current === y && (processing === x || skipped === x));
  if (involves(a, b)) {
    return (skipped === a || skipped === b) ? "#f43f5e" : "#f59e0b";
  }
  if (visited.has(a) && visited.has(b)) return T.edgeVisited;
  return T.edgeDefault;
}

export default function BFS() {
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
  const progress = (step / (STEPS.length - 1)) * 100;

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Parcours en Largeur
          <span style={{ color: T.accent, marginLeft: 10 }}>BFS</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>Breadth-First Search · graphe non orienté avec cycles</div>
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
          <button onClick={next} disabled={step === STEPS.length - 1} style={{ background: step === STEPS.length - 1 ? T.btnNextDisabled.bg : "linear-gradient(135deg, #2563eb, #7c3aed)", border: "none", color: step === STEPS.length - 1 ? T.btnNextDisabled.color : "#fff", borderRadius: 8, padding: "10px 28px", cursor: step === STEPS.length - 1 ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace", boxShadow: step === STEPS.length - 1 ? "none" : "0 0 20px #3b82f644" }}>Suiv. →</button>
          <button onClick={() => setStep(STEPS.length - 1)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>Fin ⏭</button>
        </div>
        <div style={{ fontSize: 11, color: T.textSecondary, letterSpacing: 1 }}>← → ou Espace pour naviguer</div>
      </div>

      {/* Contenu principal */}
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

        {/* SVG Graph */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 300px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Graphe</div>
          <svg viewBox="0 0 610 530" width="100%" style={{ display: "block" }}>
            {[120,240,360,480].map(y => <line key={y} x1={0} y1={y} x2={610} y2={y} stroke={T.gridLine} strokeWidth={0.5}/>)}
            {[100,200,300,400,500].map(x => <line key={x} x1={x} y1={0} x2={x} y2={530} stroke={T.gridLine} strokeWidth={0.5}/>)}

            {GRAPH.edges.map(([a, b]) => {
              const na = GRAPH.nodes.find(n => n.id === a);
              const nb = GRAPH.nodes.find(n => n.id === b);
              const col = edgeColor(a, b, current, T);
              const active = col === "#f59e0b" || col === "#f43f5e";
              return (
                <line key={`${a}-${b}`}
                  x1={na.x} y1={na.y} x2={nb.x} y2={nb.y}
                  stroke={col} strokeWidth={active ? 3 : 2} strokeLinecap="round"
                  style={{ transition: "stroke 0.3s" }}
                />
              );
            })}

            {GRAPH.nodes.map(node => {
              const bg = nodeColor(node.id, current, T);
              const border = nodeBorder(node.id, current, T);
              const tc = nodeTextColor(node.id, current, T);
              return (
                <g key={node.id}>
                  <circle cx={node.x} cy={node.y} r={28}
                    fill={bg} stroke={border} strokeWidth={border === T.nodeBorderHighlight ? 3 : 1.5}
                    style={{ transition: "fill 0.3s, stroke 0.3s" }}
                  />
                  <text x={node.x} y={node.y + 6} textAnchor="middle"
                    fontSize={18} fontWeight={700} fill={tc}
                    fontFamily="'Courier New', monospace"
                    style={{ transition: "fill 0.3s" }}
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
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>

          {/* File d'attente */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>File d'attente (Queue)</div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", minHeight: 40, flexWrap: "wrap" }}>
              {current.queue.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>vide</span>
                : <>
                    <span style={{ color: T.textSecondary, fontSize: 11 }}>avant →</span>
                    {current.queue.map((n, i) => {
                      const s = i === 0 ? T.queueFirst : T.queueRest;
                      return <div key={i} style={{ background: s.bg, color: s.color, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontSize: 15, border: `1px solid ${s.border}` }}>{n}</div>;
                    })}
                    <span style={{ color: T.textSecondary, fontSize: 11 }}>→ arrière</span>
                  </>
              }
            </div>
          </div>

          {/* Sommets visités */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Sommets visités</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", minHeight: 32 }}>
              {[...current.visited].length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>aucun</span>
                : [...current.visited].map(n => (
                    <div key={n} style={{ background: T.visitedChip.bg, color: T.visitedChip.color, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontSize: 15, border: `1px solid ${T.visitedChip.border}` }}>{n}</div>
                  ))
              }
            </div>
          </div>

          {/* Légende */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>Légende</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {[
                { bg: T.legendUnvisited.bg, border: T.legendUnvisited.border, label: "Non visité" },
                { bg: "#60a5fa", border: "#60a5fa", label: "En file d'attente" },
                { bg: "#f59e0b", border: "#f59e0b", label: "En cours d'examen" },
                { bg: "#a78bfa", border: "#a78bfa", label: "Voisin enfilé" },
                { bg: "#f43f5e", border: "#f43f5e", label: "Ignoré (déjà vu)" },
                { bg: "#4ade80", border: "#4ade80", label: "Visité ✓" },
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
