import { Menu } from "lucide-react";
import { SyncStatus } from "./SyncStatus";
import { InstallButton } from "./InstallButton";
import "./TopBar.css";

export function TopBar({ onMenuClick, title }) {
  return (
    <header className="topbar">
      <button type="button" className="topbar-menu" onClick={onMenuClick} aria-label="Open menu">
        <Menu size={22} />
      </button>
      {title ? <h1 className="topbar-title">{title}</h1> : null}
      <span className="topbar-context">Javas Abich · Campaign Lead</span>
      <div className="topbar-tools">
        <SyncStatus />
        <InstallButton />
      </div>
    </header>
  );
}
