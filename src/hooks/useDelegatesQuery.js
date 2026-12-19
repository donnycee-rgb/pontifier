import { useQuery } from "@tanstack/react-query";
import { fetchDelegates } from "../services/delegates.service.js";

// All delegate lists share this key prefix, so one invalidate refreshes every view.
export const DELEGATES_KEY = ["delegates"];

export function useDelegatesQuery(filters = {}) {
  return useQuery({
    queryKey: [...DELEGATES_KEY, filters],
    queryFn: async () => {
      const data = await fetchDelegates(filters);
      return data.delegates || [];
    },
  });
}
