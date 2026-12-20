import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

const NODES = {
  A: { x: 240, y: 50  },
  B: { x: 130, y: 140 },
  C: { x: 350, y: 140 },
  D: { x: 70,  y: 230 },
  E: { x: 190, y: 230 },
  F: { x: 410, y: 230 },
  G: { x: 150, y: 320 },
  H: { x: 230, y: 320 },
};

const CHILDREN = {
  A: { gauche: "B",  droit: "C"  },
  B: { gauche: "D",  droit: "E"  },
  C: { gauche: null, droit: "F"  },
  D: { gauche: null, droit: null },
  E: { gauche: "G",  droit: "H"  },
  F: { gauche: null, droit: null },
  G: { gauche: null, droit: null },
  H: { gauche: null, droit: null },
};

const ROOT = "A";

// Ordre des trois actions effectuées sur chaque nœud, selon le parcours
const MODES = {
  prefixe: { label: "Préfixe", order: ["visit", "gauche", "droit"], rule: "racine, puis sous-arbre gauche, puis sous-arbre droit" },
  infixe:  { label: "Infixe",  order: ["gauche", "visit", "droit"], rule: "sous-arbre gauche, puis racine, puis sous-arbre droit" },
  suffixe: { label: "Suffixe", order: ["gauche", "droit", "visit"], rule: "sous-arbre gauche, puis sous-arbre droit, puis racine" },
};

// Ligne (1-indexée) du code Python correspondant à chaque action
const actionLine = (mode, action) => 4 + MODES[mode].order.indexOf(action);

function codeLines(mode) {
  const text = {
    visit:  "    print(arbre.valeur)        # traiter la racine",
    gauche: `    ${mode}(arbre.gauche)`,
    droit:  `    ${mode}(arbre.droit)`,
  };
  return [
    `def ${mode}(arbre):`,
    "    if arbre is None:",
    "        return",
    ...MODES[mode].order.map(a => text[a]),
  ];
}

function buildSteps(mode) {
  const steps = [];
  const output = [];
  const stack = [];
  const add = (o) => steps.push({ output: [...output], stack: [...stack], current: null, line: null, ...o });

  add({
    phase: "init",
    description: `Parcours ${MODES[mode].label.toLowerCase()} : pour chaque nœud, on traite ${MODES[mode].rule}. On lance ${mode}(${ROOT}).`,
  });

  function walk(id) {
    stack.push(id);
    add({ phase: "call", current: id, description: `Appel ${mode}(${id}) : le nœud n'est pas vide.` });

    for (const action of MODES[mode].order) {
      const line = actionLine(mode, action);
      if (action === "visit") {
        output.push(id);
        add({ phase: "visit", current: id, line, description: `On traite la racine du sous-arbre : on affiche ${id}. Résultat : ${output.join(" ")}.` });
        continue;
      }
      const child = CHILDREN[id][action];
      if (child) {
        add({ phase: "descend", current: id, line, description: `Appel récursif sur le fils ${action} de ${id} : ${mode}(${child}).` });
        walk(child);
      } else {
        add({ phase: "none", current: id, line, description: `Le fils ${action} de ${id} est vide : ${mode}(None) s'arrête aussitôt (cas de base).` });
      }
    }

    stack.pop();
    add({
      phase: "return", current: stack[stack.length - 1] ?? null,
      description: `${mode}(${id}) est terminé${stack.length ? `, on revient dans ${mode}(${stack[stack.length - 1]})` : ""}.`,
    });
  }

  walk(ROOT);
  add({ phase: "done", description: `Parcours ${MODES[mode].label.toLowerCase()} terminé : ${output.join(" ")}.` });
  return steps;
}

const PHASE_LABELS = {
  init:    "Initialisation",
  call:    "Appel récursif",
  visit:   "Traiter la racine",
  descend: "Descendre dans un fils",
  none:    "Fils vide (cas de base)",
  return:  "Retour au parent",
  done:    "Terminé ✓",
};

const PHASE_COLORS = {
  init:    "#64748b",
  call:    "#60a5fa",
  visit:   "#4ade80",
  descend: "#a78bfa",
  none:    "#f59e0b",
  return:  "#94a3b8",
  done:    "#4ade80",
};

function phaseLines(step) {
  if (step.line) return [step.line, ...(step.phase === "none" ? [2, 3] : [])];
  return { call: [1, 2], init: [1], done: [] }[step.phase] ?? [];
}

