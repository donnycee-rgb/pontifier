import { api } from "./api.js";

export async function fetchNotifications() {
  const { data } = await api.get("/notifications");
  return data.data;
}

export async function markNotificationRead(id) {
  await api.post(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead() {
  await api.post("/notifications/read-all");
}

export async function fetchPushPublicKey() {
  const { data } = await api.get("/push/public-key");
  return data.data.public_key;
}

export async function savePushSubscription(subscription) {
  await api.post("/push/subscribe", subscription);
}

export async function removePushSubscription(endpoint) {
  await api.post("/push/unsubscribe", { endpoint });
}
