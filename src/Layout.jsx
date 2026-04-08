import { useState, useEffect } from "react";
import { Outlet, NavLink, Link } from "react-router-dom";
import { ALGORITHMS } from "./algorithms.js";
import { THEMES } from "./themes.js";

export default function Layout() {
  const [dark, setDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => setDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const T = dark ? THEMES.dark : THEMES.light;

  return (
    <div style={{ minHeight: "100vh", background: T.pageBg, color: T.textPrimary, fontFamily: "'Courier New', monospace" }}>

      {/* Barre de navigation */}
      <nav style={{
        background: T.cardBg,
        borderBottom: `1px solid ${T.cardBorder}`,
        height: 52,
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 clamp(12px, 4%, 48px)", height: "100%", display: "flex", alignItems: "center", gap: 32 }}>
        {/* Logo / marque */}
        <Link to="/" style={{ fontSize: 13, fontWeight: 700, color: T.accent, textDecoration: "none", letterSpacing: 1, flexShrink: 0 }}>
          NSI · Algo
        </Link>

        {/* Liens algorithmes */}
        <div style={{ display: "flex", gap: 4, overflowX: "auto" }}>
          {ALGORITHMS.map(algo => (
            <NavLink
              key={algo.id}
              to={algo.available ? algo.path : "#"}
              onClick={e => !algo.available && e.preventDefault()}
              style={({ isActive }) => ({
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 12px",
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none",
                whiteSpace: "nowrap",
                color: !algo.available
                  ? T.textSecondary
                  : isActive ? T.accent : T.textPrimary,
                background: isActive ? `${T.accent}1a` : "transparent",
                cursor: algo.available ? "pointer" : "default",
                opacity: algo.available ? 1 : 0.55,
                transition: "background 0.2s, color 0.2s",
              })}
            >
              <span>{algo.sublabel}</span>
              {!algo.available && (
                <span style={{ fontSize: 9, color: T.textSecondary, border: `1px solid ${T.cardBorder}`, borderRadius: 3, padding: "1px 4px", lineHeight: 1.4 }}>
                  bientôt
                </span>
              )}
            </NavLink>
          ))}
        </div>
        </div>
      </nav>

      {/* Contenu de la page */}
      <Outlet context={{ T, dark }} />
    </div>
  );
}
