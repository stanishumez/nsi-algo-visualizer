import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext } from "react-router-dom";

// Élèves fictifs. Des notes égales (16, 13) permettent d'observer la stabilité du tri.
const CSV = `nom,classe,nsi,maths
Alice,1A,16,12
Bilal,1B,9,14
Chloé,1A,18,17
David,1B,13,9
Emma,1A,13,15
Farid,1B,16,16
Gabin,1A,8,11
Hugo,1B,15,18`;

const COLUMNS = ["nom", "classe", "nsi", "maths"];
const TABLE = CSV.split("\n").slice(1).map(line => {
  const [nom, classe, nsi, maths] = line.split(",");
  return { nom, classe, nsi: Number(nsi), maths: Number(maths) };
});

const q = (v) => (typeof v === "string" ? `"${v}"` : String(v));

// Critères de recherche : chaque partie est évaluée séparément pour montrer la logique
const CRITERIA = [
  {
    code: 'ligne["classe"] == "1A"',
    parts: [{ code: 'ligne["classe"] == "1A"', col: "classe", test: (l) => l.classe === "1A", show: (l) => `${q(l.classe)} == "1A"` }],
    op: null,
  },
  {
    code: 'ligne["nsi"] >= 15 and ligne["maths"] >= 15',
    parts: [
      { col: "nsi",   test: (l) => l.nsi >= 15,   show: (l) => `${l.nsi} >= 15` },
      { col: "maths", test: (l) => l.maths >= 15, show: (l) => `${l.maths} >= 15` },
    ],
    op: "and",
  },
  {
    code: 'ligne["classe"] == "1B" or ligne["nsi"] < 10',
    parts: [
      { col: "classe", test: (l) => l.classe === "1B", show: (l) => `${q(l.classe)} == "1B"` },
      { col: "nsi",    test: (l) => l.nsi < 10,        show: (l) => `${l.nsi} < 10` },
    ],
    op: "or",
  },
  {
    code: 'not (ligne["nsi"] >= ligne["maths"])',
    parts: [{ col: "nsi", cols: ["nsi", "maths"], test: (l) => !(l.nsi >= l.maths), show: (l) => `not (${l.nsi} >= ${l.maths})` }],
    op: null,
  },
];

function buildSearchSteps(crit) {
  const steps = [];
  const found = [];
  steps.push({ phase: "init", row: null, found: [], description: `On parcourt la table ligne par ligne et on garde celles qui vérifient : ${crit.code}. Chaque ligne est un dictionnaire : ligne["nsi"] donne la note de NSI.` });
  TABLE.forEach((l, k) => {
    const vals = crit.parts.map(p => p.test(l));
    const ok = crit.op === "and" ? vals.every(Boolean) : crit.op === "or" ? vals.some(Boolean) : vals[0];
    const detail = crit.parts.map(p => p.show(l)).join(` ${crit.op ?? ""} `) +
      (crit.op ? ` → ${vals.map(v => (v ? "True" : "False")).join(` ${crit.op} `)}` : "") + ` → ${ok ? "True" : "False"}`;
    if (ok) found.push(k);
    steps.push({
      phase: ok ? "match" : "nomatch", row: k, found: [...found],
      description: `Ligne ${k} (${l.nom}) : ${detail}. ${ok ? "On l'ajoute au résultat." : "On ne la garde pas."}`,
    });
  });
  steps.push({ phase: "done", row: null, found: [...found], description: `${found.length} ligne${found.length > 1 ? "s" : ""} sur ${TABLE.length} vérifie${found.length > 1 ? "nt" : ""} le critère. Chaque ligne a été examinée une fois : le coût est linéaire en la taille de la table.` });
  return steps;
}

function buildSortSteps(col, reverse) {
  const steps = [];
  const order = TABLE.map((_, k) => k);
  const keys = [];
  steps.push({ phase: "init", order, row: null, keys: [], description: `On trie la table suivant la colonne « ${col} »${reverse ? ", dans l'ordre décroissant" : ""}. On utilise la fonction intégrée sorted, en lui indiquant avec key la valeur qui sert à comparer les lignes.` });
  TABLE.forEach((l, k) => {
    keys.push(l[col]);
    steps.push({ phase: "key", order, row: k, keys: [...keys], description: `cle(ligne ${k}) = ligne["${col}"] = ${q(l[col])}.` });
  });
  const sorted = [...order].sort((a, b) => {
    const x = TABLE[a][col], y = TABLE[b][col];
    const c = typeof x === "string" ? x.localeCompare(y, "fr") : x - y;
    return reverse ? -c : c;
  });
  // Lignes de même clé : sorted conserve leur ordre de départ (tri stable)
  const groups = {};
  sorted.forEach(k => { (groups[TABLE[k][col]] ??= []).push(TABLE[k].nom); });
  const ties = Object.values(groups).filter(g => g.length > 1);
  steps.push({
    phase: "sort", order: sorted, row: null, keys: [...keys],
    description: `sorted renvoie une nouvelle liste triée selon ces clés (la table de départ n'est pas modifiée).` +
      (ties.length ? ` Les lignes de même clé (${ties.map(g => g.join(" et ")).join(" ; ")}) gardent leur ordre de départ : le tri de Python est stable.` : ""),
  });
  return steps;
}

