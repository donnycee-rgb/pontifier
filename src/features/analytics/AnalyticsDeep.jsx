import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../services/api.js";
import { PanelCard } from "../dashboard/PanelCard";
import { Target, GitBranch, Clock, Gauge, MessageSquare } from "lucide-react";

// Deep analytics: every number comes from /dashboard/* endpoints. Nothing is hardcoded here.

function unwrap(res) {
  const b = res.data;
  if (!b?.success) throw new Error(b?.message || "Request failed");
  return b.data;
}

function useDeep(key, path) {
  return useQuery({
    queryKey: ["analytics", key],
    queryFn: async () => unwrap(await api.get(path)),
    staleTime: 60_000,
  });
}

const n = (v) => (v == null || Number.isNaN(Number(v)) ? 0 : Number(v));
const pctText = (v) => (v == null ? "—" : `${v}%`);
const fmt = (v) => n(v).toLocaleString("en-KE");

const CHANNEL_LABEL = { call: "Call", whatsapp: "WhatsApp", in_person: "In person" };
const OBJECTION_LABEL = {
  none: "No objection",
  exams_timetables: "Exams and timetables",
  fees_finance: "Fees and finance",
  undecided: "Undecided",
  rival_lean: "Leaning to rival",
  other: "Other",
};
const STATUS_LABEL = { soft_yes: "Soft yes", cold: "Cold", confirmed: "Confirmed", lost: "Lost" };
const BUCKETS = ["0-2d", "3-6d", "7-13d", "14+d"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const BLOCKS = [0, 1, 2, 3, 4, 5, 6, 7];

function EmptyState({ children }) {
  return <p className="analytics-empty">{children}</p>;
}

function Tile({ label, value, hint }) {
  return (
    <div className="analytics-tile">
      <span className="analytics-tile-label">{label}</span>
      <span className="analytics-tile-value">{value}</span>
      {hint ? <span className="analytics-tile-hint">{hint}</span> : null}
    </div>
  );
}

// ---------- 1. Election math ----------

export function ElectionMathSection() {
  const q = useDeep("election-math", "/dashboard/election-math");
  const d = q.data;

  const [now] = useState(() => Date.now());
  const daysToElection = useMemo(() => {
    if (!d?.config?.election_date) return null;
    const ms = new Date(d.config.election_date + "T00:00:00").getTime() - now;
    return Math.ceil(ms / 86400000);
  }, [d, now]);

  if (q.isPending) return null;
  if (q.error) return null;

  const t = d.totals;
  const gapToMajority = d.config.majority_threshold - t.persuadable_ceiling;
  const hasDelegates = t.electorate > 0;

  return (
    <PanelCard
      className="analytics-section analytics-span-full"
      tone="dark"
      icon={<Target className="size-5" strokeWidth={2.4} />}
      title="Election math"
      sub="Majority target, safe base, and how much a defection would cost"
      bodyClassName="p-4"
    >
      {!hasDelegates ? (
        <EmptyState>No delegates yet. Add delegates to see the majority maths.</EmptyState>
      ) : (
        <div className="analytics-stack">
          <div className="analytics-tiles">
            <Tile
              label="Majority target"
              value={fmt(d.config.majority_threshold)}
              hint={`of ${fmt(t.electorate)} delegates${d.config.majority_is_custom ? "" : " (auto)"}`}
            />
            <Tile label="Safe base" value={fmt(t.safe_base)} hint={`${t.safe_pct}% confirmed`} />
            <Tile label="Persuadable ceiling" value={fmt(t.persuadable_ceiling)} hint={`${t.ceiling_pct}% confirmed plus soft yes`} />
            <Tile
              label={gapToMajority > 0 ? "Short of majority" : "Clear of majority"}
              value={fmt(Math.abs(gapToMajority))}
              hint={daysToElection != null ? `${daysToElection} days to election` : "Set an election date in campaign settings"}
            />
          </div>

          <div className="analytics-two">
            <div>
              <h4 className="analytics-subhead">Defection sensitivity</h4>
              <table className="analytics-mini">
                <thead>
                  <tr>
                    <th>Defection</th>
                    <th className="num">Safe base holds</th>
                    <th className="num">Ceiling holds</th>
                    <th>Majority</th>
                  </tr>
                </thead>
                <tbody>
                  {d.scenarios.map((s) => (
                    <tr key={s.discount}>
                      <td>{s.discount}%</td>
                      <td className="num">{fmt(s.safe)}</td>
                      <td className="num">{fmt(s.holding)}</td>
                      <td>{s.reaches_majority ? "Holds" : "Falls short"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="analytics-note">Each row removes that share of confirmed and soft-yes support, then checks the majority.</p>
            </div>

            <div>
              <h4 className="analytics-subhead">Delegate share against confirmed share, by college</h4>
              <ul className="analytics-share-list">
                {d.colleges.map((c) => (
                  <li key={c.id}>
                    <span className="analytics-share-name">{c.code}</span>
                    <span className="analytics-share-bars" aria-hidden="true">
                      <span className="analytics-share-bar analytics-share-bar--delegates" style={{ width: `${c.delegate_share}%` }} />
                      <span className="analytics-share-bar analytics-share-bar--confirmed" style={{ width: `${c.confirmed_share}%` }} />
                    </span>
                    <span className="analytics-share-gap num">
                      {c.gap > 0 ? `+${c.gap}` : c.gap} pts
                    </span>
                  </li>
                ))}
              </ul>
              <p className="analytics-note">A positive gap means the college holds more delegates than its share of confirmations.</p>
            </div>
          </div>

          {d.milestones.length ? (
            <div>
              <h4 className="analytics-subhead">Milestones</h4>
              <ol className="analytics-milestones">
                {d.milestones.map((m) => (
                  <li key={m.id}>
                    <span className="analytics-milestone-date">{m.occurs_on}</span>
                    <span>{m.label}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      )}
    </PanelCard>
  );
}

// ---------- 2. Pipeline transition and decay ----------

export function PipelineSection() {
  const q = useDeep("pipeline", "/dashboard/pipeline");
  const d = q.data;

  const agingGrid = useMemo(() => {
    if (!d) return null;
    const cell = (status, bucket) => d.aging.find((a) => a.status === status && a.bucket === bucket)?.delegates ?? 0;
    return ["soft_yes", "cold"].map((status) => ({
      status,
      cells: BUCKETS.map((b) => ({ bucket: b, value: cell(status, b) })),
      total: BUCKETS.reduce((acc, b) => acc + cell(status, b), 0),
    }));
  }, [d]);

  if (q.isPending || q.error) return null;

  const maxMoves = Math.max(1, ...d.transitions.map((t) => t.moves));
  const maxAging = Math.max(1, ...agingGrid.flatMap((r) => r.cells.map((c) => c.value)));

  return (
    <PanelCard
      className="analytics-section analytics-span-full"
      tone="light"
      icon={<GitBranch className="size-5" strokeWidth={2.4} />}
      title="Pipeline movement and decay"
      sub="How delegates move between statuses, how long open delegates have gone untouched, and what each extra touch yields"
      bodyClassName="p-4"
    >
      <div className="analytics-two">
        <div>
          <h4 className="analytics-subhead">Status movement</h4>
          {d.transitions.length ? (
            <ul className="analytics-rows">
              {d.transitions.map((t) => (
                <li key={`${t.from}-${t.to}`}>
                  <span className="analytics-row-label">
                    {STATUS_LABEL[t.from] || t.from} to {STATUS_LABEL[t.to] || t.to}
                  </span>
                  <span className="analytics-row-bar" aria-hidden="true">
                    <span style={{ width: `${(t.moves / maxMoves) * 100}%` }} />
                  </span>
                  <span className="analytics-row-value num">{fmt(t.moves)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No status changes recorded yet.</EmptyState>
          )}
        </div>

        <div>
          <h4 className="analytics-subhead">Days since last real contact, open delegates</h4>
          <table className="analytics-mini">
            <thead>
              <tr>
                <th>Status</th>
                {BUCKETS.map((b) => (
                  <th key={b} className="num">{b}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {agingGrid.map((row) => (
                <tr key={row.status}>
                  <td>{STATUS_LABEL[row.status]}</td>
                  {row.cells.map((c) => (
                    <td key={c.bucket} className="num">
                      <span
                        className="analytics-heat"
                        style={{ background: `rgba(17,19,24,${c.value ? 0.08 + (c.value / maxAging) * 0.6 : 0})`, color: c.value / maxAging > 0.5 ? "#ffffff" : "#111318" }}
                      >
                        {fmt(c.value)}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="analytics-note">Counted from each delegate's latest real contact. Delegates never reached count from when they were added.</p>
        </div>
      </div>

      <div className="analytics-block">
        <h4 className="analytics-subhead">Yield by number of touches</h4>
        {d.touch_yield.length ? (
          <table className="analytics-mini analytics-mini--wide">
            <thead>
              <tr>
                <th>Times reached</th>
                <th className="num">Delegates</th>
                <th className="num">Confirmed</th>
                <th className="num">Yield</th>
              </tr>
            </thead>
            <tbody>
              {d.touch_yield.map((r) => (
                <tr key={r.bucket}>
                  <td>{r.bucket}</td>
                  <td className="num">{fmt(r.delegates)}</td>
                  <td className="num">{fmt(r.confirmed)}</td>
                  <td className="num">{pctText(r.yield_pct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState>No contacts logged yet, so touch yield can't be worked out.</EmptyState>
        )}
      </div>
    </PanelCard>
  );
}

// ---------- 3. Timing, coverage and follow-up SLA ----------

export function TimingSection() {
  const q = useDeep("timing", "/dashboard/timing");
  const d = q.data;

  const grid = useMemo(() => {
    if (!d) return null;
    const find = (dow, block) => d.heatmap.find((h) => h.dow === dow && h.block === block);
    return BLOCKS.map((block) => ({
      block,
      cells: DAYS.map((_, dow) => find(dow, block) || { contacts: 0, confirmed: 0, confirm_pct: 0 }),
    }));
  }, [d]);

  if (q.isPending || q.error) return null;

  const hasHeat = d.heatmap.length > 0;
  const riskLabel = { single: "One canvasser only", concentrated: "Concentrated", ok: "Spread" };

  return (
    <>
      <PanelCard
        className="analytics-section analytics-span-full"
        tone="dark"
        icon={<Clock className="size-5" strokeWidth={2.4} />}
        title="Timing and confirmation heatmap"
        sub="Confirmation rate by weekday and 3-hour block, Nairobi time"
        bodyClassName="p-4"
      >
        {hasHeat ? (
          <div className="analytics-heatgrid-wrap">
            <table className="analytics-heatgrid">
              <thead>
                <tr>
                  <th />
                  {DAYS.map((day) => (
                    <th key={day}>{day}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.map((row) => (
                  <tr key={row.block}>
                    <th scope="row">{String(row.block * 3).padStart(2, "0")}:00</th>
                    {row.cells.map((c, i) => (
                      <td key={i}>
                        {c.contacts > 0 ? (
                          <span
                            className="analytics-heatcell"
                            title={`${c.confirmed} confirmed of ${c.contacts} contacts`}
                            style={{ background: `rgba(17,19,24,${0.06 + (c.confirm_pct / 100) * 0.75})`, color: c.confirm_pct > 45 ? "#ffffff" : "#111318" }}
                          >
                            {c.confirm_pct}%
                          </span>
                        ) : (
                          <span className="analytics-heatcell analytics-heatcell--empty">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>No timed contacts yet. Each cell fills in as contacts are logged.</EmptyState>
        )}
      </PanelCard>

      <PanelCard
        className="analytics-section"
        tone="light"
        icon={<Gauge className="size-5" strokeWidth={2.4} />}
        title="Coverage risk by college"
        sub="Flags colleges that depend on one canvasser or on one person's share of contacts"
        bodyClassName="p-4"
      >
        {d.coverage.length ? (
          <table className="analytics-mini analytics-mini--wide">
            <thead>
              <tr>
                <th>College</th>
                <th className="num">Canvassers</th>
                <th className="num">Contacts</th>
                <th className="num">Top share</th>
                <th>Risk</th>
              </tr>
            </thead>
            <tbody>
              {d.coverage.map((c) => (
                <tr key={c.id}>
                  <td>{c.code}</td>
                  <td className="num">{fmt(c.canvassers)}</td>
                  <td className="num">{fmt(c.total_contacts)}</td>
                  <td className="num">{pctText(c.top_share)}</td>
                  <td>
                    <span className={`analytics-pill analytics-pill--${c.risk}`}>{riskLabel[c.risk]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState>No colleges yet.</EmptyState>
        )}
      </PanelCard>

      <PanelCard
        className="analytics-section"
        tone="light"
        icon={<Clock className="size-5" strokeWidth={2.4} />}
        title="Follow-up on time"
        sub="Open delegates whose follow-up date has passed, and whether they were reached since"
        bodyClassName="p-4"
      >
        <div className="analytics-tiles analytics-tiles--two">
          <Tile label="Follow-ups due" value={fmt(d.follow_up.due)} hint="Open delegates with a due date that has arrived" />
          <Tile label="Overdue" value={fmt(d.follow_up.overdue)} hint="Past due with no contact since" />
          <Tile
            label="On time"
            value={pctText(d.follow_up.on_time_pct)}
            hint={d.follow_up.due ? "Share of due follow-ups handled" : "Nothing due yet"}
          />
        </div>
      </PanelCard>
    </>
  );
}

// ---------- 4. Canvasser calibration ----------

export function CalibrationSection() {
  const q = useDeep("calibration", "/dashboard/calibration");
  const d = q.data;

  const rows = useMemo(() => (d ? [...d.canvassers].sort((a, b) => b.contacts - a.contacts) : []), [d]);

  if (q.isPending || q.error) return null;

  const giniLabel = d.gini >= 0.5 ? "Heavily concentrated" : d.gini >= 0.3 ? "Moderately concentrated" : "Spread evenly";

  return (
    <PanelCard
      className="analytics-section analytics-span-full"
      tone="dark"
      icon={<Gauge className="size-5" strokeWidth={2.4} />}
      title="Canvasser calibration"
      sub="Volume against conversion, with soft-yes drift flagged"
      bodyClassName="p-4"
    >
      {rows.length ? (
        <>
          <div className="analytics-tiles analytics-tiles--two">
            <Tile label="Median contacts" value={fmt(d.medians.volume)} hint="Per active canvasser" />
            <Tile label="Effort concentration" value={d.gini.toFixed(2)} hint={`${giniLabel} (0 even, 1 one person)`} />
          </div>
          <div className="analytics-table-scroll">
            <table className="analytics-mini analytics-mini--wide">
              <thead>
                <tr>
                  <th>Canvasser</th>
                  <th className="num">Contacts</th>
                  <th className="num">Confirmed</th>
                  <th className="num">Soft yes</th>
                  <th className="num">Conversion</th>
                  <th className="num">Soft-yes share</th>
                  <th>Quadrant</th>
                  <th>Flag</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td className="num">{fmt(p.contacts)}</td>
                    <td className="num">{fmt(p.confirmed)}</td>
                    <td className="num">{fmt(p.soft_yes)}</td>
                    <td className="num">{pctText(p.conversion_pct)}</td>
                    <td className="num">{pctText(p.soft_yes_share_pct)}</td>
                    <td>{p.quadrant}</td>
                    <td>{p.soft_yes_drift ? <span className="analytics-pill analytics-pill--concentrated">Soft-yes drift</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="analytics-note">
            Quadrants use the median contacts ({fmt(d.medians.volume)}) and median conversion ({d.medians.conversion_pct}%). Drift means at least half of a canvasser's contacts are soft yes, and their conversion is below the median.
          </p>
        </>
      ) : (
        <EmptyState>No canvasser activity yet.</EmptyState>
      )}
    </PanelCard>
  );
}

// ---------- 5. Channel, objection and bloc intelligence ----------

export function ChannelSection() {
  const q = useDeep("channels", "/dashboard/channels");
  const d = q.data;

  if (q.isPending || q.error) return null;

  const maxContacts = (list) => Math.max(1, ...list.map((r) => r.contacts));

  return (
    <PanelCard
      className="analytics-section analytics-span-full"
      tone="light"
      icon={<MessageSquare className="size-5" strokeWidth={2.4} />}
      title="Channels, objections and blocs"
      sub="Which channel converts, what delegates are raising, and where support is concentrated"
      bodyClassName="p-4"
    >
      <div className="analytics-three">
        <div>
          <h4 className="analytics-subhead">Channel conversion</h4>
          {d.channels.length ? (
            <ul className="analytics-rows">
              {d.channels.map((c) => (
                <li key={c.channel}>
                  <span className="analytics-row-label">{CHANNEL_LABEL[c.channel] || c.channel}</span>
                  <span className="analytics-row-bar" aria-hidden="true">
                    <span style={{ width: `${(c.contacts / maxContacts(d.channels)) * 100}%` }} />
                  </span>
                  <span className="analytics-row-value num">{pctText(c.confirm_pct)} of {fmt(c.contacts)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>Channels appear once contacts are logged with one.</EmptyState>
          )}
        </div>

        <div>
          <h4 className="analytics-subhead">Objections raised</h4>
          {d.objections.length ? (
            <ul className="analytics-rows">
              {d.objections.map((o) => (
                <li key={o.tag}>
                  <span className="analytics-row-label">{OBJECTION_LABEL[o.tag] || o.tag}</span>
                  <span className="analytics-row-bar" aria-hidden="true">
                    <span style={{ width: `${(o.contacts / maxContacts(d.objections)) * 100}%` }} />
                  </span>
                  <span className="analytics-row-value num">{fmt(o.contacts)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>Objections appear once they are tagged on contacts.</EmptyState>
          )}
        </div>

        <div>
          <h4 className="analytics-subhead">Blocs</h4>
          {d.blocs.length ? (
            <table className="analytics-mini">
              <thead>
                <tr>
                  <th>Bloc</th>
                  <th className="num">Delegates</th>
                  <th className="num">Confirmed</th>
                  <th className="num">Rate</th>
                </tr>
              </thead>
              <tbody>
                {d.blocs.map((b) => (
                  <tr key={b.bloc}>
                    <td>{b.bloc}</td>
                    <td className="num">{fmt(b.delegates)}</td>
                    <td className="num">{fmt(b.confirmed)}</td>
                    <td className="num">{pctText(b.confirm_pct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState>No bloc zones set yet.</EmptyState>
          )}
        </div>
      </div>
    </PanelCard>
  );
}

export default function AnalyticsDeep() {
  return (
    <>
      <ElectionMathSection />
      <PipelineSection />
      <TimingSection />
      <CalibrationSection />
      <ChannelSection />
    </>
  );
}
