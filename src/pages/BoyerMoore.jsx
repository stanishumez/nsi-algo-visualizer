import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const DEFAULT_TEXT    = "ABCABCABC";
const DEFAULT_PATTERN = "ABC";
const CELL_W          = 40; // effective width per cell (including gap)

function buildBadCharTable(pattern) {
  const table = {};
  for (let i = 0; i < pattern.length - 1; i++) {
    table[pattern[i]] = pattern.length - 1 - i;
  }
  return table;
}

function buildSteps(text, pattern) {
  const steps = [];
  const n = text.length;
  const m = pattern.length;

  const baseStep = (overrides) => ({
    textOffset: 0, patternIdx: m - 1,
    found: [], textCharIdx: null, charMatch: null,
    shiftAmount: null, mismatchChar: null,
    ...overrides,
  });

  steps.push(baseStep({
    phase: "init",
    description: `Initialisation : texte "${text}" (${n} car.), motif "${pattern}" (${m} car.). Construction de la table des mauvais caractères.`,
  }));

  if (m === 0 || m > n) {
    steps.push(baseStep({ phase: "done", description: "Recherche impossible : motif vide ou plus long que le texte." }));
    return steps;
  }

  const table = buildBadCharTable(pattern);
  const found = [];
  let i = 0;

  while (i <= n - m) {
    steps.push(baseStep({
      phase: "align", textOffset: i, patternIdx: m - 1, found: [...found],
      textCharIdx: i + m - 1,
      description: `Alignement à la position i=${i}. Comparaison de droite à gauche : motif[${m-1}]="${pattern[m-1]}" ↔ texte[${i+m-1}]="${text[i+m-1]}".`,
    }));

    let j = m - 1;
    let hadMismatch = false;

    while (j >= 0) {
      const tChar = text[i + j];
      const pChar = pattern[j];

      if (tChar === pChar) {
        steps.push(baseStep({
          phase: "match_char", textOffset: i, patternIdx: j, found: [...found],
          textCharIdx: i + j, charMatch: true,
          description: j > 0
            ? `texte[${i+j}]="${tChar}" == motif[${j}]="${pChar}" ✓ — Correspondance ! On continue vers la gauche (position ${j-1}).`
            : `texte[${i}]="${tChar}" == motif[0]="${pChar}" ✓ — Dernière correspondance ! j va passer à -1.`,
        }));
        j--;
      } else {
        const decalage = table[tChar] !== undefined ? table[tChar] : m;
        const shift = Math.max(1, decalage - (m - 1 - j));
        steps.push(baseStep({
          phase: "mismatch", textOffset: i, patternIdx: j, found: [...found],
          textCharIdx: i + j, charMatch: false, shiftAmount: shift, mismatchChar: tChar,
          description: `texte[${i+j}]="${tChar}" ≠ motif[${j}]="${pChar}" ✗ — Mauvais caractère "${tChar}". Table : ${table[tChar] !== undefined ? decalage : `"${tChar}" absent → ${m}`}. Déplacement : max(1, ${decalage}−${m-1-j}) = ${shift}.`,
        }));
        i += shift;
        steps.push(baseStep({
          phase: "shift", textOffset: i, patternIdx: m - 1, found: [...found],
          shiftAmount: shift,
          description: `Décalage de ${shift} position(s) vers la droite. Nouvelle position : i=${i}.${i > n - m ? " La boucle va s'arrêter." : ""}`,
        }));
        hadMismatch = true;
        break;
      }
    }

    if (!hadMismatch) {
      found.push(i);
      steps.push(baseStep({
        phase: "found", textOffset: i, patternIdx: -1, found: [...found],
        textCharIdx: i,
        description: `Correspondance complète à la position ${i} ! Le motif "${pattern}" est trouvé. On décale d'une position et on continue.`,
      }));
      i += 1;
    }
  }

  steps.push(baseStep({
    phase: "done", textOffset: Math.min(i, n - m + 1), found: [...found],
    description: found.length === 0
      ? `Recherche terminée. Le motif "${pattern}" n'a pas été trouvé dans le texte.`
      : `Recherche terminée. Motif trouvé ${found.length} fois, aux positions : [${found.join(", ")}].`,
  }));

  return steps;
}

const CODE_LINES = [
  "def table_mauvais_car(motif):",
  "    table = {}",
  "    for i in range(len(motif) - 1):",
  "        table[motif[i]] = len(motif) - 1 - i",
  "    return table",
  "",
  "def boyer_moore(texte, motif):",
  "    n = len(texte)",
  "    m = len(motif)",
  "    table = table_mauvais_car(motif)",
  "    occurrences = []",
  "",
  "    i = 0",
  "    while i <= n - m:",
  "        j = m - 1",
  "",
  "        while j >= 0 and motif[j] == texte[i + j]:",
  "            j -= 1",
  "",
  "        if j < 0:",
  "            occurrences.append(i)",
  "            i += 1",
  "        else:",
  "            mauvais = texte[i + j]",
  "            decalage = table.get(mauvais, m)",
  "            i += max(1, decalage - (m - 1 - j))",
  "",
  "    return occurrences",
];

