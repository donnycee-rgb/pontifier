import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Check, Phone, PhoneOff, RefreshCw, Search, Snowflake, Star, CalendarClock, CloudUpload } from "lucide-react";
import { setFollowUpDate } from "../../services/delegates.service.js";
import { useDelegatesQuery, useDelegatesLiveSync, DELEGATES_KEY, patchDelegateRow } from "../../hooks/useDelegatesQuery";
import { submitContact, sendOrQueue, flushOutbox, getPendingCount, subscribeOutbox } from "../../services/outbox.js";
import { buildCallList } from "../../utils/priority";
import { todayYmd, formatDateOnly } from "../../utils/helpers";
import { delegateStatusLabel } from "../../utils/statusFormat";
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

// Status signal colours shared with the dashboard
const STATUS_STYLES = {
  confirmed: { color: "#0F9D58", bg: "rgba(15,157,88,0.1)" },
  soft_yes: { color: "#B45309", dot: "#F59E0B", bg: "rgba(245,158,11,0.14)" },
  cold: { color: "#475569", dot: "#64748B", bg: "rgba(100,116,139,0.12)" },
  lost: { color: "#DC2626", bg: "rgba(220,38,38,0.1)" },
};

function StatusPill({ status }) {
  const s = STATUS_STYLES[status] || { color: "#475569", dot: "#94a3b8", bg: "#f1f0ec" };
  return (
    <span
      data-variant={statusVariant(status)}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
      style={{ color: s.color, background: s.bg }}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: s.dot || s.color }} />
      {delegateStatusLabel(status)}
    </span>
  );
}

