import { Users, CircleCheck, Star, Snowflake, CalendarDays } from "lucide-react";
import { KpiCard } from "../../components/ui/KpiCard";
import "./StatsRow.css";

// Real data only. No change arrows: the API does not send week-on-week figures yet.
export function StatsRow({ stats }) {
  const s = stats || {};
  const coldOrLost = (Number(s.cold) || 0) + (Number(s.lost) || 0);

  return (
    <div className="stats-row" role="region" aria-label="Key metrics">
      <KpiCard icon={<Users fill="currentColor" />} label="Total Delegates" value={s.total_delegates} />
      <KpiCard icon={<CircleCheck fill="#1a1c20" color="#ffffff" strokeWidth={2.4} />} label="Confirmed" value={s.confirmed} />
      <KpiCard icon={<Star fill="currentColor" />} label="Soft Yes" value={s.soft_yes} />
      <KpiCard icon={<Snowflake strokeWidth={2.4} />} label="Cold or Lost" value={coldOrLost} />
      <KpiCard icon={<CalendarDays />} label="Contact Rate Today" value={s.contact_rate_today} percent />
    </div>
  );
}
