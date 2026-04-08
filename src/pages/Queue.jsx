import { useState, useRef } from "react";
import { useOutletContext } from "react-router-dom";

const CODE_LINES = [
  "class File:",
  "    def __init__(self):",
  "        self.elements = []",
  "",
  "    def enfiler(self, element):",
  "        self.elements.append(element)",
  "",
  "    def defiler(self):",
  "        if not self.elements:",
  "            raise IndexError(\"file vide\")",
  "        return self.elements.pop(0)",
  "",
  "    def est_vide(self):",
  "        return len(self.elements) == 0",
  "",
  "    def tete(self):",
  "        return self.elements[0]",
];

const OP_LINES = {
  enqueue: [5, 6],
  dequeue: [8, 11],
  error:   [8, 9, 10],
};

const OP_COLORS = {
  enqueue: "#60a5fa",
  dequeue: "#f59e0b",
  error:   "#f43f5e",
};

export default function Queue() {
  const { T } = useOutletContext();
  const [elements, setElements] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [lastOp, setLastOp] = useState(null);
  const [log, setLog] = useState([]);
  const inputRef = useRef(null);

  const addLog = (entry) => setLog(prev => [entry, ...prev].slice(0, 8));

  const enqueue = () => {
    const val = inputValue.trim();
    if (!val) return;
    setElements(prev => [...prev, val]);
    addLog({ op: "enqueue", text: `enfiler("${val}")`, color: OP_COLORS.enqueue });
    setLastOp("enqueue");
    setInputValue("");
    inputRef.current?.focus();
  };

  const dequeue = () => {
    if (elements.length === 0) {
      addLog({ op: "error", text: "defiler() → IndexError : file vide !", color: OP_COLORS.error });
      setLastOp("error");
      return;
    }
    const front = elements[0];
    setElements(prev => prev.slice(1));
    addLog({ op: "dequeue", text: `defiler() → "${front}"`, color: OP_COLORS.dequeue });
    setLastOp("dequeue");
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            La File
            <span style={{ color: T.accent, marginLeft: 10 }}>Queue</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Structure FIFO · First In, First Out · le premier entré est le premier sorti
          </div>
        </div>

        {/* Contenu principal */}
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>

          {/* Visualisation */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 24, flex: "1 1 300px", minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 20, textTransform: "uppercase" }}>File</div>

            {/* Labels avant / arrière */}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: T.textSecondary, marginBottom: 4, paddingLeft: 4, paddingRight: 4 }}>
              <span>← défiler (avant)</span>
              <span>(arrière) enfiler →</span>
            </div>

            {/* Container file */}
            <div style={{ border: `2px solid ${T.cardBorder}`, borderRadius: 8, padding: 12, minHeight: 72, display: "flex", alignItems: "center", gap: 8, overflowX: "auto" }}>
              {elements.length === 0
                ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic", whiteSpace: "nowrap" }}>vide</span>
                : elements.map((el, i) => {
                    const isFront = i === 0;
                    const s = isFront ? T.queueFirst : T.queueRest;
                    return (
                      <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
                        <div style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 6, padding: "10px 18px", fontWeight: 700, fontSize: 17, fontFamily: "'Courier New', monospace", whiteSpace: "nowrap" }}>
                          {el}
                        </div>
                        {isFront && <span style={{ fontSize: 9, color: s.color, textTransform: "uppercase", letterSpacing: 1 }}>tête</span>}
                      </div>
                    );
                  })
              }
            </div>

            {/* Contrôles */}
            <div style={{ marginTop: 24 }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                <input
                  ref={inputRef}
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && enqueue()}
                  placeholder="valeur…"
                  maxLength={6}
                  style={{ flex: 1, minWidth: 80, padding: "9px 12px", borderRadius: 7, border: `1px solid ${T.cardBorder}`, background: T.pageBg, color: T.textPrimary, fontFamily: "'Courier New', monospace", fontSize: 15, outline: "none" }}
                />
                <button onClick={enqueue} style={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", color: "#fff", border: "none", borderRadius: 7, padding: "9px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
                  Enfiler →
                </button>
              </div>
              <button onClick={dequeue} style={{ width: "100%", background: T.btnPrevEnabled.bg, border: `1px solid ${T.btnPrevEnabled.border}`, color: T.btnPrevEnabled.color, borderRadius: 7, padding: "9px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                ← Défiler
              </button>
            </div>
          </div>

          {/* Panneau droit */}
          <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 14, minWidth: 220 }}>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${lastOp ? `${OP_COLORS[lastOp]}44` : T.cardBorder}`, borderLeft: `3px solid ${lastOp ? OP_COLORS[lastOp] : T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>
                {!lastOp && "Entrez une valeur et utilisez les boutons pour interagir avec la file."}
                {lastOp === "enqueue" && <><code style={{ color: T.accent }}>enfiler()</code> appelle <code style={{ color: T.accent }}>append()</code> sur la liste interne. L'élément rejoint l'<strong style={{ color: T.h1 }}>arrière</strong> de la file et attend son tour.</>}
                {lastOp === "dequeue" && <><code style={{ color: T.accent }}>defiler()</code> appelle <code style={{ color: T.accent }}>pop(0)</code>. Python retire et retourne le <strong style={{ color: T.h1 }}>premier</strong> élément (l'avant), celui qui attend depuis le plus longtemps.</>}
                {lastOp === "error"   && <>La file est vide : <code style={{ color: "#f43f5e" }}>defiler()</code> lève une <code style={{ color: "#f43f5e" }}>IndexError</code>. Il faut toujours appeler <code style={{ color: "#f43f5e" }}>est_vide()</code> avant de défiler.</>}
              </p>
            </div>

            {/* État */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>État</div>
              <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                {[
                  { label: "Taille",      value: elements.length,                                               color: T.h1 },
                  { label: "Tête (avant)", value: elements.length > 0 ? `"${elements[0]}"` : "—",              color: T.accent },
                  { label: "est_vide()",  value: elements.length === 0 ? "True" : "False",                     color: elements.length === 0 ? "#4ade80" : T.textBody },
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

            {/* Principe FIFO */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>Principe FIFO</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: T.textBody }}>
                <strong style={{ color: T.h1 }}>First In, First Out</strong> — le premier entré est le premier sorti. Exemples : file d'impression, gestion de tâches, parcours BFS.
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
