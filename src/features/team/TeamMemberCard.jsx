import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "../../components/ui/Button";
import "./TeamMemberCard.css";

const METRICS = [
  { key: "assigned_delegates_count", label: "Assigned", fallback: "—" },
  { key: "delegates_contacted_today", label: "Today", fallback: 0 },
  { key: "delegates_contacted_this_week", label: "This week", fallback: 0 },
];

export function TeamMemberCard({ member, currentUserId, onDeactivate, onActivate, onDelete }) {
  const isSelf = member.id === currentUserId;
  const collegeLabel = member.college_code || member.college_name || member.college;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close the overflow menu when clicking anywhere else
  useEffect(() => {
    if (!menuOpen) return;
    function onDown(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  function confirmDelete() {
    setMenuOpen(false);
    if (window.confirm(`Delete ${member.name}? This cannot be undone.`)) {
      onDelete(member.id);
    }
  }

  return (
    <article className="team-card card">
      <div className="team-card-header">
        <div className="team-card-id">
          <h3 className="team-card-name">{member.name}</h3>
          <p className="team-card-email mono">{member.email}</p>
        </div>

        {!isSelf ? (
          <div className="team-card-menu" ref={menuRef}>
            <button
              type="button"
              className="team-card-menu-btn"
              aria-label={`More actions for ${member.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen ? (
              <div className="team-card-menu-list" role="menu">
                {member.is_active ? (
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onDeactivate(member.id); }}>
                    Deactivate
                  </button>
                ) : (
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onActivate(member.id); }}>
                    Activate
                  </button>
                )}
                <button type="button" role="menuitem" className="team-card-menu-danger" onClick={confirmDelete}>
                  Delete account
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="team-card-meta">
        <span className={`team-card-status ${member.is_active ? "team-card-status--on" : "team-card-status--off"}`}>
          <span className="team-card-dot" aria-hidden="true" />
          {member.is_active ? "Active" : "Inactive"}
        </span>
        <span className="team-card-role">{String(member.role).replace("_", " ")}</span>
        {collegeLabel ? <span className="mono team-card-college">{collegeLabel}</span> : null}
      </div>

      <dl className="team-card-stats">
        {METRICS.map((m) => (
          <div key={m.key}>
            <dt>{m.label}</dt>
            <dd>{member[m.key] ?? m.fallback}</dd>
          </div>
        ))}
      </dl>

      {/* Reactivation stays visible when the account is off, since it is the main action then */}
      {!member.is_active && !isSelf ? (
        <div className="team-card-footer">
          <Button variant="secondary" type="button" onClick={() => onActivate(member.id)}>
            Activate
          </Button>
        </div>
      ) : null}
    </article>
  );
}
