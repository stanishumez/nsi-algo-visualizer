import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const PRESETS = [
  {
    id: "quelconque",
    label: "Quelconque",
    subtitle: "Asymétrique · hauteur 2 · taille 6",
    nodes: {
      A: { val: 5, x: 240, y: 52  },
      B: { val: 3, x: 118, y: 148 },
      C: { val: 8, x: 362, y: 148 },
      D: { val: 1, x: 56,  y: 244 },
      E: { val: 4, x: 183, y: 244 },
      F: { val: 9, x: 422, y: 244 },
    },
    children: {
      A: { left: "B",  right: "C"  },
      B: { left: "D",  right: "E"  },
      C: { left: null, right: "F"  },
      D: { left: null, right: null },
      E: { left: null, right: null },
      F: { left: null, right: null },
    },
    root: "A", svgH: 296,
  },
  {
    id: "filiforme",
    label: "Filiforme",
    subtitle: "Dégénéré · hauteur 3 · taille 4",
    nodes: {
      A: { val: 2, x: 100, y: 52  },
      B: { val: 5, x: 210, y: 140 },
      C: { val: 7, x: 320, y: 228 },
      D: { val: 9, x: 430, y: 316 },
    },
    children: {
      A: { left: null, right: "B"  },
      B: { left: null, right: "C"  },
      C: { left: null, right: "D"  },
      D: { left: null, right: null },
    },
    root: "A", svgH: 360,
  },
  {
    id: "complet",
    label: "Complet",
    subtitle: "Tous niveaux pleins · hauteur 2 · taille 7",
    nodes: {
      A: { val: 4, x: 240, y: 52  },
      B: { val: 2, x: 118, y: 148 },
      C: { val: 6, x: 362, y: 148 },
      D: { val: 1, x: 56,  y: 244 },
      E: { val: 3, x: 181, y: 244 },
      F: { val: 5, x: 299, y: 244 },
      G: { val: 7, x: 424, y: 244 },
    },
    children: {
      A: { left: "B",  right: "C"  },
      B: { left: "D",  right: "E"  },
      C: { left: "F",  right: "G"  },
      D: { left: null, right: null },
      E: { left: null, right: null },
      F: { left: null, right: null },
      G: { left: null, right: null },
    },
    root: "A", svgH: 296,
  },
];

// La hauteur et la taille ont la même structure récursive : seuls le cas de base
// et la façon de combiner les résultats des deux sous-arbres changent.
const CONFIG = {
  hauteur: {
    title: "Hauteur d'un Arbre",
    noun: "hauteur",
    base: -1,
    combine: (g, d) => 1 + Math.max(g, d),
    formula: (g, d) => `1 + max(${g}, ${d})`,
    formulaText: "1 + max(gauche, droite)",
    intro: "L'algorithme hauteur() est récursif. Il descend dans chaque sous-arbre et remonte la hauteur maximale. " +
      "Convention : hauteur(None) = −1 (arbre vide), hauteur(feuille) = 0.",
    done: (r) => `La hauteur de l'arbre est ${r}. ` + (r === 0
      ? "L'arbre ne possède qu'un seul nœud (la racine), sans fils."
      : `L'arbre possède ${r + 1} niveau${r > 1 ? "x" : ""} (niveaux 0 à ${r}).`),
    code: "return 1 + max(gauche, droite)",
  },
  taille: {
    title: "Taille d'un Arbre",
    noun: "taille",
    base: 0,
    combine: (g, d) => 1 + g + d,
    formula: (g, d) => `1 + ${g} + ${d}`,
    formulaText: "1 + gauche + droite",
    intro: "L'algorithme taille() est récursif. La taille d'un arbre est son nombre de nœuds : " +
      "1 (la racine) + la taille du sous-arbre gauche + la taille du sous-arbre droit. Convention : taille(None) = 0.",
    done: (r) => `La taille de l'arbre est ${r} : il contient ${r} nœud${r > 1 ? "s" : ""}.`,
    code: "return 1 + gauche + droite",
  },
};

const fmtBase = (n) => String(n).replace("-", "−");

