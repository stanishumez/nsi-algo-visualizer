import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

const PIECES = [200, 100, 50, 20, 10, 5, 2, 1];

function coinLabel(c) {
  return c >= 100 ? `${c / 100}€` : `${c}c`;
}

function formatMontant(c) {
  if (c === 0) return "0c";
  const euros = Math.floor(c / 100);
  const cents  = c % 100;
  if (euros === 0) return `${cents}c`;
  if (cents  === 0) return `${euros}€`;
  return `${euros}€${cents.toString().padStart(2, "0")}`;
}

function coinColors(c) {
  if (c >= 100) return { bg: "#3d2b00", border: "#d4a017", text: "#fcd34d" }; // or
  if (c >= 10)  return { bg: "#2d1f00", border: "#b8860b", text: "#fbbf24" }; // or sombre
  return           { bg: "#2d1200", border: "#b87333", text: "#fb923c" }; // cuivre
}

function parseMontant(raw) {
  const s   = raw.trim().replace(",", ".");
  const val = s.includes(".")
    ? Math.round(parseFloat(s) * 100)
    : parseInt(s, 10);
  return !isNaN(val) && val > 0 && val <= 499 ? val : null;
}

function buildSteps(montant) {
  const steps = [];
  let restant = montant;
  const used  = [];

  steps.push({
    phase: "init",
    restant, used: [], currentPiece: -1,
    description: `Montant à rendre : ${formatMontant(montant)}.\nPrincipe glouton : on parcourt les pièces de la plus grande à la plus petite. À chaque étape, on sélectionne la plus grande pièce qui tient dans le montant restant — c'est le choix localement optimal.`,
  });

  for (const piece of PIECES) {
    if (restant === 0) break;

    if (restant < piece) {
      steps.push({
        phase: "skip",
        restant, used: [...used], currentPiece: piece,
        description: `Pièce ${coinLabel(piece)} : ${formatMontant(piece)} > restant ${formatMontant(restant)} → trop grande, on passe à la suivante.`,
      });
      continue;
    }

    while (restant >= piece) {
      const avant = restant;
      steps.push({
        phase: "select",
        restant, used: [...used], currentPiece: piece,
        description: `Pièce ${coinLabel(piece)} : ${formatMontant(piece)} ≤ restant ${formatMontant(avant)} → on la prend !\nRestant : ${formatMontant(avant)} − ${formatMontant(piece)} = ${formatMontant(avant - piece)}.`,
      });
      restant -= piece;
      used.push(piece);
    }
  }

  steps.push({
    phase: "done",
    restant: 0, used: [...used], currentPiece: -1,
    description: `Rendu terminé !\n${used.length} pièce${used.length > 1 ? "s" : ""} : ${used.map(coinLabel).join(" + ")} = ${formatMontant(montant)}.`,
  });

  return steps;
}

const CODE_LINES = [
  "PIECES = [200, 100, 50, 20, 10, 5, 2, 1]",
  "",
  "def rendu_monnaie(montant):",
  "    rendu = []",
  "    for piece in PIECES:",
  "        while montant >= piece:",
  "            rendu.append(piece)",
  "            montant -= piece",
  "    return rendu",
];

const PHASE_LINES = {
  init:   [1, 3, 4],
  skip:   [5, 6],
  select: [6, 7, 8],
  done:   [9],
};

const PHASE_COLORS = {
  init:   "#64748b",
  skip:   "#ef4444",
  select: "#22c55e",
  done:   "#22c55e",
};

const PHASE_LABELS = {
  init:   "Initialisation",
  skip:   "Pièce trop grande",
  select: "Pièce sélectionnée",
  done:   "Terminé",
};

