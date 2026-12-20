import { useId } from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import "./KpiCard.css";

const DELTA_ICONS = { up: ArrowUp, down: ArrowDown, neutral: Minus };
const DELTA_LABELS = { up: "Increased by", down: "Decreased by", neutral: "Unchanged" };

// null, undefined, blank or non-numeric values show as 0 (or 0.0% when percent is set), never "undefined"
function displayValue(value, percent) {
  if (typeof value === "string" && value.trim() !== "") return value;
  const n = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(n)) {
    return percent ? "0.0%" : "0";
  }
  return percent ? `${n.toFixed(1)}%` : String(n);
}

// Exact v0 design. Only the data wiring and the fallbacks are ours.
export function KpiCard({ icon, label, value, delta, deltaType = "up", percent = false }) {
  const DeltaIcon = DELTA_ICONS[deltaType] || ArrowUp;

  return (
    <article className="kpi-card">
      <div className="kpi-card-content">
        <div className="kpi-disc" aria-hidden="true">
          {icon}
        </div>

        <div className="kpi-text">
          <h3 className="kpi-label">{label}</h3>
          <div className="kpi-row">
            <p className="kpi-value">{displayValue(value, percent)}</p>
            {delta ? (
              <p className={`kpi-delta kpi-delta--${deltaType}`}>
                <DeltaIcon className="kpi-delta-icon" strokeWidth={2.5} aria-hidden="true" />
                <span className="kpi-sr-only">{DELTA_LABELS[deltaType]}</span>
                {delta}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <WaveRibbon />
    </article>
  );
}

function WaveRibbon() {
  // useId can contain colons, which break url(#…) references in some browsers
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const frontId = `${id}-front`;
  const crestId = `${id}-crest`;

  return (
    <svg
      aria-hidden="true"
      className="kpi-wave"
      viewBox="0 0 280 22"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={frontId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="35%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={crestId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0F172A" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#475569" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#475569" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path
        d="M0 22 L0 12 C30 6 62 15 110 11 C160 7 200 3 240 9 C258 12 270 10 280 6 L280 22 Z"
        fill="#E2E8F0"
        fillOpacity="0.85"
      />
      <path
        d="M0 22 L0 19 C22 17 40 9 68 8 C96 7 112 15 150 16 C190 17 220 10 252 12 C266 13 274 15 280 14 L280 22 Z"
        fill={`url(#${frontId})`}
      />
      <path
        d="M0 19 C22 17 40 9 68 8 C96 7 112 15 150 16"
        fill="none"
        stroke={`url(#${crestId})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M70 8.6 C98 7.8 114 15.6 150 16.6"
        fill="none"
        stroke="#F8FAFC"
        strokeOpacity="0.6"
        strokeWidth="0.75"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
