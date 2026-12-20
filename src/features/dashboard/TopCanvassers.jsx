import { useState } from "react";
import { Trophy } from "lucide-react";
import { PanelCard } from "./PanelCard";

const MODES = [
  { key: "confirmed", label: "By Confirmed", field: "confirmed_count" },
  { key: "contact", label: "By Contact", field: "contacts_total" },
];

export function TopCanvassers({ canvassers }) {
  const [mode, setMode] = useState("confirmed");
  const field = MODES.find((m) => m.key === mode).field;
  const list = [...(canvassers || [])].sort((a, b) => (b[field] || 0) - (a[field] || 0)).slice(0, 3);
  const max = list[0]?.[field] || 1;

  const tabs = (
    <div role="tablist" aria-label="Rank canvassers" className="flex rounded-full bg-[#eceef1] p-0.5">
      {MODES.map((m) => (
        <button
          key={m.key}
          type="button"
          role="tab"
          aria-selected={mode === m.key}
          onClick={() => setMode(m.key)}
          className={`cursor-pointer rounded-full border-0 px-3.5 py-1.5 text-[10.5px] font-medium transition-colors ${
            mode === m.key ? "bg-[#1b1d22] text-white shadow-sm" : "bg-transparent text-[#2a2d33] hover:text-[#111318]"
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );

  return (
    <PanelCard icon={<Trophy className="size-5" fill="currentColor" strokeWidth={2} />} title="Top Canvassers" aside={tabs} bodyClassName="px-3 pb-3">
      {list.length === 0 ? (
        <p className="m-0 px-2 py-6 text-sm text-[#5b6069]">No canvassing data yet.</p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
          {list.map((c, i) => {
            const pct = Math.round(((c[field] || 0) / max) * 100);
            const confirmRate = c.contacts_total > 0 ? Math.round((c.confirmed_count / c.contacts_total) * 100) : 0;
            return (
              <li key={c.user_id} className="grid grid-cols-[28px_1fr_auto_40px] items-center gap-4 rounded-xl bg-gradient-to-r from-[#f7f8f9] to-[#eef0f2] px-3 py-2">
                <span
                  className={`flex size-6 items-center justify-center rounded-full text-[10.5px] font-bold ${
                    i === 0 ? "bg-[#15171b] text-white" : "bg-[#dfe1e5] text-[#2a2d33]"
                  }`}
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-semibold text-[#111318]">{c.name}</div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#d5d8dc]">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#15171b] to-[#4a4e56]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <span className="text-[10.5px] text-[#2a2d33]">{confirmRate}% confirmed</span>
                <span className="text-right text-[15px] font-bold text-[#111318]">{c[field]}</span>
              </li>
            );
          })}
        </ol>
      )}
    </PanelCard>
  );
}
