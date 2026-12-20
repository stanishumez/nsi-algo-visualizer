import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

const PRESETS = {
  aleatoire: { label: "Aléatoire", values: [5, 2, 9, 1, 7, 3, 8, 6, 4] },
  trie:      { label: "Déjà trié (pire cas)", values: [1, 2, 3, 4, 5, 6, 7, 8] },
};

// Tri rapide avec la partition de Lomuto : le dernier élément sert de pivot
function buildSteps(values) {
  const t = [...values];
  const n = t.length;
  const steps = [];
  const sorted = new Set();
  const stack = [];
  let comps = 0;
  const add = (o) => steps.push({ t: [...t], sorted: new Set(sorted), stack: [...stack], comps, lo: null, hi: null, i: null, j: null, pivot: null, ...o });

  add({ phase: "init", description: "Principe : on choisit un pivot (ici le dernier élément), on range à sa gauche les éléments plus petits et à sa droite les autres. Le pivot est alors à sa place définitive ; on trie ensuite les deux côtés de la même façon." });

  function quick(lo, hi) {
    stack.push(`tri_rapide(t, ${lo}, ${hi})`);
    if (lo >= hi) {
      if (lo === hi) sorted.add(lo);
      add({ phase: "base", lo, hi, description: lo === hi ? `tri_rapide(t, ${lo}, ${hi}) : un seul élément, il est déjà à sa place.` : `tri_rapide(t, ${lo}, ${hi}) : zone vide, rien à faire.` });
      stack.pop();
      return;
    }
    const pivot = t[hi];
    let i = lo;
    add({ phase: "pivot", lo, hi, i, pivot: hi, description: `On partitionne t[${lo}..${hi}] avec le pivot ${pivot} (dernier élément). i marque la frontière : à sa gauche, les éléments plus petits que le pivot.` });
    for (let j = lo; j < hi; j++) {
      comps++;
      if (t[j] < pivot) {
        const before = t[j];
        [t[i], t[j]] = [t[j], t[i]];
        add({ phase: "lt", lo, hi, i, j, pivot: hi, description: `${before} < ${pivot} : on l'échange avec t[${i}] pour le placer dans la zone des petits, puis i avance.` });
        i++;
      } else {
        add({ phase: "ge", lo, hi, i, j, pivot: hi, description: `${t[j]} ≥ ${pivot} : il reste du côté des grands, on ne fait rien.` });
      }
    }
    [t[i], t[hi]] = [t[hi], t[i]];
    sorted.add(i);
    add({ phase: "place", lo, hi, i, pivot: i, description: `On échange le pivot avec t[${i}] : ${pivot} est à sa place définitive (indice ${i}). On trie maintenant t[${lo}..${i - 1}] puis t[${i + 1}..${hi}].` });
    quick(lo, i - 1);
    quick(i + 1, hi);
    stack.pop();
  }

  quick(0, n - 1);
  const nlogn = Math.round(n * Math.log2(n));
  const quad = (n * (n - 1)) / 2;
  add({
    phase: "done",
    description: `Tableau trié en ${comps} comparaisons. ` +
      (comps >= quad
        ? `C'est le pire cas : sur un tableau déjà trié, le pivot est toujours le plus grand et chaque partition n'enlève qu'un élément, soit n(n−1)/2 = ${quad} comparaisons, un coût quadratique. Un pivot choisi au hasard évite ce piège.`
        : `En moyenne, le tri rapide fait de l'ordre de n log₂ n ≈ ${nlogn} comparaisons, contre n(n−1)/2 = ${quad} dans le pire cas. Il trie sur place, sans tableau auxiliaire, contrairement au tri fusion.`),
  });
  return steps;
}

const CODE_LINES = [
  "def tri_rapide(t, debut, fin):",
  "    if debut >= fin:",
  "        return",
  "    p = partition(t, debut, fin)",
  "    tri_rapide(t, debut, p - 1)",
  "    tri_rapide(t, p + 1, fin)",
  "",
  "def partition(t, debut, fin):",
  "    pivot = t[fin]",
  "    i = debut",
  "    for j in range(debut, fin):",
  "        if t[j] < pivot:",
  "            t[i], t[j] = t[j], t[i]",
  "            i = i + 1",
  "    t[i], t[fin] = t[fin], t[i]",
  "    return i",
];

const PHASE_LINES = { init: [1], base: [2, 3], pivot: [4, 8, 9, 10], lt: [11, 12, 13, 14], ge: [11, 12], place: [15, 16], done: [] };
const PHASE_LABELS = { init: "Initialisation", base: "Cas de base", pivot: "Choix du pivot", lt: "Plus petit : échange", ge: "Plus grand : on laisse", place: "Pivot à sa place", done: "Terminé ✓" };
const PHASE_COLORS = { init: "#64748b", base: "#94a3b8", pivot: "#a78bfa", lt: "#60a5fa", ge: "#f43f5e", place: "#4ade80", done: "#4ade80" };

