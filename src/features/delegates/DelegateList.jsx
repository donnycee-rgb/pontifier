import { useState, useMemo } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { formatDateOnly, todayYmd } from "../../utils/helpers";
import { delegateStatusLabel } from "../../utils/statusFormat";
import "./DelegateList.css";

export const PAGE_SIZE = 25;

function statusVariant(s) {
  if (s === "confirmed") return "success";
  if (s === "soft_yes") return "warning";
  if (s === "lost" || s === "cold") return "danger";
  return "muted";
}

function assigneeNames(row) {
  const a = row.assignees;
  if (!Array.isArray(a) || !a.length) return "—";
  return a.map((x) => x.name).join(", ");
}

const SORT_FIELDS = {
  name: (d) => d.name?.toLowerCase() ?? "",
  college: (d) => d.college_code?.toLowerCase() ?? "",
  status: (d) => d.status?.toLowerCase() ?? "",
  follow_up: (d) => d.next_follow_up ?? "9999-12-31",
};

function SortHeader({ label, field, sortField, sortDir, onSort }) {
  const active = sortField === field;
  return (
    <th
      onClick={() => onSort(field)}
      style={{ cursor: "pointer", userSelect: "none", whiteSpace: "nowrap" }}
    >
      {label}{" "}
      <span style={{ opacity: active ? 1 : 0.3, fontSize: "0.7rem" }}>
        {active ? (sortDir === "asc" ? "▲" : "▼") : "▲"}
      </span>
    </th>
  );
}

function followUpBadge(ymd, today) {
  if (!ymd) return <span className="mono" style={{ color: "var(--text3)" }}>—</span>;
  const cls = ymd < today ? "danger" : ymd === today ? "warning" : "muted";
  return <Badge variant={cls}>{formatDateOnly(ymd)}</Badge>;
}

// Phone rows: the follow-up date is coloured by how late it is
function followUpClass(ymd, today) {
  if (!ymd) return "";
  if (ymd < today) return "is-late";
  if (ymd === today) return "is-today";
  return "";
}

function dotClass(s) {
  return `dl-dot dl-dot--${statusVariant(s)}`;
}