function buildSteps(preset, cfg) {
  const { nodes, children, root } = preset;
  const steps = [];
  const returned = {};
  const callStack = [];

  function add(s) {
    steps.push({
      phase: "init", currentNode: null, side: null,
      hLeft: null, hRight: null,
      returned: { ...returned }, callStack: [...callStack],
      description: "",
      ...s,
    });
  }

  add({
    phase: "init",
    description:
      cfg.intro,
  });

  function dfs(id) {
    const n = nodes[id];
    const ch = children[id];
    callStack.push(id);

    add({
      phase: "call", currentNode: id,
      description: `Appel ${cfg.noun}(${n.val}). Le nœud n'est pas None — on examine ses fils gauche et droit.`,
    });

    let hL;
    if (ch.left) {
      add({
        phase: "recurse_left", currentNode: id,
        description: `${cfg.noun}(${n.val}) : appel récursif sur le fils gauche (valeur ${nodes[ch.left].val}).`,
      });
      hL = dfs(ch.left);
    } else {
      hL = cfg.base;
      add({
        phase: "base_null", side: "left", currentNode: id, hLeft: cfg.base,
        description: `${cfg.noun}(${n.val}) : le fils gauche est absent (None) → ${cfg.noun}(None) = ${fmtBase(cfg.base)}.`,
      });
    }

    let hR;
    if (ch.right) {
      add({
        phase: "recurse_right", currentNode: id, hLeft: hL,
        description: `${cfg.noun}(${n.val}) : sous-arbre gauche traité (${cfg.noun} = ${hL}). Appel récursif sur le fils droit (valeur ${nodes[ch.right].val}).`,
      });
      hR = dfs(ch.right);
    } else {
      hR = cfg.base;
      add({
        phase: "base_null", side: "right", currentNode: id, hLeft: hL, hRight: cfg.base,
        description: `${cfg.noun}(${n.val}) : le fils droit est absent (None) → ${cfg.noun}(None) = ${fmtBase(cfg.base)}.`,
      });
    }

    const h = cfg.combine(hL, hR);
    returned[id] = h;

    add({
      phase: "computed", currentNode: id, hLeft: hL, hRight: hR,
      description: `${cfg.noun}(${n.val}) = ${cfg.formula(hL, hR)} = ${h}. On retourne ${h} au nœud appelant.`,
    });

    callStack.pop();
    return h;
  }

  const finalH = dfs(root);

  add({
    phase: "done",
    description: `Algorithme terminé ! ${cfg.done(finalH)}`,
  });

  return steps;
}

const codeLines = (cfg) => [
  `def ${cfg.noun}(arbre):`,
  "    if arbre is None:",
  `        return ${cfg.base}`,
  `    gauche = ${cfg.noun}(arbre.gauche)`,
  `    droite = ${cfg.noun}(arbre.droit)`,
  `    ${cfg.code}`,
];

const PHASE_LINES = {
  init:          [1],
  call:          [2],
  base_null:     [2, 3],
  recurse_left:  [4],
  recurse_right: [5],
  computed:      [6],
  done:          [6],
};

const PHASE_COLORS = {
  init:          "#64748b",
  call:          "#60a5fa",
  base_null:     "#f59e0b",
  recurse_left:  "#818cf8",
  recurse_right: "#a78bfa",
  computed:      "#4ade80",
  done:          "#4ade80",
};

const PHASE_LABELS = {
  init:          "Initialisation",
  call:          "Entrée dans la fonction",
  base_null:     "Cas de base (None)",
  recurse_left:  "Appel récursif gauche",
  recurse_right: "Appel récursif droit",
  computed:      "Calcul et retour",
  done:          "Terminé",
};

