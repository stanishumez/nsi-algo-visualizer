import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const INITIAL_VALUES = [8, 3, 10, 1, 6, 14, 4, 7, 13];
const DEFAULT_KEY = { recherche: 6, insertion: 5 };

// Arbre stocké à plat : { root, nodes: { valeur: { g, d } } } (valeurs distinctes)
function insertPlain(tree, v) {
  const nodes = { ...tree.nodes, [v]: { g: null, d: null } };
  if (tree.root === null) return { root: v, nodes };
  let cur = tree.root;
  for (;;) {
    const side = v < cur ? "g" : "d";
    if (nodes[cur][side] === null) { nodes[cur] = { ...nodes[cur], [side]: v }; break; }
    cur = nodes[cur][side];
  }
  return { root: tree.root, nodes };
}

const BASE_TREE = INITIAL_VALUES.reduce(insertPlain, { root: null, nodes: {} });

// Position des nœuds : abscisse = rang dans l'ordre infixe, ordonnée = profondeur
function layout(tree, width) {
  const pos = {};
  const order = [];
  let maxDepth = 0;
  (function walk(v, depth) {
    if (v === null) return;
    walk(tree.nodes[v].g, depth + 1);
    order.push(v);
    pos[v] = { depth };
    maxDepth = Math.max(maxDepth, depth);
    walk(tree.nodes[v].d, depth + 1);
  })(tree.root, 0);
  const step = order.length > 1 ? (width - 60) / (order.length - 1) : 0;
  order.forEach((v, i) => { pos[v].x = order.length > 1 ? 30 + i * step : width / 2; pos[v].y = 40 + pos[v].depth * 72; });
  return { pos, maxDepth };
}

function heightOf(tree, v = tree.root) {
  if (v === null) return -1;
  return 1 + Math.max(heightOf(tree, tree.nodes[v].g), heightOf(tree, tree.nodes[v].d));
}

function buildSteps(mode, tree, cle) {
  const steps = [];
  const path = [];
  const add = (o) => steps.push({ tree, path: [...path], current: null, ghost: null, inserted: null, ...o });
  const fn = mode === "recherche" ? "rechercher" : "inserer";

  add({
    phase: "init",
    description: mode === "recherche"
      ? `On cherche la clé ${cle}. Dans un ABR, tout le sous-arbre gauche d'un nœud est plus petit que lui, tout le sous-arbre droit plus grand : à chaque nœud, une seule comparaison suffit pour choisir où continuer.`
      : `On insère la clé ${cle}. On descend comme pour une recherche jusqu'à trouver une place vide (None), où l'on accroche le nouveau nœud : l'arbre reste un ABR.`,
  });

  let cur = tree.root;
  let parent = null, side = null;
  while (cur !== null) {
    path.push(cur);
    if (cle === cur) {
      add({
        phase: "found", current: cur,
        description: mode === "recherche"
          ? `${cle} == ${cur} : clé trouvée ! ${fn} renvoie True.`
          : `${cle} == ${cur} : la clé est déjà dans l'arbre, on ne l'insère pas une deuxième fois.`,
      });
      break;
    }
    side = cle < cur ? "g" : "d";
    const next = tree.nodes[cur][side];
    add({
      phase: side === "g" ? "go_left" : "go_right", current: cur,
      description: `${cle} ${side === "g" ? "<" : ">"} ${cur} : la clé ne peut être que dans le sous-arbre ${side === "g" ? "gauche" : "droit"}` +
        (next === null ? `, qui est vide.` : ` → ${fn}(${next}).`),
    });
    parent = cur;
    cur = next;
  }

  const found = cur !== null;
  if (!found) {
    const ghost = parent === null ? null : { parent, side };
    if (mode === "recherche") {
      add({ phase: "none", ghost, description: `On arrive sur un arbre vide (None) : ${cle} n'est pas dans l'arbre, ${fn} renvoie False.` });
    } else {
      add({ phase: "none", ghost, description: `Place libre trouvée${parent === null ? " (arbre vide)" : ` comme fils ${side === "g" ? "gauche" : "droit"} de ${parent}`} : on crée Noeud(${cle}).` });
    }
  }

  const comps = path.length;
  if (mode === "insertion" && !found) {
    const newTree = insertPlain(tree, cle);
    steps.push({
      tree: newTree, path: [...path], current: null, ghost: null, inserted: cle,
      phase: "done",
      description: `${cle} est inséré après ${comps} comparaison${comps > 1 ? "s" : ""}. L'arbre a maintenant ${Object.keys(newTree.nodes).length} nœuds et une hauteur de ${heightOf(newTree)}.`,
    });
  } else {
    add({
      phase: "done", current: found ? cur : null,
      description: `${mode === "recherche" ? `${cle} ${found ? "trouvée" : "absente"}` : `${cle} déjà présente, arbre inchangé`} : ` +
        `${comps} comparaison${comps > 1 ? "s" : ""} pour ${Object.keys(tree.nodes).length} nœuds. On ne suit qu'une branche : au plus hauteur + 1 = ${heightOf(tree) + 1} comparaisons. Si l'arbre est équilibré, sa hauteur est proche de log₂(n) : le coût est logarithmique.`,
      found,
    });
  }
  return steps;
}

