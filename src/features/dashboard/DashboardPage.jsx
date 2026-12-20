import { useCallback } from "react";
import { RefreshCw } from "lucide-react";
import { Navigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { StatsRow } from "./StatsRow";
import { CollegeChart } from "./CollegeChart";
import { ActivityChart } from "./ActivityChart";
import { StatusDonut } from "./StatusDonut";
import { TopCanvassers } from "./TopCanvassers";
import { RecentActivity } from "./RecentActivity";
import { useRealtime } from "../../hooks/useRealtime";
import { useDebouncedCallback } from "../../hooks/useDebouncedCallback";
import { useDashboardQuery, DASHBOARD_KEY } from "../../hooks/useDashboardQuery";
import { Button } from "../../components/ui/Button";
import "./DashboardPage.css";
import { LogoLoader } from "../../components/ui/LogoLoader";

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
  const refreshSoon = useDebouncedCallback(refresh, 2000);
  useRealtime(["register_updated", "delegate_status_updated", "delegate_status_bulk_updated"], refreshSoon);

  if (!isAdmin) {
    return <Navigate to="/register" replace />;
  }

  const updated = dataUpdatedAt ? new Date(dataUpdatedAt) : null;

  return (
    <div className="dashboard-page">
      <div className="dashboard-head">
        <div className="dashboard-head-text">
          <h1 className="page-title">Admin dashboard</h1>
          <p className="page-sub">
            JKUSA 2027 campaign overview · {user?.name} · Arete in Action
          </p>
        </div>

      <div className="dashboard-refresh">
        <span className="mono">
          {updated ? `Updated ${updated.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}` : ""}
        </span>
        <Button variant="ghost" type="button" onClick={refresh} disabled={isFetching}>
          <RefreshCw size={14} className={isFetching ? "dashboard-spin" : ""} />
          {isFetching ? "Updating…" : "Refresh"}
        </Button>
      </div>
      </div>

      {error ? <p className="login-error">{error.message || "Failed to load dashboard"}</p> : null}
      {isPending ? <LogoLoader size={44} /> : null}

      {data ? (
        <>
          <StatsRow stats={data.stats} />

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
