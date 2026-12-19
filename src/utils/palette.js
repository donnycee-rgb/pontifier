// One colour per delegate status, used by every chart and badge so the same status
// always looks the same across the dashboard.
export const STATUS_COLORS = {
  confirmed: "#10b981",
  soft_yes: "#f59e0b",
  cold: "#6366f1",
  lost: "#c2415a", // muted crimson
};

export const STATUS_ORDER = ["confirmed", "soft_yes", "cold", "lost"];
