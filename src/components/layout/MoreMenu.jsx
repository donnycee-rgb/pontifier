import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { BarChart2, UserCog, UserCircle, LogOut, ChevronDown } from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import { Badge } from "../ui/Badge";
import { InstallButton } from "./InstallButton";
import "./MoreMenu.css";

// Phones only. A dropdown in the top bar for the screens that are not in the bottom bar.
export function MoreMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const isAdmin = user?.role === "admin";
  const initial = (user?.name || "?").trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="more-menu" ref={rootRef}>
      <button
        type="button"
        className="more-menu-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More menu"
      >
        <span className="more-menu-avatar">{initial}</span>
        <ChevronDown size={14} className={open ? "more-menu-chevron is-open" : "more-menu-chevron"} />
      </button>

      {open ? (
        <div className="more-menu-panel" role="menu">
          <div className="more-menu-user">
            <div className="more-menu-user-name">{user?.name}</div>
            <div className="more-menu-user-meta">
              <Badge variant="accent" className="more-menu-role">
                {user?.role?.replace("_", " ")}
              </Badge>
              {user?.college ? <span className="mono">{user.college}</span> : null}
            </div>
          </div>

          {isAdmin ? (
            <NavLink to="/analytics" className="more-menu-item" role="menuitem" onClick={close}>
              <BarChart2 size={18} />
              <span>Analytics</span>
            </NavLink>
          ) : null}
          {isAdmin ? (
            <NavLink to="/team" className="more-menu-item" role="menuitem" onClick={close}>
              <UserCog size={18} />
              <span>Team</span>
            </NavLink>
          ) : null}
          <NavLink to="/account" className="more-menu-item" role="menuitem" onClick={close}>
            <UserCircle size={18} />
            <span>My account</span>
          </NavLink>

          <div className="more-menu-install">
            <InstallButton />
          </div>

          <button
            type="button"
            className="more-menu-item more-menu-logout"
            role="menuitem"
            onClick={() => {
              close();
              logout();
            }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
