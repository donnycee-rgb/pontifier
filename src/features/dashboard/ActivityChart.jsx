import { useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import "./Charts.css";

function shortDate(ymd) {
  if (!ymd) return "";
  const [y, m, d] = String(ymd).split("-");
  if (!d) return ymd;
  return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString("en-KE", { weekday: "short" });
}

function ActivityTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <div className="chart-tip-label">{label}</div>
      <div className="chart-tip-value">{payload[0].value} contacts</div>
    </div>
  );
}

export function ActivityChart({ days }) {
  const data = useMemo(
    () => (days || []).map((d) => ({ label: shortDate(d.date), date: d.date, contacts: Number(d.total_contacts) || 0 })),
    [days]
  );
  const total = data.reduce((s, d) => s + d.contacts, 0);
  const peak = data.reduce((best, d) => (d.contacts > (best?.contacts ?? -1) ? d : best), null);

  return (
    <div className="chart-card card">
      <div className="chart-card-head">
        <div>
          <h3 className="chart-card-title">Contacts this week</h3>
          <div className="chart-card-sub">Last 7 days · peak {peak && peak.contacts ? `${peak.label} (${peak.contacts})` : "none yet"}</div>
        </div>
        <div>
          <div className="chart-kpi">{total}</div>
          <div className="chart-kpi-label">total</div>
        </div>
      </div>
      <div className="chart-card-body" style={{ minHeight: 230 }}>
        <ResponsiveContainer width="100%" height={230}>
          <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="contactsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#111318" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#111318" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 4" stroke="#eceef2" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#8a919e", fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: "#8a919e", fontSize: 12 }} />
            <Tooltip content={<ActivityTooltip />} cursor={{ stroke: "#d3d7de", strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="contacts"
              stroke="#111318"
              strokeWidth={2.2}
              fill="url(#contactsFill)"
              dot={{ r: 3.5, fill: "#fff", stroke: "#111318", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: "#111318", stroke: "#fff", strokeWidth: 2 }}
              animationDuration={1100}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
