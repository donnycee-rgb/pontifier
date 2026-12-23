import { RegisterCell, StatusPill } from "./RegisterCell";
import { RegisterCards } from "./RegisterCards";
import { formatDateOnly } from "../../utils/helpers";
import "./RegisterTable.css";

export function RegisterTable({
  dates,
  todayStr,
  delegates,
  pendingByDelegate,
  onRequestTick,
  onSelectOutcome,
  readOnly,
}) {
  return (
    <>
      <section
        aria-label="Daily contact sheet"
        className="flex min-h-[240px] flex-col overflow-hidden rounded-2xl border border-white/90 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.06),0_12px_28px_rgba(17,24,39,0.08)] max-[720px]:hidden"
      >
        <div className="max-h-[calc(100vh-320px)] min-h-[240px] overflow-auto [-webkit-overflow-scrolling:touch]">
          <table className="w-max min-w-full border-separate border-spacing-0 text-[13px] tabular-nums">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-[4] min-w-[240px] border-b border-r border-[#2a2d33] bg-[#15171b] px-4 py-3 text-left text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/80"
                >
                  Delegate
                </th>
                {dates.map((d) => {
                  const isToday = d === todayStr;
                  return (
                    <th
                      key={d}
                      scope="col"
                      className={`sticky top-0 z-[3] min-w-[130px] border-b border-r px-3 py-2.5 text-center font-mono text-[11px] font-medium ${
                        isToday
                          ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                          : "border-[#2a2d33] bg-[#15171b] text-white/70"
                      }`}
                    >
                      {isToday ? (
                        <span className="mx-auto mb-1 block w-max rounded-full bg-white/20 px-2 text-[9.5px] font-bold uppercase leading-[1.6] tracking-[0.08em] text-white">
                          Today
                        </span>
                      ) : null}
                      {formatDateOnly(d)}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {delegates.map((del) => (
                <tr key={del.id} className="group">
                  <td className="sticky left-0 z-[2] border-b border-r border-[#ecebe7] bg-white px-4 py-2.5 align-middle transition-colors group-hover:bg-[#F6F5F2]">
                    <div className="text-[14px] font-semibold leading-tight text-[#111318] [overflow-wrap:anywhere]">
                      {del.name}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {del.college ? (
                        <span className="rounded-md bg-[#15171b] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white">
                          {del.college}
                        </span>
                      ) : null}
                      <StatusPill status={del.status} />
                    </div>
                  </td>
                  {dates.map((d) => {
                    const isToday = d === todayStr;
                    const entry = del.entries?.[d] || null;
                    const myEntry =
                      isToday && entry?.has_my_entry
                        ? { was_contacted: true, outcome: entry.outcome }
                        : null;
                    return (
                      <td
                        key={`${del.id}-${d}`}
                        className={`border-b border-r border-[#ecebe7] px-3 py-2 align-middle transition-colors ${
                          isToday ? "bg-[#1D4ED8]/[0.04] group-hover:bg-[#1D4ED8]/[0.08]" : "group-hover:bg-[#F6F5F2]"
                        }`}
                      >
                        <RegisterCell
                          isToday={isToday}
                          readOnly={readOnly}
                          displayEntry={entry}
                          myEntry={myEntry}
                          pendingTick={pendingByDelegate[del.id]}
                          onRequestTick={() => onRequestTick(del.id)}
                          onSelectOutcome={(outcome) => onSelectOutcome(del.id, outcome)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {delegates.length === 0 ? (
            <p className="m-0 px-6 py-10 text-center text-[13.5px] leading-relaxed text-[#5b6069]">No delegates in view.</p>
          ) : null}
        </div>
      </section>
      <RegisterCards
        dates={dates}
        todayStr={todayStr}
        delegates={delegates}
        pendingByDelegate={pendingByDelegate}
        onRequestTick={onRequestTick}
        onSelectOutcome={onSelectOutcome}
        readOnly={readOnly}
      />
    </>
  );
}
