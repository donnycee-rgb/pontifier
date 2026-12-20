import { useCountUp } from "../../hooks/useCountUp";
import "./StatCard.css";

// color sets the accent strip at the bottom of the card, e.g. a status colour.
// icon (a lucide component) switches on the premium card: icon circle, big value, wave along the bottom.
export function StatCard({ label, value, sub, mono, color, icon: Icon, wide = false }) {
  const shown = useCountUp(value);

  if (Icon) {
    return (
      <div className={`stat-card stat-card--premium${wide ? " stat-card--wide" : ""}`}>
        <div className="stat-card-icon" aria-hidden="true">
          <Icon size={18} strokeWidth={1.9} />
        </div>
        <div className="stat-card-main">
          <div className="stat-card-label">{label}</div>
          <div className="stat-card-value">{shown}</div>
          {sub ? <div className="stat-card-sub">{sub}</div> : null}
        </div>
        {/* A thin, low-contrast ribbon along the bottom edge, layered in two tones */}
        <svg className="stat-card-wave" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 13 C 26 8, 54 17, 86 12 S 140 7, 170 11 S 192 14, 200 10 L 200 20 L 0 20 Z" fill="rgba(17, 24, 39, 0.035)" />
          <path d="M0 9 C 26 4, 52 13, 84 8 S 138 3, 168 7 S 192 10, 200 6 L 200 20 L 0 20 Z" fill="rgba(17, 24, 39, 0.05)" />
          <path d="M0 9 C 26 4, 52 13, 84 8 S 138 3, 168 7 S 192 10, 200 6" fill="none" stroke="rgba(17, 24, 39, 0.22)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    );
  }

  return (
    <div className="stat-card" style={color ? { "--stat-color": color } : undefined}>
      <div className="stat-card-label">{label}</div>
      <div className={`stat-card-value ${mono ? "mono" : ""}`}>{shown}</div>
      {sub ? <div className="stat-card-sub">{sub}</div> : null}
    </div>
  );
}
