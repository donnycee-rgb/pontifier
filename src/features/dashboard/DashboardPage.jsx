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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="relative pl-5">
          <span aria-hidden="true" className="absolute bottom-0.5 left-0 top-0.5 w-[5px] rounded-full bg-[#2a2d33]" />
          <h1 className="m-0 text-[26px] font-bold leading-tight tracking-tight text-[#111318]">Admin Dashboard</h1>
          <p className="m-0 mt-1.5 text-[12px] font-medium text-[#2a2d33]">
            JKUSA 2027 Campaign Overview {"\u2022"} {user?.name} {"\u2022"} Arete in Action
          </p>
        </div>

        <div className="flex items-center rounded-full bg-[#c9ccd1]/70 p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]">
          <span className="flex items-center gap-1.5 px-3 text-[10.5px] text-[#2a2d33]">
            <RefreshCw className="size-3" aria-hidden="true" />
            {updated ? `Updated: ${updated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Not updated yet"}
          </span>
          <button
            type="button"
            onClick={refresh}
            disabled={isFetching}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[#15171b] px-3.5 py-2 text-[11.5px] font-semibold text-white shadow-[0_4px_10px_rgba(0,0,0,0.25)] transition-colors hover:bg-[#2a2d33] disabled:opacity-70"
          >
            <RefreshCw className={`size-3.5 ${isFetching ? "dashboard-spin" : ""}`} aria-hidden="true" />
            {isFetching ? "Updating" : "Refresh"}
          </button>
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
