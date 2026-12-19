import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Modal } from "../../components/ui/Modal";
import { RegisterCell } from "./RegisterCell";
import { formatDateOnly } from "../../utils/helpers";
import { delegateStatusLabel, outcomeLabel } from "../../utils/statusFormat";
import "./RegisterCards.css";

function statusVariant(s) {
  if (s === "confirmed") return "success";
  if (s === "soft_yes") return "warning";
  if (s === "lost" || s === "cold") return "danger";
  return "muted";
}

function outcomeVariant(o) {
  if (o === "confirmed") return "success";
  if (o === "soft_yes") return "warning";
  if (o === "rejected") return "danger";
  return "muted";
}

// Phones: one card per delegate with today's tick right on it.
// Tap the top of a card to see every earlier day in a sheet.
export function RegisterCards({
  dates,
  todayStr,
  delegates,
  pendingByDelegate,
  onRequestTick,
  onSelectOutcome,
  readOnly,
}) {
  const [openId, setOpenId] = useState(null);
  const openDelegate = delegates.find((d) => d.id === openId) || null;
  const newestFirst = [...dates].reverse();

  return (
    <div className="register-cards">
      {delegates.map((del) => {
        const entry = del.entries?.[todayStr] || null;
        const myEntry = entry?.has_my_entry
          ? { was_contacted: true, outcome: entry.outcome }
          : null;
        const lastReached = newestFirst.find((d) => del.entries?.[d]?.was_contacted);

        return (
          <article key={del.id} className="reg-card">
            <button type="button" className="reg-card-main" onClick={() => setOpenId(del.id)}>
              <span className="reg-card-text">
                <span className="reg-card-top">
                  <span className="reg-card-name">{del.name}</span>
                  <Badge variant={statusVariant(del.status)}>{delegateStatusLabel(del.status)}</Badge>
                </span>
                <span className="reg-card-meta mono">
                  {del.college ? <span>{del.college}</span> : null}
                  <span>{lastReached ? `Last reached ${formatDateOnly(lastReached)}` : "Not reached yet"}</span>
                </span>
              </span>
              <ChevronRight size={18} className="reg-card-chevron" aria-hidden="true" />
            </button>

            <div className="reg-card-today">
              <span className="reg-card-today-label mono">Today</span>
              <RegisterCell
                isToday
                readOnly={readOnly}
                displayEntry={entry}
                myEntry={myEntry}
                pendingTick={pendingByDelegate[del.id]}
                onRequestTick={() => onRequestTick(del.id)}
                onSelectOutcome={(outcome) => onSelectOutcome(del.id, outcome)}
              />
            </div>
          </article>
        );
      })}

      {delegates.length === 0 ? <p className="reg-cards-empty">No delegates in view.</p> : null}

      <Modal open={Boolean(openDelegate)} onClose={() => setOpenId(null)} title={openDelegate?.name || ""}>
        {openDelegate ? (
          <div className="reg-sheet">
            <div className="reg-sheet-badges">
              {openDelegate.college ? <Badge variant="accent">{openDelegate.college}</Badge> : null}
              <Badge variant={statusVariant(openDelegate.status)}>{delegateStatusLabel(openDelegate.status)}</Badge>
            </div>
            <ul className="reg-sheet-list">
              {newestFirst.map((d) => {
                const e = openDelegate.entries?.[d];
                return (
                  <li key={d} className="reg-sheet-row">
                    <span className="reg-sheet-date mono">
                      {formatDateOnly(d)}
                      {d === todayStr ? <span className="reg-sheet-today">Today</span> : null}
                    </span>
                    {e?.was_contacted ? (
                      <Badge variant={outcomeVariant(e.outcome)}>{outcomeLabel(e.outcome) || "Logged"}</Badge>
                    ) : (
                      <span className="reg-sheet-none">Not contacted</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
