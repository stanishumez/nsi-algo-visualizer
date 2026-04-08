import { useState, useRef } from "react";
import { useOutletContext } from "react-router-dom";

const CODE_LINES = [
  "class Pile:",
  "    def __init__(self):",
  "        self.elements = []",
  "",
  "    def empiler(self, element):",
  "        self.elements.append(element)",
  "",
  "    def depiler(self):",
  "        if not self.elements:",
  "            raise IndexError(\"pile vide\")",
  "        return self.elements.pop()",
  "",
  "    def est_vide(self):",
  "        return len(self.elements) == 0",
  "",
  "    def sommet(self):",
  "        return self.elements[-1]",
];

const OP_LINES = {
  push:  [5, 6],
  pop:   [8, 11],
  error: [8, 9, 10],
};

const OP_COLORS = {
  push:  "#60a5fa",
  pop:   "#f59e0b",
  error: "#f43f5e",
};

export default function Stack() {
  const { T } = useOutletContext();
  const [elements, setElements] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [lastOp, setLastOp] = useState(null);
  const [log, setLog] = useState([]);
  const inputRef = useRef(null);

  const addLog = (entry) => setLog(prev => [entry, ...prev].slice(0, 8));

  const push = () => {
    const val = inputValue.trim();
    if (!val) return;
    setElements(prev => [...prev, val]);
    addLog({ op: "push", text: `empiler("${val}")`, color: OP_COLORS.push });
    setLastOp("push");
    setInputValue("");
    inputRef.current?.focus();
  };

  const pop = () => {
    if (elements.length === 0) {
      addLog({ op: "error", text: "depiler() → IndexError : pile vide !", color: OP_COLORS.error });
      setLastOp("error");
      return;
    }
    const top = elements[elements.length - 1];
    setElements(prev => prev.slice(0, -1));
    addLog({ op: "pop", text: `depiler() → "${top}"`, color: OP_COLORS.pop });
    setLastOp("pop");
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            La Pile
            <span style={{ color: T.accent, marginLeft: 10 }}>Stack</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Structure LIFO · Last In, First Out · le dernier entré est le premier sorti
          </div>
        </div>

        {/* Contenu principal */}
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

          {/* Visualisation */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 24, flex: "1 1 260px", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 20, textTransform: "uppercase", alignSelf: "flex-start" }}>Pile</div>

            <div style={{ width: "100%", maxWidth: 240 }}>
              <div style={{ textAlign: "center", fontSize: 11, color: T.textSecondary, marginBottom: 4 }}>
                ↑ empiler &nbsp;·&nbsp; ↓ dépiler
              </div>

              {/* Container pile */}
              <div style={{ border: `2px solid ${T.cardBorder}`, borderBottom: "none", borderRadius: "8px 8px 0 0", padding: 12, minHeight: 220, display: "flex", flexDirection: "column", gap: 6 }}>
                {elements.length === 0
                  ? <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>vide</span>
                    </div>
                  : [...elements].reverse().map((el, i) => {
                      const isTop = i === 0;
                      const s = isTop ? T.queueFirst : T.queueRest;
                      return (
                        <div key={elements.length - 1 - i} style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 6, padding: "10px 14px", fontWeight: 700, fontSize: 17, textAlign: "center", fontFamily: "'Courier New', monospace", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span>{el}</span>
                          {isTop && <span style={{ fontSize: 10, opacity: 0.8 }}>sommet</span>}
                        </div>
                      );
                    })
                }
              </div>

              {/* Fond */}
              <div style={{ border: `2px solid ${T.cardBorder}`, borderTop: `1px dashed ${T.cardBorder}`, borderRadius: "0 0 8px 8px", padding: "5px 12px", textAlign: "center", fontSize: 10, color: T.textSecondary, textTransform: "uppercase", letterSpacing: 2 }}>
                fond de pile
              </div>
            </div>

            {/* Contrôles */}
            <div style={{ marginTop: 24, width: "100%", maxWidth: 240 }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                <input
                  ref={inputRef}
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && push()}
                  placeholder="valeur…"
                  maxLength={6}
                  style={{ flex: 1, padding: "9px 12px", borderRadius: 7, border: `1px solid ${T.cardBorder}`, background: T.pageBg, color: T.textPrimary, fontFamily: "'Courier New', monospace", fontSize: 15, outline: "none" }}
                />
                <button onClick={push} style={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", color: "#fff", border: "none", borderRadius: 7, padding: "9px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
                  Empiler ↑
                </button>
              </div>
              <button onClick={pop} style={{ width: "100%", background: T.btnPrevEnabled.bg, border: `1px solid ${T.btnPrevEnabled.border}`, color: T.btnPrevEnabled.color, borderRadius: 7, padding: "9px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                Dépiler ↓
              </button>
            </div>
          </div>

          {/* Panneau droit */}
          <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${lastOp ? `${OP_COLORS[lastOp]}44` : T.cardBorder}`, borderLeft: `3px solid ${lastOp ? OP_COLORS[lastOp] : T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>
                {!lastOp && "Entrez une valeur et utilisez les boutons pour interagir avec la pile."}
                {lastOp === "push" && <><code style={{ color: T.accent }}>empiler()</code> appelle <code style={{ color: T.accent }}>append()</code> sur la liste interne. L'élément s'ajoute au sommet — la prochaine opération <code style={{ color: T.accent }}>depiler()</code> le retirera en premier.</>}
                {lastOp === "pop"  && <><code style={{ color: T.accent }}>depiler()</code> appelle <code style={{ color: T.accent }}>pop()</code> sans argument. Python retire et retourne le <strong style={{ color: T.h1 }}>dernier</strong> élément de la liste, c'est-à-dire le sommet de la pile.</>}
                {lastOp === "error" && <>La pile est vide : <code style={{ color: "#f43f5e" }}>depiler()</code> lève une <code style={{ color: "#f43f5e" }}>IndexError</code>. Il faut toujours appeler <code style={{ color: "#f43f5e" }}>est_vide()</code> avant de dépiler.</>}
              </p>
            </div>

            {/* État */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>État</div>
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                {[
                  { label: "Taille", value: elements.length, color: T.h1 },
                  { label: "Sommet", value: elements.length > 0 ? `"${elements[elements.length - 1]}"` : "—", color: T.accent },
                  { label: "est_vide()", value: elements.length === 0 ? "True" : "False", color: elements.length === 0 ? "#4ade80" : T.textBody },
                ].map(({ label, value, color }) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: T.textSecondary, marginBottom: 2 }}>{label}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Journal */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Journal</div>
              {log.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>aucune opération</span>
                : <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    {log.map((entry, i) => (
                      <div key={i} style={{ fontSize: 13, color: i === 0 ? entry.color : T.textSecondary, fontFamily: "'Courier New', monospace" }}>
                        {entry.text}
                      </div>
                    ))}
                  </div>
              }
            </div>

            {/* Principe LIFO */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>Principe LIFO</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: T.textBody }}>
                <strong style={{ color: T.h1 }}>Last In, First Out</strong> — le dernier entré est le premier sorti. Exemples : pile d'appels de fonctions, historique <em>undo/redo</em>, navigation arrière du navigateur.
              </p>
            </div>
          </div>
        </div>

        {/* Code Python */}
        <div style={{ marginTop: 16, background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Code Python</div>
          <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
            {CODE_LINES.map((line, i) => {
              const lineNum = i + 1;
              const isActive = lastOp && OP_LINES[lastOp]?.includes(lineNum);
              const activeColor = lastOp ? OP_COLORS[lastOp] : null;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", background: isActive ? `${activeColor}28` : "transparent", borderLeft: `3px solid ${isActive ? activeColor : "transparent"}`, borderRadius: "0 4px 4px 0", transition: "background 0.25s, border-color 0.25s", minHeight: "1.9em" }}>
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
