import { useCallback } from "react";
import { Navigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { StatsRow } from "./StatsRow";
import { CollegeChart } from "./CollegeChart";
import { ActivityChart } from "./ActivityChart";
import { StatusDonut } from "./StatusDonut";
import { TopCanvassers } from "./TopCanvassers";
import { RecentActivity } from "./RecentActivity";
import { CollegeTracker } from "./CollegeTracker";
import { useRealtime } from "../../hooks/useRealtime";
import { useDashboardQuery, DASHBOARD_KEY } from "../../hooks/useDashboardQuery";
import { Button } from "../../components/ui/Button";
import "./DashboardPage.css";

const RECENT_LIMIT = 12;

export function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const queryClient = useQueryClient();
  const { data, error, isPending, isFetching, dataUpdatedAt } = useDashboardQuery({ enabled: isAdmin });

  // Refreshes in the background: the panels keep their current numbers until the new ones arrive.
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY }),
    [queryClient]
  );
  useRealtime(["register_updated", "delegate_status_updated", "delegate_status_bulk_updated"], refresh);

  if (!isAdmin) {
    return <Navigate to="/register" replace />;
  }

  const updated = dataUpdatedAt ? new Date(dataUpdatedAt) : null;

  return (
    <div className="dashboard-page">
      <h1 className="page-title">Admin dashboard</h1>
      <p className="page-sub">
        JKUSA 2026 campaign overview · {user?.name} · Arete in Action
      </p>

      <div className="dashboard-refresh">
        <span className="mono">
          {updated ? `Updated ${updated.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}` : ""}
        </span>
        <Button variant="secondary" type="button" onClick={refresh} disabled={isFetching}>
          {isFetching ? "Updating…" : "Refresh"}
        </Button>
      </div>

      {error ? <p className="login-error">{error.message || "Failed to load dashboard"}</p> : null}
      {isPending ? (
        <p style={{ color: "var(--text3)", fontSize: "0.875rem" }}>Loading…</p>
      ) : null}

      {data ? (
        <>
          <StatsRow stats={data.stats} />

          {/* Target tracker — full width */}
          <div style={{ marginTop: "1.25rem" }}>
            <CollegeTracker colleges={data.colleges} />
          </div>

          <div className="dashboard-grid">
            <CollegeChart colleges={data.colleges} />
            <ActivityChart days={data.dailyDays} />
          </div>

          <div className="dashboard-grid-bottom">
            <StatusDonut stats={data.stats} />
            <TopCanvassers canvassers={data.canvassers} />
          </div>

          <div className="dashboard-recent">
            <RecentActivity rows={data.recent.slice(0, RECENT_LIMIT)} />
          </div>
        </>
      ) : null}
    </div>
  );
}
