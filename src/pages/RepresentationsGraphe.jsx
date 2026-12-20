import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

const SOMMETS = ["A", "B", "C", "D", "E"];
const POS = {
  A: { x: 80,  y: 80  },
  B: { x: 300, y: 60  },
  C: { x: 190, y: 220 },
  D: { x: 80,  y: 340 },
  E: { x: 320, y: 320 },
};
// Graphe orienté : [origine, extrémité]
const ARCS = [["A","B"], ["A","C"], ["B","C"], ["C","A"], ["C","D"], ["D","E"], ["E","B"]];

const MATRIX = SOMMETS.map(s => SOMMETS.map(t => (ARCS.some(([a, b]) => a === s && b === t) ? 1 : 0)));
const SUCC = Object.fromEntries(SOMMETS.map(s => [s, ARCS.filter(([a]) => a === s).map(([, b]) => b)]));

function buildSteps(mode) {
  const steps = [];
  if (mode === "m2l") {
    const succ = Object.fromEntries(SOMMETS.map(s => [s, []]));
    const add = (o) => steps.push({ matrix: MATRIX, succ: Object.fromEntries(Object.entries(succ).map(([k, v]) => [k, [...v]])), cell: null, ...o });
    add({ phase: "init", description: "On part de la matrice d'adjacence : M[i][j] vaut 1 s'il existe un arc du sommet i vers le sommet j. On crée une liste de successeurs vide pour chaque sommet, puis on parcourt la matrice ligne par ligne." });
    SOMMETS.forEach((s, i) => SOMMETS.forEach((t, j) => {
      if (MATRIX[i][j] === 1) {
        succ[s].push(t);
        add({ phase: "add", cell: [i, j], description: `M[${i}][${j}] = 1 : il y a un arc ${s} → ${t}, on ajoute ${t} aux successeurs de ${s}.` });
      } else {
        add({ phase: "zero", cell: [i, j], description: `M[${i}][${j}] = 0 : pas d'arc ${s} → ${t}.` });
      }
    }));
    add({ phase: "done", description: `Les listes de successeurs sont construites en parcourant les n² = ${SOMMETS.length ** 2} cases de la matrice. La matrice occupe toujours n² cases ; les listes n'occupent qu'une case par arc (${ARCS.length} ici), plus économe pour un graphe avec peu d'arcs.` });
  } else {
    const matrix = SOMMETS.map(() => SOMMETS.map(() => 0));
    const add = (o) => steps.push({ matrix: matrix.map(r => [...r]), succ: SUCC, cell: null, ...o });
    add({ phase: "init", description: "On part des listes de successeurs. On crée une matrice n × n remplie de 0, puis, pour chaque sommet s et chacun de ses successeurs t, on met un 1 dans la case (ligne de s, colonne de t)." });
    SOMMETS.forEach((s, i) => SUCC[s].forEach(t => {
      const j = SOMMETS.indexOf(t);
      matrix[i][j] = 1;
      add({ phase: "add", cell: [i, j], description: `${t} est un successeur de ${s} : M[${i}][${j}] = 1.` });
    }));
    add({ phase: "done", description: `La matrice est construite avec un seul passage sur les ${ARCS.length} arcs. Avec la matrice, savoir s'il existe un arc s → t se fait en temps constant : on lit une seule case.` });
  }
  return steps;
}

const CODE = {
  m2l: [
    "def matrice_vers_listes(M, sommets):",
    "    succ = {s: [] for s in sommets}",
    "    for i in range(len(sommets)):",
    "        for j in range(len(sommets)):",
    "            if M[i][j] == 1:",
    "                succ[sommets[i]].append(sommets[j])",
    "    return succ",
  ],
  l2m: [
    "def listes_vers_matrice(succ, sommets):",
    "    n = len(sommets)",
    "    M = [[0] * n for _ in range(n)]",
    "    for s in succ:",
    "        for t in succ[s]:",
    "            M[sommets.index(s)][sommets.index(t)] = 1",
    "    return M",
  ],
};

const PHASE_LINES = {
  m2l: { init: [2], add: [3, 4, 5, 6], zero: [3, 4, 5], done: [7] },
  l2m: { init: [2, 3], add: [4, 5, 6], done: [7] },
};
const PHASE_LABELS = { init: "Initialisation", add: "Arc trouvé", zero: "Pas d'arc", done: "Terminé ✓" };
const PHASE_COLORS = { init: "#64748b", add: "#4ade80", zero: "#94a3b8", done: "#4ade80" };

function arrow(a, b) {
  const p = POS[a], q = POS[b];
  const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len, r = 26;
  // Léger décalage latéral pour séparer les arcs A→C et C→A
  const ox = -uy * 6, oy = ux * 6;
  return { x1: p.x + ux * r + ox, y1: p.y + uy * r + oy, x2: q.x - ux * (r + 6) + ox, y2: q.y - uy * (r + 6) + oy };
}