// ── Composant pièce ──────────────────────────────────────────────────────────
function Coin({ value, state, size = 52 }) {
  const { bg, border, text } = coinColors(value);
  const styles = {
    default: { bg: "transparent", border: "#334155", text: "#475569", opacity: 0.5 },
    active:  { bg, border, text, opacity: 1 },
    skip:    { bg: "#1c0a0a",  border: "#ef4444",  text: "#fca5a5", opacity: 1 },
    used:    { bg, border, text, opacity: 0.6 },
  };
  const s = styles[state] ?? styles.default;

  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexShrink: 0,
      background: s.bg,
      border: `${state === "active" ? 3 : 2}px solid ${s.border}`,
      opacity: s.opacity,
      boxShadow: state === "active" ? `0 0 16px ${s.border}88` : "none",
      transition: "all 0.2s",
    }}>
      <span style={{ fontSize: size > 44 ? 13 : 11, fontWeight: 700, fontFamily: "monospace", color: s.text }}>
        {coinLabel(value)}
      </span>
    </div>
  );
}

// ── Composant principal ──────────────────────────────────────────────────────
export default function RenduMonnaie() {
  const { T } = useOutletContext();

  const [input,   setInput]   = useState("4.73");
  const [montant, setMontant] = useState(473);
  const [steps,   setSteps]   = useState(() => buildSteps(473));
  const [stepIdx, setStepIdx] = useState(0);

  const rebuild = (m) => { setSteps(buildSteps(m)); setStepIdx(0); };

  const apply = () => {
    const m = parseMontant(input);
    if (!m) return;
    setMontant(m);
    rebuild(m);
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

  const coinState = (piece) => {
    if (piece === current.currentPiece) {
      return current.phase === "skip" ? "skip" : "active";
    }
    return "default";
  };

  // Grouper les pièces rendues par valeur pour l'affichage
  const usedCount = {};
  for (const p of current.used) usedCount[p] = (usedCount[p] || 0) + 1;

  const inputStyle = {
    padding: "8px 12px", borderRadius: 7,
    border: `1px solid ${T.cardBorder}`,
    background: T.pageBg, color: T.textPrimary,
    fontFamily: "'Courier New', monospace", fontSize: 14,
    outline: "none", width: 120,
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            Rendu de Monnaie
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Algorithme glouton</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Terminale NSI · toujours choisir la plus grande pièce possible — choix localement optimal à chaque étape
          </div>
        </div>

        {/* Complexité + propriété gloutonne */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Complexité & propriété</div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {[
              { cas: "Temps",       valeur: "O(n·M)",   detail: "n = nb de types de pièces, M = montant en centimes", color: "#22c55e" },
              { cas: "Espace",      valeur: "O(M/pmin)", detail: "Au plus M/1 = M pièces dans le pire cas (que des 1c)", color: "#60a5fa" },
              { cas: "Optimalité",  valeur: "Conditionnelle", detail: "Optimal pour le système euro — pas en général", color: "#f59e0b" },
              { cas: "Principe",    valeur: "Choix glouton", detail: "Décision locale irréversible — jamais de retour arrière", color: "#a78bfa" },
            ].map(({ cas, valeur, detail, color }) => (
              <div key={cas} style={{ flex: "1 1 140px" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 2 }}>{cas}</div>
                <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "monospace", color }}>{valeur}</div>
                <div style={{ fontSize: 11, color: T.textSecondary, marginTop: 2 }}>{detail}</div>
              </div>
            ))}
          </div>

          {/* Contre-exemple */}
          <div style={{ marginTop: 14, padding: "12px 14px", background: "#1c0a00", border: "1px solid #f59e0b44", borderLeft: "3px solid #f59e0b", borderRadius: 7, fontSize: 12, color: T.textBody, lineHeight: 1.7 }}>
            <strong style={{ color: "#fcd34d" }}>Contre-exemple (glouton ≠ optimal) :</strong>{" "}
            avec des pièces <code style={{ color: "#fcd34d" }}>{"{1c, 3c, 4c}"}</code> et un montant de 6c, la stratégie gloutonne donne{" "}
            <strong style={{ color: "#fca5a5" }}>4c + 1c + 1c = 3 pièces</strong>, alors que la solution optimale est{" "}
            <strong style={{ color: "#86efac" }}>3c + 3c = 2 pièces</strong>.{" "}
            L'algorithme glouton est optimal pour le système euro car ses valeurs vérifient une propriété de sous-structure optimale.
          </div>
        </div>

        {/* Input montant */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>
                Montant à rendre (€, max 4.99)
              </div>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && apply()}
                placeholder="ex. 4.73"
                style={inputStyle}
              />
            </div>
            <button
              onClick={apply}
              style={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", color: "#fff", border: "none", borderRadius: 7, padding: "9px 20px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >
              Appliquer
            </button>
            {/* Exemples rapides */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 10, color: T.textSecondary }}>Exemples :</span>
              {["4.73", "2.86", "0.63", "1.41"].map(ex => (
                <button key={ex} onClick={() => { setInput(ex); const m = parseMontant(ex); if (m) { setMontant(m); rebuild(m); } }}
                  style={{ background: T.pageBg, border: `1px solid ${T.cardBorder}`, color: T.textSecondary, borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontSize: 12, fontFamily: "monospace" }}>
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Contrôles navigation */}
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
          <div style={{ fontSize: 11, color: T.textSecondary, letterSpacing: 1 }}>← → ou Espace pour naviguer</div>
        </div>

        {/* Contenu principal */}
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

          {/* Visualisation */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "2 1 340px", minWidth: 0 }}>

            {/* Montant restant */}
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Montant restant</div>
              <div style={{
                display: "inline-block",
                padding: "12px 32px",
                background: current.restant === 0 ? "#052e16" : T.pageBg,
                border: `2px solid ${current.restant === 0 ? "#22c55e" : T.cardBorder}`,
                borderRadius: 12,
                fontFamily: "monospace", fontWeight: 700, fontSize: 36,
                color: current.restant === 0 ? "#86efac" : T.textPrimary,
                transition: "all 0.3s",
                boxShadow: current.restant === 0 ? "0 0 24px #22c55e44" : "none",
              }}>
                {formatMontant(current.restant)}
              </div>
            </div>

            {/* Pièces disponibles */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Pièces disponibles (ordre glouton)</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                {PIECES.map((p, i) => (
                  <div key={p} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Coin value={p} state={coinState(p)} size={52} />
                    {i < PIECES.length - 1 && (
                      <span style={{ fontSize: 12, color: T.textSecondary }}>›</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Pièces rendues */}
            <div>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>
                Pièces rendues ({current.used.length})
              </div>
              {current.used.length === 0
                ? <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>[ aucune pour l'instant ]</span>
                : (
                  <div>
                    {/* Groupé par valeur */}
                    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                      {Object.entries(usedCount)
                        .sort((a, b) => parseInt(b[0]) - parseInt(a[0]))
                        .map(([val, count]) => {
                          const { bg, border, text } = coinColors(parseInt(val));
                          return (
                            <div key={val} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                              <div style={{
                                padding: "5px 12px", borderRadius: 20,
                                background: bg, border: `2px solid ${border}`,
                                fontFamily: "monospace", fontWeight: 700, fontSize: 13, color: text,
                              }}>
                                {coinLabel(parseInt(val))}
                              </div>
                              {count > 1 && (
                                <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>×{count}</span>
                              )}
                            </div>
                          );
                        })}
                    </div>
                    {/* Somme de contrôle */}
                    <div style={{ marginTop: 10, fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>
                      {current.used.map(coinLabel).join(" + ")} = {formatMontant(current.used.reduce((a, b) => a + b, 0))}
                    </div>
                  </div>
                )
              }
            </div>
          </div>

          {/* Panneau droit */}
          <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>

            {/* Phase */}
            <div style={{ background: T.cardBg, border: `1px solid ${phaseColor}44`, borderLeft: `3px solid ${phaseColor}`, borderRadius: 8, padding: "12px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
              <div style={{ color: phaseColor, fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
              {current.currentPiece > 0 && (
                <div style={{ marginTop: 8 }}>
                  <Coin value={current.currentPiece} state={current.phase === "skip" ? "skip" : "active"} size={44} />
                </div>
              )}
            </div>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: T.textBody, whiteSpace: "pre-line" }}>{current.description}</p>
            </div>

            {/* État */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>État</div>
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
                {[
                  { label: "montant",  value: formatMontant(montant),       color: "#93c5fd" },
                  { label: "restant",  value: formatMontant(current.restant), color: current.restant === 0 ? "#86efac" : "#fcd34d" },
                  { label: "nb pièces", value: current.used.length,          color: "#c4b5fd" },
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
