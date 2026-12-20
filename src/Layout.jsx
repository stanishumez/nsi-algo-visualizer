import { useState, useEffect } from "react";
import { Outlet, NavLink, Link, useLocation } from "react-router-dom";
import { ALGORITHMS } from "./algorithms.js";
import { THEMES } from "./themes.js";

const CATEGORY_SHORT = {
  "Parcours de graphes":              "Graphes",
  "Structures de données":            "Structures",
  "Parcours séquentiel d'un tableau": "Tableaux",
  "Traitement de données en tables":  "Tableaux",
  "Tris":                             "Tris",
  "Algorithmes gloutons":             "Gloutons",
  "Intelligence artificielle":        "IA",
  "Arbres, arbres binaires et ABR":   "Arbres",
  "Recherche textuelle":              "Texte",
  "Recherche dans un tableau":        "Recherche",
  "Programmation dynamique":          "Dynamique",
  "Récursivité et diviser pour régner": "Récursivité",
};

// Largeur sous laquelle les menus par catégorie ne tiennent plus sur une ligne
const NAV_BREAKPOINT = 1180;

// Regroupe par libellé de menu : plusieurs catégories peuvent partager un même menu
function groupByCategory(algorithms) {
  const map = new Map();
  for (const algo of algorithms) {
    const menu = CATEGORY_SHORT[algo.category] ?? algo.category;
    if (!map.has(menu)) map.set(menu, []);
    map.get(menu).push(algo);
  }
  return map;
}

const fullCategories = (algos) => [...new Set(algos.map(a => a.category))].join(" · ");

