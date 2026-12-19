import { NavLink } from "react-router-dom";
import { LayoutDashboard, PhoneCall, ClipboardList, Users } from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import "./BottomNav.css";

// Phones only. Just the everyday screens live here; everything else is in the top-right menu.
export function BottomNav() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const items = [
    ...(isAdmin ? [{ to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard }] : []),
    { to: "/call-list", label: "Calls", Icon: PhoneCall },
    { to: "/register", label: "Register", Icon: ClipboardList },
    { to: "/delegates", label: "Delegates", Icon: Users },
  ];

  return (
    <nav
      className="bottom-nav"
      aria-label="Main"
      style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => `bottom-nav-link ${isActive ? "bottom-nav-link--active" : ""}`.trim()}
        >
          <item.Icon size={22} strokeWidth={2} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