export default function HauteurArbre({ mode = "hauteur" }) {
  const { T } = useOutletContext();
  const cfg = CONFIG[mode];
  const CODE_LINES = codeLines(cfg);

  const [presetIdx, setPresetIdx] = useState(0);
  const [steps,     setSteps]     = useState(() => buildSteps(PRESETS[0], cfg));
  const [stepIdx,   setStepIdx]   = useState(0);

  const selectPreset = (i) => {
    setPresetIdx(i);
    setSteps(buildSteps(PRESETS[i], cfg));
    setStepIdx(0);
  };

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

  const preset   = PRESETS[presetIdx];
  const current  = steps[stepIdx];
  const progress = steps.length > 1 ? (stepIdx / (steps.length - 1)) * 100 : 100;
  const { nodes, children, svgH } = preset;

  const nodeVisual = (id) => {
    const { phase, currentNode, returned, callStack } = current;
    const isActive   = id === currentNode;
    const isComputed = id in returned;
    const isInStack  = callStack.includes(id);
    if (phase === "done")                 return { fill: "#14532d44", stroke: "#4ade8066", text: "#4ade80" };
    if (isActive && phase === "computed") return { fill: "#14532d",   stroke: "#4ade80",   text: "#4ade80" };
    if (isActive)                         return { fill: "#1e3a5f",   stroke: "#60a5fa",   text: "#93c5fd" };
    if (isComputed)                       return { fill: "#14532d44", stroke: "#4ade8066", text: "#4ade80" };
    if (isInStack)                        return { fill: "#1e3a5f22", stroke: "#60a5fa55", text: T.textSecondary };
    return { fill: T.cardBg, stroke: T.cardBorder, text: T.textPrimary };
  };

  const edges = [];
  for (const [pid, ch] of Object.entries(children)) {
    for (const [, cid] of Object.entries(ch)) {
      if (!cid) continue;
      const p = nodes[pid], c = nodes[cid];
      edges.push(<line key={`${pid}-${cid}`} x1={p.x} y1={p.y} x2={c.x} y2={c.y} stroke={T.cardBorder} strokeWidth={2} />);
    }
  }

  const nodeElems = Object.entries(nodes).map(([id, n]) => {
    const v = nodeVisual(id);
    const h = current.returned[id];
    const isActive = id === current.currentNode && current.phase !== "init" && current.phase !== "done";
    return (
      <g key={id}>
        <circle cx={n.x} cy={n.y} r={22}
          fill={v.fill} stroke={v.stroke} strokeWidth={2.5}
          style={{ filter: isActive ? `drop-shadow(0 0 7px ${v.stroke})` : "none", transition: "fill 0.2s, stroke 0.2s" }}
        />
        <text x={n.x} y={n.y + 6} textAnchor="middle"
          fill={v.text} fontSize={16} fontWeight={700} fontFamily="monospace">
          {n.val}
        </text>
        {h !== undefined && (
          <g>
            <circle cx={n.x + 20} cy={n.y - 20} r={12} fill="#14532d" stroke="#4ade80" strokeWidth={1.5} />
            <text x={n.x + 20} y={n.y - 16} textAnchor="middle"
              fill="#4ade80" fontSize={12} fontWeight={700} fontFamily="monospace">
              {h}
            </text>
          </g>
        )}
      </g>
    );
  });

  const stateVars = () => {
    const { currentNode, hLeft, hRight } = current;
    if (!currentNode) return [];
    const nval   = nodes[currentNode].val;
    const hResult = current.returned[currentNode];
    return [
      { label: "arbre",  value: nval,                            color: T.accent },
      { label: "gauche", value: hLeft  !== null ? hLeft  : "?",  color: hLeft  !== null ? "#818cf8" : T.textSecondary },
      { label: "droite", value: hRight !== null ? hRight : "?",  color: hRight !== null ? "#a78bfa" : T.textSecondary },
      { label: cfg.noun, value: hResult !== undefined ? hResult : "?", color: hResult !== undefined ? "#4ade80" : T.textSecondary },
    ];
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            {cfg.title}
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Récursif</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Terminale NSI · arbre binaire · appels récursifs
          </div>
        </div>

        {/* Sélection du preset */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Choisir un arbre</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {PRESETS.map((p, i) => (
              <button key={p.id} onClick={() => selectPreset(i)} style={{
                padding: "8px 16px", borderRadius: 7,
                border: `1px solid ${i === presetIdx ? T.accent : T.cardBorder}`,
                background: i === presetIdx ? `${T.accent}22` : "transparent",
                color: i === presetIdx ? T.accent : T.textPrimary,
                cursor: "pointer", fontSize: 13,
                fontWeight: i === presetIdx ? 700 : 400,
                fontFamily: "'Courier New', monospace",
                transition: "all 0.15s",
              }}>
                {p.label}
                <span style={{ fontSize: 10, color: T.textSecondary, marginLeft: 8 }}>{p.subtitle}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Contrôles */}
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

          {/* SVG arbre */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 300px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Arbre binaire</div>
            <svg width="100%" viewBox={`0 0 480 ${svgH}`} style={{ display: "block", overflow: "visible" }}>
              {edges}
              {nodeElems}
            </svg>
            <div style={{ marginTop: 16, display: "flex", gap: 14, flexWrap: "wrap" }}>
              {[
                { fill: "#1e3a5f",   stroke: "#60a5fa",   label: "Nœud en cours de traitement" },
                { fill: "#14532d44", stroke: "#4ade8066", label: `${cfg.noun[0].toUpperCase()}${cfg.noun.slice(1)} calculée ✓` },
                { fill: "transparent", stroke: T.cardBorder, label: "Non encore visité" },
              ].map(({ fill, stroke, label }) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <svg width={16} height={16} style={{ flexShrink: 0 }}>
                    <circle cx={8} cy={8} r={7} fill={fill} stroke={stroke} strokeWidth={1.5} />
                  </svg>
                  <span style={{ fontSize: 11, color: T.textBody }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Panneau droit */}
          <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>

            {/* Phase */}
            <div style={{ background: T.cardBg, border: `1px solid ${PHASE_COLORS[current.phase]}44`, borderLeft: `3px solid ${PHASE_COLORS[current.phase]}`, borderRadius: 8, padding: "12px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
              <div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
            </div>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
            </div>

            {/* État */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>État</div>
              {stateVars().length === 0
                ? <span style={{ fontSize: 13, color: T.textSecondary, fontStyle: "italic" }}>—</span>
                : <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                    {stateVars().map(({ label, value, color }) => (
                      <div key={label}>
                        <div style={{ fontSize: 11, color: T.textSecondary, marginBottom: 2, fontFamily: "monospace" }}>{label}</div>
                        <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "monospace" }}>{String(value)}</div>
                      </div>
                    ))}
                  </div>
              }
            </div>

            {/* Pile d'appels */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
                Pile d'appels ({current.callStack.length})
              </div>
              {current.callStack.length === 0
                ? <span style={{ fontSize: 13, color: T.textSecondary, fontStyle: "italic" }}>vide</span>
                : <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {current.callStack.map((nid, i) => {
                      const isTop = i === current.callStack.length - 1;
                      return (
                        <div key={`${nid}-${i}`} style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: i * 10 }}>
                          <span style={{ fontSize: 11, color: T.textSecondary, flexShrink: 0 }}>
                            {isTop ? "▸" : "└─"}
                          </span>
                          <span style={{ fontFamily: "monospace", fontSize: 13, color: isTop ? T.accent : T.textBody, fontWeight: isTop ? 700 : 400 }}>
                            {cfg.noun}({nodes[nid].val})
                          </span>
                          {isTop && <span style={{ fontSize: 10, color: T.textSecondary }}>← en cours</span>}
                        </div>
                      );
                    })}
                  </div>
              }
            </div>

          </div>
        </div>

        {/* Code Python */}
        <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginBottom: 12, flexWrap: "wrap" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase" }}>Code Python</div>
            <div style={{ fontSize: 11, color: T.textSecondary }}>
              Chaque appel renvoie{" "}
              <code style={{ color: T.accent, fontSize: 12 }}>{cfg.formulaText}</code>
              , ou{" "}
              <code style={{ color: T.accent, fontSize: 12 }}>{fmtBase(cfg.base)}</code>
              {" "}si l'arbre est vide
            </div>
          </div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
            {CODE_LINES.map((line, i) => {
              const lineNum    = i + 1;
              const isActive   = PHASE_LINES[current.phase]?.includes(lineNum);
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
