import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

// Systèmes de pièces pour lesquels l'algorithme glouton n'est pas optimal
const PRESETS = [
  { pieces: [1, 3, 4],    somme: 6  },
  { pieces: [1, 5, 6, 9], somme: 11 },
  { pieces: [1, 2, 5],    somme: 9  },
];

function glouton(pieces, somme) {
  const rendu = [];
  for (const p of [...pieces].sort((a, b) => b - a)) {
    while (somme >= p) { rendu.push(p); somme -= p; }
  }
  return rendu;
}

function buildSteps(pieces, somme) {
  const steps = [];
  const nb = [0, ...Array(somme).fill(Infinity)];
  const choix = Array(somme + 1).fill(null);
  const add = (o) => steps.push({ nb: [...nb], choix: [...choix], s: null, ref: null, piece: null, rendu: [], ...o });

  add({
    phase: "init",
    description: `nb[s] contiendra le nombre minimal de pièces pour rendre s. On sait que nb[0] = 0 ; les autres cases valent ∞ au départ. On remplit le tableau de gauche à droite : chaque case se calcule à partir de cases déjà remplies.`,
  });

  for (let s = 1; s <= somme; s++) {
    for (const p of pieces) {
      if (p > s) continue;
      const cand = nb[s - p] + 1;
      if (cand < nb[s]) {
        const before = nb[s];
        nb[s] = cand;
        choix[s] = p;
        add({
          phase: "better", s, ref: s - p, piece: p,
          description: `s = ${s}, pièce ${p} : nb[${s - p}] + 1 = ${cand} < ${before === Infinity ? "∞" : before} → nb[${s}] = ${cand}, choix[${s}] = ${p}.`,
        });
      } else {
        add({
          phase: "skip", s, ref: s - p, piece: p,
          description: `s = ${s}, pièce ${p} : nb[${s - p}] + 1 = ${cand} ≥ ${nb[s]} → pas mieux, on garde choix[${s}] = ${choix[s]}.`,
        });
      }
    }
  }

  const rendu = [];
  for (let s = somme; s > 0; s -= choix[s]) {
    rendu.push(choix[s]);
    add({
      phase: "reconstruct", s, ref: s - choix[s], piece: choix[s], rendu: [...rendu],
      description: `On reconstruit le rendu : choix[${s}] = ${choix[s]}, on rend une pièce de ${choix[s]} et il reste ${s - choix[s]}.`,
    });
  }

  const g = glouton(pieces, somme);
  add({
    phase: "done", rendu,
    description: `Rendu optimal : ${rendu.join(" + ")} (${rendu.length} pièce${rendu.length > 1 ? "s" : ""}). ` +
      (g.length > rendu.length
        ? `L'algorithme glouton aurait rendu ${g.join(" + ")} (${g.length} pièces) : avec ce système de pièces, il n'est pas optimal.`
        : `Ici le glouton trouve aussi ${g.length} pièce${g.length > 1 ? "s" : ""} (${g.join(" + ")}).`) +
      ` Coût : ${somme} × ${pieces.length} cases examinées, au lieu d'essayer toutes les combinaisons.`,
  });
  return steps;
}

const CODE_LINES = [
  "def rendu_dynamique(pieces, somme):",
  "    nb = [0] + [float('inf')] * somme",
  "    choix = [None] * (somme + 1)",
  "    for s in range(1, somme + 1):",
  "        for p in pieces:",
  "            if p <= s and nb[s - p] + 1 < nb[s]:",
  "                nb[s] = nb[s - p] + 1",
  "                choix[s] = p",
  "    rendu = []",
  "    while somme > 0:",
  "        rendu.append(choix[somme])",
  "        somme = somme - choix[somme]",
  "    return rendu",
];

const PHASE_LINES = {
  init:        [2, 3],
  better:      [4, 5, 6, 7, 8],
  skip:        [4, 5, 6],
  reconstruct: [9, 10, 11, 12],
  done:        [13],
};

const PHASE_LABELS = {
  init:        "Initialisation",
  better:      "Meilleure solution trouvée",
  skip:        "Pas d'amélioration",
  reconstruct: "Reconstruction du rendu",
  done:        "Terminé ✓",
};

const PHASE_COLORS = {
  init:        "#64748b",
  better:      "#4ade80",
  skip:        "#f43f5e",
  reconstruct: "#22d3ee",
  done:        "#22d3ee",
};

