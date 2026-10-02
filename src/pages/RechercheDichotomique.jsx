import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";

const DEFAULT_TABLEAU = [2, 5, 8, 12, 16, 23, 38, 56, 72];
const DEFAULT_VALEUR = 23;

function buildSteps(tableau, valeur) {
  const steps = [];
  const base = (overrides) => ({
    phase: "init", gauche: 0, droite: tableau.length - 1, milieu: null, result: null, ...overrides,
  });

  let gauche = 0;
  let droite = tableau.length - 1;
  steps.push(base({
    description: `Le tableau est trié. On cherche ${valeur} entre les indices gauche = ${gauche} et droite = ${droite}.`,
  }));

  while (gauche <= droite) {
    const milieu = Math.floor((gauche + droite) / 2);
    const candidate = tableau[milieu];
    steps.push(base({
      phase: "compare", gauche, droite, milieu,
      description: `Milieu = (${gauche} + ${droite}) // 2 = ${milieu}. On compare tableau[${milieu}] = ${candidate} à ${valeur}.`,
    }));

    if (candidate === valeur) {
      steps.push(base({
        phase: "found", gauche, droite, milieu, result: milieu,
        description: `${candidate} == ${valeur} ✓ — valeur trouvée à l'indice ${milieu}.`,
      }));
      return steps;
    }

    if (candidate < valeur) {
      gauche = milieu + 1;
      steps.push(base({
        phase: "discard-left", gauche, droite, milieu,
        description: `${candidate} < ${valeur} : ${candidate} et toutes les valeurs à sa gauche sont trop petites. gauche devient ${gauche}.`,
      }));
    } else {
      droite = milieu - 1;
      steps.push(base({
        phase: "discard-right", gauche, droite, milieu,
        description: `${candidate} > ${valeur} : ${candidate} et toutes les valeurs à sa droite sont trop grandes. droite devient ${droite}.`,
      }));
    }
  }

  steps.push(base({
    phase: "not-found", gauche, droite, result: null,
    description: `gauche (${gauche}) dépasse droite (${droite}) : ${valeur} n'est pas dans le tableau.`,
  }));
  return steps;
}

const CODE_LINES = [
  "def recherche_dichotomique(tableau, valeur):",
  "    gauche = 0",
  "    droite = len(tableau) - 1",
  "    while gauche <= droite:",
  "        milieu = (gauche + droite) // 2",
  "        if tableau[milieu] == valeur:",
  "            return milieu",
  "        if tableau[milieu] < valeur:",
  "            gauche = milieu + 1",
  "        else:",
  "            droite = milieu - 1",
  "    return None",
];

const PHASE_LINES = {
  init: [1, 2, 3], compare: [4, 5, 6], found: [6, 7],
  "discard-left": [8, 9], "discard-right": [10, 11], "not-found": [12],
};

const PHASE_COLORS = {
  init: "#64748b", compare: "#60a5fa", found: "#4ade80",
  "discard-left": "#f59e0b", "discard-right": "#f59e0b", "not-found": "#f43f5e",
};

const PHASE_LABELS = {
  init: "Initialisation", compare: "Comparaison au milieu", found: "Valeur trouvée !",
  "discard-left": "Moitié gauche écartée", "discard-right": "Moitié droite écartée", "not-found": "Valeur absente",
};

function parseTableau(raw) {
  return raw.split(/[\s,;]+/).map(s => parseInt(s, 10)).filter(Number.isFinite).slice(0, 15);
}

function isSorted(tableau) {
  return tableau.every((value, index) => index === 0 || tableau[index - 1] <= value);
}

