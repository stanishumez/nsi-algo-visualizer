import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const DEFAULT_TABLEAU = [5, 2, 8, 1, 9, 3];

function buildSteps(tableau) {
  const steps = [];
  const arr = [...tableau];
  const n = arr.length;
  const finalized = []; // list of [lo, hi] fully merged ranges

  const snap = (overrides) => ({
    phase: "init",
    arr: [...arr],
    lo: -1, mid: -1, hi: -1,
    left: [], right: [], result: [],
    iL: -1, iR: -1,
    depth: 0,
    finalized: finalized.map(r => [...r]),
    description: "",
    ...overrides,
  });

  steps.push(snap({
    description: `Initialisation : tableau de ${n} éléments. Le tri fusion divise récursivement le tableau en deux moitiés jusqu'aux éléments individuels, puis fusionne les sous-tableaux triés. Complexité : O(n log n).`,
  }));

  function doMerge(lo, mid, hi, depth) {
    const left  = arr.slice(lo, mid + 1);
    const right = arr.slice(mid + 1, hi + 1);

    steps.push(snap({
      phase: "merge_start",
      lo, mid, hi, depth,
      left: [...left], right: [...right], result: [],
      iL: 0, iR: 0,
      description: `Fusion des sous-tableaux gauche=[${left.join(", ")}] et droite=[${right.join(", ")}] (indices ${lo}..${hi}).`,
    }));

    let iL = 0, iR = 0, k = lo;
    const result = [];

    while (iL < left.length && iR < right.length) {
      steps.push(snap({
        phase: "compare",
        lo, mid, hi, depth,
        left: [...left], right: [...right], result: [...result],
        iL, iR,
        description: `Comparaison : gauche[${iL}]=${left[iL]} ${left[iL] <= right[iR] ? "≤" : ">"} droite[${iR}]=${right[iR]} → on prend ${left[iL] <= right[iR] ? `gauche[${iL}]=${left[iL]}` : `droite[${iR}]=${right[iR]}`}.`,
      }));

      if (left[iL] <= right[iR]) {
        result.push(left[iL]);
        arr[k] = left[iL];
        steps.push(snap({
          phase: "take_left",
          lo, mid, hi, depth,
          left: [...left], right: [...right], result: [...result],
          iL: iL + 1, iR,
          description: `${left[iL]} ≤ ${right[iR]} → on copie gauche[${iL}]=${left[iL]} dans le résultat (position ${k}).`,
        }));
        iL++;
      } else {
        result.push(right[iR]);
        arr[k] = right[iR];
        steps.push(snap({
          phase: "take_right",
          lo, mid, hi, depth,
          left: [...left], right: [...right], result: [...result],
          iL, iR: iR + 1,
          description: `${left[iL]} > ${right[iR]} → on copie droite[${iR}]=${right[iR]} dans le résultat (position ${k}).`,
        }));
        iR++;
      }
      k++;
    }

    while (iL < left.length) { result.push(left[iL]); arr[k++] = left[iL++]; }
    while (iR < right.length) { result.push(right[iR]); arr[k++] = right[iR++]; }

    finalized.push([lo, hi]);
    steps.push(snap({
      phase: "merge_done",
      lo, mid, hi, depth,
      left: [...left], right: [...right], result: [...result],
      iL: left.length, iR: right.length,
      description: `Fusion terminée : [${result.join(", ")}] placé aux indices ${lo}..${hi}. Ce segment est maintenant trié.`,
    }));
  }

  function triF(lo, hi, depth) {
    if (lo >= hi) {
      steps.push(snap({
        phase: "base",
        lo, mid: lo, hi, depth,
        left: [arr[lo]], right: [], result: [arr[lo]],
        iL: 0, iR: 0,
        description: `Cas de base : l'élément [${arr[lo]}] à l'indice ${lo} est seul — il est déjà trié.`,
      }));
      return;
    }

    const mid = Math.floor((lo + hi) / 2);

    steps.push(snap({
      phase: "split",
      lo, mid, hi, depth,
      left: arr.slice(lo, mid + 1),
      right: arr.slice(mid + 1, hi + 1),
      result: [], iL: 0, iR: 0,
      description: `Division : [${arr.slice(lo, hi + 1).join(", ")}] (indices ${lo}..${hi}) → gauche [${lo}..${mid}] et droite [${mid + 1}..${hi}]. milieu = ${mid}.`,
    }));

    triF(lo, mid, depth + 1);
    triF(mid + 1, hi, depth + 1);
    doMerge(lo, mid, hi, depth);
  }

  triF(0, n - 1, 0);

  steps.push(snap({
    phase: "done",
    lo: 0, mid: -1, hi: n - 1,
    result: [...arr],
    description: `Tri terminé ! Le tableau est entièrement trié : [${arr.join(", ")}].`,
  }));

  return steps;
}

