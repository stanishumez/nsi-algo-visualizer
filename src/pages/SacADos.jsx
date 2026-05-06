import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";

// ── Données par défaut ───────────────────────────────────────────────────────
const DEFAULT_ITEMS = [
  { id: 0, emoji: "💻", name: "Ordinateur",     poids: 3, valeur: 90 },
  { id: 1, emoji: "📚", name: "Livres",          poids: 4, valeur: 40 },
  { id: 2, emoji: "📷", name: "Appareil photo",  poids: 1, valeur: 35 },
  { id: 3, emoji: "👕", name: "Vêtements",       poids: 5, valeur: 60 },
  { id: 4, emoji: "🍎", name: "Nourriture",      poids: 2, valeur: 30 },
  { id: 5, emoji: "✏️", name: "Trousse",         poids: 1, valeur: 20 },
];
const DEFAULT_CAPACITY = 8;

function ratio(item) {
  return Math.round((item.valeur / item.poids) * 10) / 10;
}

function buildSteps(items, capacite) {
  const steps = [];
  const originalOrder = [...items];

  // ── Init ──
  steps.push({
    phase: "init",
    displayItems: originalOrder.map(it => ({ ...it, state: "default", ratioVisible: false })),
    sac: [], poidsTotal: 0, valeurTotale: 0,
    currentId: -1,
    description: `${items.length} objets disponibles, capacité du sac : ${capacite} kg.\nPrincipe glouton : trier les objets par ratio valeur/poids décroissant, puis les prendre dans l'ordre tant qu'ils tiennent.`,
  });

  // ── Tri par ratio ──
  const sorted = [...items].sort((a, b) => ratio(b) - ratio(a));
  steps.push({
    phase: "sort",
    displayItems: sorted.map(it => ({ ...it, state: "sorted", ratioVisible: true })),
    sac: [], poidsTotal: 0, valeurTotale: 0,
    currentId: -1,
    description: `Tri par ratio valeur/poids décroissant :\n${sorted.map(it => `${it.emoji} ${it.name} → ${ratio(it)}`).join("\n")}\nOn va maintenant parcourir cette liste et remplir le sac.`,
  });

  // ── Parcours glouton ──
  const sac        = [];
  let poidsTotal   = 0;
  let valeurTotale = 0;

  for (const item of sorted) {
    const fits = poidsTotal + item.poids <= capacite;

    if (fits) {
      steps.push({
        phase: "take",
        displayItems: sorted.map(it => ({
          ...it, ratioVisible: true,
          state: sac.some(s => s.id === it.id) ? "taken"
               : it.id === item.id              ? "taking"
               : "sorted",
        })),
        sac: [...sac],
        poidsTotal, valeurTotale,
        currentId: item.id,
        description: `${item.emoji} ${item.name} : ratio ${ratio(item)}, poids ${item.poids} kg.\nPoids restant : ${capacite - poidsTotal} kg ≥ ${item.poids} kg → on le prend !\nValeur cumulée : ${valeurTotale} + ${item.valeur} = ${valeurTotale + item.valeur}€.`,
      });
      sac.push(item);
      poidsTotal   += item.poids;
      valeurTotale += item.valeur;
    } else {
      steps.push({
        phase: "skip",
        displayItems: sorted.map(it => ({
          ...it, ratioVisible: true,
          state: sac.some(s => s.id === it.id) ? "taken"
               : it.id === item.id              ? "skipped"
               : "sorted",
        })),
        sac: [...sac],
        poidsTotal, valeurTotale,
        currentId: item.id,
        description: `${item.emoji} ${item.name} : ratio ${ratio(item)}, poids ${item.poids} kg.\nPoids restant : ${capacite - poidsTotal} kg < ${item.poids} kg → trop lourd, on passe.`,
      });
    }
  }

  // ── Done ──
  steps.push({
    phase: "done",
    displayItems: sorted.map(it => ({
      ...it, ratioVisible: true,
      state: sac.some(s => s.id === it.id) ? "taken" : "skipped",
    })),
    sac: [...sac],
    poidsTotal, valeurTotale,
    currentId: -1,
    description: `Sac à dos rempli !\n${sac.length} objet${sac.length > 1 ? "s" : ""} : ${sac.map(it => it.emoji + " " + it.name).join(", ")}.\nPoids total : ${poidsTotal} kg / ${capacite} kg  —  Valeur totale : ${valeurTotale}€.`,
  });

  return steps;
}

const CODE_LINES = [
  "def sac_glouton(objets, capacite):",
  "    # Tri par ratio valeur/poids décroissant",
  "    tries = sorted(objets,",
  "                   key=lambda o: o['valeur']/o['poids'],",
  "                   reverse=True)",
  "    sac, poids_total = [], 0",
  "    for objet in tries:",
  "        if poids_total + objet['poids'] <= capacite:",
  "            sac.append(objet)",
  "            poids_total += objet['poids']",
  "    return sac",
];

