import { Link, useOutletContext } from "react-router-dom";
import { ALGORITHMS } from "../algorithms.js";

// Regroupe les algorithmes par catégorie en conservant l'ordre d'apparition
function groupByCategory(algorithms) {
  const order = [];
  const groups = {};
  for (const algo of algorithms) {
    if (!groups[algo.category]) {
      groups[algo.category] = [];
      order.push(algo.category);
    }
    groups[algo.category].push(algo);
  }
  return order.map(cat => ({ category: cat, items: groups[cat] }));
}

export default function Home() {
  const { T } = useOutletContext();
  const levels = ["Première", "Terminale"];

  return (
    <div style={{ padding: "48px clamp(12px, 4%, 48px)" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        <div style={{ marginBottom: 48, textAlign: "center" }}>
          <div style={{ fontSize: 11, letterSpacing: 4, color: T.textSecondary, marginBottom: 8, textTransform: "uppercase" }}>
            Première & Terminale NSI — Algorithmique
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 700, color: T.h1, margin: "0 0 10px" }}>
            Visualiseur d'algorithmes
          </h1>
          <p style={{ color: T.textBody, margin: 0, fontSize: 14 }}>
            Choisissez un algorithme pour en visualiser l'exécution pas à pas.
          </p>
        </div>

        {levels.map(level => {
          const groups = groupByCategory(ALGORITHMS.filter(algo => algo.level === level));
          return <section key={level} style={{ marginBottom: 56 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: T.h1, margin: "0 0 24px" }}>Programme de {level} NSI</h2>
            {groups.map(({ category, items }) => (
              <div key={category} style={{ marginBottom: 36 }}>
                {/* En-tête de catégorie */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 700, color: T.textSecondary, margin: 0, textTransform: "uppercase", letterSpacing: 3 }}>
                    {category}
                  </h3>
                  <div style={{ flex: 1, height: 1, background: T.cardBorder }} />
                </div>

                {/* Cartes */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
                  {items.map(algo => (
                    <div key={algo.id} style={{
                      background: T.cardBg,
                      border: `1px solid ${T.cardBorder}`,
                      borderRadius: 12,
                      padding: 24,
                      display: "flex",
                      flexDirection: "column",
                      opacity: algo.available ? 1 : 0.65,
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: T.accent, letterSpacing: 2, textTransform: "uppercase" }}>
                          {algo.sublabel}
                        </span>
                        {!algo.available && (
                          <span style={{ fontSize: 10, color: T.textSecondary, border: `1px solid ${T.cardBorder}`, borderRadius: 4, padding: "2px 7px" }}>
                            À venir
                          </span>
                        )}
                      </div>
                      <h4 style={{ fontSize: 17, fontWeight: 700, color: T.h1, margin: "0 0 8px" }}>{algo.label}</h4>
                      <p style={{ fontSize: 13, color: T.textBody, margin: "0 0 20px", lineHeight: 1.6, flex: 1 }}>{algo.description}</p>
                      {algo.available ? (
                        <Link to={algo.path} style={{
                          display: "inline-block",
                          background: "linear-gradient(135deg, #2563eb, #7c3aed)",
                          color: "#fff",
                          borderRadius: 7,
                          padding: "9px 18px",
                          fontSize: 13,
                          fontWeight: 600,
                          textDecoration: "none",
                          alignSelf: "flex-start",
                        }}>
                          Visualiser →
                        </Link>
                      ) : (
                        <span style={{ fontSize: 13, color: T.textSecondary }}>Bientôt disponible</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>;
        })}

      </div>
    </div>
  );
}
