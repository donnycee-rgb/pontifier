import { useCountUp } from "../../hooks/useCountUp";
import "./StatCard.css";

// color sets the accent strip at the bottom of the card, e.g. a status colour
export function StatCard({ label, value, sub, mono, color }) {
  const shown = useCountUp(value);
  return (
    <div className="stat-card" style={color ? { "--stat-color": color } : undefined}>
      <div className="stat-card-label">{label}</div>
      <div className={`stat-card-value ${mono ? "mono" : ""}`}>{shown}</div>
      {sub ? <div className="stat-card-sub">{sub}</div> : null}
    </div>
  );
}