export default function RepresentationsGraphe() {
  const { T } = useOutletContext();
  const [mode, setMode] = useState("m2l");
  const [step, setStep] = useState(0);
  const steps = useMemo(() => buildSteps(mode), [mode]);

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
  const hotArc = current.cell && current.phase === "add" ? [SOMMETS[current.cell[0]], SOMMETS[current.cell[1]]] : null;
  const phaseColor = PHASE_COLORS[current.phase];

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Représentations d'un Graphe
          <span style={{ color: T.accent, marginLeft: 10 }}>{mode === "m2l" ? "Matrice → listes" : "Listes → matrice"}</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>graphe orienté · matrice d'adjacence et listes de successeurs</div>
      </div>

      {/* Choix du sens */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16, flexWrap: "wrap" }}>
        {[["m2l", "Matrice → listes"], ["l2m", "Listes → matrice"]].map(([m, label]) => (
          <button key={m} onClick={() => { setMode(m); setStep(0); }} style={{
            background: mode === m ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
            color: mode === m ? "#fff" : T.btnPrevEnabled.color,
            border: `1px solid ${mode === m ? "transparent" : T.btnPrevEnabled.border}`,
            borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
          }}>{label}</button>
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

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>

        {/* Graphe */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 260px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Graphe orienté</div>
          <svg viewBox="0 0 400 400" width="100%" style={{ display: "block", maxWidth: 380, margin: "0 auto" }}>
            <defs>
              {[["default", T.edgeDefault], ["hot", "#4ade80"]].map(([id, c]) => (
                <marker key={id} id={`arrow-${id}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={c} />
                </marker>
              ))}
            </defs>
            {ARCS.map(([a, b]) => {
              const hot = hotArc && hotArc[0] === a && hotArc[1] === b;
              return <line key={`${a}-${b}`} {...arrow(a, b)} stroke={hot ? "#4ade80" : T.edgeDefault} strokeWidth={hot ? 4 : 2} markerEnd={`url(#arrow-${hot ? "hot" : "default"})`} />;
            })}
            {SOMMETS.map(s => {
              const hot = current.cell && (SOMMETS[current.cell[0]] === s);
              return (
                <g key={s}>
                  <circle cx={POS[s].x} cy={POS[s].y} r={24} fill={hot ? "#f59e0b" : T.nodeUnvisited} stroke={hot ? "#fff" : T.nodeBorderDefault} strokeWidth={hot ? 3 : 1.5} />
                  <text x={POS[s].x} y={POS[s].y + 6} textAnchor="middle" fontSize={18} fontWeight={700} fill={hot ? "#0f172a" : T.nodeTextUnvisited} fontFamily="'Courier New', monospace">{s}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Matrice */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 260px" }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Matrice d'adjacence M</div>
          <table style={{ borderCollapse: "separate", borderSpacing: 4, fontFamily: "'Courier New', monospace", margin: "0 auto" }}>
            <thead>
              <tr><th />{SOMMETS.map((s, j) => <th key={s} style={{ color: current.cell?.[1] === j ? phaseColor : T.accent, fontSize: 14 }}>{s}</th>)}</tr>
            </thead>
            <tbody>
              {current.matrix.map((row, i) => (
                <tr key={i}>
                  <th style={{ color: current.cell?.[0] === i ? phaseColor : T.accent, fontSize: 14, paddingRight: 6 }}>{SOMMETS[i]}</th>
                  {row.map((v, j) => {
                    const hot = current.cell && current.cell[0] === i && current.cell[1] === j;
                    return (
                      <td key={j} style={{
                        width: 36, height: 34, textAlign: "center", borderRadius: 6, fontSize: 16, fontWeight: 700,
                        border: `2px solid ${hot ? phaseColor : T.cardBorder}`, background: hot ? `${phaseColor}26` : v ? "#14532d55" : "transparent",
                        color: v ? "#4ade80" : T.textSecondary, transition: "all 0.2s",
                      }}>{v}</td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 10, fontSize: 11, color: T.textSecondary, textAlign: "center" }}>ligne = origine · colonne = extrémité</div>
        </div>

        {/* Listes */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 220px" }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Listes de successeurs</div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 15, lineHeight: 2, color: T.textBody }}>
            {SOMMETS.map((s, i) => (
              <div key={s} style={{ color: current.cell?.[0] === i ? T.textPrimary : T.textBody }}>
                <span style={{ color: T.accent, fontWeight: 700 }}>"{s}"</span>: [
                {current.succ[s].map((t, k) => {
                  const hot = hotArc && hotArc[0] === s && hotArc[1] === t;
                  return <span key={t}>{k ? ", " : ""}<span style={{ color: hot ? "#4ade80" : T.textPrimary, fontWeight: hot ? 700 : 400 }}>"{t}"</span></span>;
                })}]
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 16 }}>
        <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ background: T.cardBg, border: `1px solid ${phaseColor}44`, borderLeft: `3px solid ${phaseColor}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
            <div style={{ color: phaseColor, fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
          </div>
          <div style={{ ...panel, flex: 1 }}>
            <div style={panelTitle}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>
        </div>

        {/* Code Python */}
        <div style={{ flex: "1 1 460px", background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Code Python</div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
            {CODE[mode].map((line, i) => {
              const lineNum = i + 1;
              const isActive = PHASE_LINES[mode][current.phase]?.includes(lineNum);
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
