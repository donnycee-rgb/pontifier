import { Users, CircleCheck, ThumbsUp, UserX, PhoneCall } from "lucide-react";
import { KpiCard } from "../../components/ui/KpiCard";
import "./StatsRow.css";

// Real data only. No delta is passed: the API has no previous-period figures yet, so none are shown.
export function StatsRow({ stats }) {
  const s = stats || {};
  const coldOrLost = (Number(s.cold) || 0) + (Number(s.lost) || 0);

  return (
    <div className="stats-row" role="region" aria-label="Key metrics">
      <KpiCard icon={<Users />} label="Total Delegates" value={s.total_delegates} />
      <KpiCard icon={<CircleCheck />} label="Confirmed" value={s.confirmed} />
      <KpiCard icon={<ThumbsUp />} label="Soft Yes" value={s.soft_yes} />
      <KpiCard icon={<UserX />} label="Cold or Lost" value={coldOrLost} />
      <KpiCard icon={<PhoneCall />} label="Contact Rate Today" value={s.contact_rate_today} percent />
    </div>
  );
}