// selectedIds / onToggle / onToggleAll are optional; pass them to enable row selection.
export function DelegateList({ rows, onRowClick, selectedIds, onToggle, onToggleAll, canSelect = false }) {
  const [sortField, setSortField] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [pageState, setPage] = useState(0);
  const today = todayYmd();

  function handleSort(field) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
    setPage(0);
  }

  const sorted = useMemo(() => {
    const fn = SORT_FIELDS[sortField];
    if (!fn) return rows;
    return [...rows].sort((a, b) => {
      const av = fn(a);
      const bv = fn(b);
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [rows, sortField, sortDir]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  // Clamp instead of resetting in an effect, so a shrinking list never shows an empty page
  const page = Math.min(pageState, pageCount - 1);

  const pageRows = sorted.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const allOnPageSelected = canSelect && pageRows.length > 0 && pageRows.every((d) => selectedIds?.has(d.id));

  return (
    <>
      <div className="delegate-list-desktop">
      <Table>
        <thead>
          <tr>
            {canSelect ? (
              <th style={{ width: 36 }}>
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={allOnPageSelected}
                  onChange={() => onToggleAll(pageRows.map((d) => d.id), !allOnPageSelected)}
                />
              </th>
            ) : null}
            <th>#</th>
            <th>Reg No.</th>
            <SortHeader label="Name" field="name" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
            <SortHeader label="College" field="college" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
            <th>Contact</th>
            <SortHeader label="Status" field="status" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
            <SortHeader label="Follow-up" field="follow_up" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
            <th>Team member</th>
            <th>Last contact</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map((d, index) => (
            <tr
              key={d.id}
              onClick={() => onRowClick(d)}
              className={`delegate-list-row ${selectedIds?.has(d.id) ? "is-selected" : ""}`}
            >
              {canSelect ? (
                <td onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${d.name}`}
                    checked={selectedIds?.has(d.id) ?? false}
                    onChange={() => onToggle(d.id)}
                  />
                </td>
              ) : null}
              <td className="mono" style={{ fontSize: "0.75rem", color: "#aaa" }}>{page * PAGE_SIZE + index + 1}</td>
              <td className="mono" style={{ fontSize: "0.75rem", color: "#aaa" }}>{d.reg_number || "—"}</td>
              <td className="delegate-list-name">{d.name}</td>
              <td className="mono">{d.college_code || d.college_name}</td>
              <td className="mono delegate-list-phone">{d.contact || "—"}</td>
              <td>
                <Badge variant={statusVariant(d.status)}>{delegateStatusLabel(d.status)}</Badge>
              </td>
              <td>{followUpBadge(d.next_follow_up, today)}</td>
              <td>{assigneeNames(d)}</td>
              <td className="mono" style={{ fontSize: "0.75rem" }}>
                {d.last_contact_date ? formatDateOnly(d.last_contact_date) : "—"}
              </td>
            </tr>
          ))}
          {pageRows.length === 0 ? (
            <tr>
              <td colSpan={canSelect ? 10 : 9} style={{ color: "var(--text2)" }}>No delegates match these filters.</td>
            </tr>
          ) : null}
        </tbody>
      </Table>
      </div>

      {/* Phones: compact two-line rows. Tap a row to open the full profile. */}
      <div className="delegate-list-mobile">
        <div className="delegate-cards-tools">
          <div className="dl-tools-left">
            <span className="dl-count-text">{rows.length} shown</span>
            {canSelect ? (
              <label className="delegate-cards-selectall">
                <input
                  type="checkbox"
                  checked={allOnPageSelected}
                  onChange={() => onToggleAll(pageRows.map((d) => d.id), !allOnPageSelected)}
                />
                <span>Select page</span>
              </label>
            ) : null}
          </div>
          <div className="delegate-cards-sort">
            <label className="sr-only" htmlFor="delegate-sort">Sort by</label>
            <select
              id="delegate-sort"
              value={sortField}
              onChange={(e) => { setSortField(e.target.value); setSortDir("asc"); setPage(0); }}
            >
              <option value="name">Name</option>
              <option value="college">College</option>
              <option value="status">Status</option>
              <option value="follow_up">Follow-up</option>
            </select>
            <button
              type="button"
              className="delegate-cards-dir"
              aria-label={sortDir === "asc" ? "Ascending, tap for descending" : "Descending, tap for ascending"}
              onClick={() => { setSortDir((d) => (d === "asc" ? "desc" : "asc")); setPage(0); }}
            >
              {sortDir === "asc" ? "▲" : "▼"}
            </button>
          </div>
        </div>

        <ul className="dl-rows">
          {pageRows.map((d) => {
            const label = delegateStatusLabel(d.status);
            return (
              <li key={d.id}>
                <div
                  role="button"
                  tabIndex={0}
                  className={`dl-row ${selectedIds?.has(d.id) ? "is-selected" : ""}`}
                  onClick={() => onRowClick(d)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onRowClick(d);
                    }
                  }}
                >
                  {canSelect ? (
                    <input
                      type="checkbox"
                      className="dl-check"
                      aria-label={`Select ${d.name}`}
                      checked={selectedIds?.has(d.id) ?? false}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => onToggle(d.id)}
                    />
                  ) : null}
                  <div className="dl-row-main">
                    <div className="dl-row-top">
                      <span className="dl-row-name">{d.name}</span>
                      <span className={dotClass(d.status)} title={label} role="img" aria-label={label} />
                    </div>
                    <div className="dl-row-meta mono">
                      {d.reg_number ? <span>{d.reg_number}</span> : null}
                      <span>{d.college_code || d.college_name || "—"}</span>
                      {d.next_follow_up ? (
                        <span className={`dl-fu ${followUpClass(d.next_follow_up, today)}`}>
                          {formatDateOnly(d.next_follow_up)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {pageRows.length === 0 ? (
          <p className="delegate-cards-empty">No delegates match these filters.</p>
        ) : null}
      </div>

      {sorted.length > PAGE_SIZE ? (
        <div className="delegate-list-pager">
          <Button variant="secondary" type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            ← Prev
          </Button>
          <span className="mono" style={{ fontSize: "0.8rem", color: "var(--text2)" }}>
            Page {page + 1} of {pageCount} · {sorted.length} delegates
          </span>
          <Button variant="secondary" type="button" disabled={page >= pageCount - 1} onClick={() => setPage((p) => p + 1)}>
            Next →
          </Button>
        </div>
      ) : null}
    </>
  );
}
