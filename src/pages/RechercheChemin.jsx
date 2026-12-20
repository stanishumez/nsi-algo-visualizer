import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

// Même graphe que BFS / DFS pour permettre la comparaison directe
const GRAPH = {
  nodes: [
    { id: "A", x: 300, y: 60  },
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

const START = "A";

// Parcours en largeur qui mémorise le parent de chaque sommet découvert,
// puis remontée des parents depuis l'arrivée pour reconstruire le chemin.
function buildSteps(target) {
  const steps = [];
  const parent = { [START]: null };
  const queue = [START];
  const done = new Set();

  const snap = (o) => ({
    queue: [...queue], parent: { ...parent }, done: new Set(done),
    current: null, neighbor: null, path: [], ...o,
  });

  steps.push(snap({
    phase: "init",
    description: `On cherche un chemin de "${START}" à "${target}". On part de "${START}" : parent = {${START}: None} et file = [${START}].`,
  }));

  while (queue.length > 0) {
    const s = queue.shift();
    done.add(s);
    steps.push(snap({
      phase: "dequeue", current: s,
      description: `On défile "${s}". Est-ce l'arrivée ?`,
    }));

    if (s === target) {
      steps.push(snap({
        phase: "found", current: s,
        description: `"${s}" est l'arrivée : on arrête le parcours. Il reste à remonter les parents pour reconstruire le chemin.`,
      }));
      break;
    }

    for (const v of GRAPH.adj[s]) {
      if (v in parent) {
        steps.push(snap({
          phase: "skip", current: s, neighbor: v,
          description: `"${v}" a déjà un parent (${parent[v] ?? "c'est le départ"}) : il est déjà découvert, on l'ignore.`,
        }));
      } else {
        parent[v] = s;
        queue.push(v);
        steps.push(snap({
          phase: "discover", current: s, neighbor: v,
          description: `"${v}" est découvert depuis "${s}" : parent[${v}] = ${s}, et on l'enfile.`,
        }));
      }
    }
  }

  const built = [];
  for (let s = target; s !== null; s = parent[s]) {
    built.push(s);
    steps.push(snap({
      phase: "reconstruct", current: s, path: [...built],
      description: `On ajoute "${s}" au chemin, puis on remonte à parent[${s}] = ${parent[s] ?? "None"}.`,
    }));
  }

  const path = [...built].reverse();
  steps.push(snap({
    phase: "done", path,
    description: `On renverse la liste : chemin = ${path.join(" → ")} (${path.length - 1} arête${path.length > 2 ? "s" : ""}). Comme le parcours est en largeur, aucun chemin n'a moins d'arêtes.`,
  }));

  return steps;
}

const CODE_LINES = [
  "def chemin(graphe, depart, arrivee):",
  "    parent = {depart: None}",
  "    file = [depart]",
  "    while file:",
  "        sommet = file.pop(0)",
  "        if sommet == arrivee:",
  "            break",
  "        for voisin in graphe[sommet]:",
  "            if voisin not in parent:",
  "                parent[voisin] = sommet",
  "                file.append(voisin)",
  "    if arrivee not in parent:",
  "        return None            # aucun chemin",
  "    chemin = []",
  "    s = arrivee",
  "    while s is not None:       # on remonte les parents",
  "        chemin.append(s)",
  "        s = parent[s]",
  "    return chemin[::-1]        # du départ vers l'arrivée",
];

// Phase → numéros de lignes à surligner (1-indexé)
const PHASE_LINES = {
  init:        [2, 3],
  dequeue:     [4, 5],
  found:       [6, 7],
  discover:    [8, 9, 10, 11],
  skip:        [8, 9],
  reconstruct: [16, 17, 18],
  done:        [19],
};

const PHASE_LABELS = {
  init:        "Initialisation",
  dequeue:     "Défiler",
  found:       "Arrivée atteinte",
  discover:    "Découvrir un voisin",
  skip:        "Ignorer (déjà découvert)",
  reconstruct: "Remonter les parents",
  done:        "Chemin trouvé ✓",
};

const PATH_COLOR = "#22d3ee";

const PHASE_COLORS = {
  init:        "#64748b",
  dequeue:     "#f59e0b",
  found:       "#4ade80",
  discover:    "#a78bfa",
  skip:        "#f43f5e",
  reconstruct: PATH_COLOR,
  done:        PATH_COLOR,
};

function nodeColor(id, step, T) {
  const { phase, current, neighbor, queue, done, path } = step;
  if (path.includes(id)) return PATH_COLOR;
  if (id === neighbor) return phase === "skip" ? "#f43f5e" : "#a78bfa";
  if (id === current) return "#f59e0b";
  if (queue.includes(id)) return "#60a5fa";
  if (done.has(id)) return "#4ade80";
  return T.nodeUnvisited;
}

function edgeColor(a, b, step, T) {
  const { phase, current, neighbor, parent, path } = step;
  for (let i = 0; i + 1 < path.length; i++) {
    const [x, y] = [path[i], path[i + 1]];
    if ((x === a && y === b) || (x === b && y === a)) return PATH_COLOR;
  }
  if ((current === a && neighbor === b) || (current === b && neighbor === a)) {
    return phase === "skip" ? "#f43f5e" : "#f59e0b";
  }
  if (parent[a] === b || parent[b] === a) return T.edgeVisited;
  return T.edgeDefault;
}

export default function RechercheChemin() {
  const { T } = useOutletContext();
  const [target, setTarget] = useState("H");
  const [step, setStep] = useState(0);
  const steps = useMemo(() => buildSteps(target), [target]);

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

  const chooseTarget = (id) => {
    if (id === START) return;
    setTarget(id);
    setStep(0);
  };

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
          Recherche d'un Chemin
          <span style={{ color: T.accent, marginLeft: 10 }}>BFS + parents</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>Chemin de {START} à {target} · cliquez sur un sommet pour changer l'arrivée</div>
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
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Graphe</div>
          <svg viewBox="0 0 610 530" width="100%" style={{ display: "block" }}>
            {[120,240,360,480].map(y => <line key={y} x1={0} y1={y} x2={610} y2={y} stroke={T.gridLine} strokeWidth={0.5}/>)}
            {[100,200,300,400,500].map(x => <line key={x} x1={x} y1={0} x2={x} y2={530} stroke={T.gridLine} strokeWidth={0.5}/>)}

            {GRAPH.edges.map(([a, b]) => {
              const na = GRAPH.nodes.find(n => n.id === a);
              const nb = GRAPH.nodes.find(n => n.id === b);
              const col = edgeColor(a, b, current, T);
              const active = col !== T.edgeDefault && col !== T.edgeVisited;
              return (
                <line key={`${a}-${b}`}
                  x1={na.x} y1={na.y} x2={nb.x} y2={nb.y}
                  stroke={col} strokeWidth={col === PATH_COLOR ? 5 : active ? 3 : 2} strokeLinecap="round"
                  style={{ transition: "stroke 0.3s" }}
                />
              );
            })}

            {GRAPH.nodes.map(node => {
              const bg = nodeColor(node.id, current, T);
              const highlighted = node.id === current.current || node.id === current.neighbor;
              const tc = bg === T.nodeUnvisited ? T.nodeTextUnvisited : "#0f172a";
              const role = node.id === START ? "départ" : node.id === target ? "arrivée" : null;
              return (
                <g key={node.id} onClick={() => chooseTarget(node.id)} style={{ cursor: node.id === START ? "default" : "pointer" }}>
                  {node.id === target && (
                    <circle cx={node.x} cy={node.y} r={36} fill="none" stroke={T.accent} strokeWidth={2} strokeDasharray="5 4" />
                  )}
                  <circle cx={node.x} cy={node.y} r={28}
                    fill={bg} stroke={highlighted ? T.nodeBorderHighlight : T.nodeBorderDefault} strokeWidth={highlighted ? 3 : 1.5}
                    style={{ transition: "fill 0.3s, stroke 0.3s" }}
                  />
                  <text x={node.x} y={node.y + 6} textAnchor="middle"
                    fontSize={18} fontWeight={700} fill={tc}
                    fontFamily="'Courier New', monospace"
                  >{node.id}</text>
                  {role && (
                    <text x={node.x} y={node.y + 52} textAnchor="middle" fontSize={12} fill={T.accent} fontFamily="'Courier New', monospace">{role}</text>
                  )}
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

          {/* File */}
          <div style={panel}>
            <div style={panelTitle}>File d'attente</div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", minHeight: 40, flexWrap: "wrap" }}>
              {current.queue.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>vide</span>
                : <>
                    <span style={{ color: T.textSecondary, fontSize: 11 }}>avant ←</span>
                    {current.queue.map((n, i) => {
                      const s = i === 0 ? T.queueFirst : T.queueRest;
                      return <div key={i} style={{ background: s.bg, color: s.color, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontSize: 15, border: `1px solid ${s.border}` }}>{n}</div>;
                    })}
                    <span style={{ color: T.textSecondary, fontSize: 11 }}>→ arrière</span>
                  </>
              }
            </div>
          </div>

          {/* Dictionnaire parent */}
          <div style={panel}>
            <div style={panelTitle}>Dictionnaire parent</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", fontFamily: "'Courier New', monospace", fontSize: 13 }}>
              {Object.entries(current.parent).map(([s, p]) => (
                <div key={s} style={{ background: T.visitedChip.bg, color: T.visitedChip.color, border: `1px solid ${T.visitedChip.border}`, borderRadius: 6, padding: "3px 8px" }}>
                  {s}: {p ?? "None"}
                </div>
              ))}
            </div>
          </div>

          {/* Chemin */}
          <div style={panel}>
            <div style={panelTitle}>Chemin</div>
            <div style={{ minHeight: 24, fontFamily: "'Courier New', monospace", fontSize: 15, fontWeight: 700, color: current.path.length ? PATH_COLOR : T.textSecondary }}>
              {current.path.length ? current.path.join(current.phase === "done" ? " → " : " ← ") : <span style={{ fontSize: 13, fontWeight: 400, fontStyle: "italic" }}>pas encore construit</span>}
            </div>
          </div>

          {/* Légende */}
          <div style={{ ...panel, padding: "12px 16px" }}>
            <div style={{ ...panelTitle, marginBottom: 8 }}>Légende</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {[
                { bg: T.legendUnvisited.bg, border: T.legendUnvisited.border, label: "Non découvert" },
                { bg: "#60a5fa", border: "#60a5fa", label: "En file d'attente" },
                { bg: "#f59e0b", border: "#f59e0b", label: "En cours d'examen" },
                { bg: "#a78bfa", border: "#a78bfa", label: "Voisin découvert" },
                { bg: "#f43f5e", border: "#f43f5e", label: "Ignoré (déjà découvert)" },
                { bg: "#4ade80", border: "#4ade80", label: "Traité" },
                { bg: PATH_COLOR, border: PATH_COLOR, label: "Chemin" },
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
