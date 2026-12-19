import { useQuery } from "@tanstack/react-query";
import { fetchDelegates } from "../services/delegates.service.js";

// All delegate lists share this key prefix, so one invalidate refreshes every view.
export const DELEGATES_KEY = ["delegates"];

// Changes one row in every cached list straight away, so the table updates without a reload.
// Fields not in `patch` keep their current values.
export function patchDelegateRow(queryClient, patch) {
  queryClient.setQueriesData({ queryKey: DELEGATES_KEY }, (old) =>
    old ? old.map((d) => (d.id === patch.id ? { ...d, ...patch } : d)) : old
  );
}

export function useDelegatesQuery(filters = {}) {
  return useQuery({
    queryKey: [...DELEGATES_KEY, filters],
    queryFn: async () => {
      const data = await fetchDelegates(filters);
      return data.delegates || [];
    },
  });
}
