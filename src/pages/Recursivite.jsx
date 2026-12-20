import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

const FUNCS = {
  factorielle: {
    label: "Factorielle",
    isBase: (n) => n === 0,
    base: () => 1,
    args: (n) => [n - 1],
    combine: (n, [r]) => n * r,
    formula: (n, [r]) => `${n} × ${r}`,
    code: [
      "def factorielle(n):",
      "    if n == 0:              # cas de base",
      "        return 1",
      "    return n * factorielle(n - 1)",
    ],
    ns: [3, 4, 5, 6],
  },
  fibonacci: {
    label: "Fibonacci",
    isBase: (n) => n < 2,
    base: (n) => n,
    args: (n) => [n - 1, n - 2],
    combine: (n, [a, b]) => a + b,
    formula: (n, [a, b]) => `${a} + ${b}`,
    code: [
      "def fibonacci(n):",
      "    if n < 2:               # cas de base",
      "        return n",
      "    return fibonacci(n - 1) + fibonacci(n - 2)",
    ],
    ns: [3, 4, 5, 6],
  },
};

// Construit l'arbre des appels et les étapes de l'exécution
function buildSteps(fname, n0) {
  const f = FUNCS[fname];
  const nodes = [];   // { id, n, parent, depth }
  const steps = [];
  const stack = [];
  const returned = {};
  let maxDepth = 0;
  const add = (o) => steps.push({ called: nodes.length, stack: [...stack], returned: { ...returned }, active: null, ...o });

  add({ phase: "init", description: `On appelle ${fname}(${n0}). Une fonction récursive s'appelle elle-même sur un problème plus petit, jusqu'à un cas de base qu'elle sait résoudre directement.` });

  function call(n, parent, depth) {
    const id = nodes.length;
    nodes.push({ id, n, parent, depth });
    stack.push(id);
    maxDepth = Math.max(maxDepth, stack.length);

    if (f.isBase(n)) {
      returned[id] = f.base(n);
      add({ phase: "base", active: id, description: `${fname}(${n}) : cas de base, on renvoie directement ${returned[id]} sans nouvel appel.` });
      stack.pop();
      return returned[id];
    }
    const sub = f.args(n);
    add({ phase: "call", active: id, description: `${fname}(${n}) n'est pas un cas de base : il a besoin de ${sub.map(a => `${fname}(${a})`).join(" et ")}. Il attend, en haut de la pile d'appels.` });
    const results = sub.map(a => call(a, id, depth + 1));
    returned[id] = f.combine(n, results);
    add({ phase: "return", active: id, description: `${fname}(${n}) reçoit ${results.join(" et ")} : il renvoie ${f.formula(n, results)} = ${returned[id]} et quitte la pile.` });
    stack.pop();
    return returned[id];
  }

  const result = call(n0, null, 0);

  const counts = {};
  // Calcul (hors cas de base) refait le plus souvent
  nodes.filter(nd => !f.isBase(nd.n)).forEach(nd => { counts[nd.n] = (counts[nd.n] || 0) + 1; });
  const [worstN, worstCount] = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? [n0, 1];
  add({
    phase: "done",
    description: `${fname}(${n0}) = ${result}, en ${nodes.length} appels, avec au plus ${maxDepth} appels empilés en même temps. ` +
      (worstCount > 1 && fname === "fibonacci"
        ? `${fname}(${worstN}) a été calculé ${worstCount} fois : le nombre d'appels croît exponentiellement. Mémoriser les résultats déjà calculés (programmation dynamique) évite ces répétitions.`
        : `Chaque appel attend le résultat du suivant : en Python, la pile est limitée à environ 1000 appels (RecursionError au-delà).`),
  });

  // Positions : les feuilles sont réparties de gauche à droite, un parent est centré sur ses fils
  let leaf = 0;
  const children = nodes.map(nd => nodes.filter(c => c.parent === nd.id).map(c => c.id));
  (function place(id) {
    if (children[id].length === 0) { nodes[id].x = leaf++; return; }
    children[id].forEach(place);
    nodes[id].x = children[id].reduce((s, c) => s + nodes[c].x, 0) / children[id].length;
  })(0);

  return { steps, nodes, leaves: leaf };
}

const PHASE_LINES = { init: [1], call: [1, 2, 4], base: [2, 3], return: [4], done: [] };
const PHASE_LABELS = { init: "Initialisation", call: "Appel récursif", base: "Cas de base", return: "Retour d'une valeur", done: "Terminé ✓" };
const PHASE_COLORS = { init: "#64748b", call: "#60a5fa", base: "#f59e0b", return: "#4ade80", done: "#4ade80" };