const SEARCH_CODE = (crit) => [
  "resultat = []",
  "for ligne in table:",
  `    if ${crit.code}:`,
  "        resultat.append(ligne)",
  "",
  `# en une ligne : [ligne for ligne in table if ${crit.code}]`,
];
const SORT_CODE = (col, reverse) => [
  "def cle(ligne):",
  `    return ligne["${col}"]`,
  "",
  `table_triee = sorted(table, key=cle${reverse ? ", reverse=True" : ""})`,
];
const IMPORT_CODE = [
  "import csv",
  "with open(\"eleves.csv\", encoding=\"utf-8\") as f:",
  "    table = list(csv.DictReader(f))   # liste de dictionnaires",
  "for ligne in table:                  # les valeurs lues sont des chaînes",
  "    ligne[\"nsi\"] = int(ligne[\"nsi\"])",
  "    ligne[\"maths\"] = int(ligne[\"maths\"])",
];

const PHASE_LINES = { init: [1], match: [2, 3, 4], nomatch: [2, 3], done: [], key: [1, 2], sort: [4] };
const PHASE_LABELS = { init: "Initialisation", match: "Critère vérifié", nomatch: "Critère non vérifié", done: "Terminé ✓", key: "Calcul de la clé", sort: "Tri ✓" };
const PHASE_COLORS = { init: "#64748b", match: "#4ade80", nomatch: "#f43f5e", done: "#4ade80", key: "#f59e0b", sort: "#4ade80" };

