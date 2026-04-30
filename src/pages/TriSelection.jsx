import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const DEFAULT_TABLEAU = [5, 2, 8, 1, 9, 3];

function buildSteps(tableau) {
  const steps = [];
  const arr = [...tableau];
  const n = arr.length;

  const base = (overrides) => ({
    phase: "init", arr: [...arr],
    i: -1, j: -1, idxMin: -1,
    ...overrides,
  });

  if (n <= 1) {
    steps.push(base({
      phase: "done", i: 0, idxMin: 0,
      description: "Tableau déjà trié (un seul élément).",
    }));
    return steps;
  }

  steps.push(base({
    description: `Initialisation : le tableau contient ${n} éléments. À chaque passage i, on cherche le minimum dans la partie non triée [i..${n - 1}] et on l'échange avec l'élément en position i.`,
  }));

  for (let i = 0; i < n - 1; i++) {
    let idxMin = i;

    steps.push(base({
      phase: "select", arr: [...arr],
      i, j: i, idxMin,
      description: `i=${i} : on suppose que le minimum de la partie non triée est tableau[${i}] = ${arr[i]}. On va parcourir [${i + 1}..${n - 1}] pour vérifier.`,
    }));

    for (let j = i + 1; j < n; j++) {
      const isNewMin = arr[j] < arr[idxMin];

      steps.push(base({
        phase: isNewMin ? "new_min" : "compare",
        arr: [...arr],
        i, j, idxMin: isNewMin ? j : idxMin,
        description: isNewMin
          ? `j=${j} : tableau[${j}] = ${arr[j]} < minimum actuel (${arr[idxMin]} en indice ${idxMin}) → nouveau minimum trouvé en indice ${j}.`
          : `j=${j} : tableau[${j}] = ${arr[j]} ≥ minimum actuel (${arr[idxMin]} en indice ${idxMin}) → on ne change pas le minimum.`,
      }));

      if (isNewMin) idxMin = j;
    }

    if (idxMin !== i) {
      steps.push(base({
        phase: "swap", arr: [...arr],
        i, j: idxMin, idxMin,
        description: `Échange : tableau[${i}] = ${arr[i]} ↔ tableau[${idxMin}] = ${arr[idxMin]}. Le minimum de la partie non triée prend sa place définitive en indice ${i}.`,
      }));
      [arr[i], arr[idxMin]] = [arr[idxMin], arr[i]];
    } else {
      steps.push(base({
        phase: "swap", arr: [...arr],
        i, j: i, idxMin: i,
        description: `tableau[${i}] = ${arr[i]} est déjà le minimum de la partie non triée → aucun échange nécessaire. Il reste en place.`,
      }));
    }

    steps.push(base({
      phase: "placed", arr: [...arr],
      i, j: -1, idxMin: i,
      description: `tableau[${i}] = ${arr[i]} est maintenant à sa place définitive. La partie triée s'étend de 0 à ${i}.`,
    }));
  }

  steps.push(base({
    phase: "done", arr: [...arr],
    i: n - 1, j: -1, idxMin: n - 1,
    description: `Tri terminé ! Le tableau est entièrement trié : [${arr.join(", ")}].`,
  }));

  return steps;
}

const CODE_LINES = [
  "def tri_selection(tableau):",
  "    for i in range(len(tableau) - 1):",
  "        idx_min = i",
  "        for j in range(i + 1, len(tableau)):",
  "            if tableau[j] < tableau[idx_min]:",
  "                idx_min = j",
  "        tableau[i], tableau[idx_min] = tableau[idx_min], tableau[i]",
  "    return tableau",
];

const PHASE_LINES = {
  init:    [2],
  select:  [3],
  compare: [4, 5],
  new_min: [5, 6],
  swap:    [7],
  placed:  [7],
  done:    [8],
};

const PHASE_COLORS = {
  init:    "#64748b",
  select:  "#60a5fa",
  compare: "#f59e0b",
  new_min: "#f97316",
  swap:    "#ec4899",
  placed:  "#22c55e",
  done:    "#22c55e",
};

const PHASE_LABELS = {
  init:    "Initialisation",
  select:  "Recherche du minimum",
  compare: "Comparaison",
  new_min: "Nouveau minimum",
  swap:    "Échange",
  placed:  "Élément placé",
  done:    "Terminé",
};