export default function Recursivite() {
  const { T } = useOutletContext();
  const [fname, setFname] = useState("factorielle");
  const [n, setN] = useState(5);
  const [step, setStep] = useState(0);
  const { steps, nodes, leaves } = useMemo(() => buildSteps(fname, n), [fname, n]);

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
  const btn = (on) => ({
    background: on ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
    color: on ? "#fff" : T.btnPrevEnabled.color,
    border: `1px solid ${on ? "transparent" : T.btnPrevEnabled.border}`,
    borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace",
  });

  // Dimensions de l'arbre des appels
  const W = 640, colW = W / Math.max(leaves, 1), rowH = 70;
  const depth = Math.max(...nodes.map(nd => nd.depth));
  const H = depth * rowH + 70;
  const px = (nd) => (nd.x + 0.5) * colW;
  const py = (nd) => 35 + nd.depth * rowH;
  const r = Math.min(24, colW / 2 - 4);

  const nodeVisual = (id) => {
    if (id === current.active) return { fill: PHASE_COLORS[current.phase], stroke: "#fff", text: "#0f172a" };
    if (id in current.returned) return { fill: "#14532d", stroke: "#4ade80", text: "#4ade80" };
    if (current.stack.includes(id)) return { fill: "#1e3a5f", stroke: "#60a5fa", text: "#93c5fd" };
    return { fill: T.cardBg, stroke: T.nodeBorderDefault, text: T.textPrimary };
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Récursivité
          <span style={{ color: T.accent, marginLeft: 10 }}>{FUNCS[fname].label}</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>arbre des appels · pile d'appels · cas de base</div>
      </div>

      {/* Réglages */}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {Object.entries(FUNCS).map(([id, f]) => (
          <button key={id} onClick={() => { setFname(id); setStep(0); }} style={btn(fname === id)}>{f.label}</button>
        ))}
        <span style={{ width: 16 }} />
        <span style={{ fontSize: 13, color: T.textSecondary, fontFamily: "monospace" }}>n =</span>
        {FUNCS[fname].ns.map(v => (
          <button key={v} onClick={() => { setN(v); setStep(0); }} style={btn(n === v)}>{v}</button>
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

        {/* Arbre des appels */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 380px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Arbre des appels · {current.called} / {nodes.length}</div>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", maxHeight: 520 }}>
            {nodes.slice(0, current.called).filter(nd => nd.parent !== null).map(nd => {
              const p = nodes[nd.parent];
              return <line key={nd.id} x1={px(p)} y1={py(p)} x2={px(nd)} y2={py(nd)} stroke={current.stack.includes(nd.id) ? "#60a5fa" : T.edgeDefault} strokeWidth={2} />;
            })}
            {nodes.slice(0, current.called).map(nd => {
              const v = nodeVisual(nd.id);
              const ret = current.returned[nd.id];
              return (
                <g key={nd.id}>
                  <circle cx={px(nd)} cy={py(nd)} r={r} fill={v.fill} stroke={v.stroke} strokeWidth={2} style={{ transition: "fill 0.2s" }} />
                  <text x={px(nd)} y={py(nd) + 5} textAnchor="middle" fontSize={Math.min(14, r * 0.7)} fontWeight={700} fill={v.text} fontFamily="monospace">{r < 22 ? nd.n : `${fname === "factorielle" ? "f" : "fib"}(${nd.n})`}</text>
                  {ret !== undefined && (
                    <text x={px(nd)} y={py(nd) + r + 15} textAnchor="middle" fontSize={12} fontWeight={700} fill="#4ade80" fontFamily="monospace">→ {ret}</text>
                  )}
                </g>
              );
            })}
          </svg>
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
            <div style={panelTitle}>Pile d'appels ({current.stack.length})</div>
            <div style={{ display: "flex", flexDirection: "column-reverse", gap: 4, fontFamily: "'Courier New', monospace", fontSize: 13 }}>
              {current.stack.length === 0
                ? <span style={{ color: T.textSecondary, fontStyle: "italic" }}>vide</span>
                : current.stack.map((id, i) => {
                    const s = i === current.stack.length - 1 ? T.queueFirst : T.queueRest;
                    return <div key={i} style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 6, padding: "3px 10px" }}>{fname}({nodes[id].n})</div>;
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
          {FUNCS[fname].code.map((line, i) => {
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
