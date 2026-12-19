import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { StatsRow } from "./StatsRow";
import { CollegeChart } from "./CollegeChart";
import { ActivityChart } from "./ActivityChart";
import { StatusDonut } from "./StatusDonut";
import { TopCanvassers } from "./TopCanvassers";
import { RecentActivity } from "./RecentActivity";
import { CollegeTracker } from "./CollegeTracker";
import { useRealtime } from "../../hooks/useRealtime";
import { Button } from "../../components/ui/Button";
import {
  fetchDashboardStats,
  fetchCollegeBreakdown,
  fetchDailyActivity,
  fetchRecentActivity,
  fetchTopCanvassers,
} from "../../services/dashboard.service.js";
import "./DashboardPage.css";

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [colleges, setColleges] = useState([]);
  const [dailyDays, setDailyDays] = useState([]);
  const [recent, setRecent] = useState([]);
  const [canvassers, setCanvassers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const [s, cb, da, ra, tc] = await Promise.all([
        fetchDashboardStats(),
        fetchCollegeBreakdown(),
        fetchDailyActivity(7),
        fetchRecentActivity(),
        fetchTopCanvassers(),
      ]);
      setStats(s);
      setColleges(cb.colleges || []);
      setDailyDays(da.days || []);
      setRecent(ra.activity || []);
      setCanvassers(tc.canvassers || []);
      setUpdatedAt(new Date());
    } catch (e) {
      setError(e.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Refresh as soon as anything changes on the server, not only on page load
  useRealtime(["register_updated", "delegate_status_updated", "delegate_status_bulk_updated"], load);

  if (user?.role !== "admin") {
    return <Navigate to="/register" replace />;
  }

  return (
    <div className="dashboard-page">
      <h1 className="page-title">Admin dashboard</h1>
      <p className="page-sub">
        JKUSA 2026 campaign overview · {user?.name} · Arete in Action
      </p>

      <div className="dashboard-refresh">
        <span className="mono">
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}` : ""}
        </span>
        <Button variant="secondary" type="button" onClick={load}>Refresh</Button>
      </div>

      {error ? <p className="login-error">{error}</p> : null}
      {loading ? (
        <p style={{ color: "var(--text3)", fontSize: "0.875rem" }}>Loading…</p>
      ) : null}

      {!loading && (
        <>
          <StatsRow stats={stats} />

          {/* Target tracker — full width */}
          <div style={{ marginTop: "1.25rem" }}>
            <CollegeTracker colleges={colleges} />
          </div>

          <div className="dashboard-grid">
            <CollegeChart colleges={colleges} />
            <ActivityChart days={dailyDays} />
          </div>

          <div className="dashboard-grid-bottom">
            <StatusDonut stats={stats} />
            <TopCanvassers canvassers={canvassers} />
          </div>

          <div className="dashboard-recent">
            <RecentActivity rows={recent} />
          </div>
        </>
      )}
    </div>
  );
}