const CODE = {
  recherche: [
    "def rechercher(arbre, cle):",
    "    if arbre is None:",
    "        return False",
    "    if cle == arbre.valeur:",
    "        return True",
    "    if cle < arbre.valeur:",
    "        return rechercher(arbre.gauche, cle)",
    "    return rechercher(arbre.droit, cle)",
  ],
  insertion: [
    "def inserer(arbre, cle):",
    "    if arbre is None:",
    "        return Noeud(cle)      # place libre trouvée",
    "    if cle < arbre.valeur:",
    "        arbre.gauche = inserer(arbre.gauche, cle)",
    "    elif cle > arbre.valeur:",
    "        arbre.droit = inserer(arbre.droit, cle)",
    "    return arbre               # clé déjà présente : rien à faire",
  ],
};

const PHASE_LINES = {
  recherche: { init: [1], go_left: [4, 6, 7], go_right: [4, 6, 8], found: [4, 5], none: [2, 3], done: [] },
  insertion: { init: [1], go_left: [4, 5], go_right: [4, 6, 7], found: [4, 6, 8], none: [2, 3], done: [] },
};

const PHASE_LABELS = {
  init:     "Initialisation",
  go_left:  "Plus petit → à gauche",
  go_right: "Plus grand → à droite",
  found:    "Clé trouvée",
  none:     "Arbre vide (None)",
  done:     "Terminé ✓",
};

const PHASE_COLORS = {
  init:     "#64748b",
  go_left:  "#60a5fa",
  go_right: "#a78bfa",
  found:    "#4ade80",
  none:     "#f59e0b",
  done:     "#4ade80",
};

const SVG_W = 520;

