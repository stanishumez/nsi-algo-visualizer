import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const DEFAULT_TABLEAU = [3, 7, 2, 9, 1, 5, 8, 4];

function buildSteps(tableau, mode) {
  const steps = [];
  const n = tableau.length;
  const isMax    = mode === "max";
  const label    = isMax ? "maximum" : "minimum";
  const varName  = isMax ? "maxi" : "mini";
  const cmp      = isMax ? ">" : "<";
  const better   = (a, b) => isMax ? a > b : a < b;

  const base = (overrides) => ({
    phase: "init", index: -1, extremumIdx: 0, extremum: tableau[0], mode, ...overrides,
  });

  if (n === 0) {
    steps.push(base({ phase: "done", description: "Tableau vide." }));
    return steps;
  }

  let extremum    = tableau[0];
  let extremumIdx = 0;

  steps.push(base({
    description: `Initialisation : ${varName} = tableau[0] = ${tableau[0]}. C'est notre ${label} provisoire.`,
  }));

  for (let i = 1; i < n; i++) {
    const val = tableau[i];

    steps.push(base({
      phase: "compare", index: i, extremumIdx, extremum,
      description: `i=${i} : tableau[${i}] = ${val}. Est-ce que ${val} ${cmp} ${extremum} (${varName} actuel) ?`,
    }));

    if (better(val, extremum)) {
      const prev  = extremum;
      extremum    = val;
      extremumIdx = i;
      steps.push(base({
        phase: "update", index: i, extremumIdx, extremum,
        description: `${val} ${cmp} ${prev} ✓ — Nouveau ${label} ! ${varName} passe de ${prev} à ${val} (indice ${i}).`,
      }));
    } else {
      steps.push(base({
        phase: "keep", index: i, extremumIdx, extremum,
        description: `${val} n'est pas ${isMax ? "supérieur" : "inférieur"} à ${extremum} — ${varName} reste ${extremum} (indice ${extremumIdx}).`,
      }));
    }
  }

  steps.push(base({
    phase: "done", index: -1, extremumIdx, extremum,
    description: `Parcours terminé. Le ${label} est ${extremum}, trouvé à l'indice ${extremumIdx}.`,
  }));

  return steps;
}

const CODE_LINES = [
  "def maximum(tableau):",
  "    maxi = tableau[0]",
  "    for i in range(1, len(tableau)):",
  "        if tableau[i] > maxi:",
  "            maxi = tableau[i]",
  "    return maxi",
  "",
  "",
  "def minimum(tableau):",
  "    mini = tableau[0]",
  "    for i in range(1, len(tableau)):",
  "        if tableau[i] < mini:",
  "            mini = tableau[i]",
  "    return mini",
];

const PHASE_LINES = {
  max: { init: [1,2], compare: [3,4], update: [4,5], keep: [3,4], done: [6] },
  min: { init: [9,10], compare: [11,12], update: [12,13], keep: [11,12], done: [14] },
};

const PHASE_COLORS = {
  init:    "#64748b",
  compare: "#60a5fa",
  update:  "#a78bfa",
  keep:    "#f59e0b",
  done:    "#64748b",
};

const PHASE_LABELS = {
  init:    "Initialisation",
  compare: "Comparaison",
  update:  "", // computed dynamically
  keep:    "Pas de changement",
  done:    "Terminé",
};

function parseTableau(raw) {
  return raw
    .split(/[\s,;]+/)
    .map(s => parseInt(s, 10))
    .filter(n => !isNaN(n))
    .slice(0, 15);
}