const CODE_LINES = [
  "def tri_fusion(tableau):",
  "    if len(tableau) <= 1:",
  "        return tableau",
  "    milieu = len(tableau) // 2",
  "    gauche = tri_fusion(tableau[:milieu])",
  "    droite = tri_fusion(tableau[milieu:])",
  "    return fusionner(gauche, droite)",
  "",
  "def fusionner(gauche, droite):",
  "    resultat, i, j = [], 0, 0",
  "    while i < len(gauche) and j < len(droite):",
  "        if gauche[i] <= droite[j]:",
  "            resultat.append(gauche[i]); i += 1",
  "        else:",
  "            resultat.append(droite[j]); j += 1",
  "    resultat += gauche[i:]",
  "    resultat += droite[j:]",
  "    return resultat",
];

const PHASE_LINES = {
  init:       [1],
  base:       [2, 3],
  split:      [4, 5, 6],
  merge_start:[9, 10],
  compare:    [11, 12],
  take_left:  [13],
  take_right: [15],
  merge_done: [16, 17, 18],
  done:       [7],
};

const PHASE_COLORS = {
  init:       "#64748b",
  split:      "#60a5fa",
  base:       "#22c55e",
  merge_start:"#a78bfa",
  compare:    "#f59e0b",
  take_left:  "#38bdf8",
  take_right: "#f472b6",
  merge_done: "#22c55e",
  done:       "#22c55e",
};

const PHASE_LABELS = {
  init:       "Initialisation",
  split:      "Division",
  base:       "Cas de base",
  merge_start:"Début de fusion",
  compare:    "Comparaison",
  take_left:  "Prise gauche",
  take_right: "Prise droite",
  merge_done: "Fusion terminée",
  done:       "Terminé",
};

const C_LEFT    = { bg: "#1e3a5f", border: "#60a5fa",  color: "#93c5fd" };
const C_RIGHT   = { bg: "#3b0764", border: "#a78bfa",  color: "#c4b5fd" };
const C_SORTED  = { bg: "#052e16", border: "#22c55e",  color: "#86efac" };
const C_CMP_L   = { bg: "#451a03", border: "#f59e0b",  color: "#fcd34d" };
const C_CMP_R   = { bg: "#451a03", border: "#f59e0b",  color: "#fcd34d" };
const C_TAKE_L  = { bg: "#0c4a6e", border: "#38bdf8",  color: "#7dd3fc" };
const C_TAKE_R  = { bg: "#500724", border: "#f472b6",  color: "#f9a8d4" };

function parseTableau(raw) {
  return raw.split(/[\s,;]+/).map(s => parseInt(s, 10)).filter(n => !isNaN(n)).slice(0, 10);
}

const CELL_W = 52;

