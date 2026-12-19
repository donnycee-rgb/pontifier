import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { STATUS_COLORS } from "../../utils/palette";
import "./Charts.css";

const SERIES = [
  { key: "confirmed", label: "Confirmed", color: STATUS_COLORS.confirmed },
  { key: "soft_yes", label: "Soft yes", color: STATUS_COLORS.soft_yes },
  { key: "cold", label: "Cold", color: STATUS_COLORS.cold },
  { key: "lost", label: "Lost", color: STATUS_COLORS.lost },
];

function BreakdownTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + (p.value || 0), 0);
  return (
    <div className="chart-tip">
      <div className="chart-tip-label">{label} · {total} delegates</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="chart-tip-row">
          <span className="chart-legend-dot" style={{ background: p.color }} />
          <span>{p.name}</span>
          <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
}

export function CollegeChart({ colleges }) {
  const data = (colleges || []).map((c) => ({
    college: c.code,
    confirmed: c.confirmed,
    soft_yes: c.soft_yes,
    cold: c.cold,
    lost: c.lost,
    total: c.confirmed + c.soft_yes + c.cold + c.lost,
  }));

  if (!data.length) {
    return (
      <div className="chart-card card">
        <h3 className="chart-card-title">Status by college</h3>
        <p className="chart-empty">No college data yet.</p>
      </div>
    );
  }

  const height = Math.max(240, data.length * 46 + 40);
  // Wide enough for the longest college code (e.g. COANRE) so no label is cut off
  const axisWidth = Math.max(72, Math.max(...data.map((d) => d.college.length)) * 9 + 14);

  return (
    <div className="chart-card card">
      <div className="chart-card-head">
        <div>
          <h3 className="chart-card-title">Status by college</h3>
          <div className="chart-card-sub">Delegates per status, one row per college</div>
        </div>
      </div>
      <div className="chart-card-body">
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={data} layout="vertical" barSize={18} margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 4" stroke="#eceef2" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#8a919e", fontSize: 12 }} />
            <YAxis type="category" dataKey="college" width={axisWidth} interval={0} tickLine={false} axisLine={false} tick={{ fill: "#374151", fontSize: 12, fontWeight: 600 }} />
            <Tooltip content={<BreakdownTooltip />} cursor={{ fill: "rgba(17,19,24,0.035)" }} />
            {SERIES.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="a"
                fill={s.color}
                radius={i === SERIES.length - 1 ? [0, 6, 6, 0] : [0, 0, 0, 0]}
                animationDuration={900}
                animationBegin={i * 120}
              >
                {i === SERIES.length - 1 ? <LabelList dataKey="total" position="right" /> : null}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-legend">
        {SERIES.map((s) => (
          <span key={s.key} className="chart-legend-item">
            <span className="chart-legend-dot" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