export default function ExtremumSearch() {
  const { T } = useOutletContext();

  const [tableauInput, setTableauInput] = useState(DEFAULT_TABLEAU.join(" "));
  const [tableau, setTableau] = useState(DEFAULT_TABLEAU);
  const [mode,    setMode]    = useState("max");
  const [steps,   setSteps]   = useState(() => buildSteps(DEFAULT_TABLEAU, "max"));
  const [stepIdx, setStepIdx] = useState(0);

  const rebuild = (t, m) => {
    setSteps(buildSteps(t, m));
    setStepIdx(0);
  };

  const apply = () => {
    const t = parseTableau(tableauInput);
    if (t.length === 0) return;
    setTableau(t);
    setTableauInput(t.join(" "));
    rebuild(t, mode);
  };

  const switchMode = (m) => {
    if (m === mode) return;
    setMode(m);
    rebuild(tableau, m);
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

  const current    = steps[stepIdx];
  const progress   = steps.length > 1 ? (stepIdx / (steps.length - 1)) * 100 : 100;
  const phaseLabel = current.phase === "update"
    ? (current.mode === "max" ? "Nouveau maximum !" : "Nouveau minimum !")
    : PHASE_LABELS[current.phase];
  const activeLines = PHASE_LINES[current.mode]?.[current.phase] ?? [];

  const CELL_W = 52;

  const cellStyle = (idx) => {
    const { phase, index, extremumIdx } = current;

    if (phase === "init") {
      if (idx === 0) return { bg: "#451a03", border: "#f59e0b", color: "#fcd34d" };
      return { bg: T.cardBg, border: T.cardBorder, color: T.textPrimary };
    }
    if (phase === "done") {
      if (idx === extremumIdx) return { bg: "#451a03", border: "#f59e0b", color: "#fcd34d" };
      return { bg: T.pageBg, border: T.cardBorder, color: T.textSecondary };
    }
    if (idx === index) {
      if (phase === "update")  return { bg: "#3b0764", border: "#a78bfa", color: "#c4b5fd" };
      if (phase === "compare") return { bg: "#1e3a5f", border: "#60a5fa", color: "#93c5fd" };
      if (phase === "keep")    return { bg: T.pageBg,  border: "#f59e0b88", color: T.textSecondary };
    }
    if (idx === extremumIdx) return { bg: "#451a03", border: "#f59e0b", color: "#fcd34d" };
    if (idx > 0 && idx < index) return { bg: T.pageBg, border: T.cardBorder, color: T.textSecondary };
    return { bg: T.cardBg, border: T.cardBorder, color: T.textPrimary };
  };

  const inputStyle = {
    padding: "8px 12px", borderRadius: 7,
    border: `1px solid ${T.cardBorder}`,
    background: T.pageBg, color: T.textPrimary,
    fontFamily: "'Courier New', monospace", fontSize: 14,
    outline: "none", width: "100%",
  };

  const modeBtn = (m, label) => ({
    background: mode === m ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
    color:      mode === m ? "#fff" : T.btnPrevEnabled.color,
    border:     `1px solid ${mode === m ? "transparent" : T.btnPrevEnabled.border}`,
    borderRadius: 7, padding: "8px 18px", fontWeight: 700, fontSize: 13,
    cursor: "pointer",
  });

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            Recherche d'un Extremum
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Parcours séquentiel</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Première NSI · trouver le maximum ou le minimum d'un tableau
          </div>
        </div>

        {/* Inputs */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 200px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>
                Tableau (entiers séparés par des espaces, max 15)
              </div>
              <input
                value={tableauInput}
                onChange={e => setTableauInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. 3 7 2 9 1 5 8 4"
                style={inputStyle}
              />
            </div>
            <button onClick={apply} style={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", color: "#fff", border: "none", borderRadius: 7, padding: "9px 20px", fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>
              Appliquer
            </button>
            <div style={{ display: "flex", gap: 8, flexShrink: 0, alignItems: "center" }}>
              <button onClick={() => switchMode("max")} style={modeBtn("max", "Maximum")}>Maximum</button>
              <button onClick={() => switchMode("min")} style={modeBtn("min", "Minimum")}>Minimum</button>
            </div>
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
          <div style={{ fontSize: 11, color: T.textSecondary, letterSpacing: 1 }}>← → ou Espace pour naviguer (hors champ texte)</div>
        </div>

        {/* Contenu principal */}
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

          {/* Visualisation */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 300px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 16, textTransform: "uppercase" }}>Tableau</div>

            <div style={{ overflowX: "auto", paddingBottom: 8 }}>
              {/* Index row */}
              <div style={{ display: "flex", marginBottom: 4 }}>
                {tableau.map((_, idx) => (
                  <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center", fontSize: 10, color: T.textSecondary, fontFamily: "monospace" }}>
                    [{idx}]
                  </div>
                ))}
              </div>

              {/* Cells */}
              <div style={{ display: "flex" }}>
                {tableau.map((val, idx) => {
                  const { bg, border, color } = cellStyle(idx);
                  const isCurrent = idx === current.index;
                  return (
                    <div key={idx} style={{
                      width: CELL_W - 2, height: 56, marginRight: 2,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0,
                      background: bg,
                      border: `2px solid ${border}`,
                      borderRadius: 7,
                      transition: "background 0.2s, border-color 0.2s",
                      boxShadow: isCurrent && current.phase !== "init" && current.phase !== "done"
                        ? `0 0 12px ${PHASE_COLORS[current.phase]}55` : "none",
                    }}>
                      <span style={{ fontSize: 20, fontWeight: 700, fontFamily: "monospace", color }}>{val}</span>
                    </div>
                  );
                })}
              </div>

              {/* Pointer row */}
              <div style={{ display: "flex", marginTop: 4 }}>
                {tableau.map((_, idx) => (
                  <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center" }}>
                    {idx === current.index && current.phase !== "init" && current.phase !== "done"
                      ? <span style={{ fontSize: 12, color: PHASE_COLORS[current.phase] }}>▲</span>
                      : null
                    }
                  </div>
                ))}
              </div>
            </div>

            {/* Légende */}
            <div style={{ marginTop: 20, display: "flex", gap: 14, flexWrap: "wrap" }}>
              {[
                { bg: "#451a03",  border: "#f59e0b",   label: `${current.mode === "max" ? "Maximum" : "Minimum"} provisoire` },
                { bg: "#1e3a5f",  border: "#60a5fa",   label: "Case en cours d'examen" },
                { bg: "#3b0764",  border: "#a78bfa",   label: "Nouveau record !" },
                { bg: T.pageBg,   border: T.cardBorder, label: "Case déjà parcourue" },
              ].map(({ bg, border, label }) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 14, height: 14, borderRadius: 3, background: bg, border: `1.5px solid ${border}`, flexShrink: 0 }} />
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
              <div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700, fontSize: 15 }}>{phaseLabel}</div>
            </div>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
            </div>

            {/* État */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>État</div>
              <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-end" }}>
                {[
                  { label: "i",                              value: current.index >= 0 ? current.index : "—",        color: T.accent },
                  { label: "tableau[i]",                     value: current.index >= 0 ? tableau[current.index] : "—", color: T.textPrimary },
                  { label: current.mode === "max" ? "maxi" : "mini",
                    value: current.extremum,                                                                            color: "#fcd34d" },
                ].map(({ label, value, color }) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: T.textSecondary, marginBottom: 2, fontFamily: "monospace" }}>{label}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
                  </div>
                ))}
              </div>
              {current.extremum !== null && (
                <div style={{ marginTop: 12, fontSize: 12, color: T.textSecondary }}>
                  {current.mode === "max" ? "maxi" : "mini"} trouvé à l'indice{" "}
                  <span style={{ fontFamily: "monospace", color: "#f59e0b", fontWeight: 700 }}>{current.extremumIdx}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Code Python */}
        <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginBottom: 12, flexWrap: "wrap" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase" }}>Code Python</div>
            <div style={{ fontSize: 11, color: T.textSecondary }}>
              La fonction{" "}
              <code style={{ color: mode === "max" ? T.accent : T.textSecondary, fontSize: 12 }}>maximum()</code>
              {" "}et{" "}
              <code style={{ color: mode === "min" ? T.accent : T.textSecondary, fontSize: 12 }}>minimum()</code>
              {" "}— les lignes actives correspondent à la recherche du{" "}
              <strong style={{ color: T.textPrimary }}>{mode === "max" ? "maximum" : "minimum"}</strong>
            </div>
          </div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
            {CODE_LINES.map((line, i) => {
              const lineNum    = i + 1;
              const isActive   = activeLines.includes(lineNum);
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
