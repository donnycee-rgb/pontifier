import { useCallback, useEffect, useState, useRef } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  fetchDelegates,
  createDelegate,
  importDelegates,
  exportDelegates,
  downloadDelegateTemplate,
  bulkUpdateStatuses,
} from "../../services/delegates.service.js";
import { fetchColleges } from "../../services/colleges.service.js";
import { todayYmd } from "../../utils/helpers";
import { useRealtime } from "../../hooks/useRealtime";
import { DelegateList } from "./DelegateList";
import { DelegatePanel } from "./DelegatePanel";
import { DelegateForm } from "./DelegateForm";
import { BulkStatusBar } from "./BulkStatusBar";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import "./DelegatesPage.css";

const menuButtonStyle = { background: "transparent", border: "1px solid #555" };
const menuItemStyle = {
  display: "block", width: "100%", padding: "0.6rem 1rem", background: "none",
  border: "none", color: "#fff", cursor: "pointer", textAlign: "left",
};

export function DelegatesPage() {
  const { user } = useAuth();
  const [delegates, setDelegates] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [search, setSearch] = useState("");
  const [college, setCollege] = useState("all");
  const [status, setStatus] = useState("all");
  const [followUp, setFollowUp] = useState("all"); // all | due | scheduled
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [selected, setSelected] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [importStatus, setImportStatus] = useState("");
  const [importing, setImporting] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const fileInputRef = useRef(null);

  const isAdminOrManager = user?.role === "admin" || user?.role === "college_manager";
  const canBulk = isAdminOrManager;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (college !== "all") params.college_id = college;
      if (status !== "all") params.status = status;
      const data = await fetchDelegates(params);
      setDelegates(data.delegates || []);
    } catch (e) {
      setError(e.message || "Failed to load delegates");
    } finally {
      setLoading(false);
    }
  }, [search, college, status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user?.role !== "admin") return;
    fetchColleges()
      .then((d) => setColleges(d.colleges || []))
      .catch(() => {});
  }, [user?.role]);

  useRealtime(["delegate_status_updated", "delegate_status_bulk_updated", "register_updated"], load);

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
    setBulkBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await bulkUpdateStatuses([...selectedIds], newStatus, null);
      setNotice(
        `Updated ${res.updated}.${res.unchanged ? ` ${res.unchanged} already had that status.` : ""}${res.not_found ? ` ${res.not_found} not found.` : ""}`
      );
      setSelectedIds(new Set());
      await load();
    } catch (e) {
      setError(e.message || "Bulk update failed");
    } finally {
      setBulkBusy(false);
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
      load();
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

  return (
    <div className="delegates-page">
      <div className="delegates-header">
        <div>
          <h1 className="page-title">Delegates</h1>
          <p className="page-sub">
            {visible.length} shown{selectedIds.size ? ` · ${selectedIds.size} selected` : ""} · click a row to open a profile
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          {isAdminOrManager && (
            <>
              <Button type="button" onClick={handleTemplate} style={menuButtonStyle}>↓ Template</Button>

              <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={importing} style={menuButtonStyle}>
                {importing ? "Importing…" : "↑ Import Excel"}
              </Button>
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: "none" }} onChange={handleImport} />

              <div style={{ position: "relative" }}>
                <Button type="button" onClick={() => setExportOpen((o) => !o)} style={menuButtonStyle}>
                  ↓ Export ▾
                </Button>
                {exportOpen && (
                  <div style={{ position: "absolute", right: 0, top: "110%", background: "#1e1e1e", border: "1px solid #333", borderRadius: "6px", zIndex: 10, minWidth: "130px" }}>
                    <button onClick={() => handleExport("csv")} style={menuItemStyle}>Export as CSV</button>
                    <button onClick={() => handleExport("xlsx")} style={menuItemStyle}>Export as Excel</button>
                  </div>
                )}
              </div>
            </>
          )}

          {user?.role === "admin" && (
            <Button type="button" onClick={() => setAddOpen(true)}>Add delegate</Button>
          )}
        </div>
      </div>

      {importStatus && (
        <p style={{ color: importStatus.startsWith("✓") ? "#4caf50" : "#f44336", marginBottom: "0.5rem" }}>
          {importStatus}
        </p>
      )}
      {notice ? <p style={{ color: "#4caf50", marginBottom: "0.5rem" }}>{notice}</p> : null}
      {error ? <p className="login-error">{error}</p> : null}

      {canBulk ? (
        <BulkStatusBar
          count={selectedIds.size}
          busy={bulkBusy}
          onApply={applyBulk}
          onClear={resetSelection}
        />
      ) : null}

      <div className="delegates-filters panel">
        <Input
          placeholder="Search by name"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          wrapperClass="delegates-search"
        />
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
      </div>

      {loading && delegates.length === 0 ? <p className="delegates-loading">Loading…</p> : null}

      <DelegateList
        key={`${search}|${college}|${status}|${followUp}`}
        rows={visible}
        onRowClick={setSelected}
        canSelect={canBulk}
        selectedIds={selectedIds}
        onToggle={toggleOne}
        onToggleAll={toggleAll}
      />

      <DelegatePanel
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        delegateSummary={selected}
        user={user}
        onUpdated={load}
      />

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New delegate">
        <DelegateForm
          colleges={colleges}
          onSubmit={async (payload) => {
            await createDelegate(payload);
            setAddOpen(false);
            load();
          }}
          onCancel={() => setAddOpen(false)}
        />
      </Modal>
    </div>
  );
}