export default function ParcoursArbre() {
  const { T } = useOutletContext();
  const [mode, setMode] = useState("prefixe");
  const [step, setStep] = useState(0);
  const steps = useMemo(() => buildSteps(mode), [mode]);
  const code = useMemo(() => codeLines(mode), [mode]);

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

  const chooseMode = (m) => { setMode(m); setStep(0); };

  const current = steps[step];
  const last = steps.length - 1;
  const progress = (step / last) * 100;
  const active = phaseLines(current);
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };

  const nodeVisual = (id) => {
    if (id === current.current && current.phase === "visit") return { fill: "#4ade80", stroke: "#fff", text: "#0f172a" };
    if (id === current.current) return { fill: "#f59e0b", stroke: "#fff", text: "#0f172a" };
    if (current.output.includes(id)) return { fill: "#14532d", stroke: "#4ade80", text: "#4ade80" };
    if (current.stack.includes(id)) return { fill: "#1e3a5f", stroke: "#60a5fa", text: "#93c5fd" };
    return { fill: T.cardBg, stroke: T.nodeBorderDefault, text: T.textPrimary };
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Parcours en Profondeur d'un Arbre
          <span style={{ color: T.accent, marginLeft: 10 }}>{MODES[mode].label}</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>arbre binaire · {MODES[mode].rule}</div>
      </div>

      {/* Choix du parcours */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16, flexWrap: "wrap" }}>
        {Object.entries(MODES).map(([id, m]) => (
          <button key={id} onClick={() => chooseMode(id)} style={{
            background: mode === id ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
            color: mode === id ? "#fff" : T.btnPrevEnabled.color,
            border: `1px solid ${mode === id ? "transparent" : T.btnPrevEnabled.border}`,
            borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
          }}>{m.label}</button>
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

        {/* Arbre */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 300px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Arbre binaire</div>
          <svg viewBox="0 0 480 370" width="100%" style={{ display: "block", overflow: "visible" }}>
            {Object.entries(CHILDREN).flatMap(([p, ch]) =>
              [ch.gauche, ch.droit].filter(Boolean).map(c => (
                <line key={`${p}-${c}`} x1={NODES[p].x} y1={NODES[p].y} x2={NODES[c].x} y2={NODES[c].y}
                  stroke={current.stack.includes(c) ? "#60a5fa" : T.edgeDefault} strokeWidth={current.stack.includes(c) ? 3 : 2} />
              ))
            )}
            {Object.entries(NODES).map(([id, n]) => {
              const v = nodeVisual(id);
              const rank = current.output.indexOf(id);
              return (
                <g key={id}>
                  <circle cx={n.x} cy={n.y} r={24} fill={v.fill} stroke={v.stroke} strokeWidth={2.5} style={{ transition: "fill 0.2s, stroke 0.2s" }} />
                  <text x={n.x} y={n.y + 6} textAnchor="middle" fill={v.text} fontSize={17} fontWeight={700} fontFamily="monospace">{id}</text>
                  {rank >= 0 && (
                    <g>
                      <circle cx={n.x + 22} cy={n.y - 22} r={11} fill="#14532d" stroke="#4ade80" strokeWidth={1.5} />
                      <text x={n.x + 22} y={n.y - 18} textAnchor="middle" fill="#4ade80" fontSize={12} fontWeight={700} fontFamily="monospace">{rank + 1}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
          <div style={{ marginTop: 12, display: "flex", gap: 14, flexWrap: "wrap" }}>
            {[
              { fill: "#f59e0b", stroke: "#f59e0b", label: "Appel en cours" },
              { fill: "#1e3a5f", stroke: "#60a5fa", label: "Dans la pile d'appels" },
              { fill: "#14532d", stroke: "#4ade80", label: "Affiché (rang)" },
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
            <div style={panelTitle}>Affichage</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", minHeight: 32 }}>
              {current.output.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>rien pour l'instant</span>
                : current.output.map(n => (
                    <div key={n} style={{ background: T.visitedChip.bg, color: T.visitedChip.color, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontSize: 15, border: `1px solid ${T.visitedChip.border}` }}>{n}</div>
                  ))
              }
            </div>
          </div>

          <div style={panel}>
            <div style={panelTitle}>Pile d'appels ({current.stack.length})</div>
            <div style={{ display: "flex", flexDirection: "column-reverse", gap: 4, fontFamily: "'Courier New', monospace", fontSize: 13 }}>
              {current.stack.length === 0
                ? <span style={{ color: T.textSecondary, fontStyle: "italic" }}>vide</span>
                : current.stack.map((id, i) => {
                    const s = i === current.stack.length - 1 ? T.queueFirst : T.queueRest;
                    return <div key={i} style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 6, padding: "3px 10px" }}>{mode}({id})</div>;
                  })
              }
            </div>
          </div>
        </div>
      </div>

      {/* Code Python */}
      <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
        <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Code Python</div>
        <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
          {code.map((line, i) => {
            const lineNum = i + 1;
            const isActive = active.includes(lineNum);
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
