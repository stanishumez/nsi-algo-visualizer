import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const DEFAULT_TABLEAU = [12, 8, 15, 6, 19, 10, 7];

function buildSteps(tableau) {
  const steps = [];
  const n = tableau.length;

  const base = (overrides) => ({
    phase: "init", index: -1, somme: 0, moyenne: null, ...overrides,
  });

  steps.push(base({
    description: `Initialisation : tableau de ${n} éléments. On pose somme = 0, puis on va parcourir chaque case.`,
  }));

  let somme = 0;

  for (let i = 0; i < n; i++) {
    const val = tableau[i];
    const nouvelleSomme = somme + val;
    steps.push(base({
      phase: "add", index: i, somme: nouvelleSomme,
      description: `i=${i} : on ajoute tableau[${i}] = ${val} à la somme. somme = ${somme} + ${val} = ${nouvelleSomme}.`,
    }));
    somme = nouvelleSomme;
  }

  const moy = somme / n;
  steps.push(base({
    phase: "done", index: -1, somme, moyenne: moy,
    description: `Parcours terminé. somme = ${somme}, n = ${n}. Moyenne = ${somme} / ${n} = ${moy % 1 === 0 ? moy : moy.toFixed(2)}.`,
  }));

  return steps;
}

const CODE_LINES = [
  "def moyenne(tableau):",
  "    somme = 0",
  "    for i in range(len(tableau)):",
  "        somme = somme + tableau[i]",
  "    return somme / len(tableau)",
];

const PHASE_LINES = {
  init: [1, 2],
  add:  [3, 4],
  done: [5],
};

const PHASE_COLORS = {
  init: "#64748b",
  add:  "#60a5fa",
  done: "#4ade80",
};

const PHASE_LABELS = {
  init: "Initialisation",
  add:  "Ajout à la somme",
  done: "Calcul de la moyenne",
};

function parseTableau(raw) {
  return raw
    .split(/[\s,;]+/)
    .map(s => parseFloat(s))
    .filter(n => !isNaN(n))
    .slice(0, 15);
}

function fmt(n) {
  if (n === null || n === undefined) return "—";
  return n % 1 === 0 ? String(n) : n.toFixed(2);
}

export default function Moyenne() {
  const { T } = useOutletContext();

  const [tableauInput, setTableauInput] = useState(DEFAULT_TABLEAU.join(" "));
  const [tableau, setTableau] = useState(DEFAULT_TABLEAU);
  const [steps,   setSteps]   = useState(() => buildSteps(DEFAULT_TABLEAU));
  const [stepIdx, setStepIdx] = useState(0);

  const apply = () => {
    const t = parseTableau(tableauInput);
    if (t.length === 0) return;
    setTableau(t);
    setSteps(buildSteps(t));
    setStepIdx(0);
    setTableauInput(t.join(" "));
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

  const current  = steps[stepIdx];
  const progress = steps.length > 1 ? (stepIdx / (steps.length - 1)) * 100 : 100;

  const cellStyle = (idx) => {
    const { phase, index } = current;
    const isCurrent  = idx === index;
    const isPrevious = idx < index;

    if (isCurrent && phase === "add")  return { bg: "#1e3a5f", border: "#60a5fa", color: "#93c5fd" };
    if (isPrevious)                    return { bg: T.pageBg,  border: T.cardBorder, color: T.textSecondary };
    if (phase === "done")              return { bg: "#14532d44", border: "#4ade8066", color: "#4ade80" };
    return { bg: T.cardBg, border: T.cardBorder, color: T.textPrimary };
  };

  const inputStyle = {
    padding: "8px 12px", borderRadius: 7,
    border: `1px solid ${T.cardBorder}`,
    background: T.pageBg, color: T.textPrimary,
    fontFamily: "'Courier New', monospace", fontSize: 14,
    outline: "none", width: "100%",
  };

  const CELL_W = 52;

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            Calcul de la Moyenne
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Parcours séquentiel</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Première NSI · parcours d'un tableau de gauche à droite
          </div>
        </div>

        {/* Inputs */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: "3 1 200px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>
                Tableau (nombres séparés par des espaces, max 15)
              </div>
              <input
                value={tableauInput}
                onChange={e => setTableauInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. 12 8 15 6 19 10 7"
                style={inputStyle}
              />
            </div>
            <button
              onClick={apply}
              style={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", color: "#fff", border: "none", borderRadius: 7, padding: "9px 20px", fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}
            >
              Appliquer
            </button>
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

          {/* Visualisation du tableau */}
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
              <div style={{ display: "flex", gap: 0 }}>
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
                      boxShadow: isCurrent && current.phase === "add"
                        ? `0 0 12px ${PHASE_COLORS.add}44` : "none",
                    }}>
                      <span style={{ fontSize: 18, fontWeight: 700, fontFamily: "monospace", color }}>{fmt(val)}</span>
                    </div>
                  );
                })}
              </div>

              {/* Pointer row */}
              <div style={{ display: "flex", marginTop: 4 }}>
                {tableau.map((_, idx) => (
                  <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center" }}>
                    {idx === current.index && current.phase === "add"
                      ? <span style={{ fontSize: 12, color: PHASE_COLORS.add }}>▲</span>
                      : null
                    }
                  </div>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div style={{ marginTop: 20, display: "flex", gap: 14, flexWrap: "wrap" }}>
              {[
                { bg: "#1e3a5f",    border: "#60a5fa",    label: "Case en cours d'ajout" },
                { bg: T.pageBg,     border: T.cardBorder, label: "Case déjà parcourue" },
                { bg: "#14532d44",  border: "#4ade8066",  label: "Toutes les cases (résultat final)" },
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
              <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                {[
                  { label: "i",          value: current.index >= 0 ? current.index : "—",                color: T.accent },
                  { label: "tableau[i]", value: current.index >= 0 ? fmt(tableau[current.index]) : "—",  color: T.textPrimary },
                  { label: "somme",      value: fmt(current.somme),                                       color: current.somme > 0 ? "#60a5fa" : T.h1 },
                  { label: "moyenne",    value: current.moyenne !== null ? fmt(current.moyenne) : "—",    color: current.moyenne !== null ? "#4ade80" : T.textSecondary },
                ].map(({ label, value, color }) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: T.textSecondary, marginBottom: 2, fontFamily: "monospace" }}>{label}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Code Python */}
        <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginBottom: 12, flexWrap: "wrap" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase" }}>Code Python</div>
            <div style={{ fontSize: 11, color: T.textSecondary }}>
              <code style={{ color: T.accent, fontSize: 12 }}>moyenne()</code> accumule la somme de tous les éléments, puis divise par la longueur du tableau
            </div>
          </div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
            {CODE_LINES.map((line, i) => {
              const lineNum  = i + 1;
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
