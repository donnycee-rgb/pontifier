import { useCallback, useEffect, useState, useRef, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import {
  createDelegate,
  importDelegates,
  exportDelegates,
  downloadDelegateTemplate,
  bulkUpdateStatuses,
} from "../../services/delegates.service.js";
import { fetchColleges } from "../../services/colleges.service.js";
import { todayYmd } from "../../utils/helpers";
import { useDelegatesQuery, useDelegatesLiveSync, DELEGATES_KEY, patchDelegateRow } from "../../hooks/useDelegatesQuery";
import { DelegateList } from "./DelegateList";
import { DelegatePanel } from "./DelegatePanel";
import { DelegateForm } from "./DelegateForm";
import { BulkStatusBar } from "./BulkStatusBar";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useIsNarrow } from "../../hooks/useMediaQuery";
import { delegateStatusLabel } from "../../utils/statusFormat";
import "./DelegatesPage.css";
import { LogoLoader } from "../../components/ui/LogoLoader";

const NO_DELEGATES = [];

export function DelegatesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [colleges, setColleges] = useState([]);
  const [search, setSearch] = useState("");
  const [college, setCollege] = useState("all");
  const [status, setStatus] = useState("all");
  const [followUp, setFollowUp] = useState("all"); // all | due | scheduled
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [selected, setSelected] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [importStatus, setImportStatus] = useState("");
  const [importing, setImporting] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const fileInputRef = useRef(null);
  const narrow = useIsNarrow();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);

  const isAdminOrManager = user?.role === "admin" || user?.role === "college_manager";
  const canBulk = isAdminOrManager;

  const queryParams = useMemo(() => {
    const p = {};
    if (search.trim()) p.search = search.trim();
    if (college !== "all") p.college_id = college;
    if (status !== "all") p.status = status;
    return p;
  }, [search, college, status]);

  const { data, error: loadError, isPending, isFetching } = useDelegatesQuery(queryParams);
  const delegates = data ?? NO_DELEGATES;

  // Refreshes in the background: rows stay on screen until the new data arrives.
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: DELEGATES_KEY }),
    [queryClient]
  );

  useEffect(() => {
    if (user?.role !== "admin") return;
    fetchColleges()
      .then((d) => setColleges(d.colleges || []))
      .catch(() => {});
  }, [user?.role]);

  useDelegatesLiveSync();

  // Follow-up filter is applied on the client, since the list endpoint has no such parameter
  const today = todayYmd();
  const visible = delegates.filter((d) => {
    if (followUp === "due") return d.next_follow_up && d.next_follow_up <= today;
    if (followUp === "scheduled") return d.next_follow_up && d.next_follow_up > today;
    return true;
  });

  // Selection is cleared in the filter handlers (not in an effect) so it never outlives the view it was made in
  function resetSelection() {
    setSelectedIds(new Set());
  }
  function onSearch(v) { setSearch(v); resetSelection(); }
  function onCollege(v) { setCollege(v); resetSelection(); }
  function onStatus(v) { setStatus(v); resetSelection(); }
  function onFollowUp(v) { setFollowUp(v); resetSelection(); }

  // Phones: selection is only offered while "Select" is on. Leaving it clears the selection.
  function toggleSelectMode() {
    setSelectMode((on) => !on);
    resetSelection();
  }

  // College is fixed for college managers, so it never counts as a filter they set
  const collegeLocked = user?.role === "college_manager";
  const activeChips = [];
  if (!collegeLocked && college !== "all") {
    const found = colleges.find((c) => String(c.id) === college);
    activeChips.push({ key: "college", label: found?.code || "College", clear: () => onCollege("all") });
  }
  if (status !== "all") {
    activeChips.push({ key: "status", label: delegateStatusLabel(status), clear: () => onStatus("all") });
  }
  if (followUp !== "all") {
    activeChips.push({
      key: "followUp",
      label: followUp === "due" ? "Due or overdue" : "Scheduled later",
      clear: () => onFollowUp("all"),
    });
  }
  function clearFilters() {
    onCollege("all");
    onStatus("all");
    onFollowUp("all");
  }

  function toggleOne(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(ids, checked) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  }

  async function applyBulk(newStatus) {
    const ids = new Set(selectedIds);
    setBulkBusy(true);
    setError("");
    setNotice("");
    // Show the new status on the selected rows straight away. The server answer below confirms it.
    queryClient.setQueriesData({ queryKey: DELEGATES_KEY }, (old) =>
      old ? old.map((d) => (ids.has(d.id) ? { ...d, status: newStatus } : d)) : old
    );
    try {
      const res = await bulkUpdateStatuses([...ids], newStatus, null);
      setNotice(
        `Updated ${res.updated}.${res.unchanged ? ` ${res.unchanged} already had that status.` : ""}${res.not_found ? ` ${res.not_found} not found.` : ""}`
      );
      setSelectedIds(new Set());
    } catch (e) {
      setError(e.message || "Bulk update failed");
    } finally {
      setBulkBusy(false);
      await refresh(); // replace the temporary status with the server's version
    }
  }

  async function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportStatus("");
    try {
      const result = await importDelegates(file);
      const dupes = result.duplicates ? ` ${result.duplicates} duplicate(s) skipped.` : "";
      const others = result.skipped - (result.duplicates || 0);
      setImportStatus(
        `✓ Imported ${result.inserted} delegate(s).${dupes}${others > 0 ? ` ${others} row(s) could not be imported.` : ""}`
      );
      refresh();
    } catch (err) {
      setImportStatus(`✗ ${err.message || "Import failed"}`);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleExport(format) {
    try {
      await exportDelegates(format);
    } catch (err) {
      setError(err.message || "Export failed");
    } finally {
      setExportOpen(false);
    }
  }

  async function handleTemplate() {
    try {
      await downloadDelegateTemplate();
    } catch (err) {
      setError(err.message || "Failed to download template");
    }
  }

  const filterSelects = (
    <>
        <label className="delegates-filter">
        <span className="mono">College</span>
        <select
          className="delegates-select"
          value={college}
          onChange={(e) => onCollege(e.target.value)}
          disabled={user?.role === "college_manager"}
        >
          <option value="all">All</option>
          {colleges.map((c) => (
            <option key={c.id} value={String(c.id)}>{c.code}</option>
          ))}
        </select>
      </label>
      <label className="delegates-filter">
        <span className="mono">Status</span>
        <select className="delegates-select" value={status} onChange={(e) => onStatus(e.target.value)}>
          <option value="all">All</option>
          <option value="confirmed">Confirmed</option>
          <option value="soft_yes">Soft Yes</option>
          <option value="cold">Cold</option>
          <option value="lost">Lost</option>
        </select>
      </label>
      <label className="delegates-filter">
        <span className="mono">Follow-up</span>
        <select className="delegates-select" value={followUp} onChange={(e) => onFollowUp(e.target.value)}>
          <option value="all">Any</option>
          <option value="due">Due or overdue</option>
          <option value="scheduled">Scheduled later</option>
        </select>
      </label>
    </>
  );

  return (
    <div className="delegates-page">
      {/* Phones: the top bar already says "Delegates", and the count sits above the list */}
      {narrow ? null : (
        <div className="delegates-header">
          <div>
            <h1 className="page-title">Delegates</h1>
            <p className="page-sub">
              {visible.length} shown{selectedIds.size ? ` · ${selectedIds.size} selected` : ""} · click a row to open a profile
              {isFetching && !isPending ? " · updating…" : ""}
            </p>
          </div>
        </div>
      )}

      {importStatus && (
        <p className={importStatus.startsWith("✓") ? "flash flash--ok" : "flash flash--err"}>
          {importStatus}
        </p>
      )}
      {notice ? <p className="flash flash--ok">{notice}</p> : null}
      {error || loadError ? <p className="login-error">{error || loadError.message}</p> : null}

      {canBulk ? (
        <BulkStatusBar
          count={selectedIds.size}
          busy={bulkBusy}
          onApply={applyBulk}
          onClear={resetSelection}
        />
      ) : null}

      {narrow ? (
        <div className="dl-toolbar">
          <div className="dl-search-row">
            <Input
              placeholder="Search by name"
              aria-label="Search by name"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              wrapperClass="dl-search"
            />
            <button
              type="button"
              className={`dl-tool-btn ${activeChips.length ? "is-on" : ""}`}
              onClick={() => setFiltersOpen(true)}
            >
              Filters
              {activeChips.length ? <span className="dl-count">{activeChips.length}</span> : null}
            </button>
            {canBulk ? (
              <button
                type="button"
                className={`dl-tool-btn ${selectMode ? "is-on" : ""}`}
                aria-pressed={selectMode}
                onClick={toggleSelectMode}
              >
                Select
              </button>
            ) : null}
            {isAdminOrManager ? (
              <button
                type="button"
                className="dl-tool-btn dl-tool-btn--icon"
                aria-label="More actions"
                onClick={() => setActionsOpen(true)}
              >
                ⋯
              </button>
            ) : null}
          </div>
          {activeChips.length ? (
            <div className="dl-chips">
              {activeChips.map((c) => (
                <button key={c.key} type="button" className="dl-chip" onClick={c.clear}>
                  {c.label} <span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" className="dl-chip-clear" onClick={clearFilters}>Clear all</button>
            </div>
          ) : null}
        </div>
      ) : (
      <div className="delegates-filters panel">
        <Input
          placeholder="Search by name"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          wrapperClass="delegates-search"
        />
        {filterSelects}

        {/* Actions live on the same toolbar: utilities grouped together, the primary action last */}
        <div className="delegates-toolbar-actions">
          {isAdminOrManager && (
            <div className="delegates-group">
              <Button type="button" variant="ghost" onClick={handleTemplate}>Template</Button>
              <Button type="button" variant="ghost" onClick={() => fileInputRef.current?.click()} disabled={importing}>
                {importing ? "Importing…" : "Import"}
              </Button>

              <div className="delegates-export">
                <Button type="button" variant="ghost" onClick={() => setExportOpen((o) => !o)}>
                  Export ▾
                </Button>
                {exportOpen && (
                  <div className="export-menu">
                    <button type="button" onClick={() => handleExport("csv")}>Export as CSV</button>
                    <button type="button" onClick={() => handleExport("xlsx")}>Export as Excel</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {user?.role === "admin" && (
            <Button type="button" onClick={() => setAddOpen(true)}>Add delegate</Button>
          )}
        </div>
      </div>
      )}

      {isPending ? <LogoLoader size={44} /> : null}

      {isPending ? null : (
        <DelegateList
          key={`${search}|${college}|${status}|${followUp}`}
          rows={visible}
          onRowClick={setSelected}
          canSelect={canBulk && (!narrow || selectMode)}
          selectedIds={selectedIds}
          onToggle={toggleOne}
          onToggleAll={toggleAll}
        />
      )}

      <DelegatePanel
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        delegateSummary={selected}
        user={user}
        onUpdated={(patch) => {
          // Change the row now, then refresh in the background to pick up anything else (such as assignees)
          if (patch?.id) patchDelegateRow(queryClient, patch);
          refresh();
        }}
      />

      <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={handleImport} />

      {narrow ? (
        <>
          <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
            <div className="dl-sheet">
              {filterSelects}
              <div className="dl-sheet-actions">
                <Button variant="secondary" type="button" onClick={clearFilters} disabled={!activeChips.length}>
                  Clear
                </Button>
                <Button type="button" onClick={() => setFiltersOpen(false)}>
                  Show {visible.length}
                </Button>
              </div>
            </div>
          </Modal>

          <Modal open={actionsOpen} onClose={() => setActionsOpen(false)} title="Actions">
            <div className="dl-sheet">
              {isAdminOrManager ? (
                <>
                  <button type="button" className="dl-action" onClick={() => { setActionsOpen(false); handleTemplate(); }}>
                    Download import template
                  </button>
                  <button
                    type="button"
                    className="dl-action"
                    disabled={importing}
                    onClick={() => { setActionsOpen(false); fileInputRef.current?.click(); }}
                  >
                    {importing ? "Importing…" : "Import from Excel"}
                  </button>
                  <button type="button" className="dl-action" onClick={() => { setActionsOpen(false); handleExport("csv"); }}>
                    Export as CSV
                  </button>
                  <button type="button" className="dl-action" onClick={() => { setActionsOpen(false); handleExport("xlsx"); }}>
                    Export as Excel
                  </button>
                </>
              ) : null}
              {user?.role === "admin" ? (
                <button
                  type="button"
                  className="dl-action dl-action--primary"
                  onClick={() => { setActionsOpen(false); setAddOpen(true); }}
                >
                  Add delegate
                </button>
              ) : null}
            </div>
          </Modal>
        </>
      ) : null}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New delegate">
        <DelegateForm
          colleges={colleges}
          onSubmit={async (payload) => {
            const created = await createDelegate(payload);
            setAddOpen(false);
            setNotice(`Added ${created?.delegate?.name || payload.name || "delegate"}.`);
            refresh();
          }}
          onCancel={() => setAddOpen(false)}
        />
      </Modal>
    </div>
  );
}
