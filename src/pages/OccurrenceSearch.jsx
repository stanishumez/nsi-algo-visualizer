import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const DEFAULT_TABLEAU = [3, 7, 2, 7, 8, 7, 1, 4];
const DEFAULT_VALEUR  = 7;

function buildSteps(tableau, valeur) {
  const steps = [];
  const n = tableau.length;

  const base = (overrides) => ({
    phase: "init", index: -1, compteur: 0, found: [], ...overrides,
  });

  steps.push(base({
    description: `Initialisation : tableau de ${n} éléments, on cherche la valeur ${valeur}. Compteur mis à 0.`,
  }));

  let compteur = 0;
  const found = [];

  for (let i = 0; i < n; i++) {
    const val = tableau[i];

    steps.push(base({
      phase: "compare", index: i, compteur, found: [...found],
      description: `i=${i} : on examine tableau[${i}] = ${val}. Est-ce que ${val} == ${valeur} ?`,
    }));

    if (val === valeur) {
      compteur++;
      found.push(i);
      steps.push(base({
        phase: "found_occ", index: i, compteur, found: [...found],
        description: `tableau[${i}] = ${val} == ${valeur} ✓ — Occurrence trouvée ! Le compteur passe à ${compteur}.`,
      }));
    } else {
      steps.push(base({
        phase: "skip", index: i, compteur, found: [...found],
        description: `tableau[${i}] = ${val} ≠ ${valeur} — Ce n'est pas la valeur cherchée. On passe à la case suivante.`,
      }));
    }
  }

  steps.push(base({
    phase: "done", index: -1, compteur, found: [...found],
    description: compteur === 0
      ? `Parcours terminé. La valeur ${valeur} n'est pas présente dans le tableau. compteur = 0.`
      : `Parcours terminé. La valeur ${valeur} apparaît ${compteur} fois dans le tableau, aux indices ${found.join(", ")}.`,
  }));

  return steps;
}

const CODE_LINES = [
  "def recherche(tableau, valeur):",
  "    for i in range(len(tableau)):",
  "        if tableau[i] == valeur:",
  "            return True",
  "    return False",
  "",
  "",
  "def compter(tableau, valeur):",
  "    compteur = 0",
  "    for i in range(len(tableau)):",
  "        if tableau[i] == valeur:",
  "            compteur += 1",
  "    return compteur",
];

const PHASE_LINES = {
  init:      [8, 9],
  compare:   [10, 11],
  found_occ: [11, 12],
  skip:      [10, 11],
  done:      [13],
};

const PHASE_COLORS = {
  init:      "#64748b",
  compare:   "#60a5fa",
  found_occ: "#4ade80",
  skip:      "#f59e0b",
  done:      "#64748b",
};

const PHASE_LABELS = {
  init:      "Initialisation",
  compare:   "Comparaison",
  found_occ: "Occurrence trouvée !",
  skip:      "Valeur différente",
  done:      "Terminé",
};

function parseTableau(raw) {
  return raw
    .split(/[\s,;]+/)
    .map(s => parseInt(s, 10))
    .filter(n => !isNaN(n))
    .slice(0, 15);
}

export default function OccurrenceSearch() {
  const { T } = useOutletContext();

  const [tableauInput, setTableauInput] = useState(DEFAULT_TABLEAU.join(" "));
  const [valeurInput,  setValeurInput]  = useState(String(DEFAULT_VALEUR));
  const [tableau, setTableau] = useState(DEFAULT_TABLEAU);
  const [valeur,  setValeur]  = useState(DEFAULT_VALEUR);
  const [steps,   setSteps]   = useState(() => buildSteps(DEFAULT_TABLEAU, DEFAULT_VALEUR));
  const [stepIdx, setStepIdx] = useState(0);

  const apply = () => {
    const t = parseTableau(tableauInput);
    const v = parseInt(valeurInput.trim(), 10);
    if (t.length === 0 || isNaN(v)) return;
    setTableau(t);
    setValeur(v);
    setSteps(buildSteps(t, v));
    setStepIdx(0);
    setTableauInput(t.join(" "));
    setValeurInput(String(v));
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
    const { phase, index, found } = current;
    const isCurrent     = idx === index;
    const isPrevFound   = found.includes(idx) && idx < index;
    const isPrevSkipped = idx < index && !found.includes(idx);

    if (isCurrent && phase === "found_occ") return { bg: "#14532d", border: "#4ade80", color: "#4ade80" };
    if (isCurrent && phase === "compare")   return { bg: "#1e3a5f", border: "#60a5fa", color: "#93c5fd" };
    if (isCurrent && phase === "skip")      return { bg: "#451a0322", border: "#f59e0b", color: T.textSecondary };
    if (isCurrent && phase === "done")      return { bg: T.cardBg,   border: T.cardBorder, color: T.textPrimary };
    if (isPrevFound)                        return { bg: "#14532d44", border: "#4ade8066", color: "#4ade80" };
    if (isPrevSkipped)                      return { bg: T.pageBg,   border: T.cardBorder, color: T.textSecondary };
    if (phase === "done" && found.includes(idx)) return { bg: "#14532d44", border: "#4ade8066", color: "#4ade80" };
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
            Recherche d'Occurrence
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
                Tableau (entiers séparés par des espaces, max 15)
              </div>
              <input
                value={tableauInput}
                onChange={e => setTableauInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. 3 7 2 7 8 7 1 4"
                style={inputStyle}
              />
            </div>
            <div style={{ flex: "1 1 80px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Valeur cherchée</div>
              <input
                value={valeurInput}
                onChange={e => setValeurInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. 7"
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

            {/* Valeur cherchée */}
            <div style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 13, color: T.textSecondary }}>Valeur cherchée :</span>
              <div style={{ background: "#1d4ed8", color: "#bfdbfe", border: "1px solid #3b82f6", borderRadius: 6, padding: "6px 16px", fontWeight: 700, fontSize: 18, fontFamily: "monospace" }}>
                {valeur}
              </div>
            </div>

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
                      boxShadow: isCurrent && current.phase !== "init" && current.phase !== "done"
                        ? `0 0 12px ${PHASE_COLORS[current.phase]}44` : "none",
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

            {/* Legend */}
            <div style={{ marginTop: 20, display: "flex", gap: 14, flexWrap: "wrap" }}>
              {[
                { bg: "#1e3a5f", border: "#60a5fa", label: "Case en cours d'examen" },
                { bg: "#14532d44", border: "#4ade8066", label: "Occurrence trouvée ✓" },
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
                  { label: "i",          value: current.index >= 0 ? current.index : "—",                     color: T.accent },
                  { label: "tableau[i]", value: current.index >= 0 ? tableau[current.index] : "—",             color: T.textPrimary },
                  { label: "compteur",   value: current.compteur,                                               color: current.compteur > 0 ? "#4ade80" : T.h1 },
                ].map(({ label, value, color }) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: T.textSecondary, marginBottom: 2, fontFamily: "monospace" }}>{label}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Occurrences */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Indices trouvés</div>
              {current.found.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>aucune occurrence pour l'instant</span>
                : <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {current.found.map(pos => (
                      <div key={pos} style={{ background: T.visitedChip.bg, color: T.visitedChip.color, border: `1px solid ${T.visitedChip.border}`, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontFamily: "monospace", fontSize: 14 }}>
                        [{pos}]
                      </div>
                    ))}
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
              <code style={{ color: T.accent, fontSize: 12 }}>recherche()</code> renvoie un booléen (s'arrête au premier résultat) ·{" "}
              <code style={{ color: T.accent, fontSize: 12 }}>compter()</code> parcourt tout le tableau et compte les occurrences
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
