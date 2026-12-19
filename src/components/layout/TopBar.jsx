import { SyncStatus } from "./SyncStatus";
import { InstallButton } from "./InstallButton";
import { MoreMenu } from "./MoreMenu";
import { BrandMark } from "../ui/BrandMark";
import "./TopBar.css";

export function TopBar({ title }) {
  return (
    <header className="topbar">
      <BrandMark size={28} className="topbar-brand" />
      {title ? <h1 className="topbar-title">{title}</h1> : null}
      <span className="topbar-context">Javas Abich · Campaign Lead</span>
      <div className="topbar-tools">
        <SyncStatus />
        {/* On phones the install button moves into the dropdown */}
        <span className="topbar-install">
          <InstallButton />
        </span>
        <MoreMenu />
      </div>
    </header>
  );
}
