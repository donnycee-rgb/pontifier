import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";
import "./AppLayout.css";
import "./MobileOverrides.css";

// One title per route, matching the navigation label so the header and navigation always agree
const titles = {
  "/dashboard": "Dashboard",
  "/analytics": "Analytics",
  "/call-list": "Call list",
  "/register": "Register",
  "/delegates": "Delegates",
  "/team": "Team",
  "/account": "My account",
};

export function AppLayout() {
  const location = useLocation();
  const isChangePassword = location.pathname === "/change-password";

  if (isChangePassword) {
    return (
      <div className="app-shell app-shell--full">
        <Outlet />
      </div>
    );
  }

  const title = titles[location.pathname] || "Pontifex";

  return (
    <div className="app-shell">
      {/* Desktop: sidebar. Phones (under 900px): the sidebar is hidden and BottomNav takes over. */}
      <Sidebar />
      <div className="app-main app-main--with-sidebar">
        <TopBar title={title} />
        <div className="app-content">
          <Outlet />
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