const PHASE_LINES = {
  init:  [1, 6],
  sort:  [2, 3, 4, 5],
  take:  [7, 8, 9, 10],
  skip:  [7, 8],
  done:  [11],
};

const PHASE_COLORS = {
  init:  "#64748b",
  sort:  "#60a5fa",
  take:  "#22c55e",
  skip:  "#ef4444",
  done:  "#22c55e",
};

const PHASE_LABELS = {
  init:  "Initialisation",
  sort:  "Tri par ratio",
  take:  "Objet pris",
  skip:  "Objet rejeté",
  done:  "Terminé",
};

// ── Carte objet ──────────────────────────────────────────────────────────────
function ItemCard({ item, T }) {
  const styles = {
    default:  { bg: T.cardBg,   border: T.cardBorder, nameColor: T.textPrimary,   opacity: 1   },
    sorted:   { bg: T.cardBg,   border: "#60a5fa",    nameColor: "#93c5fd",        opacity: 1   },
    taking:   { bg: "#052e16",  border: "#22c55e",    nameColor: "#86efac",        opacity: 1   },
    taken:    { bg: "#052e16",  border: "#22c55e44",  nameColor: "#86efac",        opacity: 0.7 },
    skipped:  { bg: T.pageBg,   border: "#ef444433",  nameColor: T.textSecondary,  opacity: 0.45},
  };
  const s = styles[item.state] ?? styles.default;

  return (
    <div style={{
      background: s.bg,
      border: `2px solid ${s.border}`,
      borderRadius: 10, padding: "10px 14px",
      opacity: s.opacity,
      transition: "all 0.25s",
      boxShadow: item.state === "taking" ? "0 0 16px #22c55e44" : "none",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 22 }}>{item.emoji}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: s.nameColor, fontFamily: "monospace" }}>{item.name}</span>
        </div>
        {item.state === "taking" && (
          <span style={{ fontSize: 11, color: "#86efac", fontWeight: 700 }}>✓ PRIS</span>
        )}
        {item.state === "skipped" && (
          <span style={{ fontSize: 11, color: "#fca5a5", fontWeight: 700 }}>✗ REJETÉ</span>
        )}
        {item.state === "taken" && (
          <span style={{ fontSize: 11, color: "#22c55e88" }}>✓</span>
        )}
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
        <div>
          <span style={{ fontSize: 10, color: T.textSecondary }}>Poids </span>
          <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "monospace", color: "#93c5fd" }}>{item.poids} kg</span>
        </div>
        <div>
          <span style={{ fontSize: 10, color: T.textSecondary }}>Valeur </span>
          <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "monospace", color: "#fcd34d" }}>{item.valeur}€</span>
        </div>
        {item.ratioVisible && (
          <div>
            <span style={{ fontSize: 10, color: T.textSecondary }}>Ratio </span>
            <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "monospace", color: "#c4b5fd" }}>{ratio(item)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Visualisation du sac ─────────────────────────────────────────────────────
function BagViz({ sac, poidsTotal, valeurTotale, capacite, T }) {
  const pct = capacite > 0 ? Math.min((poidsTotal / capacite) * 100, 100) : 0;
  const barColor = pct > 90 ? "#ef4444" : pct > 70 ? "#f59e0b" : "#22c55e";

  return (
    <div>
      {/* Barre de capacité */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>
            Poids : {poidsTotal} / {capacite} kg
          </span>
          <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>
            Libre : {capacite - poidsTotal} kg
          </span>
        </div>
        <div style={{ background: T.pageBg, borderRadius: 999, height: 16, border: `1px solid ${T.cardBorder}`, overflow: "hidden" }}>
          <div style={{
            height: "100%",
            width: `${pct}%`,
            background: barColor,
            borderRadius: 999,
            transition: "width 0.4s, background 0.3s",
          }} />
        </div>
        {/* Graduation */}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ fontSize: 9, color: T.textSecondary, fontFamily: "monospace" }}>0</span>
          {[...Array(capacite + 1)].map((_, i) => i > 0 && i < capacite && i % 2 === 0 ? (
            <span key={i} style={{ fontSize: 9, color: T.textSecondary, fontFamily: "monospace" }}>{i}</span>
          ) : null)}
          <span style={{ fontSize: 9, color: T.textSecondary, fontFamily: "monospace" }}>{capacite} kg</span>
        </div>
      </div>

      {/* Valeur totale */}
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>Valeur totale</div>
        <div style={{ fontSize: 32, fontWeight: 700, fontFamily: "monospace", color: "#fcd34d" }}>
          {valeurTotale}€
        </div>
      </div>

      {/* Objets dans le sac */}
      <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>
        Contenu du sac ({sac.length} objet{sac.length > 1 ? "s" : ""})
      </div>
      {sac.length === 0
        ? <div style={{ fontSize: 12, color: T.textSecondary, fontFamily: "monospace" }}>[ vide ]</div>
        : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {sac.map(item => (
              <div key={item.id} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "7px 12px",
                background: "#052e16",
                border: "1px solid #22c55e44",
                borderRadius: 7,
              }}>
                <span style={{ fontSize: 14 }}>{item.emoji}</span>
                <span style={{ fontSize: 12, fontFamily: "monospace", color: "#86efac", flex: 1, marginLeft: 8 }}>{item.name}</span>
                <span style={{ fontSize: 11, fontFamily: "monospace", color: "#93c5fd" }}>{item.poids} kg</span>
                <span style={{ fontSize: 11, fontFamily: "monospace", color: "#fcd34d", marginLeft: 10 }}>{item.valeur}€</span>
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}

// ── Composant principal ──────────────────────────────────────────────────────
export default function SacADos() {
  const { T } = useOutletContext();

  const [steps,   setSteps]   = useState(() => buildSteps(DEFAULT_ITEMS, DEFAULT_CAPACITY));
  const [stepIdx, setStepIdx] = useState(0);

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

  return (
    <div style={{ padding: "24px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Titre */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: T.h1, margin: "0 0 4px", letterSpacing: 1 }}>
            Problème du Sac à Dos
            <span style={{ color: T.accent, marginLeft: 10, fontSize: 18 }}>Algorithme glouton</span>
          </h1>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            Algorithme de Terminale NSI · maximiser la valeur emportée en triant les objets par ratio valeur/poids
          </div>
        </div>

        {/* Complexité */}
        <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Complexité & propriété</div>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {[
              { cas: "Temps",       valeur: "O(n log n)", detail: "Dominé par le tri — le parcours est O(n)", color: "#22c55e" },
              { cas: "Espace",      valeur: "O(n)",       detail: "Stockage de la liste triée", color: "#60a5fa" },
              { cas: "Critère",     valeur: "valeur/poids", detail: "Le ratio décide de la priorité de chaque objet", color: "#fcd34d" },
              { cas: "Optimalité",  valeur: "Fractionnable ✓", detail: "Optimal si on peut couper les objets — sinon non garanti (0/1)", color: "#f59e0b" },
            ].map(({ cas, valeur, detail, color }) => (
              <div key={cas} style={{ flex: "1 1 140px" }}>
                <div style={{ fontSize: 10, color: T.textSecondary, marginBottom: 2 }}>{cas}</div>
                <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "monospace", color }}>{valeur}</div>
                <div style={{ fontSize: 11, color: T.textSecondary, marginTop: 2 }}>{detail}</div>
              </div>
            ))}
          </div>

          {/* Contre-exemple 0/1 */}
          <div style={{ marginTop: 14, padding: "12px 14px", background: "#1c0a00", border: "1px solid #f59e0b44", borderLeft: "3px solid #f59e0b", borderRadius: 7, fontSize: 12, color: T.textBody, lineHeight: 1.7 }}>
            <strong style={{ color: "#fcd34d" }}>Contre-exemple — version 0/1 (pas de découpe) :</strong>{" "}
            avec les objets A(1 kg, 6€), B(3 kg, 10€), C(4 kg, 12€) et une capacité de 5 kg :<br />
            La stratégie gloutonne (ratio : A=6, B=3.3, C=3) prend A puis B →{" "}
            <strong style={{ color: "#fca5a5" }}>16€, 4 kg</strong>.{" "}
            Mais la solution optimale est A + C →{" "}
            <strong style={{ color: "#86efac" }}>18€, 5 kg</strong>.{" "}
            Le glouton n'est optimal pour la version 0/1 que dans des cas particuliers ; le cas général nécessite la <strong style={{ color: "#c4b5fd" }}>programmation dynamique</strong>.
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

          {/* Liste des objets */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 280px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 14, textTransform: "uppercase" }}>
              Objets {current.phase !== "init" ? "(triés par ratio ↓)" : "(ordre initial)"}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {current.displayItems.map(item => (
                <ItemCard key={item.id} item={item} T={T} />
              ))}
            </div>
          </div>

          {/* Panneau central : sac */}
          <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 12, padding: 20, flex: "1 1 240px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, marginBottom: 14, textTransform: "uppercase" }}>
              Sac à dos (capacité {DEFAULT_CAPACITY} kg)
            </div>
            <BagViz
              sac={current.sac}
              poidsTotal={current.poidsTotal}
              valeurTotale={current.valeurTotale}
              capacite={DEFAULT_CAPACITY}
              T={T}
            />
          </div>

          {/* Panneau droit */}
          <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", gap: 14, minWidth: 200 }}>

            {/* Phase */}
            <div style={{ background: T.cardBg, border: `1px solid ${phaseColor}44`, borderLeft: `3px solid ${phaseColor}`, borderRadius: 8, padding: "12px 16px" }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>Phase</div>
              <div style={{ color: phaseColor, fontWeight: 700, fontSize: 15 }}>{PHASE_LABELS[current.phase]}</div>
            </div>

            {/* Explication */}
            <div style={{ background: T.cardBg, border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: "14px 16px", flex: 1 }}>
              <div style={{ fontSize: 10, color: T.textSecondary, letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>Explication</div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: T.textBody, whiteSpace: "pre-line" }}>{current.description}</p>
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
