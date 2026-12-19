import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchDelegates, setFollowUpDate } from "../../services/delegates.service.js";
import { submitContact, flushOutbox, getPendingCount, subscribeOutbox } from "../../services/outbox.js";
import { buildCallList } from "../../utils/priority";
import { todayYmd, formatDateOnly } from "../../utils/helpers";
import { delegateStatusLabel } from "../../utils/statusFormat";
import { useRealtime } from "../../hooks/useRealtime";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { CallLogDialog } from "./CallLogDialog";
import "./CallList.css";

const SHOW_LIMIT = 50;

function statusVariant(s) {
  if (s === "confirmed") return "success";
  if (s === "soft_yes") return "warning";
  if (s === "lost" || s === "cold") return "danger";
  return "muted";
}

export function CallListPage() {
  const [delegates, setDelegates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(getPendingCount());
  const [busyId, setBusyId] = useState(null);
  const [doneIds, setDoneIds] = useState(() => new Set()); // logged offline, hidden until synced
  const [followUps, setFollowUps] = useState({}); // draft dates per delegate
  const [logging, setLogging] = useState(null); // delegate whose call dialog is open
  const today = todayYmd();

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchDelegates({});
      setDelegates(data.delegates || []);
    } catch (e) {
      setError(e.message || "Failed to load delegates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => subscribeOutbox(setPending), []);

  useRealtime(["register_updated", "delegate_status_updated", "delegate_status_bulk_updated"], load);

  const ranked = useMemo(
    () => buildCallList(delegates.filter((d) => !doneIds.has(d.id)), today, Infinity),
    [delegates, doneIds, today]
  );
  const items = ranked.slice(0, SHOW_LIMIT);

  async function handleLogCall(delegate, { outcome, notes, followUp }) {
    setBusyId(delegate.id);
    setError("");
    setNotice("");
    try {
      const result = await submitContact({
        delegate_id: delegate.id,
        contact_date: today,
        was_contacted: true,
        outcome,
        notes,
      });
      setLogging(null);
      if (result.queued) {
        setDoneIds((s) => new Set(s).add(delegate.id));
        setNotice(
          `Saved offline: ${delegate.name}. The follow-up date was not saved. Set it again when you are back online.`
        );
        return;
      }
      if (followUp && followUp !== (delegate.next_follow_up || null)) {
        await setFollowUpDate(delegate.id, followUp);
      }
      setNotice(
        `Logged: ${delegate.name}${followUp ? `. Follow up on ${formatDateOnly(followUp)}` : ""}`
      );
      await load();
    } catch (e) {
      setError(e.message || "Could not save the call");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveFollowUp(delegate) {
    const value = followUps[delegate.id];
    if (!value) return;
    setError("");
    try {
      await setFollowUpDate(delegate.id, value);
      setFollowUps((f) => {
        const next = { ...f };
        delete next[delegate.id];
        return next;
      });
      setNotice(`Follow-up set for ${delegate.name}: ${formatDateOnly(value)}`);
      await load();
    } catch (e) {
      setError(e.message || "Could not save follow-up");
    }
  }

  async function handleSync() {
    setError("");
    const r = await flushOutbox();
    setDoneIds(new Set());
    setNotice(`Synced ${r.sent} contact(s).${r.dropped ? ` ${r.dropped} rejected by the server.` : ""}${r.remaining ? ` ${r.remaining} still waiting.` : ""}`);
    await load();
  }

  return (
    <div className="call-list-page">
      <div className="call-list-header">
        <div>
          <h1 className="page-title">Call list</h1>
          <p className="page-sub mono">
            Who to call next · {formatDateOnly(today)} · {ranked.length} to call{ranked.length > SHOW_LIMIT ? ` (showing the top ${SHOW_LIMIT})` : ""}
          </p>
        </div>
        <div className="call-list-header-actions">
          <Button variant="secondary" type="button" onClick={load}>Refresh</Button>
        </div>
      </div>

      {pending > 0 ? (
        <div className="call-list-banner call-list-banner--warn">
          <span>{pending} contact(s) saved offline, waiting to sync.</span>
          <Button type="button" onClick={handleSync}>Sync now</Button>
        </div>
      ) : null}

      {notice ? <p className="call-list-notice">{notice}</p> : null}
      {error ? <p className="login-error">{error}</p> : null}
      {loading ? <p className="call-list-loading">Loading…</p> : null}

      {!loading && items.length === 0 ? (
        <div className="call-list-empty card">
          Nobody left to call right now. Delegates you have already reached today, confirmed and lost
          delegates, and follow-ups scheduled for later are hidden.
        </div>
      ) : null}

      <div className="call-list">
        {items.map(({ delegate: d, reasons }) => (
          <article key={d.id} className="call-card card">
            <div className="call-card-main">
              <div className="call-card-name-row">
                <span className="call-card-name">{d.name}</span>
                <Badge variant="accent">{d.college_code || "—"}</Badge>
                <Badge variant={statusVariant(d.status)}>{delegateStatusLabel(d.status)}</Badge>
              </div>
              <div className="call-card-meta mono">
                {d.reg_number ? <span>{d.reg_number}</span> : null}
                {d.contact ? (
                  <a className="call-card-phone" href={`tel:${d.contact}`}>{d.contact}</a>
                ) : (
                  <span>No phone</span>
                )}
                <span>
                  Last reached: {d.last_contact_date ? formatDateOnly(d.last_contact_date) : "never"}
                </span>
              </div>
              <div className="call-card-reasons">
                {reasons.map((r) => (
                  <span key={r} className="call-card-reason">{r}</span>
                ))}
              </div>
            </div>

            <div className="call-card-actions">
              <div className="call-card-field">
                <span className="mono">Call</span>
                <Button type="button" onClick={() => setLogging(d)} disabled={busyId === d.id}>
                  Log a call
                </Button>
              </div>

              <div className="call-card-field">
                <span className="mono">Follow up on</span>
                <div className="call-card-followup">
                  <input
                    type="date"
                    className="call-card-date"
                    min={today}
                    value={followUps[d.id] ?? d.next_follow_up ?? ""}
                    onChange={(e) => setFollowUps((f) => ({ ...f, [d.id]: e.target.value }))}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!followUps[d.id]}
                    onClick={() => handleSaveFollowUp(d)}
                  >
                    Save
                  </Button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {logging ? (
        <CallLogDialog
          key={logging.id}
          delegate={logging}
          today={today}
          saving={busyId === logging.id}
          onClose={() => setLogging(null)}
          onSave={(values) => handleLogCall(logging, values)}
        />
      ) : null}
    </div>
  );
}