export default function ArbreBinaireRecherche({ mode: initialMode = "recherche" }) {
  const { T } = useOutletContext();
  const [mode, setMode] = useState(initialMode);
  const [steps, setSteps] = useState(() => buildSteps(initialMode, BASE_TREE, DEFAULT_KEY[initialMode]));
  const [tree, setTree] = useState(() => steps[steps.length - 1].tree);
  const [input, setInput] = useState(String(DEFAULT_KEY[initialMode]));
  const [step, setStep] = useState(0);

  const run = (m, t, value) => {
    const s = buildSteps(m, t, value);
    setSteps(s);
    setStep(0);
    if (m === "insertion") setTree(s[s.length - 1].tree);
  };

  const launch = () => {
    const v = parseInt(input, 10);
    if (Number.isNaN(v)) return;
    run(mode, tree, v);
  };

  const chooseMode = (m) => {
    setMode(m);
    setInput(String(DEFAULT_KEY[m]));
    run(m, tree, DEFAULT_KEY[m]);
  };

  const reset = () => {
    setTree(BASE_TREE);
    run(mode, BASE_TREE, parseInt(input, 10) || DEFAULT_KEY[mode]);
  };

  const next = useCallback(() => setStep(s => Math.min(s + 1, steps.length - 1)), [steps]);
  const prev = useCallback(() => setStep(s => Math.max(s - 1, 0)), []);

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev]);

  const current = steps[step];
  const last = steps.length - 1;
  const progress = last > 0 ? (step / last) * 100 : 100;
  const { pos, maxDepth } = layout(current.tree, SVG_W);
  const svgH = 40 + maxDepth * 72 + 80;
  const activeLines = PHASE_LINES[mode][current.phase] ?? [];
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };

  const nodeVisual = (v) => {
    const n = Number(v);
    if (n === current.inserted) return { fill: "#a78bfa", stroke: "#fff", text: "#0f172a" };
    if (n === current.current && (current.phase === "found" || current.found)) return { fill: "#4ade80", stroke: "#fff", text: "#0f172a" };
    if (n === current.current) return { fill: "#f59e0b", stroke: "#fff", text: "#0f172a" };
    if (current.path.includes(n)) return { fill: "#78350f", stroke: "#f59e0b", text: "#fcd34d" };
    return { fill: T.cardBg, stroke: T.nodeBorderDefault, text: T.textPrimary };
  };

  const onPath = (a, b) => {
    const i = current.path.indexOf(a);
    return i >= 0 && current.path[i + 1] === b;
  };

  const ghostPos = current.ghost && {
    x: pos[current.ghost.parent].x + (current.ghost.side === "g" ? -30 : 30),
    y: pos[current.ghost.parent].y + 62,
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Arbre Binaire de Recherche
          <span style={{ color: T.accent, marginLeft: 10 }}>{mode === "recherche" ? "Recherche" : "Insertion"}</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>gauche &lt; nœud &lt; droite · une seule branche parcourue</div>
      </div>

      {/* Réglages */}
      <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "center" }}>
        {[["recherche", "Rechercher"], ["insertion", "Insérer"]].map(([m, label]) => (
          <button key={m} onClick={() => chooseMode(m)} style={{
            background: mode === m ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
            color: mode === m ? "#fff" : T.btnPrevEnabled.color,
            border: `1px solid ${mode === m ? "transparent" : T.btnPrevEnabled.border}`,
            borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
          }}>{label}</button>
        ))}
        <label style={{ fontSize: 13, color: T.textSecondary, fontFamily: "monospace" }}>
          clé{" "}
          <input type="number" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && launch()}
            style={{ width: 70, padding: "7px 10px", borderRadius: 7, border: `1px solid ${T.cardBorder}`, background: T.pageBg, color: T.textPrimary, fontFamily: "monospace", fontSize: 14 }} />
        </label>
        <button onClick={launch} style={{ background: T.btnPrevEnabled.bg, border: `1px solid ${T.accent}`, color: T.accent, borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace" }}>
          ▶ Lancer
        </button>
        <button onClick={reset} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>
          Réinitialiser l'arbre
        </button>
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

        {/* Arbre */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 300px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>
            ABR · {Object.keys(current.tree.nodes).length} nœuds · hauteur {heightOf(current.tree)}
          </div>
          <svg viewBox={`0 0 ${SVG_W} ${svgH}`} width="100%" style={{ display: "block", overflow: "visible" }}>
            {Object.entries(current.tree.nodes).flatMap(([p, ch]) =>
              [ch.g, ch.d].filter(c => c !== null).map(c => {
                const hot = onPath(Number(p), c);
                return <line key={`${p}-${c}`} x1={pos[p].x} y1={pos[p].y} x2={pos[c].x} y2={pos[c].y}
                  stroke={hot ? "#f59e0b" : T.edgeDefault} strokeWidth={hot ? 3 : 2} />;
              })
            )}
            {ghostPos && (
              <g>
                <line x1={pos[current.ghost.parent].x} y1={pos[current.ghost.parent].y} x2={ghostPos.x} y2={ghostPos.y}
                  stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" />
                <circle cx={ghostPos.x} cy={ghostPos.y} r={18} fill="none" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 3" />
                <text x={ghostPos.x} y={ghostPos.y + 4} textAnchor="middle" fill="#f59e0b" fontSize={10} fontFamily="monospace">None</text>
              </g>
            )}
            {Object.keys(current.tree.nodes).map(v => {
              const vis = nodeVisual(v);
              return (
                <g key={v}>
                  <circle cx={pos[v].x} cy={pos[v].y} r={22} fill={vis.fill} stroke={vis.stroke} strokeWidth={2.5} style={{ transition: "fill 0.2s, stroke 0.2s" }} />
                  <text x={pos[v].x} y={pos[v].y + 6} textAnchor="middle" fill={vis.text} fontSize={16} fontWeight={700} fontFamily="monospace">{v}</text>
                </g>
              );
            })}
          </svg>
          <div style={{ marginTop: 12, display: "flex", gap: 14, flexWrap: "wrap" }}>
            {[
              { fill: "#f59e0b", stroke: "#f59e0b", label: "Nœud comparé" },
              { fill: "#78350f", stroke: "#f59e0b", label: "Chemin parcouru" },
              { fill: "#4ade80", stroke: "#4ade80", label: "Clé trouvée" },
              { fill: "#a78bfa", stroke: "#a78bfa", label: "Nœud inséré" },
            ].map(({ fill, stroke, label }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <svg width={16} height={16} style={{ flexShrink: 0 }}><circle cx={8} cy={8} r={7} fill={fill} stroke={stroke} strokeWidth={1.5} /></svg>
                <span style={{ fontSize: 11, color: T.textBody }}>{label}</span>
              </div>
            ))}
          </div>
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
            <div style={panelTitle}>Comparaisons : {current.path.length}</div>
            <div style={{ fontFamily: "'Courier New', monospace", fontSize: 15, fontWeight: 700, color: current.path.length ? "#f59e0b" : T.textSecondary, minHeight: 24 }}>
              {current.path.length ? current.path.join(" → ") : <span style={{ fontSize: 13, fontWeight: 400, fontStyle: "italic" }}>aucune</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Code Python */}
      <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
        <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Code Python</div>
        <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
          {CODE[mode].map((line, i) => {
            const lineNum = i + 1;
            const isActive = activeLines.includes(lineNum);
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
