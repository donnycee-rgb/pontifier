import { useState } from "react";
import { BarChart3, ChevronDown } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { PanelCard } from "./PanelCard";
import "./Charts.css";

// Same colours as the status donut, so each status looks the same on both charts
const SERIES = [
  { key: "confirmed", label: "Confirmed", color: "#16a34a" },
  { key: "soft_yes", label: "Soft yes", color: "#f59e0b" },
  { key: "cold", label: "Cold", color: "#5b6069" },
  { key: "lost", label: "Lost", color: "#15171b" },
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
  const [filter, setFilter] = useState("all");
  const all = (colleges || []).map((c) => ({
    college: c.code,
    confirmed: c.confirmed,
    soft_yes: c.soft_yes,
    cold: c.cold,
    lost: c.lost,
    total: c.confirmed + c.soft_yes + c.cold + c.lost,
  }));
  const data = filter === "all" ? all : all.filter((d) => d.college === filter);

  const picker = (
    <label className="relative flex items-center">
      <span className="sr-only">Filter by college</span>
      <select
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="h-8 cursor-pointer appearance-none rounded-lg border border-white/15 bg-white/10 py-0 pl-3 pr-8 text-[12px] font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        <option value="all" className="text-[#111318]">All Colleges</option>
        {all.map((d) => (
          <option key={d.college} value={d.college} className="text-[#111318]">{d.college}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-3.5 text-white" aria-hidden="true" />
    </label>
  );

  return (
    <PanelCard
      tone="dark"
      icon={<BarChart3 className="size-6" strokeWidth={2.6} />}
      title="Status by College"
      sub="Delegates per status, one row per college"
      aside={all.length ? picker : null}
      bodyClassName="px-3 pb-3 pt-4"
    >
      {!data.length ? (
        <p className="chart-empty">No college data yet.</p>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={Math.max(170, data.length * 30 + 40)}>
            <BarChart data={data} layout="vertical" barSize={13} margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 4" stroke="#e3e5e9" horizontal={false} />
              <XAxis type="number" allowDecimals={false} domain={[0, 140]} ticks={[0, 35, 70, 105, 140]} tickLine={false} axisLine={false} tick={{ fill: "#2a2d33", fontSize: 10.5 }} />
              <YAxis type="category" dataKey="college" width={76} interval={0} tickLine={false} axisLine={false} tick={{ fill: "#2a2d33", fontSize: 11.5, fontWeight: 500 }} />
              <Tooltip content={<BreakdownTooltip />} cursor={{ fill: "rgba(17,19,24,0.035)" }} />
              {SERIES.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stackId="a"
                  fill={s.color}
                  radius={i === SERIES.length - 1 ? [0, 3, 3, 0] : i === 0 ? [3, 0, 0, 3] : [0, 0, 0, 0]}
                  isAnimationActive={false}
                >
                  {i === SERIES.length - 1 ? <LabelList dataKey="total" position="right" fill="#2a2d33" fontSize={12.5} /> : null}
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-[10.5px] text-[#2a2d33]">
            {SERIES.map((s) => (
              <span key={s.key} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                {s.label}
              </span>
            ))}
          </div>
        </>
      )}
    </PanelCard>
  );
}