function CodeBlock({ lines, active, color, T }) {
  return (
    <div style={{ fontFamily: "'Courier New', monospace", fontSize: 13, lineHeight: 1.9 }}>
      {lines.map((line, i) => {
        const isActive = active.includes(i + 1);
        return (
          <div key={i} style={{
            display: "flex", alignItems: "center",
            background: isActive ? `${color}28` : "transparent",
            borderLeft: `3px solid ${isActive ? color : "transparent"}`,
            borderRadius: "0 4px 4px 0", transition: "background 0.25s, border-color 0.25s", minHeight: "1.9em",
          }}>
            <span style={{ minWidth: 36, paddingLeft: 8, color: T.textSecondary, fontSize: 11, userSelect: "none", flexShrink: 0 }}>{i + 1}</span>
            <span style={{ paddingLeft: 4, paddingRight: 16, color: isActive ? T.textPrimary : T.textBody, whiteSpace: "pre" }}>{line || " "}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function TableDonnees({ mode = "recherche" }) {
  const { T } = useOutletContext();
  const [crit, setCrit] = useState(1);
  const [col, setCol] = useState("nsi");
  const [reverse, setReverse] = useState(true);
  const [step, setStep] = useState(0);
  const steps = useMemo(
    () => (mode === "recherche" ? buildSearchSteps(CRITERIA[crit]) : buildSortSteps(col, reverse)),
    [mode, crit, col, reverse],
  );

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
  const color = PHASE_COLORS[current.phase];
  const panel = { background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px" };
  const panelTitle = { fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 };
  const btn = (on) => ({
    background: on ? "linear-gradient(135deg, #2563eb, #7c3aed)" : T.btnPrevEnabled.bg,
    color: on ? "#fff" : T.btnPrevEnabled.color,
    border: `1px solid ${on ? "transparent" : T.btnPrevEnabled.border}`,
    borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700, fontFamily: "monospace",
  });
  const reset = (fn) => (v) => { fn(v); setStep(0); };

  const order = mode === "tri" ? current.order : TABLE.map((_, k) => k);
  const critCols = mode === "recherche" ? CRITERIA[crit].parts.flatMap(p => p.cols ?? [p.col]) : [col];

  const rowStyle = (k) => {
    if (k === current.row) return { background: `${color}26`, outline: `2px solid ${color}` };
    if (mode === "recherche" && current.found.includes(k)) return { background: "#14532d55" };
    return {};
  };

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

      {/* Titre */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
          {mode === "recherche" ? "Recherche dans une Table" : "Tri d'une Table"}
          <span style={{ color: T.accent, marginLeft: 10 }}>Données en tables</span>
        </h1>
        <div style={{ fontSize: 11, color: T.textSecondary }}>
          {mode === "recherche" ? "sélectionner les lignes qui vérifient un critère logique (and, or, not)" : "trier les lignes suivant une colonne avec sorted et key"}
        </div>
      </div>

      {/* Réglages */}
      <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "center" }}>
        {mode === "recherche"
          ? CRITERIA.map((c, i) => <button key={i} onClick={() => reset(setCrit)(i)} style={btn(crit === i)}>{c.code.replaceAll('ligne["', "").replaceAll('"]', "")}</button>)
          : <>
              <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>colonne</span>
              {COLUMNS.map(c => <button key={c} onClick={() => reset(setCol)(c)} style={btn(col === c)}>{c}</button>)}
              <span style={{ width: 12 }} />
              <button onClick={() => reset(setReverse)(false)} style={btn(!reverse)}>croissant</button>
              <button onClick={() => reset(setReverse)(true)} style={btn(reverse)}>décroissant</button>
            </>}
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

        {/* Table */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16, flex: "1 1 380px", minWidth: 0, overflowX: "auto" }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>
            {mode === "tri" && current.phase === "sort" ? "table_triee" : "table"} · {TABLE.length} lignes
          </div>
          <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "0 4px", fontFamily: "'Courier New', monospace", fontSize: 14 }}>
            <thead>
              <tr style={{ color: T.textSecondary, fontSize: 12 }}>
                <th style={{ textAlign: "left", padding: "4px 8px" }}>#</th>
                {COLUMNS.map(c => <th key={c} style={{ textAlign: "left", padding: "4px 8px", color: critCols.includes(c) ? T.accent : T.textSecondary }}>{c}</th>)}
                {mode === "tri" && <th style={{ textAlign: "left", padding: "4px 8px", color: "#f59e0b" }}>clé</th>}
              </tr>
            </thead>
            <tbody>
              {order.map(k => {
                const l = TABLE[k];
                return (
                  <tr key={k} style={{ ...rowStyle(k), transition: "background 0.25s" }}>
                    <td style={{ padding: "6px 8px", color: T.textSecondary }}>{k}</td>
                    {COLUMNS.map(c => (
                      <td key={c} style={{ padding: "6px 8px", color: critCols.includes(c) ? T.textPrimary : T.textBody, fontWeight: critCols.includes(c) ? 700 : 400 }}>{l[c]}</td>
                    ))}
                    {mode === "tri" && <td style={{ padding: "6px 8px", color: "#f59e0b", fontWeight: 700 }}>{k < current.keys.length ? q(current.keys[k]) : ""}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Panneau droit */}
        <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: 14, minWidth: 240 }}>
          <div style={{ background: T.cardBg, border: `1px solid ${color}44`, borderLeft: `3px solid ${color}`, borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
            <div style={{ color, fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
          </div>
          <div style={{ ...panel, flex: 1 }}>
            <div style={panelTitle}>Explication</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: T.textBody }}>{current.description}</p>
          </div>
          {mode === "recherche" && (
            <div style={panel}>
              <div style={panelTitle}>Résultat ({current.found.length})</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", minHeight: 32 }}>
                {current.found.length === 0
                  ? <span style={{ color: T.textSecondary, fontSize: 13, fontStyle: "italic" }}>vide</span>
                  : current.found.map(k => <div key={k} style={{ background: T.visitedChip.bg, color: T.visitedChip.color, border: `1px solid ${T.visitedChip.border}`, borderRadius: 6, padding: "4px 10px", fontWeight: 700, fontSize: 13 }}>{TABLE[k].nom}</div>)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Code */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 16 }}>
        <div style={{ flex: "1 1 460px", background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Code Python</div>
          <CodeBlock lines={mode === "recherche" ? SEARCH_CODE(CRITERIA[crit]) : SORT_CODE(col, reverse)} active={PHASE_LINES[current.phase] ?? []} color={color} T={T} />
        </div>
        <div style={{ flex: "1 1 380px", background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 12, textTransform: "uppercase" }}>Import du fichier eleves.csv</div>
          <pre style={{ margin: "0 0 12px", fontSize: 12, color: T.textSecondary, background: T.pageBg, borderRadius: 6, padding: "8px 10px", overflowX: "auto" }}>{CSV}</pre>
          <CodeBlock lines={IMPORT_CODE} active={[]} color={color} T={T} />
        </div>
      </div>

      </div>
    </div>
  );
}
