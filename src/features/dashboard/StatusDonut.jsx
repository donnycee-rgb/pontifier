import { useState } from "react";
import { PieChart, Pie, Cell, Sector, Tooltip, ResponsiveContainer } from "recharts";
import { useCountUp } from "../../hooks/useCountUp";
import { STATUS_COLORS } from "../../utils/palette";
import "./Charts.css";

const SLICES = [
  { key: "confirmed", label: "Confirmed", color: STATUS_COLORS.confirmed },
  { key: "soft_yes", label: "Soft yes", color: STATUS_COLORS.soft_yes },
  { key: "cold", label: "Cold", color: STATUS_COLORS.cold },
  { key: "lost", label: "Lost", color: STATUS_COLORS.lost },
];

// Slightly larger slice on hover, so the highlighted status is easy to see
function ActiveSlice(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={innerRadius}
      outerRadius={outerRadius + 7}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={fill}
    />
  );
}

export function StatusDonut({ stats }) {
  const [active, setActive] = useState(null);
  const total = (stats?.confirmed ?? 0) + (stats?.soft_yes ?? 0) + (stats?.cold ?? 0) + (stats?.lost ?? 0);
  const shownTotal = useCountUp(total);

  if (!stats) return null;

  const data = SLICES.map((s) => ({ name: s.label, key: s.key, value: stats[s.key] ?? 0, color: s.color })).filter(
    (d) => d.value > 0
  );
  const pct = (v) => (total > 0 ? Math.round((v / total) * 100) : 0);
  const focus = active !== null ? SLICES[active] : null;
  const focusValue = focus ? stats[focus.key] ?? 0 : null;

  return (
    <div className="chart-card card">
      <div className="chart-card-head">
        <div>
          <h3 className="chart-card-title">Overall status</h3>
          <div className="chart-card-sub">Share of all delegates</div>
        </div>
      </div>
      <div className="chart-donut-wrap">
        <div className="chart-donut-chart">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={86}
                paddingAngle={data.length > 1 ? 3 : 0}
                dataKey="value"
                stroke="none"
                activeIndex={active !== null ? data.findIndex((d) => d.key === SLICES[active].key) : undefined}
                activeShape={ActiveSlice}
                onMouseEnter={(_, i) => setActive(SLICES.findIndex((s) => s.key === data[i].key))}
                onMouseLeave={() => setActive(null)}
                animationDuration={1000}
              >
                {data.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={() => null} />
            </PieChart>
          </ResponsiveContainer>
          <div className="chart-donut-center">
            <span className="chart-donut-total">{focus ? focusValue : shownTotal}</span>
            <span className="chart-donut-label">{focus ? `${focus.label} · ${pct(focusValue)}%` : "delegates"}</span>
          </div>
        </div>
        <div className="chart-donut-legend">
          {SLICES.map((s, i) => {
            const v = stats[s.key] ?? 0;
            return (
              <div
                key={s.key}
                className={`chart-donut-legend-item ${active === i ? "chart-donut-legend-item--active" : ""}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
              >
                <span className="chart-donut-legend-dot" style={{ background: s.color }} />
                <span className="chart-donut-legend-name">{s.label}</span>
                <span className="chart-donut-legend-val">{v}</span>
                <span className="chart-donut-legend-pct">{pct(v)}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
