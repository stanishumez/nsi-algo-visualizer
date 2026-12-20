import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

// Une opération : { type: "E", x } pour enfiler x, { type: "D" } pour défiler
const DEFAULT_OPS = [
  { type: "E", x: 1 }, { type: "E", x: 2 }, { type: "E", x: 3 },
  { type: "D" }, { type: "E", x: 4 }, { type: "D" }, { type: "D" }, { type: "D" },
];

function buildSteps(ops) {
  const entree = [], sortie = [], sortis = [];
  const steps = [];
  const add = (o) => steps.push({ entree: [...entree], sortie: [...sortie], sortis: [...sortis], moved: null, op: null, ...o });

  add({
    phase: "init",
    description: "La file est faite de deux piles : on enfile toujours sur la pile « entrée », on défile toujours depuis la pile « sortie ». Vue de l'extérieur, c'est bien une file (FIFO).",
  });

  ops.forEach((op, k) => {
    if (op.type === "E") {
      entree.push(op.x);
      add({ phase: "enqueue", op: k, moved: op.x, description: `enfiler(${op.x}) : on empile ${op.x} sur la pile entrée. Coût constant.` });
      return;
    }
    if (sortie.length === 0) {
      if (entree.length === 0) {
        add({ phase: "empty", op: k, description: "defiler() : les deux piles sont vides, la file est vide. En Python, sortie.pop() lèverait une erreur IndexError." });
        return;
      }
      add({ phase: "check", op: k, description: `defiler() : la pile sortie est vide. On y transvase toute la pile entrée : son ordre s'inverse, le plus ancien élément (${entree[0]}) se retrouve au sommet.` });
      while (entree.length) {
        const x = entree.pop();
        sortie.push(x);
        add({ phase: "transfer", op: k, moved: x, description: `On dépile ${x} de l'entrée et on l'empile sur la sortie.` });
      }
    }
    const x = sortie.pop();
    sortis.push(x);
    add({ phase: "dequeue", op: k, moved: x, description: `defiler() : on dépile le sommet de la pile sortie → ${x}, le premier élément arrivé parmi ceux présents.` });
  });

  add({
    phase: "done",
    description: `Ordre de sortie : ${sortis.join(", ") || "aucun"}. Chaque élément est transvasé au plus une fois : même si un défilement coûte parfois cher, le coût moyen par opération reste constant.`,
  });
  return steps;
}

const CODE_LINES = [
  "class File:",
  "    def __init__(self):",
  "        self.entree = []   # on enfile ici",
  "        self.sortie = []   # on défile ici",
  "",
  "    def enfiler(self, x):",
  "        self.entree.append(x)",
  "",
  "    def defiler(self):",
  "        if not self.sortie:",
  "            while self.entree:",
  "                self.sortie.append(self.entree.pop())",
  "        return self.sortie.pop()",
];

const PHASE_LINES = { init: [2, 3, 4], enqueue: [6, 7], check: [9, 10], transfer: [11, 12], dequeue: [13], empty: [10, 13], done: [] };
const PHASE_LABELS = { init: "Initialisation", enqueue: "Enfiler", check: "Sortie vide : transvaser", transfer: "Transvasement", dequeue: "Défiler", empty: "File vide !", done: "Terminé ✓" };
const PHASE_COLORS = { init: "#64748b", enqueue: "#60a5fa", check: "#f59e0b", transfer: "#a78bfa", dequeue: "#4ade80", empty: "#f43f5e", done: "#4ade80" };

const opLabel = (op) => (op.type === "E" ? `enfiler(${op.x})` : "defiler()");

