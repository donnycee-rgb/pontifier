import { useState } from "react";
import { PieChart as PieIcon } from "lucide-react";
import { PieChart, Pie, Cell, Sector, Tooltip, ResponsiveContainer } from "recharts";
import { useCountUp } from "../../hooks/useCountUp";
import { PanelCard } from "./PanelCard";
import "./Charts.css";

const SLICES = [
  { key: "confirmed", label: "Confirmed", color: "#16a34a" },
  { key: "soft_yes", label: "Soft yes", color: "#f59e0b" },
  { key: "cold", label: "Cold", color: "#5b6069" },
  { key: "lost", label: "Lost", color: "#15171b" },
];

function ActiveSlice({ cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill }) {
  return <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius + 5} startAngle={startAngle} endAngle={endAngle} fill={fill} />;
}

export function StatusDonut({ stats }) {
  const [active, setActive] = useState(null);
  const total = (stats?.confirmed ?? 0) + (stats?.soft_yes ?? 0) + (stats?.cold ?? 0) + (stats?.lost ?? 0);
  const shownTotal = useCountUp(total);

  if (!stats) return null;

  const data = SLICES.map((s) => ({ name: s.label, key: s.key, value: stats[s.key] ?? 0, color: s.color })).filter((d) => d.value > 0);
  const pct = (v) => (total > 0 ? Math.round((v / total) * 100) : 0);
  const focus = active !== null ? SLICES[active] : null;
  const focusValue = focus ? stats[focus.key] ?? 0 : null;

  return (
    <PanelCard icon={<PieIcon className="size-5" fill="currentColor" strokeWidth={2} />} title="Overall Status" sub="Share of all delegates" className="pf-donut-card" bodyClassName="flex items-center gap-6 px-6 pb-4 pt-1">
      <div className="relative size-[132px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={44}
              outerRadius={60}
              startAngle={90}
              endAngle={-270}
              paddingAngle={0}
              dataKey="value"
              stroke="#ffffff"
              strokeWidth={1}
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
        <div className="pointer-events-none absolute inset-[22px] flex flex-col items-center justify-center rounded-full bg-white shadow-[0_4px_12px_rgba(17,24,39,0.12)]">
          <span className="text-[24px] font-bold leading-none text-[#111318]">{focus ? focusValue : shownTotal}</span>
          <span className="mt-1 text-[8.5px] font-semibold uppercase tracking-wider text-[#2a2d33]">{focus ? `${focus.label} ${pct(focusValue)}%` : "Delegates"}</span>
        </div>
      </div>

      <ul className="m-0 flex flex-1 list-none flex-col gap-3.5 p-0">
        {SLICES.map((s, i) => {
          const v = stats[s.key] ?? 0;
          return (
            <li
              key={s.key}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              className="grid grid-cols-[1fr_auto_44px] items-center gap-4 text-[12.5px] text-[#1f2228]"
            >
              <span className="flex items-center gap-3">
                <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                {s.label}
              </span>
              <strong className="text-right font-bold text-[#111318]">{v}</strong>
              <span className="text-right">{pct(v)}%</span>
            </li>
          );
        })}
      </ul>
    </PanelCard>
  );
}
