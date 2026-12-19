import { useQuery } from "@tanstack/react-query";
import {
  fetchDashboardStats,
  fetchCollegeBreakdown,
  fetchDailyActivity,
  fetchRecentActivity,
  fetchTopCanvassers,
} from "../services/dashboard.service.js";

export const DASHBOARD_KEY = ["dashboard"];

// One query for every dashboard panel, so a single refresh updates them together.
export function useDashboardQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: DASHBOARD_KEY,
    enabled,
    queryFn: async () => {
      const [s, cb, da, ra, tc] = await Promise.all([
        fetchDashboardStats(),
        fetchCollegeBreakdown(),
        fetchDailyActivity(7),
        fetchRecentActivity(),
        fetchTopCanvassers(),
      ]);
      return {
        stats: s,
        colleges: cb.colleges || [],
        dailyDays: da.days || [],
        recent: ra.activity || [],
        canvassers: tc.canvassers || [],
      };
    },
  });
}
