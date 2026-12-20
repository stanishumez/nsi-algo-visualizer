import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const PRESETS = [
  { a: "GATTACA", b: "GCATGCA" },
  { a: "NICHE",   b: "CHIEN"   },
];
const MAX_LEN = 8;
const MATCH = 1, MISMATCH = -1, GAP = -1;

// Score d'alignement global (Needleman-Wunsch) : +1 si les lettres sont égales,
// −1 si elles diffèrent, −1 pour un trou (une lettre face à « - »).
function buildSteps(a, b) {
  const n = a.length, m = b.length;
  const M = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? -j : j === 0 ? -i : null)));
  const steps = [];
  const add = (o) => steps.push({ M: M.map(r => [...r]), cell: null, sources: [], path: [], alignment: null, ...o });

  add({
    phase: "init",
    description: `M[i][j] est le meilleur score pour aligner les i premières lettres de « ${a} » avec les j premières de « ${b} ». La première ligne et la première colonne valent −i et −j : aligner des lettres face au vide ne coûte que des trous.`,
  });

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const same = a[i - 1] === b[j - 1];
      const s = same ? MATCH : MISMATCH;
      const diag = M[i - 1][j - 1] + s, up = M[i - 1][j] + GAP, left = M[i][j - 1] + GAP;
      M[i][j] = Math.max(diag, up, left);
      add({
        phase: "cell", cell: [i, j],
        sources: [[i - 1, j - 1], [i - 1, j], [i, j - 1]],
        description: `${a[i - 1]} / ${b[j - 1]} : ${same ? "lettres égales, +1" : "lettres différentes, −1"}. ` +
          `max(diagonale ${M[i - 1][j - 1]} ${s > 0 ? "+" : "−"} 1 = ${diag}, haut ${M[i - 1][j]} − 1 = ${up}, gauche ${M[i][j - 1]} − 1 = ${left}) = ${M[i][j]}.`,
      });
    }
  }

  // Remontée depuis la case finale pour retrouver un alignement optimal
  const path = [[n, m]];
  let top = "", bottom = "";
  let i = n, j = m;
  while (i > 0 || j > 0) {
    let move;
    if (i > 0 && j > 0 && M[i][j] === M[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? MATCH : MISMATCH)) {
      top = a[i - 1] + top; bottom = b[j - 1] + bottom; i--; j--; move = "diagonale : on aligne les deux lettres";
    } else if (i > 0 && M[i][j] === M[i - 1][j] + GAP) {
      top = a[i - 1] + top; bottom = "-" + bottom; i--; move = `haut : ${a[i]} face à un trou`;
    } else {
      top = "-" + top; bottom = b[j - 1] + bottom; j--; move = `gauche : un trou face à ${b[j]}`;
    }
    path.push([i, j]);
    add({ phase: "traceback", cell: [i, j], path: [...path], alignment: [top, bottom], description: `On remonte en ${move}.` });
  }

  add({
    phase: "done", path: [...path], alignment: [top, bottom],
    description: `Score optimal : ${M[n][m]}. Chaque case a été calculée une seule fois à partir de trois cases déjà connues : ${n} × ${m} = ${n * m} calculs, alors qu'essayer tous les alignements possibles serait exponentiel.`,
  });
  return steps;
}

const CODE_LINES = [
  "def alignement(a, b):",
  "    n, m = len(a), len(b)",
  "    M = [[0] * (m + 1) for _ in range(n + 1)]",
  "    for i in range(n + 1): M[i][0] = -i",
  "    for j in range(m + 1): M[0][j] = -j",
  "    for i in range(1, n + 1):",
  "        for j in range(1, m + 1):",
  "            s = 1 if a[i-1] == b[j-1] else -1",
  "            M[i][j] = max(M[i-1][j-1] + s,  # aligner les deux lettres",
  "                          M[i-1][j] - 1,    # trou dans b",
  "                          M[i][j-1] - 1)    # trou dans a",
  "    return M[n][m]",
];

const PHASE_LINES = { init: [2, 3, 4, 5], cell: [6, 7, 8, 9, 10, 11], traceback: [], done: [12] };
const PHASE_LABELS = { init: "Initialisation", cell: "Calcul d'une case", traceback: "Remontée de l'alignement", done: "Terminé ✓" };
const PHASE_COLORS = { init: "#64748b", cell: "#f59e0b", traceback: "#22d3ee", done: "#4ade80" };

const clean = (s) => s.toUpperCase().replace(/[^A-Z]/g, "").slice(0, MAX_LEN);

