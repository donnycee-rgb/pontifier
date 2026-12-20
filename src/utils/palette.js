// One colour per delegate status, used by every chart and badge so the same status
// always looks the same across the dashboard.
export const STATUS_COLORS = {
  confirmed: "#10b981",
  soft_yes: "#f59e0b",
  cold: "#9ca3af", // grey, as in the donut
  lost: "#111827", // ink black, as in the donut
};

export const STATUS_ORDER = ["confirmed", "soft_yes", "cold", "lost"];
