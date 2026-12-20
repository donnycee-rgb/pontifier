import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useNotificationsQuery, NOTIFICATIONS_KEY } from "../../hooks/useNotificationsQuery";
import { markNotificationRead, markAllNotificationsRead } from "../../services/notifications.service.js";
import "./NotificationBell.css";

function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "short" });
}

export function NotificationBell() {
  const { data } = useNotificationsQuery();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const items = data?.items || [];
  const unread = data?.unread || 0;

  // Close the panel when tapping anywhere outside it
  useEffect(() => {
    if (!open) return undefined;
    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function refresh() {
    queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
  }

  async function openItem(item) {
    setOpen(false);
    if (!item.readAt) {
      await markNotificationRead(item.id).catch(() => {});
      refresh();
    }
    if (item.link) navigate(item.link);
  }

  async function readAll() {
    await markAllNotificationsRead().catch(() => {});
    refresh();
  }

  return (
    <div className="notif" ref={wrapRef}>
      <button
        type="button"
        className="notif-btn"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={18} />
        {unread > 0 ? <span className="notif-badge">{unread > 9 ? "9+" : unread}</span> : null}
      </button>

      {open ? (
        <div className="notif-panel" role="dialog" aria-label="Notifications">
          <div className="notif-head">
            <strong>Notifications</strong>
            {unread > 0 ? (
              <button type="button" className="notif-readall" onClick={readAll}>
                Mark all read
              </button>
            ) : null}
          </div>
          {items.length === 0 ? (
            <p className="notif-empty">Nothing yet. Reminders and updates show up here.</p>
          ) : (
            <ul className="notif-list">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`notif-item ${item.readAt ? "" : "is-unread"}`.trim()}
                    onClick={() => openItem(item)}
                  >
                    <span className="notif-title">{item.title}</span>
                    {item.body ? <span className="notif-body">{item.body}</span> : null}
                    <span className="notif-time">{timeAgo(item.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
