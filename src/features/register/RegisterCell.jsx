import { Check } from "lucide-react";
import { delegateStatusLabel, outcomeLabel } from "../../utils/statusFormat";
import "./RegisterCell.css";

// Status signal colours shared with the dashboard
const SIGNALS = {
  confirmed: { color: "#0b7a44", dot: "#0F9D58", bg: "rgba(15,157,88,0.1)" },
  soft_yes: { color: "#B45309", dot: "#F59E0B", bg: "rgba(245,158,11,0.14)" },
  cold: { color: "#475569", dot: "#64748B", bg: "rgba(100,116,139,0.12)" },
  no_response: { color: "#475569", dot: "#64748B", bg: "rgba(100,116,139,0.12)" },
  lost: { color: "#DC2626", dot: "#DC2626", bg: "rgba(220,38,38,0.1)" },
  rejected: { color: "#DC2626", dot: "#DC2626", bg: "rgba(220,38,38,0.1)" },
};
const NEUTRAL = { color: "#475569", dot: "#94a3b8", bg: "#f1f0ec" };

function SignalPill({ signal, children }) {
  const s = SIGNALS[signal] || NEUTRAL;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold"
      style={{ color: s.color, background: s.bg }}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: s.dot }} />
      {children}
    </span>
  );
}

export function StatusPill({ status }) {
  return <SignalPill signal={status}>{delegateStatusLabel(status)}</SignalPill>;
}

export function OutcomePill({ outcome }) {
  return <SignalPill signal={outcome}>{outcomeLabel(outcome) || "Logged"}</SignalPill>;
}

const EMPTY = <div className="flex min-h-9 items-center justify-center text-[13px] text-[#b5b3ad]">{"\u2014"}</div>;

function Filled({ outcome }) {
  return (
    <div className="flex min-h-9 items-center justify-center">
      <OutcomePill outcome={outcome} />
    </div>
  );
}

export function RegisterCell({
  isToday,
  readOnly,
  displayEntry,
  myEntry,
  onRequestTick,
  pendingTick,
  onSelectOutcome,
}) {
  if (!isToday || readOnly) {
    return displayEntry?.was_contacted ? <Filled outcome={displayEntry.outcome} /> : EMPTY;
  }

  if (myEntry?.was_contacted) {
    return <Filled outcome={myEntry.outcome} />;
  }

  if (pendingTick) {
    return (
      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#1D4ED8]">
          Outcome
          <select
            className="mt-1 block w-full min-w-[130px] cursor-pointer rounded-xl border border-[#1D4ED8]/40 bg-white px-2.5 py-1.5 text-[12.5px] font-medium normal-case tracking-normal text-[#111318] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            value=""
            autoFocus
            onChange={(e) => {
              const v = e.target.value;
              if (v) onSelectOutcome(v);
            }}
          >
            <option value="">Select</option>
            <option value="confirmed">Confirmed</option>
            <option value="soft_yes">Soft Yes</option>
            <option value="no_response">No Response</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
      </div>
    );
  }

  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={onRequestTick}
        className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#dcdad5] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#111318] shadow-[0_1px_2px_rgba(17,24,39,0.06)] transition-colors hover:border-[#15171b] hover:bg-[#15171b] hover:text-white"
      >
        <Check className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
        Tick
      </button>
    </div>
  );
}
