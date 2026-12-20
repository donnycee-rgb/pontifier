import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRealtime } from "./useRealtime";
import { useDebouncedCallback } from "./useDebouncedCallback";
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

// Keeps every delegate list current from socket events, one row at a time.
// A tick or a status change updates just that delegate. Only events without enough detail
// (bulk changes) trigger a refetch, and bursts of them are merged into one.
export function useDelegatesLiveSync() {
  const queryClient = useQueryClient();
  const refreshSoon = useDebouncedCallback(
    () => queryClient.invalidateQueries({ queryKey: DELEGATES_KEY }),
    1500
  );

  useRealtime(["register_updated", "delegate_status_updated", "delegate_status_bulk_updated"], (payload, event) => {
    if (event === "register_updated" && payload?.delegate_id && payload.contact_date && payload.was_contacted) {
      queryClient.setQueriesData({ queryKey: DELEGATES_KEY }, (old) =>
        old
          ? old.map((d) =>
              d.id === payload.delegate_id && (!d.last_contact_date || d.last_contact_date < payload.contact_date)
                ? { ...d, last_contact_date: payload.contact_date }
                : d
            )
          : old
      );
      return;
    }
    if (event === "delegate_status_updated" && payload?.delegate_id && payload.new_status) {
      patchDelegateRow(queryClient, { id: payload.delegate_id, status: payload.new_status });
      return;
    }
    refreshSoon();
  });
}
