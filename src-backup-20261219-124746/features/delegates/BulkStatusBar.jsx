import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { delegateStatusOptions } from "../../utils/statusFormat";

// Shown above the list when rows are selected. Applies one status to all of them.
export function BulkStatusBar({ count, onApply, onClear, busy }) {
  const [status, setStatus] = useState("");

  if (!count) return null;

  return (
    <div className="bulk-bar">
      <span className="bulk-bar-count">{count} selected</span>
      <select
        className="delegates-select"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        disabled={busy}
      >
        <option value="">Set status to…</option>
        {delegateStatusOptions().map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <Button type="button" disabled={!status || busy} onClick={() => onApply(status)}>
        {busy ? "Applying…" : "Apply"}
      </Button>
      <Button type="button" variant="ghost" onClick={onClear} disabled={busy}>
        Clear selection
      </Button>
    </div>
  );
}
