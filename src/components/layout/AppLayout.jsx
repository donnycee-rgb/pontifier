import { Outlet, useLocation } from "react-router-dom";
import { ArrowUp, Heart } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";
import { ShellBackdrop } from "./ShellBackdrop";
import "./AppLayout.css";
import "./MobileOverrides.css";
import "./ShellTheme.css";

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

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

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
    <div className="app-shell pf-shell flex-col bg-[#16181c] min-[900px]:p-2">
      <div className="pf-frame relative flex flex-1 overflow-clip min-[900px]:rounded-[18px] min-[900px]:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        {/* Desktop: sidebar. Phones (under 900px): the sidebar is hidden and BottomNav takes over. */}
        <Sidebar />
        <div className="app-main relative isolate">
          <ShellBackdrop />
          <TopBar title={title} />
          <div className="app-content pf-content">
            <Outlet />
          </div>
        </div>
      </div>

      <footer className="hidden items-center justify-between px-4 pb-1 pt-3 text-[11px] text-[#a3a8b0] min-[900px]:flex">
        <span>{"\u00A9"} 2027 Pontifex. Arete in Action.</span>
        <span className="flex items-center gap-1">
          JKUSA 2027 {"\u2022"} Built with <Heart className="size-3" aria-label="love" /> for a Greater JKUSA
        </span>
      </footer>

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Back to top"
        className="fixed bottom-10 right-6 z-30 hidden size-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1b1d22] text-white shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition-colors hover:bg-[#2a2d33] min-[900px]:flex"
      >
        <ArrowUp className="size-4" strokeWidth={2.4} />
      </button>

      <BottomNav />
    </div>
  );
}
