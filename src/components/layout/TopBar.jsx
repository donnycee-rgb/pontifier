import { Search, ChevronDown } from "lucide-react";
import { SyncStatus } from "./SyncStatus";
import { InstallButton } from "./InstallButton";
import { MoreMenu } from "./MoreMenu";
import { NotificationBell } from "./NotificationBell";
import { BrandMark } from "../ui/BrandMark";
import { useAuth } from "../../features/auth/AuthContext";
import "./TopBar.css";

export function TopBar({ title }) {
  const { user } = useAuth();
  const name = user?.name || "";
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0)).join("").toUpperCase() || "?";
  const role = user?.role ? user.role.replace("_", " ") : "";

  return (
    <header className="topbar">
      <BrandMark size={28} className="topbar-brand" />
      {title ? <h1 className="topbar-title">{title}</h1> : null}

      {/* Desktop only. Visual for now: it does not search yet. */}
      <label className="topbar-search">
        <Search size={16} aria-hidden="true" />
        <input type="search" placeholder="Search anything..." aria-label="Search" />
      </label>

      <div className="topbar-tools">
        <NotificationBell />
        <SyncStatus />
        {/* On phones the install button moves into the dropdown */}
        <span className="topbar-install">
          <InstallButton />
        </span>
        {/* Desktop only: who is signed in */}
        <span className="topbar-person" aria-hidden="true">
          <span className="topbar-person-avatar">{initials}</span>
          <span className="topbar-person-text">
            <strong>{name}</strong>
            <small>{role}</small>
          </span>
          <ChevronDown size={14} />
        </span>
        <MoreMenu />
      </div>
    </header>
  );
}