const FIELD =
  "w-full rounded-xl border border-[#dcdad5] bg-white px-3 py-2 text-[13px] text-[#111318] transition-colors focus:border-[#2a2d33] focus:outline-none focus:ring-2 focus:ring-[#2a2d33]/10";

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
    <div className="call-list-page flex flex-col gap-4">
      <div className="call-list-header">
        <div>
          <h1 className="page-title">Call list</h1>
          <p className="page-sub">
            {formatDateOnly(today)} {"\u2022"} {filtered.length} to call
            {filtered.length > SHOW_LIMIT ? ` \u2022 showing the top ${SHOW_LIMIT}` : ""}
            {filtersOn && filtered.length !== ranked.length ? ` \u2022 of ${ranked.length}` : ""}
          </p>
        </div>
        <div className="call-list-header-actions">
          <Button variant="ghost" type="button" onClick={refresh}>Refresh</Button>
        </div>
      </div>

      <div className="call-list-toolbar flex flex-wrap items-end gap-3 rounded-2xl border border-white/90 bg-gradient-to-b from-white to-[#f4f5f7] p-3 shadow-[0_1px_2px_rgba(17,24,39,0.06),0_12px_28px_rgba(17,24,39,0.08)] md:p-4">
        <label className="relative min-w-0 flex-[1_1_100%] md:flex-[1_1_260px]">
          <span className="sr-only">Search delegates</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#5b6069]" />
          <input
            type="search"
            className={`${FIELD} pl-9`}
            placeholder="Search name, reg number or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search delegates"
          />
        </label>
        {[
          ["College", collegeFilter, setCollegeFilter, [["all", "All"], ...collegeOptions.map((c) => [c, c])]],
          ["Status", statusFilter, setStatusFilter, [["all", "All"], ["soft_yes", "Soft Yes"], ["cold", "Cold"], ["confirmed", "Confirmed"], ["lost", "Lost"]]],
          ["Last reached", reachedFilter, setReachedFilter, REACHED_WINDOWS.map((w) => [w.value, w.label])],
        ].map(([label, value, setValue, options]) => (
          <label key={label} className="flex min-w-0 flex-1 flex-col gap-1 md:min-w-[150px] md:flex-none">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5b6069]">{label}</span>
            <select value={value} onChange={(e) => setValue(e.target.value)} className={FIELD}>
              {options.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {pending > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-[13px] font-medium text-[#92400e]">
          <span className="flex items-center gap-2">
            <CloudUpload className="size-4" aria-hidden="true" />
            {pending} contact(s) saved offline, waiting to sync.
          </span>
          <button
            type="button"
            onClick={handleSync}
            className="cursor-pointer rounded-full border-0 bg-[#15171b] px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-[#2a2d33]"
          >
            Sync now
          </button>
        </div>
      ) : null}

      {notice ? (
        <p className="m-0 rounded-xl border border-[#0F9D58]/25 bg-[#0F9D58]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#0b7a44]">{notice}</p>
      ) : null}
      {error || loadError ? <p className="login-error">{error || loadError.message}</p> : null}
      {isPending ? <LogoLoader size={44} /> : null}

      {!isPending && items.length === 0 ? (
        <div className="rounded-2xl border border-white/90 bg-white px-6 py-8 text-center text-[13.5px] leading-relaxed text-[#5b6069] shadow-[0_1px_2px_rgba(17,24,39,0.06),0_12px_28px_rgba(17,24,39,0.08)]">
          {ranked.length === 0
            ? "Nobody left to call right now. Delegates you have already reached today, confirmed and lost delegates, and follow-ups scheduled for later are hidden."
            : "No delegates match these filters."}
        </div>
      ) : null}

      <div className="call-list grid grid-cols-1 gap-3 xl:grid-cols-2">
        {items.map(({ delegate: d, reasons }) => {
          // The recency label already says when they were last reached, so drop the duplicate reason
          // The status pill and the "Last reached" line already say these, so don't repeat them as tags
          const SHOWN_ELSEWHERE = ["Soft yes", "Cold", "Never contacted"];
          const extraReasons = reasons.filter((r) => !r.startsWith("Last reached") && !SHOWN_ELSEWHERE.includes(r));
          return (
            <article
              key={d.id}
              className="call-card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-b from-white to-[#f7f7f6] shadow-[0_1px_2px_rgba(17,24,39,0.06),0_12px_28px_rgba(17,24,39,0.08)]"
            >
              <div className="flex flex-col gap-2.5 px-4 pb-3 pt-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-2">
                    <span className="text-[15px] font-bold leading-tight tracking-tight text-[#111318] [overflow-wrap:anywhere]">{d.name}</span>
                    <span className="rounded-md bg-[#15171b] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white">{d.college_code || "\u2014"}</span>
                  </div>
                  <StatusPill status={d.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] tabular-nums text-[#5b6069]">
                  {d.reg_number ? <span className="font-mono">{d.reg_number}</span> : null}
                  {d.contact ? (
                    <button
                      type="button"
                      onClick={() => handleCopy(d)}
                      title="Copy phone number"
                      className="-ml-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-[12.5px] font-semibold text-[#111318] transition-colors hover:border-[#e6e4df] hover:bg-[#F6F5F2]"
                    >
                      {copiedId === d.id ? <Check size={13} className="text-[#0F9D58]" /> : <Copy size={13} />}
                      <span className={copiedId === d.id ? "text-[#0F9D58]" : ""}>{copiedId === d.id ? "Copied" : d.contact}</span>
                    </button>
                  ) : (
                    <span>No phone</span>
                  )}
                  <span className={d.last_contact_date ? "" : "font-semibold text-[#1D4ED8]"}>
                    {d.last_contact_date ? `Last reached ${formatDateOnly(d.last_contact_date)}` : "Never reached"}
                  </span>
                </div>

                {extraReasons.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {extraReasons.map((r) => (
                      <span key={r} className="rounded-full border border-[#e6e4df] bg-[#F6F5F2] px-2 py-0.5 text-[11px] font-medium text-[#2a2d33]">{r}</span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#eeece8] bg-[#F6F5F2]/70 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setLogging(d)}
                  disabled={busyId === d.id}
                  className="flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-[#15171b] px-4 py-2 text-[12px] font-semibold text-white shadow-[0_4px_10px_rgba(0,0,0,0.2)] transition-colors hover:bg-[#2a2d33] disabled:opacity-60"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  Log a call
                </button>
                <div className="flex min-w-0 items-center gap-1.5">
                  <CalendarClock className="size-4 shrink-0 text-[#5b6069]" aria-hidden="true" />
                  <input
                    type="date"
                    className={`${FIELD} w-auto min-w-[9.5rem] shrink py-1.5`}
                    min={today}
                    aria-label={`Follow-up date for ${d.name}`}
                    value={followUps[d.id] ?? d.next_follow_up ?? ""}
                    onChange={(e) => setFollowUps((f) => ({ ...f, [d.id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    disabled={!followUps[d.id]}
                    onClick={() => handleSaveFollowUp(d)}
                    className="shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-[#2a2d33] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#111318] transition-colors hover:bg-[#15171b] hover:text-white disabled:cursor-not-allowed disabled:border-[#dcdad5] disabled:text-[#9aa0a8] disabled:hover:bg-white"
                  >
                    Save
                  </button>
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
