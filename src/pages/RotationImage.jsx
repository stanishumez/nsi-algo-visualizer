import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

// Image 8×8 asymétrique (un « F » et un point rouge) pour bien voir la rotation
const ART = [
  "........",
  ".BBBBBB.",
  ".BB.....",
  ".BBBBB..",
  ".BB.....",
  ".BB.....",
  ".BB...R.",
  "......RR",
];
const N = ART.length;
const PALETTE = { ".": null, B: "#3b82f6", R: "#f43f5e" };

const QUADRANTS = [
  { key: "HG", dx: 0, dy: 0, color: "#f59e0b" },
  { key: "HD", dx: 1, dy: 0, color: "#a78bfa" },
  { key: "BD", dx: 1, dy: 1, color: "#22d3ee" },
  { key: "BG", dx: 0, dy: 1, color: "#4ade80" },
];

function buildSteps() {
  const img = ART.map(row => [...row]);
  const steps = [];
  const stack = [];
  const add = (o) => steps.push({ img: img.map(r => [...r]), square: null, stack: [...stack], ...o });

  add({
    phase: "init",
    description: `Pour tourner l'image d'un quart de tour (sens horaire), on la découpe en 4 quadrants : on fait tourner les quadrants d'une place (HG → HD → BD → BG → HG), puis on recommence dans chacun d'eux, jusqu'à des carrés d'un seul pixel.`,
  });

  function rotation(x, y, n) {
    if (n === 1) return;
    const m = n / 2;
    stack.push(`rotation(${x}, ${y}, ${n})`);
    add({ phase: "call", square: { x, y, n }, description: `rotation(${x}, ${y}, ${n}) : carré de côté ${n} en (${x}, ${y}), découpé en 4 quadrants de côté ${m}.` });

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        const hg = img[y + i][x + j];
        img[y + i][x + j] = img[y + m + i][x + j];
        img[y + m + i][x + j] = img[y + m + i][x + m + j];
        img[y + m + i][x + m + j] = img[y + i][x + m + j];
        img[y + i][x + m + j] = hg;
      }
    }
    add({
      phase: "permute", square: { x, y, n },
      description: `permuter : chaque quadrant prend la place du suivant dans le sens horaire. On échange les pixels 4 par 4 avec une seule variable temporaire : ${m * m} cycle${m > 1 ? "s" : ""} de 4 pixels, sans copier l'image.` +
        (m === 1 ? ` Les quadrants font 1 pixel : les 4 appels rotation(…, 1) s'arrêtent aussitôt (cas de base), ce carré est tourné.` : ` On tourne ensuite chacun des 4 quadrants.`),
    });

    rotation(x, y, m);
    rotation(x + m, y, m);
    rotation(x + m, y + m, m);
    rotation(x, y + m, m);
    stack.pop();
  }

  rotation(0, 0, N);
  add({
    phase: "done",
    description: `L'image a tourné d'un quart de tour. Coût en mémoire constant : on n'a jamais utilisé qu'une variable temporaire. Chaque niveau de récursion déplace les ${N * N} pixels une fois, et il y a log₂(${N}) = ${Math.log2(N)} niveaux.`,
  });
  return steps;
}

const STEPS = buildSteps();

const CODE_LINES = [
  "def rotation(img, x, y, n):",
  "    if n == 1:",
  "        return",
  "    m = n // 2",
  "    permuter(img, x, y, m)        # HG → HD → BD → BG → HG",
  "    rotation(img, x, y, m)",
  "    rotation(img, x + m, y, m)",
  "    rotation(img, x + m, y + m, m)",
  "    rotation(img, x, y + m, m)",
  "",
  "def permuter(img, x, y, m):",
  "    for i in range(m):",
  "        for j in range(m):",
  "            hg = img[y+i][x+j]",
  "            img[y+i][x+j]     = img[y+m+i][x+j]      # BG → HG",
  "            img[y+m+i][x+j]   = img[y+m+i][x+m+j]    # BD → BG",
  "            img[y+m+i][x+m+j] = img[y+i][x+m+j]      # HD → BD",
  "            img[y+i][x+m+j]   = hg                   # HG → HD",
];

const PHASE_LINES = {
  init:    [1],
  call:    [1, 4],
  permute: [5, 11, 12, 13, 14, 15, 16, 17, 18],
  done:    [],
};
const PHASE_LABELS = { init: "Initialisation", call: "Appel récursif", permute: "Permuter les quadrants", done: "Terminé ✓" };
const PHASE_COLORS = { init: "#64748b", call: "#60a5fa", permute: "#f59e0b", done: "#4ade80" };

const CELL = 44;