export default function RechercheDichotomique() {
  const { T } = useOutletContext();
  const [tableauInput, setTableauInput] = useState(DEFAULT_TABLEAU.join(" "));
  const [valeurInput, setValeurInput] = useState(String(DEFAULT_VALEUR));
  const [tableau, setTableau] = useState(DEFAULT_TABLEAU);
  const [valeur, setValeur] = useState(DEFAULT_VALEUR);
  const [steps, setSteps] = useState(() => buildSteps(DEFAULT_TABLEAU, DEFAULT_VALEUR));
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState("");

  const apply = () => {
    const nextTableau = parseTableau(tableauInput);
    const nextValeur = parseInt(valeurInput.trim(), 10);
    if (!nextTableau.length || !Number.isFinite(nextValeur)) {
      setError("Saisissez au moins un entier et une valeur à rechercher.");
      return;
    }
    if (!isSorted(nextTableau)) {
      setError("La recherche dichotomique nécessite un tableau trié par ordre croissant.");
      return;
    }
    setError("");
    setTableau(nextTableau);
    setValeur(nextValeur);
    setTableauInput(nextTableau.join(" "));
    setValeurInput(String(nextValeur));
    setSteps(buildSteps(nextTableau, nextValeur));
    setStepIdx(0);
  };

  const next = useCallback(() => setStepIdx(index => Math.min(index + 1, steps.length - 1)), [steps.length]);
  const prev = useCallback(() => setStepIdx(index => Math.max(index - 1, 0)), []);

  useEffect(() => {
    const handler = (event) => {
      if (event.target.tagName === "INPUT") return;
      if (event.key === "ArrowRight" || event.key === " ") { event.preventDefault(); next(); }
      if (event.key === "ArrowLeft") { event.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev]);

  const current = steps[stepIdx];
  const progress = steps.length > 1 ? stepIdx / (steps.length - 1) * 100 : 100;
  const inputStyle = { padding: "8px 12px", borderRadius: 7, border: `1px solid ${T.cardBorder}`, background: T.pageBg, color: T.textPrimary, fontFamily: "'Courier New', monospace", fontSize: 14, outline: "none", width: "100%" };
  const buttonStyle = (disabled, nextButton = false) => ({ background: disabled ? (nextButton ? T.btnNextDisabled.bg : T.btnPrevDisabled.bg) : (nextButton ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg), border: nextButton ? "none" : `1px solid ${disabled ? T.btnPrevDisabled.border : T.btnPrevEnabled.border}`, color: disabled ? (nextButton ? T.btnNextDisabled.color : T.btnPrevDisabled.color) : (nextButton ? "#fff" : T.btnPrevEnabled.color), borderRadius: 8, padding: "10px 24px", cursor: disabled ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace" });

  const cellStyle = (index) => {
    if (current.phase === "found" && index === current.milieu) return { bg: "#14532d", border: "#4ade80", color: "#bbf7d0" };
    if (current.milieu === index && ["compare", "discard-left", "discard-right"].includes(current.phase)) return { bg: "#1e3a5f", border: PHASE_COLORS[current.phase], color: "#bfdbfe" };
    if (index < current.gauche || index > current.droite) return { bg: T.pageBg, border: T.cardBorder, color: T.textSecondary };
    return { bg: T.cardBg, border: T.cardBorder, color: T.textPrimary };
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>Recherche Dichotomique <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Tableau trié</span></h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>Algorithme de Première NSI · éliminer la moitié restante à chaque comparaison</div>
        </div>

        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Complexité</div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {[{ label: "Temps", value: "O(log n)", detail: "La zone de recherche est divisée par deux", color: "#4ade80" }, { label: "Mémoire", value: "O(1)", detail: "Quelques indices seulement", color: "#60a5fa" }].map(item => <div key={item.label}><div style={{ fontSize: 10, color: T.textSecondary }}>{item.label}</div><div style={{ fontSize: 20, fontWeight: 700, fontFamily: "monospace", color: item.color }}>{item.value}</div><div style={{ fontSize: 11, color: T.textSecondary }}>{item.detail}</div></div>)}
          </div>
          <div style={{ marginTop: 12, padding: "10px 12px", background: T.pageBg, borderRadius: 7, fontSize: 12, color: T.textBody, lineHeight: 1.6 }}><strong style={{ color: T.textPrimary }}>Prérequis :</strong> le tableau doit être trié dans l'ordre croissant. Sans cet ordre, éliminer une moitié n'est pas justifié.</div>
        </div>

        <div style={{ background: T.cardBg, border: `1px solid ${error ? "#f43f5e" : T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
            <label style={{ flex: "3 1 200px" }}><span style={{ display: "block", fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Tableau trié (max 15)</span><input aria-label="Tableau trié" value={tableauInput} onChange={event => setTableauInput(event.target.value)} onKeyDown={event => event.key === "Enter" && apply()} style={inputStyle} /></label>
            <label style={{ flex: "1 1 90px" }}><span style={{ display: "block", fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Valeur</span><input aria-label="Valeur recherchée" value={valeurInput} onChange={event => setValeurInput(event.target.value)} onKeyDown={event => event.key === "Enter" && apply()} style={inputStyle} /></label>
            <button onClick={apply} style={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", color: "#fff", border: "none", borderRadius: 7, padding: "9px 20px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Appliquer</button>
          </div>
          {error && <div role="alert" style={{ marginTop: 10, fontSize: 12, color: "#f43f5e" }}>{error}</div>}
        </div>

        <div style={{ marginBottom: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div style={{ width: "100%", background: T.progressBg, borderRadius: 999, height: 4, overflow: "hidden" }}><div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg, #3b82f6, #8b5cf6)" }} /></div>
          <div style={{ fontSize: 12, color: T.textSecondary }}>Étape {stepIdx + 1} / {steps.length}</div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}><button onClick={() => setStepIdx(0)} style={{ ...buttonStyle(false), padding: "8px 14px", background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, fontSize: 13 }}>⏮ Début</button><button onClick={prev} disabled={!stepIdx} style={buttonStyle(!stepIdx)}>← Préc.</button><button onClick={next} disabled={stepIdx === steps.length - 1} style={buttonStyle(stepIdx === steps.length - 1, true)}>Suiv. →</button><button onClick={() => setStepIdx(steps.length - 1)} style={{ ...buttonStyle(false), padding: "8px 14px", background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, fontSize: 13 }}>Fin ⏭</button></div>
          <div style={{ fontSize: 11, color: T.textSecondary }}>← → ou Espace pour naviguer (hors champ texte)</div>
        </div>

        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 500px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 16, textTransform: "uppercase" }}>Tableau · valeur cherchée : <strong style={{ color: T.accent, fontSize: 14 }}>{valeur}</strong></div>
            <div style={{ overflowX: "auto", paddingBottom: 8 }}><div style={{ display: "flex", marginBottom: 4 }}>{tableau.map((_, index) => <div key={index} style={{ width: 56, flexShrink: 0, textAlign: "center", fontSize: 10, color: T.textSecondary }}>[{index}]</div>)}</div><div style={{ display: "flex" }}>{tableau.map((number, index) => { const style = cellStyle(index); return <div key={index} style={{ width: 54, height: 56, marginRight: 2, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: style.bg, border: `2px solid ${style.border}`, borderRadius: 7, transition: "background .2s, border-color .2s" }}><span style={{ fontSize: 18, fontWeight: 700, fontFamily: "monospace", color: style.color }}>{number}</span></div>; })}</div><div style={{ display: "flex", marginTop: 4 }}>{tableau.map((_, index) => <div key={index} style={{ width: 56, flexShrink: 0, textAlign: "center", color: PHASE_COLORS[current.phase], fontSize: 12 }}>{index === current.milieu && current.phase !== "init" ? "▲ milieu" : ""}</div>)}</div></div>
            <div style={{ marginTop: 16, display: "flex", gap: 14, flexWrap: "wrap" }}>{[{ bg: "#1e3a5f", border: "#60a5fa", label: "Milieu examiné" }, { bg: T.pageBg, border: T.cardBorder, label: "Moitié écartée" }, { bg: "#14532d", border: "#4ade80", label: "Valeur trouvée" }].map(item => <div key={item.label} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 11, color: T.textBody }}><span style={{ width: 14, height: 14, background: item.bg, border: `1px solid ${item.border}`, borderRadius: 3 }} />{item.label}</div>)}</div>
          </div>

          <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ background: `${PHASE_COLORS[current.phase]}0d`, border: `1px solid ${PHASE_COLORS[current.phase]}66`, borderRadius: 8, padding: "12px 16px" }}><div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div><div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700 }}>{PHASE_LABELS[current.phase]}</div></div>
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}><div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div><p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p></div>
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}><div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>État</div><div style={{ display: "flex", gap: 20 }}>{[["gauche", current.gauche], ["milieu", current.milieu ?? "—"], ["droite", current.droite]].map(([label, value]) => <div key={label}><div style={{ fontSize: 10, color: T.textSecondary }}>{label}</div><div style={{ fontSize: 20, fontWeight: 700, fontFamily: "monospace", color: label === "milieu" ? T.accent : T.textPrimary }}>{value}</div></div>)}</div></div>
          </div>
        </div>

        <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}><div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Code Python</div><div style={{ fontSize: 13, lineHeight: 1.9 }}>{CODE_LINES.map((line, index) => { const active = PHASE_LINES[current.phase].includes(index + 1); return <div key={line} style={{ display: "flex", background: active ? `${PHASE_COLORS[current.phase]}28` : "transparent", borderRadius: 4 }}><span style={{ minWidth: 36, paddingLeft: 8, color: T.textSecondary, fontSize: 11 }}>{index + 1}</span><span style={{ whiteSpace: "pre", color: active ? T.textPrimary : T.textBody }}>{line}</span></div>; })}</div></div>
      </div>
    </div>
  );
}