export default function AlignementSequences() {
  const { T } = useOutletContext();
  const [words, setWords] = useState(PRESETS[0]);
  const [inputs, setInputs] = useState(PRESETS[0]);
  const [steps, setSteps] = useState(() => buildSteps(PRESETS[0].a, PRESETS[0].b));
  const [step, setStep] = useState(0);

  const load = (w) => {
    if (!w.a || !w.b) return;
    setWords(w); setInputs(w); setSteps(buildSteps(w.a, w.b)); setStep(0);
  };

  const next = useCallback(() => setStep(s => Math.min(s + 1, steps.length - 1)), [steps]);
  const prev = useCallback(() => setStep(s => Math.max(s - 1, 0)), []);

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev]);

  const current = steps[step];
  const last = steps.length - 1;
  const progress = (step / last) * 100;
  const { a, b } = words;
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };
  const inputStyle = { width: 120, padding: "7px 10px", borderRadius: 7, border: `1px solid ${T.cardBorder}`, background: T.pageBg, color: T.textPrimary, fontFamily: "monospace", fontSize: 14, textTransform: "uppercase" };

  const has = (list, i, j) => list.some(([x, y]) => x === i && y === j);
  const cellColor = (i, j) => {
    if (current.cell && current.cell[0] === i && current.cell[1] === j) return PHASE_COLORS[current.phase];
    if (has(current.path, i, j)) return "#22d3ee";
    if (has(current.sources, i, j)) return "#a78bfa";
    return null;
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Alignement de Séquences
          <span style={{ color: T.accent, marginLeft: 10 }}>Programmation dynamique</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>lettres égales +1 · lettres différentes −1 · trou −1</div>
      </div>

      {/* Réglages */}
      <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "center" }}>
        {PRESETS.map(p => (
          <button key={p.a} onClick={() => load(p)} style={{
            background: words.a === p.a && words.b === p.b ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
            color: words.a === p.a && words.b === p.b ? "#fff" : T.btnPrevEnabled.color,
            border: `1px solid ${T.btnPrevEnabled.border}`, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
          }}>{p.a} / {p.b}</button>
        ))}
        <input aria-label="Première séquence" value={inputs.a} maxLength={MAX_LEN} onChange={e => setInputs({ ...inputs, a: clean(e.target.value) })} style={inputStyle} />
        <input aria-label="Seconde séquence" value={inputs.b} maxLength={MAX_LEN} onChange={e => setInputs({ ...inputs, b: clean(e.target.value) })} style={inputStyle} />
        <button onClick={() => load(inputs)} style={{ background: T.btnPrevEnabled.bg, border: `1px solid ${T.accent}`, color: T.accent, borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace" }}>▶ Lancer</button>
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

        {/* Matrice */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 360px", minWidth: 0, overflowX: "auto" }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Matrice des scores M</div>
          <table style={{ borderCollapse: "separate", borderSpacing: 4, fontFamily: "'Courier New', monospace", margin: "0 auto" }}>
            <thead>
              <tr>
                <th /><th style={{ color: T.textSecondary, fontSize: 12 }}>·</th>
                {[...b].map((c, j) => <th key={j} style={{ color: T.accent, fontSize: 15, width: 38 }}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {current.M.map((row, i) => (
                <tr key={i}>
                  <th style={{ color: i ? T.accent : T.textSecondary, fontSize: i ? 15 : 12, paddingRight: 4 }}>{i ? a[i - 1] : "·"}</th>
                  {row.map((v, j) => {
                    const col = cellColor(i, j);
                    return (
                      <td key={j} style={{
                        width: 38, height: 34, textAlign: "center", borderRadius: 6, fontSize: 14, fontWeight: 700,
                        border: `2px solid ${col ?? T.cardBorder}`, background: col ? `${col}26` : "transparent",
                        color: v === null ? T.textSecondary : T.textPrimary, transition: "all 0.2s",
                      }}>{v === null ? "" : v}</td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12, display: "flex", gap: 16, flexWrap: "wrap", fontSize: 11, color: T.textBody, justifyContent: "center" }}>
            <span><span style={{ color: "#f59e0b" }}>■</span> case calculée</span>
            <span><span style={{ color: "#a78bfa" }}>■</span> cases réutilisées</span>
            <span><span style={{ color: "#22d3ee" }}>■</span> chemin de l'alignement</span>
          </div>
        </div>

        {/* Panneau droit */}
        <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: 14, minWidth: 240 }}>
          <div style={{ background: T.cardBg, border: `1px solid ${PHASE_COLORS[current.phase]}44`, borderLeft: `3px solid ${PHASE_COLORS[current.phase]}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
            <div style={{ color: PHASE_COLORS[current.phase], fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
          </div>
          <div style={{ ...panel, flex: 1 }}>
            <div style={panelTitle}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>
          <div style={panel}>
            <div style={panelTitle}>Alignement</div>
            {current.alignment ? (
              <div style={{ fontFamily: "'Courier New', monospace", fontSize: 20, fontWeight: 700, letterSpacing: 6, lineHeight: 1.4 }}>
                <div style={{ color: T.textPrimary }}>{current.alignment[0]}</div>
                <div style={{ color: T.textSecondary }}>
                  {[...current.alignment[0]].map((c, k) => (c === current.alignment[1][k] ? "|" : " ")).join("")}
                </div>
                <div style={{ color: T.textPrimary }}>{current.alignment[1]}</div>
              </div>
            ) : <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>construit lors de la remontée</span>}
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
