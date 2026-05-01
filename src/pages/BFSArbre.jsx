import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

// ── Structure de l'arbre ────────────────────────────────────────────────────
//          A
//         / \
//        B   C
//       / \   \
//      D   E   F
//     / \
//    G   H
const NODES = {
  A: { id: "A", x: 240, y: 36,  left: "B", right: "C", level: 0 },
  B: { id: "B", x: 130, y: 112, left: "D", right: "E", level: 1 },
  C: { id: "C", x: 350, y: 112, left: null, right: "F", level: 1 },
  D: { id: "D", x: 68,  y: 192, left: "G", right: "H", level: 2 },
  E: { id: "E", x: 192, y: 192, left: null, right: null, level: 2 },
  F: { id: "F", x: 350, y: 192, left: null, right: null, level: 2 },
  G: { id: "G", x: 28,  y: 272, left: null, right: null, level: 3 },
  H: { id: "H", x: 108, y: 272, left: null, right: null, level: 3 },
};
const EDGES = [
  ["A","B"],["A","C"],
  ["B","D"],["B","E"],
  ["C","F"],
  ["D","G"],["D","H"],
];
const ROOT = "A";
const LEVEL_Y = { 0: 36, 1: 112, 2: 192, 3: 272 };

function buildSteps() {
  const steps = [];
  const queue   = [ROOT];
  const visited = [];

  steps.push({
    phase: "init",
    queue: [...queue], visited: [], current: null, enqueueing: [],
    description: `Initialisation : on place la racine "${ROOT}" dans la file. Principe : tant que la file n'est pas vide, on défile le nœud de tête, on le visite, puis on enfile ses enfants (gauche, puis droit). Cela garantit un parcours niveau par niveau.`,
  });

  while (queue.length > 0) {
    const id   = queue.shift();
    const node = NODES[id];

    steps.push({
      phase: "dequeue",
      queue: [...queue], visited: [...visited], current: id, enqueueing: [],
      description: `On défile "${id}" (niveau ${node.level}) depuis l'avant de la file. C'est le prochain nœud à traiter.`,
    });

    const children = [node.left, node.right].filter(Boolean);
    visited.push(id);
    children.forEach(c => queue.push(c));

    if (children.length > 0) {
      steps.push({
        phase: "visit_enqueue",
        queue: [...queue], visited: [...visited], current: id, enqueueing: children,
        description: `On visite "${id}" → ordre de visite : [${visited.join(", ")}].\n${children.length === 1 ? `L'enfant` : "Les enfants"} ${children.map(c => `"${c}"`).join(" et ")} ${children.length === 1 ? "est enfilé" : "sont enfilés"} à l'arrière de la file.`,
      });
    } else {
      steps.push({
        phase: "visit_leaf",
        queue: [...queue], visited: [...visited], current: id, enqueueing: [],
        description: `On visite "${id}" → ordre de visite : [${visited.join(", ")}].\nNœud feuille — aucun enfant à enfiler.`,
      });
    }
  }

  steps.push({
    phase: "done",
    queue: [], visited: [...visited], current: null, enqueueing: [],
    description: `Parcours en largeur terminé.\nOrdre de visite : ${visited.join(" → ")}.\nChaque niveau a bien été exploré entièrement avant de passer au suivant.`,
  });

  return steps;
}

const STEPS = buildSteps();

const CODE_LINES = [
  "def bfs_arbre(racine):",
  "    if racine is None:",
  "        return []",
  "    file = [racine]",
  "    visite = []",
  "    while file:",
  "        noeud = file.pop(0)          # défiler",
  "        visite.append(noeud.valeur)  # visiter",
  "        if noeud.gauche:",
  "            file.append(noeud.gauche)",
  "        if noeud.droit:",
  "            file.append(noeud.droit)",
  "    return visite",
];

const PHASE_LINES = {
  init:         [1, 2, 3, 4, 5],
  dequeue:      [6, 7],
  visit_enqueue:[8, 9, 10, 11, 12],
  visit_leaf:   [8],
  done:         [13],
};

const PHASE_COLORS = {
  init:         "#64748b",
  dequeue:      "#f59e0b",
  visit_enqueue:"#a78bfa",
  visit_leaf:   "#22c55e",
  done:         "#22c55e",
};

const PHASE_LABELS = {
  init:         "Initialisation",
  dequeue:      "Défilage",
  visit_enqueue:"Visite + enfilage",
  visit_leaf:   "Visite (feuille)",
  done:         "Terminé",
};

// ── Couleurs des nœuds SVG ──────────────────────────────────────────────────
const C_DEFAULT  = { fill: "transparent", stroke: "#334155", text: "#64748b" };
const C_QUEUE    = { fill: "#1e3a5f",     stroke: "#60a5fa", text: "#93c5fd" };
const C_CURRENT  = { fill: "#451a03",     stroke: "#f59e0b", text: "#fcd34d" };
const C_ENQUEUE  = { fill: "#3b0764",     stroke: "#a78bfa", text: "#c4b5fd" };
const C_VISITED  = { fill: "#052e16",     stroke: "#22c55e", text: "#86efac" };

function nodeStyle(id, { current, visited, queue, enqueueing }) {
  if (id === current)           return C_CURRENT;
  if (enqueueing.includes(id))  return C_ENQUEUE;
  if (visited.includes(id))     return C_VISITED;
  if (queue.includes(id))       return C_QUEUE;
  return C_DEFAULT;
}

// ── Arbre SVG ───────────────────────────────────────────────────────────────
function TreeSVG({ step, T }) {
  const LEVEL_LABELS = ["Niveau 0", "Niveau 1", "Niveau 2", "Niveau 3"];

  return (
    <svg viewBox="0 0 480 310" style={{ width: "100%", display: "block" }}>

      {/* Lignes de niveau (discrètes) */}
      {Object.entries(LEVEL_Y).map(([lvl, y]) => (
        <g key={lvl}>
          <line x1={0} y1={y} x2={480} y2={y} stroke={T.cardBorder} strokeWidth={0.5} strokeDasharray="4,6" />
          <text x={470} y={y - 4} fontSize={9} textAnchor="end" fill={T.textSecondary} fontFamily="monospace">{LEVEL_LABELS[lvl]}</text>
        </g>
      ))}

      {/* Arêtes */}
      {EDGES.map(([a, b]) => {
        const na = NODES[a], nb = NODES[b];
        const aVisited = step.visited.includes(a) || step.current === a;
        const bVisited = step.visited.includes(b);
        const color = (aVisited && bVisited) ? "#22c55e44" : T.cardBorder;
        return (
          <line key={`${a}-${b}`}
            x1={na.x} y1={na.y + 18} x2={nb.x} y2={nb.y - 18}
            stroke={color} strokeWidth={2}
            style={{ transition: "stroke 0.3s" }}
          />
        );
      })}

      {/* Nœuds */}
      {Object.values(NODES).map(node => {
        const s = nodeStyle(node.id, step);
        const isCurrent = node.id === step.current;
        return (
          <g key={node.id}>
            <circle
              cx={node.x} cy={node.y} r={18}
              fill={s.fill} stroke={s.stroke} strokeWidth={isCurrent ? 3 : 2}
              style={{ transition: "fill 0.25s, stroke 0.25s" }}
            />
            {isCurrent && (
              <circle cx={node.x} cy={node.y} r={24} fill="none" stroke={s.stroke} strokeWidth={1} opacity={0.35} strokeDasharray="4,3" />
            )}
            <text
              x={node.x} y={node.y + 5}
              textAnchor="middle" fontSize={15} fontWeight={700}
              fontFamily="'Courier New', monospace" fill={s.text}
              style={{ transition: "fill 0.25s" }}
            >
              {node.id}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Visualisation de la file ─────────────────────────────────────────────────
function QueueViz({ queue, enqueueing, T }) {
  const all = [...queue]; // queue already reflects post-action state

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <span style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 2, textTransform: "uppercase", marginRight: 4, flexShrink: 0 }}>
          Tête →
        </span>
        {all.length === 0
          ? <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>[ vide ]</span>
          : all.map((id, i) => {
              const isNew = enqueueing.includes(id) && i >= all.length - enqueueing.length;
              return (
                <div key={`${id}-${i}`} style={{
                  width: 38, height: 38,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: isNew ? "#3b0764" : "#1e3a5f",
                  border: `2px solid ${isNew ? "#a78bfa" : "#60a5fa"}`,
                  borderRadius: 6,
                  fontFamily: "monospace", fontWeight: 700, fontSize: 16,
                  color: isNew ? "#c4b5fd" : "#93c5fd",
                  transition: "background 0.2s",
                }}>
                  {id}
                </div>
              );
            })
        }
        <span style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 2, textTransform: "uppercase", marginLeft: 2, flexShrink: 0 }}>
          → Queue
        </span>
      </div>
    </div>
  );
}

// ── Composant principal ──────────────────────────────────────────────────────
export default function BFSArbre() {
  const { T } = useOutletContext();
  const [stepIdx, setStepIdx] = useState(0);

  const next = useCallback(() => setStepIdx(s => Math.min(s + 1, STEPS.length - 1)), []);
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

  const current     = STEPS[stepIdx];
  const progress    = STEPS.length > 1 ? (stepIdx / (STEPS.length - 1)) * 100 : 100;
  const phaseColor  = PHASE_COLORS[current.phase];
  const activeLines = PHASE_LINES[current.phase] ?? [];

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            Parcours en Largeur d'un Arbre
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>BFS</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Terminale NSI · exploration niveau par niveau à l'aide d'une file (FIFO)
          </div>
        </div>

        {/* Complexité */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Complexité</div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {[
              { cas: "Temps",        valeur: "O(n)", detail: "Chaque nœud est enfilé et défilé exactement une fois", color: "#22c55e" },
              { cas: "Espace (file)", valeur: "O(n)", detail: "Au pire : tous les nœuds d'un niveau (jusqu'à n/2 pour le dernier niveau)", color: "#f59e0b" },
              { cas: "Structure clé", valeur: "File FIFO", detail: "C'est la file qui garantit l'ordre niveau par niveau", color: "#60a5fa" },
              { cas: "Vs DFS",       valeur: "Itératif", detail: "BFS est naturellement itératif ; DFS est naturellement récursif", color: "#a78bfa" },
            ].map(({ cas, valeur, detail, color }) => (
              <div key={cas} style={{ flex: "1 1 140px" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 2 }}>{cas}</div>
                <div style={{ fontSize: 17, fontWeight: 700, fontFamily: "monospace", color }}>{valeur}</div>
                <div style={{ fontSize: 11, color: T.textSecondary, marginTop: 2 }}>{detail}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, padding: "10px 12px", background: T.pageBg, borderRadius: 7, fontSize: 12, color: T.textBody, lineHeight: 1.6 }}>
            <strong style={{ color: T.textPrimary }}>Rôle de la file :</strong> la file FIFO est l'ingrédient clé. En enfilant les enfants <em>à l'arrière</em> et en défilant depuis la <em>tête</em>, on s'assure que tous les nœuds d'un niveau sont traités avant de passer au niveau suivant. Remplacer la file par une <strong style={{ color: T.textPrimary }}>pile</strong> donnerait un parcours en profondeur (DFS).
          </div>
        </div>

        {/* Légende */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "12px 18px", marginBottom: 20, display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
          {[
            { ...C_DEFAULT,  label: "Non découvert" },
            { ...C_QUEUE,    label: "Dans la file" },
            { ...C_CURRENT,  label: "En cours de traitement" },
            { ...C_ENQUEUE,  label: "Enfilé à l'instant" },
            { ...C_VISITED,  label: "Visité" },
          ].map(({ fill, stroke, label }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <div style={{ width: 16, height: 16, borderRadius: "50%", background: fill, border: `2px solid ${stroke}`, flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: T.textBody }}>{label}</span>
            </div>
          ))}
        </div>

        {/* Contrôles */}
        <div style={{ marginBottom: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div style={{ width: "100%", background: T.progressBg, borderRadius: 999, height: 4, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg, #3b82f6, #8b5cf6)", borderRadius: 999, transition: "width 0.3s" }} />
          </div>
          <div style={{ fontSize: 12, color: T.textSecondary }}>Étape {stepIdx + 1} / {STEPS.length}</div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
            <button onClick={() => setStepIdx(0)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>⏮ Début</button>
            <button onClick={prev} disabled={stepIdx === 0} style={{ background: stepIdx === 0 ? T.btnPrevDisabled.bg : T.btnPrevEnabled.bg, border: `1px solid ${stepIdx === 0 ? T.btnPrevDisabled.border : T.btnPrevEnabled.border}`, color: stepIdx === 0 ? T.btnPrevDisabled.color : T.btnPrevEnabled.color, borderRadius: 8, padding: "10px 24px", cursor: stepIdx === 0 ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace" }}>← Préc.</button>
            <button onClick={next} disabled={stepIdx === STEPS.length - 1} style={{ background: stepIdx === STEPS.length - 1 ? T.btnNextDisabled.bg : "linear-gradient(135deg, #2563eb, #7c3aed)", border: "none", color: stepIdx === STEPS.length - 1 ? T.btnNextDisabled.color : "#fff", borderRadius: 8, padding: "10px 28px", cursor: stepIdx === STEPS.length - 1 ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace", boxShadow: stepIdx === STEPS.length - 1 ? "none" : "0 0 20px #3b82f644" }}>Suiv. →</button>
            <button onClick={() => setStepIdx(STEPS.length - 1)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>Fin ⏭</button>
          </div>
          <div style={{ fontSize: 11, color: T.textSecondary, letterSpacing: 1 }}>← → ou Espace pour naviguer</div>
        </div>

        {/* Contenu principal */}
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

          {/* Arbre + file */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "2 1 320px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 8, textTransform: "uppercase" }}>Arbre binaire</div>
            <TreeSVG step={current} T={T} />

            {/* File */}
            <div style={{ marginTop: 16, padding: "12px 14px", background: T.pageBg, borderRadius: 8, border: `1px solid ${T.cardBorder}` }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>File d'attente (FIFO)</div>
              <QueueViz queue={current.queue} enqueueing={current.enqueueing} T={T} />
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
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: T.textBody, whiteSpace: "pre-line" }}>{current.description}</p>
            </div>

            {/* Ordre de visite */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Ordre de visite</div>
              {current.visited.length === 0
                ? <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>[ ]</span>
                : (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
                    {current.visited.map((id, i) => (
                      <span key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{
                          display: "inline-flex", alignItems: "center", justifyContent: "center",
                          width: 28, height: 28,
                          background: "#052e16", border: "2px solid #22c55e",
                          borderRadius: 5, fontFamily: "monospace", fontWeight: 700, fontSize: 14, color: "#86efac",
                        }}>{id}</span>
                        {i < current.visited.length - 1 && <span style={{ color: T.textSecondary, fontSize: 12 }}>→</span>}
                      </span>
                    ))}
                  </div>
                )
              }
            </div>
          </div>
        </div>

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