export default function Layout() {
  const [dark, setDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const [openCat,    setOpenCat]    = useState(null);
  const [hoveredId,  setHoveredId]  = useState(null);
  const [isMobile,   setIsMobile]   = useState(() => window.innerWidth < NAV_BREAKPOINT);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [level, setLevel] = useState("Tous");

  const location = useLocation();

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => setDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < NAV_BREAKPOINT);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const T = dark ? THEMES.dark : THEMES.light;
  const categories = groupByCategory(
    level === "Tous" ? ALGORITHMS : ALGORITHMS.filter(algo => algo.level === level)
  );

  const isCatActive = (algos) =>
    algos.some(a => a.available && location.pathname === a.path);

  return (
    <div style={{ minHeight: "100vh", background: T.pageBg, color: T.textPrimary, fontFamily: "'Courier New', monospace" }}>

      {/* Barre de navigation */}
      <nav style={{
        background: T.cardBg,
        borderBottom: `1px solid ${T.cardBorder}`,
        height: 52,
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <div style={{
          maxWidth: 1400, margin: "0 auto",
          padding: "0 clamp(12px, 4%, 48px)",
          height: "100%",
          display: "flex", alignItems: "center", gap: 8,
        }}>

          {/* Logo */}
          <Link to="/" style={{ fontSize: 13, fontWeight: 700, color: T.accent, textDecoration: "none", letterSpacing: 1, flexShrink: 0, marginRight: 16 }}>
            NSI · Algo
          </Link>

          <select
            aria-label="Filtrer les algorithmes par niveau"
            value={level}
            onChange={event => setLevel(event.target.value)}
            style={{ background: T.pageBg, border: `1px solid ${T.cardBorder}`, borderRadius: 6, color: T.textPrimary, padding: "5px 8px", fontFamily: "'Courier New', monospace", fontSize: 11, cursor: "pointer", flexShrink: 0 }}
          >
            <option>Tous</option>
            <option>Première</option>
            <option>Terminale</option>
          </select>

          {isMobile ? (
            /* ── Hamburger ── */
            <button
              onClick={() => setMobileOpen(o => !o)}
              aria-label="Menu"
              style={{
                marginLeft: "auto",
                background: "transparent",
                border: `1px solid ${T.cardBorder}`,
                borderRadius: 6,
                color: T.textPrimary,
                padding: "5px 10px",
                fontSize: 16,
                cursor: "pointer",
                lineHeight: 1,
              }}
            >
              {mobileOpen ? "✕" : "☰"}
            </button>
          ) : (
            /* ── Dropdowns par catégorie ── */
            <div style={{ display: "flex", gap: 2 }}>
              {[...categories.entries()].map(([cat, algos]) => {
                const isActive = isCatActive(algos);
                const isOpen   = openCat === cat;
                return (
                  <div
                    key={cat}
                    style={{ position: "relative" }}
                    onMouseEnter={() => setOpenCat(cat)}
                    onMouseLeave={() => setOpenCat(null)}
                  >
                    {/* Déclencheur */}
                    <button style={{
                      display: "flex", alignItems: "center", gap: 5,
                      padding: "5px 8px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      fontFamily: "'Courier New', monospace",
                      letterSpacing: 0.3,
                      whiteSpace: "nowrap",
                      cursor: "pointer",
                      border: "none",
                      background: isActive ? `${T.accent}1a` : isOpen ? T.progressBg : "transparent",
                      color: isActive ? T.accent : T.textPrimary,
                      transition: "background 0.15s, color 0.15s",
                    }}>
                      {cat}
                      <span style={{
                        fontSize: 9,
                        opacity: 0.7,
                        transform: isOpen ? "rotate(180deg)" : "none",
                        transition: "transform 0.2s",
                        display: "inline-block",
                      }}>▾</span>
                    </button>

                    {/* Panneau déroulant */}
                    {isOpen && (
                      <div style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        zIndex: 200,
                        paddingTop: 6,
                        minWidth: 240,
                      }}>
                        <div style={{
                          background: T.cardBg,
                          border: `1px solid ${T.cardBorder}`,
                          borderRadius: 10,
                          boxShadow: dark
                            ? "0 8px 32px rgba(0,0,0,0.5)"
                            : "0 8px 24px rgba(0,0,0,0.12)",
                          overflow: "hidden",
                        }}>
                          {/* En-tête catégorie */}
                          <div style={{
                            padding: "10px 14px 8px",
                            fontSize: 9,
                            letterSpacing: 3,
                            textTransform: "uppercase",
                            color: T.textSecondary,
                            borderBottom: `1px solid ${T.cardBorder}`,
                          }}>
                            {fullCategories(algos)}
                          </div>

                          {/* Liens */}
                          {algos.map(algo => {
                            const isHov = hoveredId === algo.id;
                            return (
                              <NavLink
                                key={algo.id}
                                to={algo.available ? algo.path : "#"}
                                onClick={e => !algo.available && e.preventDefault()}
                                onMouseEnter={() => setHoveredId(algo.id)}
                                onMouseLeave={() => setHoveredId(null)}
                                style={({ isActive }) => ({
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: 10,
                                  padding: "9px 14px",
                                  textDecoration: "none",
                                  cursor: algo.available ? "pointer" : "default",
                                  opacity: algo.available ? 1 : 0.5,
                                  background: isActive
                                    ? `${T.accent}18`
                                    : isHov && algo.available
                                      ? T.progressBg
                                      : "transparent",
                                  transition: "background 0.15s",
                                })}
                              >
                                <span style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                  <span style={{ fontSize: 13, fontWeight: 700, color: T.textPrimary, fontFamily: "'Courier New', monospace" }}>
                                    {algo.sublabel}
                                  </span>
                                  <span style={{ fontSize: 11, color: T.textSecondary, fontFamily: "sans-serif" }}>
                                    {algo.label}
                                  </span>
                                </span>
                                {!algo.available && (
                                  <span style={{ fontSize: 9, color: T.textSecondary, border: `1px solid ${T.cardBorder}`, borderRadius: 3, padding: "1px 5px", flexShrink: 0 }}>
                                    bientôt
                                  </span>
                                )}
                              </NavLink>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Panneau mobile */}
      {isMobile && mobileOpen && (
        <div style={{
          position: "fixed",
          top: 52, left: 0, right: 0,
          zIndex: 99,
          background: T.cardBg,
          borderBottom: `1px solid ${T.cardBorder}`,
          boxShadow: dark ? "0 8px 32px rgba(0,0,0,0.5)" : "0 8px 24px rgba(0,0,0,0.12)",
          maxHeight: "calc(100vh - 52px)",
          overflowY: "auto",
        }}>
          {[...categories.entries()].map(([cat, algos]) => (
            <div key={cat}>
              {/* En-tête catégorie */}
              <div style={{
                padding: "12px 20px 6px",
                fontSize: 9,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: T.textSecondary,
                borderBottom: `1px solid ${T.cardBorder}`,
              }}>
                {fullCategories(algos)}
              </div>

              {/* Liens */}
              {algos.map(algo => (
                <NavLink
                  key={algo.id}
                  to={algo.available ? algo.path : "#"}
                  onClick={e => {
                    if (!algo.available) e.preventDefault();
                    else setMobileOpen(false);
                  }}
                  style={({ isActive }) => ({
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "11px 20px",
                    textDecoration: "none",
                    cursor: algo.available ? "pointer" : "default",
                    opacity: algo.available ? 1 : 0.5,
                    background: isActive ? `${T.accent}18` : "transparent",
                  })}
                >
                  <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: T.textPrimary, fontFamily: "'Courier New', monospace" }}>
                      {algo.sublabel}
                    </span>
                    <span style={{ fontSize: 12, color: T.textSecondary, fontFamily: "sans-serif" }}>
                      {algo.label}
                    </span>
                  </span>
                  {!algo.available && (
                    <span style={{ fontSize: 9, color: T.textSecondary, border: `1px solid ${T.cardBorder}`, borderRadius: 3, padding: "1px 5px" }}>
                      bientôt
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Contenu de la page */}
      <Outlet context={{ T, dark }} />
    </div>
  );
}