const C_SORTED  = { bg: "#052e16", border: "#22c55e",  color: "#86efac" };
const C_I       = { bg: "#1e3a5f", border: "#60a5fa",  color: "#93c5fd" };
const C_MIN     = { bg: "#431407", border: "#f97316",  color: "#fdba74" };
const C_J       = { bg: "#451a03", border: "#f59e0b",  color: "#fcd34d" };
const C_SWAP    = { bg: "#500724", border: "#ec4899",  color: "#f9a8d4" };

function parseTableau(raw) {
  return raw
    .split(/[\s,;]+/)
    .map(s => parseInt(s, 10))
    .filter(n => !isNaN(n))
    .slice(0, 12);
}

export default function TriSelection() {
  const { T } = useOutletContext();

  const [tableauInput, setTableauInput] = useState(DEFAULT_TABLEAU.join(" "));
  const [tableau,      setTableau]      = useState(DEFAULT_TABLEAU);
  const [steps,        setSteps]        = useState(() => buildSteps(DEFAULT_TABLEAU));
  const [stepIdx,      setStepIdx]      = useState(0);

  const rebuild = (t) => { setSteps(buildSteps(t)); setStepIdx(0); };

  const apply = () => {
    const t = parseTableau(tableauInput);
    if (t.length === 0) return;
    setTableau(t);
    setTableauInput(t.join(" "));
    rebuild(t);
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

  const current     = steps[stepIdx];
  const progress    = steps.length > 1 ? (stepIdx / (steps.length - 1)) * 100 : 100;
  const phaseColor  = PHASE_COLORS[current.phase];
  const activeLines = PHASE_LINES[current.phase] ?? [];

  const C_UNSORTED = { bg: T.pageBg, border: T.cardBorder, color: T.textSecondary };
  const C_NORMAL   = { bg: T.cardBg, border: T.cardBorder, color: T.textPrimary };

  const sortedUpTo = current.phase === "done"
    ? current.arr.length - 1
    : current.phase === "placed"
      ? current.i
      : current.i - 1;

  const cellStyle = (idx) => {
    const { phase, i, j, idxMin } = current;
    if (phase === "done")   return C_SORTED;
    if (phase === "placed") return idx <= i ? C_SORTED : C_NORMAL;
    if (idx <= sortedUpTo)  return C_SORTED;
    if (phase === "swap")   return (idx === i || idx === j) ? C_SWAP : C_UNSORTED;
    if (idx === idxMin && idx !== i) return C_MIN;
    if (idx === i)          return C_I;
    if (idx === j)          return C_J;
    return C_UNSORTED;
  };

  const CELL_W = 56;

  const inputStyle = {
    padding: "8px 12px", borderRadius: 7,
    border: `1px solid ${T.cardBorder}`,
    background: T.pageBg, color: T.textPrimary,
    fontFamily: "'Courier New', monospace", fontSize: 14,
    outline: "none", width: "100%",
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            Tri par Sélection
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Algorithme de tri</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Première NSI · sélectionner le minimum de la partie non triée et le placer à sa position définitive
          </div>
        </div>

        {/* Complexité */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Complexité</div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {[
              { cas: "Meilleur cas",  valeur: "O(n²)", detail: "Tableau déjà trié — on parcourt quand même toutes les paires", color: "#22c55e" },
              { cas: "Cas moyen",     valeur: "O(n²)", detail: "Ordre aléatoire", color: "#f59e0b" },
              { cas: "Pire cas",      valeur: "O(n²)", detail: "Tableau trié en ordre inverse", color: "#ef4444" },
              { cas: "En mémoire",    valeur: "O(1)",  detail: "Tri en place — aucun tableau auxiliaire", color: "#60a5fa" },
            ].map(({ cas, valeur, detail, color }) => (
              <div key={cas} style={{ flex: "1 1 140px" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 2 }}>{cas}</div>
                <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "monospace", color }}>{valeur}</div>
                <div style={{ fontSize: 11, color: T.textSecondary, marginTop: 2 }}>{detail}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, padding: "10px 12px", background: T.pageBg, borderRadius: 7, fontSize: 12, color: T.textBody, lineHeight: 1.6 }}>
            <strong style={{ color: T.textPrimary }}>Particularité :</strong> contrairement au tri par insertion (meilleur cas O(n)), le tri par sélection effectue toujours exactement <strong style={{ color: T.textPrimary }}>n(n−1)/2 comparaisons</strong>, quel que soit l'ordre initial. Il est prévisible mais ne bénéficie d'aucune optimisation sur les données déjà triées.
          </div>
        </div>

        {/* Inputs */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 200px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>
                Tableau (entiers séparés par des espaces, max 12)
              </div>
              <input
                value={tableauInput}
                onChange={e => setTableauInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. 5 2 8 1 9 3"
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

          {/* Visualisation */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 300px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 16, textTransform: "uppercase" }}>Tableau</div>

            <div style={{ overflowX: "auto", paddingBottom: 8 }}>
              {/* Flèche i au-dessus */}
              <div style={{ display: "flex", marginBottom: 2 }}>
                {current.arr.map((_, idx) => (
                  <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center", fontSize: 10, fontFamily: "monospace" }}>
                    {idx === current.i && current.phase !== "init" && current.phase !== "done"
                      ? <span style={{ color: "#60a5fa", fontWeight: 700 }}>i</span>
                      : <span style={{ color: "transparent" }}>·</span>
                    }
                  </div>
                ))}
              </div>

              {/* Indices */}
              <div style={{ display: "flex", marginBottom: 4 }}>
                {current.arr.map((_, idx) => (
                  <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center", fontSize: 10, color: T.textSecondary, fontFamily: "monospace" }}>
                    [{idx}]
                  </div>
                ))}
              </div>

              {/* Cellules */}
              <div style={{ display: "flex" }}>
                {current.arr.map((val, idx) => {
                  const { bg, border, color } = cellStyle(idx);
                  const isSwap = current.phase === "swap" && (idx === current.i || idx === current.j);
                  return (
                    <div key={idx} style={{
                      width: CELL_W - 2, height: 56, marginRight: 2,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0,
                      background: bg,
                      border: `2px solid ${border}`,
                      borderRadius: 7,
                      transition: "background 0.2s, border-color 0.2s",
                      boxShadow: isSwap ? "0 0 12px #ec489955" : "none",
                    }}>
                      <span style={{ fontSize: 20, fontWeight: 700, fontFamily: "monospace", color }}>{val}</span>
                    </div>
                  );
                })}
              </div>

              {/* Flèches sous j et idx_min */}
              <div style={{ display: "flex", marginTop: 4 }}>
                {current.arr.map((_, idx) => {
                  const isJ      = idx === current.j && current.j !== current.i && current.phase !== "init" && current.phase !== "done" && current.phase !== "placed";
                  const isIdxMin = idx === current.idxMin && idx !== current.i && current.phase !== "init" && current.phase !== "done" && current.phase !== "placed" && current.phase !== "swap";
                  return (
                    <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center", fontSize: 10, fontFamily: "monospace" }}>
                      {isJ && isIdxMin
                        ? <span style={{ color: "#f97316" }}>▲ j=min</span>
                        : isJ
                          ? <span style={{ color: "#f59e0b" }}>▲ j</span>
                          : isIdxMin
                            ? <span style={{ color: "#f97316" }}>▲ min</span>
                            : null
                      }
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Légende */}
            <div style={{ marginTop: 20, display: "flex", gap: 14, flexWrap: "wrap" }}>
              {[
                { ...C_SORTED, label: "Partie triée" },
                { ...C_I,      label: "Position i (ancrage)" },
                { ...C_MIN,    label: "Minimum courant (idx_min)" },
                { ...C_J,      label: "Élément comparé (j)" },
                { ...C_SWAP,   label: "Échange en cours" },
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
            <div style={{ background: T.cardBg, border: `1px solid ${phaseColor}44`, borderLeft: `3px solid ${phaseColor}`, borderRadius: 8, padding: "12px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
              <div style={{ color: phaseColor, fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
            </div>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
            </div>

            {/* État */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>État</div>
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
                {[
                  { label: "i",       value: current.i >= 0      ? current.i      : "—", color: "#93c5fd" },
                  { label: "j",       value: current.j >= 0      ? current.j      : "—", color: "#fcd34d" },
                  { label: "idx_min", value: current.idxMin >= 0 ? current.idxMin : "—", color: "#fdba74" },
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