export default function RenduMonnaieDynamique() {
  const { T } = useOutletContext();
  const [preset, setPreset] = useState(0);
  const [step, setStep] = useState(0);
  const { pieces, somme } = PRESETS[preset];
  const steps = useMemo(() => buildSteps(PRESETS[preset].pieces, PRESETS[preset].somme), [preset]);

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
  const fmt = (v) => (v === Infinity ? "∞" : v === null ? "—" : v);

  const cellStyle = (i) => {
    const isS = i === current.s;
    const isRef = i === current.ref;
    const color = isS ? PHASE_COLORS[current.phase] : isRef ? "#a78bfa" : null;
    return {
      minWidth: 40, padding: "8px 4px", textAlign: "center", borderRadius: 6,
      border: `2px solid ${color ?? T.cardBorder}`,
      background: color ? `${color}22` : "transparent",
      transition: "all 0.25s",
    };
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Rendu de Monnaie
          <span style={{ color: T.accent, marginLeft: 10 }}>Programmation dynamique</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>nb[s] = min(nb[s − p] + 1) pour chaque pièce p ≤ s · on réutilise les résultats déjà calculés</div>
      </div>

      {/* Choix du système */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16, flexWrap: "wrap" }}>
        {PRESETS.map((pr, i) => (
          <button key={i} onClick={() => { setPreset(i); setStep(0); }} style={{
            background: preset === i ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
            color: preset === i ? "#fff" : T.btnPrevEnabled.color,
            border: `1px solid ${preset === i ? "transparent" : T.btnPrevEnabled.border}`,
            borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
          }}>pièces {pr.pieces.join(", ")} · somme {pr.somme}</button>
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

      {/* Tableau */}
      <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, marginBottom: 16, overflowX: "auto" }}>
        <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>
          Tableaux nb et choix · pièces {pieces.join(", ")}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `70px repeat(${somme + 1}, minmax(40px, 1fr))`, gap: 6, fontFamily: "'Courier New', monospace", alignItems: "center" }}>
          <div style={{ fontSize: 12, color: T.textSecondary }}>s</div>
          {current.nb.map((_, i) => <div key={i} style={{ textAlign: "center", fontSize: 12, color: T.textSecondary }}>{i}</div>)}
          <div style={{ fontSize: 13, color: T.textBody, fontWeight: 700 }}>nb[s]</div>
          {current.nb.map((v, i) => (
            <div key={i} style={{ ...cellStyle(i), fontSize: 17, fontWeight: 700, color: v === Infinity ? T.textSecondary : T.textPrimary }}>{fmt(v)}</div>
          ))}
          <div style={{ fontSize: 13, color: T.textBody, fontWeight: 700 }}>choix[s]</div>
          {current.choix.map((v, i) => (
            <div key={i} style={{ textAlign: "center", fontSize: 14, color: v === null ? T.textSecondary : "#fcd34d" }}>{fmt(v)}</div>
          ))}
        </div>
        <div style={{ marginTop: 12, display: "flex", gap: 16, flexWrap: "wrap", fontSize: 11, color: T.textBody }}>
          <span><span style={{ color: PHASE_COLORS[current.phase] }}>■</span> case calculée (s)</span>
          <span><span style={{ color: "#a78bfa" }}>■</span> case réutilisée (s − p)</span>
        </div>
      </div>

      {/* Panneaux */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ background: T.cardBg, border: `1px solid ${PHASE_COLORS[current.phase]}44`, borderLeft: `3px solid ${PHASE_COLORS[current.phase]}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
            <div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
          </div>
          <div style={{ ...panel, flex: 1 }}>
            <div style={panelTitle}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>
          <div style={panel}>
            <div style={panelTitle}>Pièces rendues</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", minHeight: 40, alignItems: "center" }}>
              {current.rendu.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>pas encore reconstruit</span>
                : current.rendu.map((p, i) => (
                    <div key={i} style={{ width: 40, height: 40, borderRadius: "50%", background: "#3d2b00", border: "2px solid #d4a017", color: "#fcd34d", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontFamily: "monospace" }}>{p}</div>
                  ))
              }
            </div>
          </div>
        </div>

        {/* Code Python */}
        <div style={{ flex: "1 1 420px", background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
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
    </div>
  );
}
