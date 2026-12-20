import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRealtime } from "./useRealtime";
import { fetchNotifications } from "../services/notifications.service.js";

export const NOTIFICATIONS_KEY = ["notifications"];

// Keeps the bell current: refreshes every minute, and straight away when the server pushes a new item
export function useNotificationsQuery() {
  const queryClient = useQueryClient();
  useRealtime(["notification_new"], () => {
    queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
  });
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: fetchNotifications,
    refetchInterval: 60_000,
  });
}
