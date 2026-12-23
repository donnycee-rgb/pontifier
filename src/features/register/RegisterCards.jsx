import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { RegisterCell, StatusPill, OutcomePill } from "./RegisterCell";
import { formatDateOnly } from "../../utils/helpers";
import "./RegisterCards.css";

const CARD =
  "flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-b from-white to-[#f7f7f6] shadow-[0_1px_2px_rgba(17,24,39,0.06),0_12px_28px_rgba(17,24,39,0.08)]";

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
    <div className="hidden flex-col gap-3 max-[720px]:flex">
      {delegates.map((del) => {
        const entry = del.entries?.[todayStr] || null;
        const myEntry = entry?.has_my_entry ? { was_contacted: true, outcome: entry.outcome } : null;
        const lastReached = newestFirst.find((d) => del.entries?.[d]?.was_contacted);

        return (
          <article key={del.id} className={CARD}>
            <button
              type="button"
              onClick={() => setOpenId(del.id)}
              className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 pb-3 pt-3.5 text-left"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="flex items-start justify-between gap-2">
                  <span className="text-[15px] font-bold leading-tight tracking-tight text-[#111318] [overflow-wrap:anywhere]">
                    {del.name}
                  </span>
                  <StatusPill status={del.status} />
                </span>
                <span className="flex flex-wrap items-center gap-2 text-[11.5px] tabular-nums text-[#5b6069]">
                  {del.college ? (
                    <span className="rounded-md bg-[#15171b] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white">
                      {del.college}
                    </span>
                  ) : null}
                  <span>{lastReached ? `Last reached ${formatDateOnly(lastReached)}` : "Not reached yet"}</span>
                </span>
              </span>
              <ChevronRight className="size-[18px] shrink-0 text-[#5b6069]" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-between gap-3 border-t border-[#ecebe7] bg-[#1D4ED8]/[0.04] px-4 py-2.5">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#1D4ED8]">Today</span>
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

      {delegates.length === 0 ? (
        <p className={`${CARD} m-0 px-6 py-8 text-center text-[13.5px] leading-relaxed text-[#5b6069]`}>No delegates in view.</p>
      ) : null}

      <Modal open={Boolean(openDelegate)} onClose={() => setOpenId(null)} title={openDelegate?.name || ""}>
        {openDelegate ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {openDelegate.college ? (
                <span className="rounded-md bg-[#15171b] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white">
                  {openDelegate.college}
                </span>
              ) : null}
              <StatusPill status={openDelegate.status} />
            </div>
            <ul className="m-0 flex list-none flex-col overflow-hidden rounded-2xl border border-[#ecebe7] p-0">
              {newestFirst.map((d) => {
                const e = openDelegate.entries?.[d];
                const isToday = d === todayStr;
                return (
                  <li
                    key={d}
                    className={`flex items-center justify-between gap-3 border-b border-[#ecebe7] px-3.5 py-2.5 last:border-b-0 ${
                      isToday ? "bg-[#1D4ED8]/[0.05]" : "bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-mono text-[12px] tabular-nums text-[#2a2d33]">
                      {formatDateOnly(d)}
                      {isToday ? (
                        <span className="rounded-full bg-[#1D4ED8] px-2 font-sans text-[9.5px] font-bold uppercase leading-[1.6] tracking-[0.08em] text-white">
                          Today
                        </span>
                      ) : null}
                    </span>
                    {e?.was_contacted ? (
                      <OutcomePill outcome={e.outcome} />
                    ) : (
                      <span className="text-[12px] text-[#94a3b8]">Not contacted</span>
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
