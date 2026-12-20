import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Check } from "lucide-react";
import { setFollowUpDate } from "../../services/delegates.service.js";
import { useDelegatesQuery, useDelegatesLiveSync, DELEGATES_KEY, patchDelegateRow } from "../../hooks/useDelegatesQuery";
import { submitContact, sendOrQueue, flushOutbox, getPendingCount, subscribeOutbox } from "../../services/outbox.js";
import { buildCallList } from "../../utils/priority";
import { todayYmd, formatDateOnly } from "../../utils/helpers";
import { delegateStatusLabel } from "../../utils/statusFormat";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { CallLogDialog } from "./CallLogDialog";
import "./CallList.css";
import { LogoLoader } from "../../components/ui/LogoLoader";

const SHOW_LIMIT = 50;
const NO_DELEGATES = [];

const REACHED_WINDOWS = [
  { value: "any", label: "Any time" },
  { value: "never", label: "Never reached" },
  { value: "3", label: "Not reached in 3+ days" },
  { value: "7", label: "Not reached in 7+ days" },
];

function statusVariant(s) {
  if (s === "confirmed") return "success";
  if (s === "soft_yes") return "warning";
  if (s === "lost" || s === "cold") return "danger";
  return "muted";
}

// Whole days between a YYYY-MM-DD date and today; Infinity when the date is missing
function daysSince(ymd, today) {
  if (!ymd) return Infinity;
  return Math.round(
    (new Date(`${today}T12:00:00`) - new Date(`${ymd}T12:00:00`)) / 86400000
  );
}

