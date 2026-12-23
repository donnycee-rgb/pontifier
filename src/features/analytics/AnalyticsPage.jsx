import { useCallback, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, CalendarDays, CircleCheck, GraduationCap, PhoneCall, RefreshCw, Trophy, Users } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../../services/api.js";
import { useRealtime } from "../../hooks/useRealtime";
import { useDebouncedCallback } from "../../hooks/useDebouncedCallback";
import { Modal } from "../../components/ui/Modal";
import { PanelCard } from "../dashboard/PanelCard";
import "./AnalyticsPage.css";
import { LogoLoader } from "../../components/ui/LogoLoader";

function unwrap(res) {
  const b = res.data;
  if (!b?.success) throw new Error(b?.message || "Request failed");
  return b.data;
}

async function fetchBestDays() {
  const res = await api.get("/dashboard/best-days");
  return unwrap(res);
}
async function fetchCollegeResponsiveness() {
  const res = await api.get("/dashboard/college-responsiveness");
  return unwrap(res);
}
async function fetchTeamPerformance() {
  const res = await api.get("/dashboard/team-performance");
  return unwrap(res);
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// null, undefined and non-numeric values count as 0
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

// Sorting for the analytics tables. Clicking a header sorts by it; clicking again flips the direction.
function useSort(rows, defaultKey, defaultDir = "desc") {
  const [sortKey, setSortKey] = useState(defaultKey);
  const [sortDir, setSortDir] = useState(defaultDir);
  const sorted = useMemo(() => {
    const list = [...rows];
    list.sort((a, b) => {
      const av = a.sort?.[sortKey] ?? 0;
      const bv = b.sort?.[sortKey] ?? 0;
      if (av === bv) return String(a.label).localeCompare(String(b.label));
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return list;
  }, [rows, sortKey, sortDir]);

  function toggle(key) {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  }
  function setKey(key) {
    setSortKey(key);
    setSortDir("desc");
  }
  function flip() {
    setSortDir((d) => (d === "asc" ? "desc" : "asc"));
  }
  return { sorted, sortKey, sortDir, toggle, setKey, flip };
}

const TH = "sticky top-0 z-[2] whitespace-nowrap border-b border-[#e6e4df] bg-[#F6F5F2] px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5b6069]";
const TD = "border-b border-[#eeece8] px-3 py-2.5 align-middle";
const TD_NUM = `${TD} text-right tabular-nums`;

function SortHeader({ label, k, sort, align = "right" }) {
  const active = sort.sortKey === k;
  return (
    <th
      className={`${TH} ${align === "right" ? "text-right" : "text-left"}`}
      aria-sort={active ? (sort.sortDir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => sort.toggle(k)}
        className={`inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-[inherit] uppercase tracking-[inherit] transition-colors hover:text-[#111318] ${
          align === "right" ? "flex-row-reverse" : ""
        } ${active ? "text-[#111318]" : "text-inherit"}`}
      >
        {label}
        <span aria-hidden="true" className="w-[0.8em] text-[8px]">
          {active ? (sort.sortDir === "asc" ? "\u25B2" : "\u25BC") : ""}
        </span>
      </button>
    </th>
  );
}

// Phones: a sort dropdown replaces the clickable table headings
function MobileSort({ sort, options }) {
  return (
    <div className="flex items-center gap-1.5">
      <select
        aria-label="Sort by"
        value={sort.sortKey}
        onChange={(e) => sort.setKey(e.target.value)}
        className="min-w-0 flex-1 rounded-xl border border-[#dcdad5] bg-white px-3 py-2 text-[13px] text-[#111318] focus:border-[#2a2d33] focus:outline-none"
      >
        {options.map(([key, label]) => (
          <option key={key} value={key}>Sort: {label}</option>
        ))}
      </select>
      <button
        type="button"
        aria-label={sort.sortDir === "asc" ? "Ascending, tap for descending" : "Descending, tap for ascending"}
        onClick={sort.flip}
        className="grid size-9 cursor-pointer place-items-center rounded-xl border-0 bg-[#15171b] text-[10px] text-white"
      >
        {sort.sortDir === "asc" ? "\u25B2" : "\u25BC"}
      </button>
    </div>
  );
}

// The full set of figures shown in the sheet when a card is tapped
function DetailList({ rows }) {
  return (
    <dl className="m-0 flex flex-col">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-4 border-b border-[#eeece8] py-2.5 last:border-b-0">
          <dt className="text-[13px] text-[#5b6069]">{label}</dt>
          <dd className="m-0 text-[14px] font-semibold tabular-nums text-[#111318]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Meter({ value, color = "#2a2d33" }) {
  const width = Math.min(Math.max(num(value), 0), 100);
  return (
    <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-[#e9e7e2]">
      <span className="analytics-meter-fill block h-full rounded-full" style={{ width: `${width}%`, background: color }} />
    </span>
  );
}

function BestDaysSection({ days }) {
  if (!days?.length) return null;
  const max = Math.max(...days.map((d) => num(d.total_contacts)), 1);
  const todayIdx = new Date().getDay();
  const best = days.reduce((a, b) => (num(b.total_contacts) > num(a?.total_contacts) ? b : a), null);

  return (
    <PanelCard
      tone="dark"
      icon={<CalendarDays className="size-[18px]" />}
      title="Best contact days"
      sub="Contacts logged per day of the week, all time"
      aside={
        best && num(best.total_contacts) > 0 ? (
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold text-white ring-1 ring-white/15">
            Best: {DAY_NAMES[num(best.day_num)] || "\u2014"}
          </span>
        ) : null
      }
      bodyClassName="px-4 pb-4 pt-4 md:px-5"
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5b6069]">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#2a2d33]" aria-hidden="true" />Contacts</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#0F9D58]" aria-hidden="true" />Confirmed</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#1D4ED8]" aria-hidden="true" />Today</span>
      </div>
      <div className="grid grid-cols-7 gap-1.5 md:gap-3">
        {DAY_NAMES.map((name, i) => {
          const d = days.find((x) => num(x.day_num) === i);
          const total = d ? num(d.total_contacts) : 0;
          const confirmed = d ? num(d.confirmed_count) : 0;
          const height = total > 0 ? Math.max((total / max) * 100, 4) : 0;
          const confirmedShare = total > 0 ? Math.min((confirmed / total) * 100, 100) : 0;
          const isToday = i === todayIdx;
          return (
            <div key={name} className="flex min-w-0 flex-col items-center gap-1.5" title={`${total} contacts, ${confirmed} confirmed`}>
              <span className="text-[12px] font-bold tabular-nums text-[#111318]">{total}</span>
              <div className="flex h-36 w-full items-end justify-center border-b border-[#dcdad5] md:h-44">
                <div
                  className="analytics-day-bar relative flex w-[min(40px,70%)] flex-col justify-end overflow-hidden rounded-t-md"
                  style={{ height: `${height}%`, background: isToday ? "#1D4ED8" : "linear-gradient(180deg,#3a3d44 0%,#1b1d22 100%)" }}
                >
                  <span className="block w-full bg-[#0F9D58]" style={{ height: `${confirmedShare}%` }} />
                </div>
              </div>
              <span className={`text-[11.5px] font-semibold ${isToday ? "text-[#1D4ED8]" : "text-[#5b6069]"}`}>{name}</span>
              <span className="text-[10.5px] font-medium tabular-nums text-[#0F9D58]">{confirmed}</span>
            </div>
          );
        })}
      </div>
    </PanelCard>
  );
}

function MobileCard({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-[#e6e4df] bg-white px-3.5 py-3 text-left text-inherit shadow-[0_1px_2px_rgba(17,24,39,0.04)] active:bg-[#F6F5F2]"
    >
      {children}
    </button>
  );
}

function CodeChip({ children }) {
  return (
    <span className="mr-2 inline-block rounded-md bg-[#15171b] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white">
      {children}
    </span>
  );
}

function CollegeResponsivenessSection({ colleges }) {
  const rows = useMemo(
    () =>
      (colleges || []).map((c) => {
        const total = num(c.total_delegates);
        const ever = num(c.ever_contacted);
        const week = num(c.contacted_this_week);
        const confirmed = num(c.confirmed);
        return {
          label: c.code,
          name: c.name,
          total,
          ever,
          reached: pct(ever, total),
          week,
          confirmed,
          sort: { total, ever, reached: pct(ever, total), week, confirmed },
        };
      }),
    [colleges]
  );
  const sort = useSort(rows, "reached");
  const [openLabel, setOpenLabel] = useState(null);
  const openRow = sort.sorted.find((r) => r.label === openLabel) || null;

  if (!colleges?.length) return null;
  return (
    <PanelCard
      tone="dark"
      icon={<GraduationCap className="size-[18px]" />}
      title="College responsiveness"
      sub="Share of each college's delegates reached at least once. Click a heading to sort."
      bodyClassName="p-0"
    >
      <div className="hidden max-h-[420px] overflow-auto md:block">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[13px] text-[#2a2d33]">
          <thead>
            <tr>
              <th className={`${TH} text-left`}>College</th>
              <SortHeader label="Delegates" k="total" sort={sort} />
              <SortHeader label="Ever reached" k="ever" sort={sort} />
              <SortHeader label="Reached %" k="reached" sort={sort} />
              <SortHeader label="This week" k="week" sort={sort} />
              <SortHeader label="Confirmed" k="confirmed" sort={sort} />
            </tr>
          </thead>
          <tbody>
            {sort.sorted.map((r) => (
              <tr key={r.label} className="transition-colors hover:bg-[#F6F5F2]">
                <td className={TD}>
                  <CodeChip>{r.label}</CodeChip>
                  <span className="text-[#111318]">{r.name}</span>
                </td>
                <td className={TD_NUM}>{r.total}</td>
                <td className={TD_NUM}>{r.ever}</td>
                <td className={TD_NUM}>
                  <div className="flex items-center justify-end gap-2.5">
                    <Meter value={r.reached} />
                    <span className="w-10 font-semibold text-[#111318]">{r.reached}%</span>
                  </div>
                </td>
                <td className={`${TD_NUM} text-[#1D4ED8]`}>{r.week}</td>
                <td className={`${TD_NUM} font-semibold text-[#0F9D58]`}>{r.confirmed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 p-3 md:hidden">
        <MobileSort
          sort={sort}
          options={[["reached", "Reached %"], ["total", "Delegates"], ["ever", "Ever reached"], ["week", "This week"], ["confirmed", "Confirmed"]]}
        />
        {sort.sorted.map((r) => (
          <MobileCard key={r.label} onClick={() => setOpenLabel(r.label)}>
            <span className="flex items-center justify-between gap-2">
              <CodeChip>{r.label}</CodeChip>
              <span className="text-[17px] font-bold tabular-nums text-[#111318]">{r.reached}%</span>
            </span>
            <span className="text-[13px] text-[#111318]">{r.name}</span>
            <span className="block h-1.5 w-full overflow-hidden rounded-full bg-[#e9e7e2]">
              <span className="block h-full rounded-full bg-[#2a2d33]" style={{ width: `${r.reached}%` }} />
            </span>
            <span className="text-[11px] tabular-nums text-[#5b6069]">{r.ever} of {r.total} delegates reached {"\u00B7"} tap for more</span>
          </MobileCard>
        ))}
      </div>

      <Modal open={Boolean(openRow)} onClose={() => setOpenLabel(null)} title={openRow ? `${openRow.label} \u00B7 ${openRow.name}` : ""}>
        {openRow ? (
          <DetailList
            rows={[
              ["Delegates", openRow.total],
              ["Ever reached", openRow.ever],
              ["Reached %", `${openRow.reached}%`],
              ["Contacted this week", openRow.week],
              ["Confirmed", openRow.confirmed],
            ]}
          />
        ) : null}
      </Modal>
    </PanelCard>
  );
}

function Rank({ n }) {
  return (
    <span
      className={`mr-2.5 inline-grid size-6 place-items-center rounded-full text-[10.5px] font-bold tabular-nums ${
        n === 1 ? "bg-[#15171b] text-white" : "bg-[#eceae5] text-[#2a2d33]"
      }`}
    >
      {n}
    </span>
  );
}

function TeamPerformanceSection({ members }) {
  const rows = useMemo(
    () =>
      (members || []).map((m) => {
        const total = num(m.total_contacts);
        const confirmed = num(m.confirmed_count);
        const assigned = num(m.assigned_delegates);
        const today = num(m.contacts_today);
        const week = num(m.contacts_this_week);
        return {
          label: m.name,
          id: m.id,
          role: String(m.role ?? "").replace("_", " "),
          assigned,
          today,
          week,
          total,
          confirmed,
          conversion: pct(confirmed, total),
          sort: { assigned, today, week, total, confirmed, conversion: pct(confirmed, total) },
        };
      }),
    [members]
  );
  const sort = useSort(rows, "total");
  const [openId, setOpenId] = useState(null);
  const openRow = sort.sorted.find((r) => r.id === openId) || null;

  if (!members?.length) return null;
  return (
    <PanelCard
      tone="dark"
      icon={<Users className="size-[18px]" />}
      title="Team performance"
      sub={"All active users. Conversion is confirmed \u00F7 total contacts logged by that person."}
      bodyClassName="p-0"
    >
      <div className="hidden max-h-[560px] overflow-auto md:block">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[13px] text-[#2a2d33]">
          <thead>
            <tr>
              <th className={`${TH} text-left`}>Name</th>
              <th className={`${TH} text-left`}>Role</th>
              <SortHeader label="Assigned" k="assigned" sort={sort} />
              <SortHeader label="Today" k="today" sort={sort} />
              <SortHeader label="This week" k="week" sort={sort} />
              <SortHeader label="Contacts" k="total" sort={sort} />
              <SortHeader label="Confirmed" k="confirmed" sort={sort} />
              <SortHeader label="Conversion" k="conversion" sort={sort} />
            </tr>
          </thead>
          <tbody>
            {sort.sorted.map((r, i) => (
              <tr key={r.id} className="transition-colors hover:bg-[#F6F5F2]">
                <td className={TD}>
                  <span className="flex items-center">
                    <Rank n={i + 1} />
                    <span className="font-semibold text-[#111318]">{r.label}</span>
                  </span>
                </td>
                <td className={`${TD} capitalize text-[#5b6069]`}>{r.role}</td>
                <td className={TD_NUM}>{r.assigned}</td>
                <td className={TD_NUM}>
                  {r.today > 0 ? (
                    <span className="inline-flex min-w-7 justify-center rounded-full bg-[#1D4ED8]/10 px-2 py-0.5 font-semibold text-[#1D4ED8]">{r.today}</span>
                  ) : (
                    <span className="text-[#64748B]">0</span>
                  )}
                </td>
                <td className={TD_NUM}>{r.week}</td>
                <td className={`${TD_NUM} font-bold text-[#111318]`}>{r.total}</td>
                <td className={`${TD_NUM} font-semibold text-[#0F9D58]`}>{r.confirmed}</td>
                <td className={TD_NUM}>
                  <div className="flex items-center justify-end gap-2.5">
                    <Meter value={r.conversion} color="#0F9D58" />
                    <span className="w-10 font-semibold text-[#111318]">{r.total > 0 ? `${r.conversion}%` : "0.0%"}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 p-3 md:hidden">
        <MobileSort
          sort={sort}
          options={[["total", "Contacts"], ["confirmed", "Confirmed"], ["conversion", "Conversion"], ["today", "Today"], ["week", "This week"], ["assigned", "Assigned"]]}
        />
        {sort.sorted.map((r, i) => (
          <MobileCard key={r.id} onClick={() => setOpenId(r.id)}>
            <span className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center">
                <Rank n={i + 1} />
                <span className="truncate font-semibold text-[#111318]">{r.label}</span>
              </span>
              <span className="text-[17px] font-bold tabular-nums text-[#111318]">{r.total}</span>
            </span>
            <span className="text-[12px] capitalize text-[#5b6069]">{r.role}</span>
            <span className="text-[11px] tabular-nums text-[#5b6069]">
              <span className="font-semibold text-[#0F9D58]">{r.confirmed} confirmed</span> {"\u00B7"} {r.total > 0 ? `${r.conversion}%` : "0.0%"} conversion {"\u00B7"} tap for more
            </span>
          </MobileCard>
        ))}
      </div>

      <Modal open={Boolean(openRow)} onClose={() => setOpenId(null)} title={openRow?.label || ""}>
        {openRow ? (
          <DetailList
            rows={[
              ["Role", <span key="r" className="capitalize">{openRow.role}</span>],
              ["Assigned delegates", openRow.assigned],
              ["Contacts today", openRow.today],
              ["Contacts this week", openRow.week],
              ["Total contacts", openRow.total],
              ["Confirmed", openRow.confirmed],
              ["Conversion", openRow.total > 0 ? `${openRow.conversion}%` : "0.0%"],
            ]}
          />
        ) : null}
      </Modal>
    </PanelCard>
  );
}

const ANALYTICS_KEY = ["analytics"];

export function AnalyticsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "admin";

  const { data, error: loadError, isPending } = useQuery({
    queryKey: ANALYTICS_KEY,
    enabled: isAdmin,
    queryFn: async () => {
      const [bd, cr, tp] = await Promise.all([
        fetchBestDays(),
        fetchCollegeResponsiveness(),
        fetchTeamPerformance(),
      ]);
      return { bestDays: bd?.days || [], colleges: cr?.colleges || [], members: tp?.members || [] };
    },
  });

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ANALYTICS_KEY }),
    [queryClient]
  );
  // Background refresh when anything changes: the charts keep their current numbers until new ones arrive
  const refreshSoon = useDebouncedCallback(refresh, 2000);
  useRealtime(["register_updated", "delegate_status_updated", "delegate_status_bulk_updated"], refreshSoon);

  const bestDays = data?.bestDays ?? [];
  const colleges = data?.colleges ?? [];
  const members = data?.members ?? [];
  const error = loadError?.message || "";
  const loading = isPending;

  if (user?.role !== "admin") return <Navigate to="/register" replace />;

  return (
    <div className="analytics-page flex flex-col gap-4">
      <div className="col-span-full">
        <h1 className="page-title">Analytics</h1>
        <p className="page-sub">Campaign performance · Pontifex 2027 · Figures cover all logged contacts unless stated</p>
      </div>

      {error ? <p className="login-error">{error}</p> : null}
      {loading ? <LogoLoader size={44} /> : null}

      {!loading && (
        <>
          <div className="min-w-0">
            <BestDaysSection days={bestDays} />
          </div>
          <div className="min-w-0">
            <TeamPerformanceSection members={members} />
          </div>
          <div className="col-span-full min-w-0">
            <CollegeResponsivenessSection colleges={colleges} />
          </div>
        </>
      )}
    </div>
  );
}
