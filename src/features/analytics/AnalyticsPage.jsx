import { useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../../services/api.js";
import { useRealtime } from "../../hooks/useRealtime";
import "./AnalyticsPage.css";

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
      if (av === bv) return a.label.localeCompare(b.label);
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
  return { sorted, sortKey, sortDir, toggle };
}

function SortHeader({ label, k, sort, align = "right" }) {
  const active = sort.sortKey === k;
  return (
    <th className={`analytics-th analytics-th--${align}`} aria-sort={active ? (sort.sortDir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="analytics-th-btn" onClick={() => sort.toggle(k)}>
        {label}
        <span className="analytics-th-arrow" aria-hidden="true">{active ? (sort.sortDir === "asc" ? "▲" : "▼") : ""}</span>
      </button>
    </th>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="analytics-stat-card card">
      <div className="analytics-stat-label">{label}</div>
      <div className="analytics-stat-value">{value}</div>
      {sub ? <div className="analytics-stat-sub" style={accent ? { color: accent } : undefined}>{sub}</div> : null}
    </div>
  );
}

function BestDaysSection({ days }) {
  if (!days?.length) return null;
  const max = Math.max(...days.map((d) => Number(d.total_contacts)), 1);

  return (
    <div className="analytics-section card">
      <div>
        <h3 className="analytics-section-title">Best contact days</h3>
        <p className="analytics-section-sub">Contacts logged per day of the week, all time</p>
      </div>
      <div className="analytics-days">
        {DAY_NAMES.map((name, i) => {
          const d = days.find((x) => Number(x.day_num) === i);
          const total = d ? Number(d.total_contacts) : 0;
          const confirmed = d ? Number(d.confirmed_count) : 0;
          const height = total > 0 ? Math.max((total / max) * 100, 4) : 0;
          return (
            <div key={name} className="analytics-day-col" title={`${total} contacts, ${confirmed} confirmed`}>
              <div className="analytics-day-count">{total}</div>
              <div className="analytics-day-track">
                <div className="analytics-day-bar" style={{ height: `${height}%` }} />
              </div>
              <div className="analytics-day-label">{name}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CollegeResponsivenessSection({ colleges }) {
  const rows = useMemo(
    () =>
      (colleges || []).map((c) => {
        const total = Number(c.total_delegates);
        const ever = Number(c.ever_contacted);
        const week = Number(c.contacted_this_week);
        const confirmed = Number(c.confirmed);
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

  if (!colleges?.length) return null;
  return (
    <div className="analytics-section card">
      <div>
        <h3 className="analytics-section-title">College responsiveness</h3>
        <p className="analytics-section-sub">Share of each college&apos;s delegates reached at least once. Click a heading to sort.</p>
      </div>
      <div className="analytics-table-wrap">
        <table className="analytics-table">
          <thead>
            <tr>
              <th className="analytics-th analytics-th--left">College</th>
              <SortHeader label="Delegates" k="total" sort={sort} />
              <SortHeader label="Ever reached" k="ever" sort={sort} />
              <SortHeader label="Reached %" k="reached" sort={sort} />
              <SortHeader label="This week" k="week" sort={sort} />
              <SortHeader label="Confirmed" k="confirmed" sort={sort} />
            </tr>
          </thead>
          <tbody>
            {sort.sorted.map((r) => (
              <tr key={r.label}>
                <td>
                  <span className="analytics-code">{r.label}</span>
                  <span className="analytics-name">{r.name}</span>
                </td>
                <td className="num">{r.total}</td>
                <td className="num">{r.ever}</td>
                <td className="num">
                  <div className="analytics-meter">
                    <span className="analytics-meter-track"><span className="analytics-meter-fill" style={{ width: `${r.reached}%` }} /></span>
                    <span>{r.reached}%</span>
                  </div>
                </td>
                <td className="num">{r.week}</td>
                <td className="num">{r.confirmed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TeamPerformanceSection({ members }) {
  const rows = useMemo(
    () =>
      (members || []).map((m) => {
        const total = Number(m.total_contacts);
        const confirmed = Number(m.confirmed_count);
        return {
          label: m.name,
          id: m.id,
          role: String(m.role).replace("_", " "),
          assigned: Number(m.assigned_delegates),
          today: Number(m.contacts_today),
          week: Number(m.contacts_this_week),
          total,
          confirmed,
          conversion: pct(confirmed, total),
          sort: {
            assigned: Number(m.assigned_delegates),
            today: Number(m.contacts_today),
            week: Number(m.contacts_this_week),
            total,
            confirmed,
            conversion: pct(confirmed, total),
          },
        };
      }),
    [members]
  );
  const sort = useSort(rows, "total");

  if (!members?.length) return null;
  return (
    <div className="analytics-section card">
      <div>
        <h3 className="analytics-section-title">Team performance</h3>
        <p className="analytics-section-sub">
          All active users. Conversion is confirmed ÷ total contacts logged by that person.
        </p>
      </div>
      <div className="analytics-table-wrap analytics-table-wrap--tall">
        <table className="analytics-table">
          <thead>
            <tr>
              <th className="analytics-th analytics-th--left">Name</th>
              <th className="analytics-th analytics-th--left">Role</th>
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
              <tr key={r.id}>
                <td>
                  <span className="analytics-rank">{i + 1}</span>
                  <span className="analytics-name analytics-name--strong">{r.label}</span>
                </td>
                <td className="analytics-role">{r.role}</td>
                <td className="num">{r.assigned}</td>
                <td className="num">{r.today}</td>
                <td className="num">{r.week}</td>
                <td className="num analytics-strong">{r.total}</td>
                <td className="num">{r.confirmed}</td>
                <td className="num">{r.total > 0 ? `${r.conversion}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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
      return { bestDays: bd.days || [], colleges: cr.colleges || [], members: tp.members || [] };
    },
  });

  // Background refresh when anything changes: the charts keep their current numbers until new ones arrive
  useRealtime(["register_updated", "delegate_status_updated", "delegate_status_bulk_updated"], () =>
    queryClient.invalidateQueries({ queryKey: ANALYTICS_KEY })
  );

  const bestDays = data?.bestDays ?? [];
  const colleges = data?.colleges ?? [];
  const members = data?.members ?? [];
  const error = loadError?.message || "";
  const loading = isPending;

  if (user?.role !== "admin") return <Navigate to="/register" replace />;

  // Summary figures, each with its denominator stated
  const totalContacts = members.reduce((s, m) => s + Number(m.total_contacts), 0);
  const totalConfirmed = members.reduce((s, m) => s + Number(m.confirmed_count), 0);
  const topPerformer = [...members].sort((a, b) => Number(b.total_contacts) - Number(a.total_contacts))[0];
  const mostActive = [...members].sort((a, b) => Number(b.contacts_today) - Number(a.contacts_today))[0];
  const activeToday = members.filter((m) => Number(m.contacts_today) > 0).length;

  return (
    <div className="analytics-page">
      <p className="page-sub">Campaign performance · Pontifex 2026 · Figures cover all logged contacts unless stated</p>

      {error ? <p className="login-error">{error}</p> : null}
      {loading ? <p className="analytics-loading">Loading…</p> : null}

      {!loading && (
        <>
          <div className="analytics-stats-row">
            <StatCard
              label="Contacts logged"
              value={totalContacts}
              sub={`Across ${members.length} team member${members.length === 1 ? "" : "s"}`}
            />
            <StatCard
              label="Confirmed"
              value={totalConfirmed}
              sub={totalContacts > 0 ? `${pct(totalConfirmed, totalContacts)}% of ${totalContacts} contacts` : "No contacts yet"}
            />
            <StatCard
              label="Top contributor"
              value={topPerformer && Number(topPerformer.total_contacts) > 0 ? topPerformer.name : "—"}
              sub={
                topPerformer && Number(topPerformer.total_contacts) > 0
                  ? `${Number(topPerformer.total_contacts)} of ${totalContacts} contacts`
                  : null
              }
            />
            <StatCard
              label="Active today"
              value={activeToday}
              sub={
                mostActive && Number(mostActive.contacts_today) > 0
                  ? `Most: ${mostActive.name}, ${Number(mostActive.contacts_today)} today`
                  : "No contacts today yet"
              }
            />
          </div>

          <BestDaysSection days={bestDays} />
          <CollegeResponsivenessSection colleges={colleges} />
          <TeamPerformanceSection members={members} />
        </>
      )}
    </div>
  );
}