export function CallListPage() {
  const queryClient = useQueryClient();
  const { data, isPending, error: loadError } = useDelegatesQuery({});
  const delegates = data ?? NO_DELEGATES;
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(getPendingCount());
  const [busyId, setBusyId] = useState(null);
  const [doneIds, setDoneIds] = useState(() => new Set()); // logged offline, hidden until synced
  const [followUps, setFollowUps] = useState({}); // draft dates per delegate
  const [logging, setLogging] = useState(null); // delegate whose call dialog is open
  const [search, setSearch] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reachedFilter, setReachedFilter] = useState("any");
  const [copiedId, setCopiedId] = useState(null);
  const today = todayYmd();

  // Refreshes in the background: the current list stays on screen until the new data arrives.
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: DELEGATES_KEY }),
    [queryClient]
  );

  useEffect(() => subscribeOutbox(setPending), []);

  useDelegatesLiveSync();

  const ranked = useMemo(
    () => buildCallList(delegates.filter((d) => !doneIds.has(d.id)), today, Infinity),
    [delegates, doneIds, today]
  );
  // Options for the college filter come from the delegates actually on the list
  const collegeOptions = useMemo(() => {
    const codes = new Set();
    for (const { delegate } of ranked) if (delegate.college_code) codes.add(delegate.college_code);
    return [...codes].sort();
  }, [ranked]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ranked.filter(({ delegate: d }) => {
      if (q && !`${d.name} ${d.reg_number || ""} ${d.contact || ""}`.toLowerCase().includes(q)) return false;
      if (collegeFilter !== "all" && d.college_code !== collegeFilter) return false;
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (reachedFilter !== "any") {
        const gap = daysSince(d.last_contact_date, today);
        if (reachedFilter === "never" && d.last_contact_date) return false;
        if (reachedFilter === "3" && !(gap >= 3)) return false;
        if (reachedFilter === "7" && !(gap >= 7)) return false;
      }
      return true;
    });
  }, [ranked, search, collegeFilter, statusFilter, reachedFilter, today]);

  const items = filtered.slice(0, SHOW_LIMIT);
  const filtersOn = search || collegeFilter !== "all" || statusFilter !== "all" || reachedFilter !== "any";

  async function handleCopy(delegate) {
    try {
      await navigator.clipboard.writeText(delegate.contact);
      setCopiedId(delegate.id);
      setTimeout(() => setCopiedId((id) => (id === delegate.id ? null : id)), 1500);
    } catch {
      setError("Could not copy the number. Select it and copy manually.");
    }
  }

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
      let followQueued = false;
      if (followUp && followUp !== (delegate.next_follow_up || null)) {
        const r = await sendOrQueue(
          { kind: "follow_up", delegateId: delegate.id, value: followUp },
          () => setFollowUpDate(delegate.id, followUp)
        );
        followQueued = r.queued;
      }
      if (result.queued || followQueued) {
        setDoneIds((s) => new Set(s).add(delegate.id));
        setNotice(`Saved offline: ${delegate.name}. It will sync when you are back online.`);
        return;
      }
      setNotice(
        `Logged: ${delegate.name}${followUp ? `. Follow up on ${formatDateOnly(followUp)}` : ""}`
      );
      // Show the call on the list now; the server's copy follows in the background
      patchDelegateRow(queryClient, { id: delegate.id, last_contact_date: today });
      refresh();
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
      const r = await sendOrQueue({ kind: "follow_up", delegateId: delegate.id, value }, () =>
        setFollowUpDate(delegate.id, value)
      );
      patchDelegateRow(queryClient, { id: delegate.id, next_follow_up: value });
      if (r.queued) {
        setFollowUps((f) => {
          const next = { ...f };
          delete next[delegate.id];
          return next;
        });
        setNotice(`Saved offline: follow-up for ${delegate.name} will sync when you are back online.`);
        return;
      }
      setFollowUps((f) => {
        const next = { ...f };
        delete next[delegate.id];
        return next;
      });
      setNotice(`Follow-up set for ${delegate.name}: ${formatDateOnly(value)}`);
      await refresh();
    } catch (e) {
      setError(e.message || "Could not save follow-up");
    }
  }

  async function handleSync() {
    setError("");
    const r = await flushOutbox();
    setDoneIds(new Set());
    setNotice(`Synced ${r.sent} contact(s).${r.dropped ? ` ${r.dropped} rejected by the server.` : ""}${r.remaining ? ` ${r.remaining} still waiting.` : ""}`);
    await refresh();
  }

  return (
    <div className="call-list-page">
      <div className="call-list-header">
        <div>
          <h1 className="page-title">Call list</h1>
          <p className="page-sub mono">
            {formatDateOnly(today)} · {filtered.length} to call
            {filtered.length > SHOW_LIMIT ? ` · showing the top ${SHOW_LIMIT}` : ""}
            {filtersOn && filtered.length !== ranked.length ? ` · of ${ranked.length}` : ""}
          </p>
        </div>
        <div className="call-list-header-actions">
          <Button variant="ghost" type="button" onClick={refresh}>Refresh</Button>
        </div>
      </div>

      <div className="call-list-toolbar panel">
        <input
          type="search"
          className="call-list-search"
          placeholder="Search name, reg number or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search delegates"
        />
        <label className="call-list-filter">
          <span className="mono">College</span>
          <select value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)}>
            <option value="all">All</option>
            {collegeOptions.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>
        </label>
        <label className="call-list-filter">
          <span className="mono">Status</span>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="soft_yes">Soft Yes</option>
            <option value="cold">Cold</option>
            <option value="confirmed">Confirmed</option>
            <option value="lost">Lost</option>
          </select>
        </label>
        <label className="call-list-filter">
          <span className="mono">Last reached</span>
          <select value={reachedFilter} onChange={(e) => setReachedFilter(e.target.value)}>
            {REACHED_WINDOWS.map((w) => (
              <option key={w.value} value={w.value}>{w.label}</option>
            ))}
          </select>
        </label>
      </div>

      {pending > 0 ? (
        <div className="call-list-banner call-list-banner--warn">
          <span>{pending} contact(s) saved offline, waiting to sync.</span>
          <Button type="button" onClick={handleSync}>Sync now</Button>
        </div>
      ) : null}

      {notice ? <p className="call-list-notice">{notice}</p> : null}
      {error || loadError ? <p className="login-error">{error || loadError.message}</p> : null}
      {isPending ? <LogoLoader size={44} /> : null}

      {!isPending && items.length === 0 ? (
        <div className="call-list-empty card">
          {ranked.length === 0
            ? "Nobody left to call right now. Delegates you have already reached today, confirmed and lost delegates, and follow-ups scheduled for later are hidden."
            : "No delegates match these filters."}
        </div>
      ) : null}

      <div className="call-list">
        {items.map(({ delegate: d, reasons }) => {
          // The recency label already says when they were last reached, so drop the duplicate reason
          const extraReasons = reasons.filter((r) => !r.startsWith("Last reached"));
          return (
            <article key={d.id} className="call-card card">
              <div className="call-card-top">
                <div className="call-card-id">
                  <span className="call-card-name">{d.name}</span>
                  <span className="call-card-college mono">{d.college_code || "—"}</span>
                </div>
                <Badge variant={statusVariant(d.status)}>{delegateStatusLabel(d.status)}</Badge>
              </div>

              <div className="call-card-meta mono">
                {d.reg_number ? <span>{d.reg_number}</span> : null}
                {d.contact ? (
                  <button
                    type="button"
                    className="call-card-phone"
                    onClick={() => handleCopy(d)}
                    title="Copy phone number"
                  >
                    {copiedId === d.id ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedId === d.id ? "Copied" : d.contact}</span>
                  </button>
                ) : (
                  <span>No phone</span>
                )}
                <span className="call-card-recency">
                  {d.last_contact_date ? `Last reached ${formatDateOnly(d.last_contact_date)}` : "Never reached"}
                </span>
              </div>

              {extraReasons.length ? (
                <div className="call-card-reasons">
                  {extraReasons.map((r) => (
                    <span key={r} className="call-card-reason">{r}</span>
                  ))}
                </div>
              ) : null}

              <div className="call-card-actions">
                <Button type="button" onClick={() => setLogging(d)} disabled={busyId === d.id}>
                  Log a call
                </Button>
                <div className="call-card-followup">
                  <input
                    type="date"
                    className="call-card-date"
                    min={today}
                    aria-label={`Follow-up date for ${d.name}`}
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
            </article>
          );
        })}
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