const PHASE_LINES = {
  init:       [1,2,3,4,5,7,8,9,10,11,13],
  align:      [14,15],
  match_char: [17,18],
  mismatch:   [17,23,24,25,26],
  shift:      [14],
  found:      [20,21,22],
  done:       [28],
};

const PHASE_COLORS = {
  init:       "#64748b",
  align:      "#60a5fa",
  match_char: "#4ade80",
  mismatch:   "#f43f5e",
  shift:      "#f59e0b",
  found:      "#4ade80",
  done:       "#64748b",
};

const PHASE_LABELS = {
  init:       "Initialisation",
  align:      "Alignement",
  match_char: "Correspondance ✓",
  mismatch:   "Incompatibilité ✗",
  shift:      "Décalage →",
  found:      "Motif trouvé !",
  done:       "Terminé",
};

export default function BoyerMoore() {
  const { T } = useOutletContext();

  const [textInput,    setTextInput]    = useState(DEFAULT_TEXT);
  const [patternInput, setPatternInput] = useState(DEFAULT_PATTERN);
  const [text,    setText]    = useState(DEFAULT_TEXT);
  const [pattern, setPattern] = useState(DEFAULT_PATTERN);
  const [steps,   setSteps]   = useState(() => buildSteps(DEFAULT_TEXT, DEFAULT_PATTERN));
  const [stepIdx, setStepIdx] = useState(0);

  const apply = () => {
    const t = textInput.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const p = patternInput.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    if (!t || !p) return;
    const newText    = t.slice(0, 30);
    const newPattern = p.slice(0, 10);
    setText(newText);
    setPattern(newPattern);
    setSteps(buildSteps(newText, newPattern));
    setStepIdx(0);
    setTextInput(newText);
    setPatternInput(newPattern);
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
  const table    = buildBadCharTable(pattern);

  // ── Cell color helpers ──────────────────────────────────────────────────────

  const textCellStyle = (idx) => {
    const { phase, textCharIdx, charMatch, textOffset, found: fnd } = current;
    const isCurrentMatch = phase === "found" && idx >= textOffset && idx < textOffset + pattern.length;
    const isPrevFound    = fnd.some(pos => idx >= pos && idx < pos + pattern.length) && !isCurrentMatch;

    if (isCurrentMatch)                          return { bg: "#14532d", border: "#4ade80", color: "#4ade80" };
    if (idx === textCharIdx && charMatch === true)  return { bg: "#14532d", border: "#4ade80", color: "#4ade80" };
    if (idx === textCharIdx && charMatch === false) return { bg: "#4c0519", border: "#f43f5e", color: "#f43f5e" };
    if (isPrevFound)                             return { bg: T.cardBg,   border: "#4ade8066", color: T.textPrimary };
    return { bg: T.cardBg, border: T.cardBorder, color: T.textPrimary };
  };

  const patternCellStyle = (pIdx) => {
    const { phase, textCharIdx, charMatch, textOffset, patternIdx } = current;
    const isFullMatch    = phase === "found";
    const isCompared     = pIdx === patternIdx && phase !== "align";
    const isAlreadyRight = patternIdx >= 0 && pIdx > patternIdx &&
                           (phase === "match_char" || phase === "mismatch" || phase === "align");

    if (isFullMatch)                           return { bg: "#14532d", border: "#4ade80", color: "#4ade80" };
    if (isCompared && charMatch === true)      return { bg: "#14532d", border: "#4ade80", color: "#4ade80" };
    if (isCompared && charMatch === false)     return { bg: "#4c0519", border: "#f43f5e", color: "#f43f5e" };
    if (isAlreadyRight)                        return { bg: T.queueRest.bg, border: "#4ade8066", color: T.queueRest.color };
    return { bg: T.queueRest.bg, border: T.queueRest.border, color: T.queueRest.color };
  };

  const showPattern = current.phase !== "init";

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
            Recherche de Motif
            <span style={{ color: T.accent, marginLeft: 10 }}>Boyer-Moore</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de recherche textuelle · heuristique du mauvais caractère
          </div>
        </div>

        {/* Inputs */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: "2 1 200px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Texte</div>
              <input
                value={textInput}
                onChange={e => setTextInput(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. ABCABCABC"
                maxLength={30}
                style={inputStyle}
              />
            </div>
            <div style={{ flex: "1 1 120px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Motif</div>
              <input
                value={patternInput}
                onChange={e => setPatternInput(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. ABC"
                maxLength={10}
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
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 16, textTransform: "uppercase" }}>Recherche dans le texte</div>

            <div style={{ overflowX: "auto", paddingBottom: 4 }}>

              {/* Index row */}
              <div style={{ display: "flex", marginBottom: 4 }}>
                {[...text].map((_, idx) => (
                  <div key={idx} style={{ width: CELL_W, flexShrink: 0, textAlign: "center", fontSize: 9, color: T.textSecondary }}>
                    {idx}
                  </div>
                ))}
              </div>

              {/* Text row */}
              <div style={{ display: "flex", gap: 0, marginBottom: 12 }}>
                {[...text].map((ch, idx) => {
                  const { bg, border, color } = textCellStyle(idx);
                  return (
                    <div key={idx} style={{
                      width: CELL_W - 2, height: 46, marginRight: 2,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0,
                      background: bg,
                      border: `1.5px solid ${border}`,
                      borderRadius: 5,
                      transition: "background 0.2s, border-color 0.2s",
                    }}>
                      <span style={{ fontSize: 17, fontWeight: 700, fontFamily: "monospace", color }}>{ch}</span>
                    </div>
                  );
                })}
              </div>

              {/* Pattern row */}
              {showPattern && (
                <div style={{ display: "flex", gap: 0, marginLeft: current.textOffset * CELL_W, transition: "margin-left 0.3s" }}>
                  {[...pattern].map((ch, pIdx) => {
                    const { bg, border, color } = patternCellStyle(pIdx);
                    return (
                      <div key={pIdx} style={{
                        width: CELL_W - 2, height: 46, marginRight: 2,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexShrink: 0,
                        background: bg,
                        border: `1.5px solid ${border}`,
                        borderRadius: 5,
                        transition: "background 0.2s, border-color 0.2s",
                      }}>
                        <span style={{ fontSize: 17, fontWeight: 700, fontFamily: "monospace", color }}>{ch}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {showPattern && (
                <div style={{ display: "flex", marginTop: 4, marginLeft: current.textOffset * CELL_W, transition: "margin-left 0.3s" }}>
                  <span style={{ fontSize: 9, color: T.textSecondary }}>i={current.textOffset}</span>
                </div>
              )}
            </div>

            {/* Legend */}
            <div style={{ marginTop: 18, display: "flex", gap: 14, flexWrap: "wrap" }}>
              {[
                { bg: T.queueRest.bg, border: T.queueRest.border, label: "Motif (comparaison en cours)" },
                { bg: "#14532d",       border: "#4ade80",           label: "Correspondance ✓" },
                { bg: "#4c0519",       border: "#f43f5e",           label: "Incompatibilité ✗" },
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

            {/* Table des mauvais caractères */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Table des mauvais caractères</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {Object.entries(table).map(([ch, shift]) => {
                  const isActive = current.mismatchChar === ch;
                  return (
                    <div key={ch} style={{
                      textAlign: "center", minWidth: 44,
                      background: isActive ? "#f43f5e22" : T.pageBg,
                      border: `1px solid ${isActive ? "#f43f5e" : T.cardBorder}`,
                      borderRadius: 6, padding: "6px 10px",
                      transition: "border-color 0.2s, background 0.2s",
                    }}>
                      <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "monospace", color: isActive ? "#f43f5e" : T.textPrimary }}>{ch}</div>
                      <div style={{ fontSize: 10, color: T.textSecondary, marginTop: 1 }}>→ {shift}</div>
                    </div>
                  );
                })}
                <div style={{ textAlign: "center", minWidth: 44, background: T.pageBg, border: `1px solid ${T.cardBorder}`, borderRadius: 6, padding: "6px 10px" }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: T.textSecondary, fontStyle: "italic" }}>autres</div>
                  <div style={{ fontSize: 10, color: T.textSecondary, marginTop: 1 }}>→ {pattern.length}</div>
                </div>
              </div>
            </div>

            {/* Occurrences */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Occurrences trouvées</div>
              {current.found.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>aucune</span>
                : <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {current.found.map(pos => (
                      <div key={pos} style={{ background: T.visitedChip.bg, color: T.visitedChip.color, border: `1px solid ${T.visitedChip.border}`, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontFamily: "monospace", fontSize: 14 }}>
                        i={pos}
                      </div>
                    ))}
                  </div>
              }
            </div>
          </div>
        </div>

        {/* Code Python */}
        <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Code Python</div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
            {CODE_LINES.map((line, i) => {
              const lineNum   = i + 1;
              const isActive  = PHASE_LINES[current.phase]?.includes(lineNum);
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