export default function TriRapide() {
  const { T } = useOutletContext();
  const [preset, setPreset] = useState("aleatoire");
  const [step, setStep] = useState(0);
  const steps = useMemo(() => buildSteps(PRESETS[preset].values), [preset]);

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

  const current = steps[step];
  const last = steps.length - 1;
  const progress = (step / last) * 100;
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };
  const max = Math.max(...current.t);
  const inRange = (k) => current.lo !== null && k >= current.lo && k <= current.hi;

  const barColor = (k) => {
    const { phase, i, j, pivot, sorted } = current;
    if (phase === "done" || (sorted.has(k) && k !== pivot)) return "#4ade80";
    if (k === pivot) return phase === "place" ? "#4ade80" : "#a78bfa";
    if (k === j) return PHASE_COLORS[phase];
    if (inRange(k) && i !== null && j !== null && k < i) return "#1d4ed8";
    if (inRange(k) && i !== null && j !== null && k >= i && k < j) return "#9f1239";
    return inRange(k) ? T.nodeBorderDefault : T.progressBg;
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Tri Rapide
          <span style={{ color: T.accent, marginLeft: 10 }}>Quicksort</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>pivot et partition · O(n log n) en moyenne, O(n²) au pire · hors programme strict</div>
      </div>

      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16, flexWrap: "wrap" }}>
        {Object.entries(PRESETS).map(([id, p]) => (
          <button key={id} onClick={() => { setPreset(id); setStep(0); }} style={{
            background: preset === id ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
            color: preset === id ? "#fff" : T.btnPrevEnabled.color,
            border: `1px solid ${preset === id ? "transparent" : T.btnPrevEnabled.border}`,
            borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
          }}>{p.label}</button>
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

      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

        {/* Tableau */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 380px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>
            Tableau t{current.lo !== null && ` · zone t[${current.lo}..${current.hi}]`}
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 240, padding: "0 4px" }}>
            {current.t.map((v, k) => (
              <div key={k} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, opacity: current.lo === null || inRange(k) || current.sorted.has(k) ? 1 : 0.35, transition: "opacity 0.3s" }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: T.textPrimary, fontFamily: "monospace" }}>{v}</div>
                <div style={{ width: "100%", height: (v / max) * 190, background: barColor(k), borderRadius: "6px 6px 0 0", transition: "height 0.3s, background 0.3s" }} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, padding: "6px 4px 0", fontFamily: "monospace", fontSize: 12 }}>
            {current.t.map((_, k) => (
              <div key={k} style={{ flex: 1, textAlign: "center", color: T.textSecondary }}>
                <div>{k}</div>
                <div style={{ color: T.accent, fontWeight: 700, minHeight: 16 }}>
                  {[k === current.i && current.phase !== "place" && "i", k === current.j && "j"].filter(Boolean).join(" ")}
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10, display: "flex", gap: 14, flexWrap: "wrap", fontSize: 11, color: T.textBody }}>
            {[["#a78bfa", "pivot"], ["#1d4ed8", "< pivot"], ["#9f1239", "≥ pivot"], ["#4ade80", "à sa place"]].map(([c, l]) => (
              <span key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 12, height: 12, background: c, borderRadius: 3 }} />{l}</span>
            ))}
          </div>
        </div>

        {/* Panneau droit */}
        <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>
          <div style={{ background: T.cardBg, border: `1px solid ${PHASE_COLORS[current.phase]}44`, borderLeft: `3px solid ${PHASE_COLORS[current.phase]}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
            <div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
          </div>
          <div style={{ ...panel, flex: 1 }}>
            <div style={panelTitle}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>
          <div style={panel}>
            <div style={panelTitle}>Comparaisons</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: T.accent, fontFamily: "monospace" }}>{current.comps}</div>
          </div>
          <div style={panel}>
            <div style={panelTitle}>Pile d'appels ({current.stack.length})</div>
            <div style={{ display: "flex", flexDirection: "column-reverse", gap: 4, fontFamily: "'Courier New', monospace", fontSize: 13 }}>
              {current.stack.length === 0
                ? <span style={{ color: T.textSecondary, fontStyle: "italic" }}>vide</span>
                : current.stack.map((c, k) => {
                    const s = k === current.stack.length - 1 ? T.queueFirst : T.queueRest;
                    return <div key={k} style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 6, padding: "3px 10px" }}>{c}</div>;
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
          {CODE_LINES.map((line, i) => {
            const lineNum = i + 1;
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
