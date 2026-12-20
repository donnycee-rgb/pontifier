import { useMemo } from "react";
import { TrendingUp } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { PanelCard } from "./PanelCard";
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
    <PanelCard
      tone="dark"
      icon={<TrendingUp className="size-6" strokeWidth={2.4} />}
      title="Contacts this week"
      sub={`Last 7 days - peak ${peak && peak.contacts ? `${peak.label} (${peak.contacts})` : "none yet"}`}
      aside={
        <div className="text-right">
          <div className="text-[22px] font-bold leading-none text-[#111318]">{total}</div>
          <div className="mt-1 text-[11px] font-semibold text-[#2a2d33]">Total</div>
        </div>
      }
      className="pf-contacts-card"
      bodyClassName="px-2 pb-3 pt-4"
    >
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 8, right: 14, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="contactsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6b7079" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#6b7079" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e3e5e9" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#2a2d33", fontSize: 10.5 }} />
          <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: "#2a2d33", fontSize: 10.5 }} />
          <Tooltip content={<ActivityTooltip />} cursor={{ stroke: "#c4c8ce", strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="contacts"
            stroke="#15171b"
            strokeWidth={2}
            fill="url(#contactsFill)"
            dot={{ r: 3.5, fill: "#fff", stroke: "#15171b", strokeWidth: 1.8 }}
            activeDot={{ r: 6, fill: "#15171b", stroke: "#fff", strokeWidth: 2 }}
            animationDuration={1100}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </PanelCard>
  );
}