function StackView({ title, items, moved, T }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase" }}>{title}</div>
      <div style={{ width: 110, minHeight: 260, border: `2px solid ${T.cardBorder}`, borderTop: "none", borderRadius: "0 0 10px 10px", padding: 8, display: "flex", flexDirection: "column-reverse", gap: 6 }}>
        {items.map((x, i) => {
          const top = i === items.length - 1;
          const s = top ? T.queueFirst : T.queueRest;
          return (
            <div key={`${x}-${i}`} style={{
              background: x === moved ? "#a78bfa" : s.bg, color: x === moved ? "#0f172a" : s.color,
              border: `1px solid ${x === moved ? "#fff" : s.border}`, borderRadius: 6, padding: "8px 0", textAlign: "center",
              fontWeight: 700, fontSize: 18, fontFamily: "monospace", transition: "background 0.3s",
            }}>{x}</div>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: T.textSecondary }}>sommet en haut</div>
    </div>
  );
}

export default function FileDeuxPiles() {
  const { T } = useOutletContext();
  const [ops, setOps] = useState(DEFAULT_OPS);
  const [step, setStep] = useState(0);
  const steps = useMemo(() => buildSteps(ops), [ops]);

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

  // Ajoute une opération et place l'affichage sur sa première étape
  const addOp = (op) => {
    const newOps = [...ops, op];
    setOps(newOps);
    setStep(buildSteps(newOps).findIndex(s => s.op === newOps.length - 1));
  };
  const nextValue = ops.filter(o => o.type === "E").reduce((mx, o) => Math.max(mx, o.x), 0) + 1;

  const current = steps[step];
  const last = steps.length - 1;
  const progress = (step / last) * 100;
  const queueView = [...current.sortie].reverse().concat(current.entree);
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };
  const chip = (x, k, col) => <div key={k} style={{ background: col.bg, color: col.color, border: `1px solid ${col.border}`, borderRadius: 6, padding: "4px 12px", fontWeight: 700, fontSize: 15 }}>{x}</div>;

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          File avec Deux Piles
          <span style={{ color: T.accent, marginLeft: 10 }}>Interface / implémentation</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>même interface qu'une file (enfiler, defiler), implémentée avec deux piles</div>
      </div>

      {/* Opérations */}
      <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginBottom: 12 }}>
          <button onClick={() => addOp({ type: "E", x: nextValue })} style={{ background: T.btnPrevEnabled.bg, border: "1px solid #60a5fa", color: "#60a5fa", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace" }}>+ enfiler({nextValue})</button>
          <button onClick={() => addOp({ type: "D" })} style={{ background: T.btnPrevEnabled.bg, border: "1px solid #4ade80", color: "#4ade80", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "monospace" }}>+ defiler()</button>
          <button onClick={() => { setOps(DEFAULT_OPS); setStep(0); }} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>Réinitialiser</button>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center", fontFamily: "monospace", fontSize: 12 }}>
          {ops.map((op, k) => (
            <span key={k} style={{ padding: "3px 8px", borderRadius: 6, border: `1px solid ${k === current.op ? T.accent : T.cardBorder}`, color: k === current.op ? T.accent : T.textSecondary, fontWeight: k === current.op ? 700 : 400 }}>{opLabel(op)}</span>
          ))}
        </div>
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

        {/* Piles */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 320px", minWidth: 0, display: "flex", gap: 16, alignItems: "flex-start" }}>
          <StackView title="Pile entrée" items={current.entree} moved={current.moved} T={T} />
          <div style={{ alignSelf: "center", fontSize: 24, color: current.phase === "transfer" ? "#a78bfa" : T.textSecondary }}>→</div>
          <StackView title="Pile sortie" items={current.sortie} moved={current.moved} T={T} />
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
            <div style={panelTitle}>La file vue de l'extérieur</div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", minHeight: 34 }}>
              {queueView.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>vide</span>
                : <>
                    <span style={{ color: T.textSecondary, fontSize: 11 }}>tête ←</span>
                    {queueView.map((x, i) => chip(x, i, i === 0 ? T.queueFirst : T.queueRest))}
                    <span style={{ color: T.textSecondary, fontSize: 11 }}>← queue</span>
                  </>}
            </div>
          </div>
          <div style={panel}>
            <div style={panelTitle}>Éléments défilés</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", minHeight: 32 }}>
              {current.sortis.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>aucun</span>
                : current.sortis.map((x, i) => chip(x, i, T.visitedChip))}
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