function PixelGrid({ img, square, T, showQuadrants }) {
  const size = N * CELL;
  return (
    <svg viewBox={`-4 -4 ${size + 8} ${size + 8}`} width="100%" style={{ display: "block", maxWidth: 420, margin: "0 auto" }}>
      {img.map((row, y) => row.map((c, x) => (
        <rect key={`${x}-${y}`} x={x * CELL} y={y * CELL} width={CELL - 2} height={CELL - 2} rx={4}
          fill={PALETTE[c] ?? T.progressBg} style={{ transition: "fill 0.3s" }} />
      )))}
      {square && showQuadrants && square.n > 1 && QUADRANTS.map(q => {
        const m = square.n / 2;
        return (
          <g key={q.key}>
            <rect x={(square.x + q.dx * m) * CELL} y={(square.y + q.dy * m) * CELL} width={m * CELL - 2} height={m * CELL - 2}
              fill={`${q.color}22`} stroke={q.color} strokeWidth={2} strokeDasharray="6 4" rx={4} />
            {m > 1 && (
              <text x={(square.x + q.dx * m + m / 2) * CELL} y={(square.y + q.dy * m + m / 2) * CELL + 6}
                textAnchor="middle" fontSize={16} fontWeight={700} fill={q.color} fontFamily="monospace">{q.key}</text>
            )}
          </g>
        );
      })}
      {square && (
        <rect x={square.x * CELL - 3} y={square.y * CELL - 3} width={square.n * CELL + 4} height={square.n * CELL + 4}
          fill="none" stroke="#fff" strokeWidth={3} rx={6} />
      )}
    </svg>
  );
}

export default function RotationImage() {
  const { T } = useOutletContext();
  const [step, setStep] = useState(0);

  const next = useCallback(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), []);
  const prev = useCallback(() => setStep(s => Math.max(s - 1, 0)), []);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev]);

  const current = STEPS[step];
  const last = STEPS.length - 1;
  const progress = (step / last) * 100;
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          Rotation d'une Image
          <span style={{ color: T.accent, marginLeft: 10 }}>Diviser pour régner</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>quart de tour horaire d'une image {N}×{N} · sur place, coût mémoire constant</div>
      </div>

      {/* Contrôles */}
      <div style={{ marginBottom: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <div style={{ width: "100%", background: T.progressBg, borderRadius: 999, height: 4, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg, #3b82f6, #8b5cf6)", borderRadius: 999, transition: "width 0.3s" }}/>
        </div>
        <div style={{ fontSize: 12, color: T.textSecondary }}>Étape {step + 1} / {STEPS.length}</div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
          <button onClick={() => setStep(0)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>⏮ Début</button>
          <button onClick={prev} disabled={step === 0} style={{ background: step === 0 ? T.btnPrevDisabled.bg : T.btnPrevEnabled.bg, border: `1px solid ${step === 0 ? T.btnPrevDisabled.border : T.btnPrevEnabled.border}`, color: step === 0 ? T.btnPrevDisabled.color : T.btnPrevEnabled.color, borderRadius: 8, padding: "10px 24px", cursor: step === 0 ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace" }}>← Préc.</button>
          <button onClick={next} disabled={step === last} style={{ background: step === last ? T.btnNextDisabled.bg : "linear-gradient(135deg, #2563eb, #7c3aed)", border: "none", color: step === last ? T.btnNextDisabled.color : "#fff", borderRadius: 8, padding: "10px 28px", cursor: step === last ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 700, fontFamily: "monospace", boxShadow: step === last ? "none" : "0 0 20px #3b82f644" }}>Suiv. →</button>
          <button onClick={() => setStep(last)} style={{ background: T.btnSecondary.bg, border: `1px solid ${T.btnSecondary.border}`, color: T.btnSecondary.color, borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13 }}>Fin ⏭</button>
        </div>
        <div style={{ fontSize: 11, color: T.textSecondary, letterSpacing: 1 }}>← → ou Espace pour naviguer</div>
      </div>

      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

        {/* Image */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 320px", minWidth: 0 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Image</div>
          <PixelGrid img={current.img} square={current.square} T={T} showQuadrants={current.phase === "call"} />
          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 10, justifyContent: "center", fontSize: 11, color: T.textSecondary }}>
            image de départ
            <div style={{ width: 90 }}><PixelGrid img={STEPS[0].img} square={null} T={T} /></div>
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
            <div style={panelTitle}>Pile d'appels ({current.stack.length})</div>
            <div style={{ display: "flex", flexDirection: "column-reverse", gap: 4, fontFamily: "'Courier New', monospace", fontSize: 13 }}>
              {current.stack.length === 0
                ? <span style={{ color: T.textSecondary, fontStyle: "italic" }}>vide</span>
                : current.stack.map((c, i) => {
                    const s = i === current.stack.length - 1 ? T.queueFirst : T.queueRest;
                    return <div key={i} style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 6, padding: "3px 10px" }}>{c}</div>;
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