function MiniArray({ items, highlight, highlightColor, label, T }) {
  return (
    <div>
      <div style={{ fontSize: 9, color: T.textSecondary, letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>{label}</div>
      <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
        {items.length === 0
          ? <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>[ ]</span>
          : items.map((val, idx) => {
              const isHL = idx === highlight;
              return (
                <div key={idx} style={{
                  width: 36, height: 36,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: isHL ? highlightColor.bg : T.pageBg,
                  border: `2px solid ${isHL ? highlightColor.border : T.cardBorder}`,
                  borderRadius: 5,
                  transition: "background 0.2s",
                }}>
                  <span style={{ fontSize: 14, fontWeight: 700, fontFamily: "monospace", color: isHL ? highlightColor.color : T.textPrimary }}>{val}</span>
                </div>
              );
            })
        }
      </div>
    </div>
  );
}

export default function TriFusion() {
  const { T } = useOutletContext();

  const [tableauInput, setTableauInput] = useState(DEFAULT_TABLEAU.join(" "));
  const [steps,        setSteps]        = useState(() => buildSteps(DEFAULT_TABLEAU));
  const [stepIdx,      setStepIdx]      = useState(0);

  const rebuild = (t) => { setSteps(buildSteps(t)); setStepIdx(0); };

  const apply = () => {
    const t = parseTableau(tableauInput);
    if (t.length === 0) return;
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

  const current    = steps[stepIdx];
  const progress   = steps.length > 1 ? (stepIdx / (steps.length - 1)) * 100 : 100;
  const phaseColor = PHASE_COLORS[current.phase];
  const activeLines = PHASE_LINES[current.phase] ?? [];

  const isMergePhase = ["merge_start", "compare", "take_left", "take_right", "merge_done"].includes(current.phase);

  const isFinalized = (idx) =>
    current.finalized.some(([l, h]) => idx >= l && idx <= h);

  const cellStyle = (idx) => {
    const { phase, lo, mid, hi, iL, iR } = current;
    if (phase === "done") return C_SORTED;
    if (isFinalized(idx)) return C_SORTED;
    if (phase === "init") return { bg: T.cardBg, border: T.cardBorder, color: T.textPrimary };
    if (phase === "base") return idx === lo ? C_SORTED : { bg: T.pageBg, border: T.cardBorder, color: T.textSecondary };

    if (phase === "compare") {
      if (idx === lo + iL)        return C_CMP_L;
      if (idx === mid + 1 + iR)   return C_CMP_R;
    }
    if (phase === "take_left"  && idx === lo + iL - 1)      return C_TAKE_L;
    if (phase === "take_right" && idx === mid + 1 + iR - 1) return C_TAKE_R;

    if (idx >= lo && idx <= mid)       return C_LEFT;
    if (idx >= mid + 1 && idx <= hi)   return C_RIGHT;
    return { bg: T.pageBg, border: T.cardBorder, color: T.textSecondary };
  };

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
            Tri Fusion
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Diviser pour régner</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Terminale NSI · diviser récursivement le tableau, puis fusionner les sous-tableaux triés
          </div>
        </div>

        {/* Complexité */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Complexité</div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {[
              { cas: "Meilleur cas",  valeur: "O(n log n)", detail: "Toujours le même nombre de divisions/fusions", color: "#22c55e" },
              { cas: "Cas moyen",     valeur: "O(n log n)", detail: "Identique — l'algorithme ne dépend pas de l'ordre", color: "#f59e0b" },
              { cas: "Pire cas",      valeur: "O(n log n)", detail: "Toujours garanti — avantage majeur sur O(n²)", color: "#ef4444" },
              { cas: "En mémoire",    valeur: "O(n)",       detail: "Nécessite un tableau auxiliaire pour fusionner", color: "#a78bfa" },
            ].map(({ cas, valeur, detail, color }) => (
              <div key={cas} style={{ flex: "1 1 160px" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 2 }}>{cas}</div>
                <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "monospace", color }}>{valeur}</div>
                <div style={{ fontSize: 11, color: T.textSecondary, marginTop: 2 }}>{detail}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, padding: "10px 12px", background: T.pageBg, borderRadius: 7, fontSize: 12, color: T.textBody, lineHeight: 1.6 }}>
            <strong style={{ color: T.textPrimary }}>Comparaison avec les tris O(n²) :</strong> pour n=1000, le tri insertion/sélection effectue ~500 000 opérations, le tri fusion ~10 000. Le prix à payer est la mémoire supplémentaire O(n). C'est un algorithme <strong style={{ color: T.textPrimary }}>stable</strong> (les éléments égaux conservent leur ordre relatif).
          </div>
        </div>

        {/* Inputs */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 200px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>
                Tableau (entiers séparés par des espaces, max 10)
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

            {/* Tableau principal */}
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Tableau</div>
            <div style={{ overflowX: "auto", paddingBottom: 8 }}>
              <div style={{ display: "flex", marginBottom: 4 }}>
                {current.arr.map((_, idx) => (
                  <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center", fontSize: 10, color: T.textSecondary, fontFamily: "monospace" }}>
                    [{idx}]
                  </div>
                ))}
              </div>
              <div style={{ display: "flex" }}>
                {current.arr.map((val, idx) => {
                  const { bg, border, color } = cellStyle(idx);
                  return (
                    <div key={idx} style={{
                      width: CELL_W - 2, height: 52, marginRight: 2, flexShrink: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: bg, border: `2px solid ${border}`, borderRadius: 7,
                      transition: "background 0.2s, border-color 0.2s",
                    }}>
                      <span style={{ fontSize: 18, fontWeight: 700, fontFamily: "monospace", color }}>{val}</span>
                    </div>
                  );
                })}
              </div>

              {/* Marqueurs lo / mid / hi */}
              {current.lo >= 0 && current.phase !== "done" && current.phase !== "init" && (
                <div style={{ display: "flex", marginTop: 4 }}>
                  {current.arr.map((_, idx) => {
                    const { lo, mid, hi } = current;
                    const tag = idx === lo && idx === hi ? "lo=hi" : idx === lo ? "lo" : idx === mid && mid >= 0 ? "mid" : idx === hi ? "hi" : null;
                    return (
                      <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center", fontSize: 9, fontFamily: "monospace", color: tag ? phaseColor : "transparent" }}>
                        {tag ?? "·"}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Légende */}
            <div style={{ marginTop: 14, display: "flex", gap: 12, flexWrap: "wrap" }}>
              {[
                { ...C_LEFT,   label: "Gauche [lo..mid]" },
                { ...C_RIGHT,  label: "Droite [mid+1..hi]" },
                { ...C_SORTED, label: "Segment trié" },
                { ...C_CMP_L,  label: "En comparaison" },
              ].map(({ bg, border, label }) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 12, height: 12, borderRadius: 3, background: bg, border: `1.5px solid ${border}`, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: T.textBody }}>{label}</span>
                </div>
              ))}
            </div>

            {/* Zone de fusion */}
            {isMergePhase && (
              <div style={{ marginTop: 20, padding: "14px", background: T.pageBg, borderRadius: 8, border: `1px solid ${T.cardBorder}` }}>
                <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Zone de fusion</div>
                <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                  <MiniArray
                    items={current.left}
                    highlight={current.iL < current.left.length ? current.iL : -1}
                    highlightColor={C_TAKE_L}
                    label="Gauche"
                    T={T}
                  />
                  <MiniArray
                    items={current.right}
                    highlight={current.iR < current.right.length ? current.iR : -1}
                    highlightColor={C_TAKE_R}
                    label="Droite"
                    T={T}
                  />
                  <MiniArray
                    items={current.result}
                    highlight={-1}
                    highlightColor={C_SORTED}
                    label="Résultat"
                    T={T}
                  />
                </div>
              </div>
            )}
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
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
                {[
                  { label: "lo",  value: current.lo  >= 0 ? current.lo  : "—", color: "#93c5fd" },
                  { label: "mid", value: current.mid >= 0 ? current.mid : "—", color: "#c4b5fd" },
                  { label: "hi",  value: current.hi  >= 0 ? current.hi  : "—", color: "#93c5fd" },
                  { label: "i",   value: current.iL  >= 0 ? current.iL  : "—", color: "#7dd3fc" },
                  { label: "j",   value: current.iR  >= 0 ? current.iR  : "—", color: "#f9a8d4" },
                ].map(({ label, value, color }) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: T.textSecondary, marginBottom: 2, fontFamily: "monospace" }}>{label}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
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
