import { useState } from "react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { suggestFollowUp } from "../../utils/followUpRule";
import { formatDateOnly } from "../../utils/helpers";
import "./CallLogDialog.css";

const OUTCOMES = [
  { value: "confirmed", label: "Confirmed", hint: "Committed to the campaign" },
  { value: "soft_yes", label: "Soft yes", hint: "Likely, needs a reminder" },
  { value: "no_response", label: "No response", hint: "Did not pick up" },
  { value: "rejected", label: "Rejected", hint: "Not interested" },
];

// Mounted only while a call is being logged, so its form starts fresh each time.
export function CallLogDialog({ delegate, today, saving, onClose, onSave }) {
  const [outcome, setOutcome] = useState("");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState(delegate.next_follow_up || "");

  function pickOutcome(value) {
    setOutcome(value);
    setFollowUp(suggestFollowUp(value, today) || "");
  }

  let hint = "Pick an outcome to see a suggested date.";
  if (outcome) {
    hint = followUp
      ? `Suggested for ${formatDateOnly(followUp)}. Change it if needed.`
      : "No follow-up is suggested for this outcome.";
  }

  return (
    <Modal open title={`Log a call: ${delegate.name}`} onClose={onClose}>
      <div className="call-log">
        <p className="call-log-sub mono">
          {delegate.college_code || "—"}
          {delegate.reg_number ? ` · ${delegate.reg_number}` : ""}
          {delegate.contact ? ` · ${delegate.contact}` : ""}
        </p>

        <div className="call-log-outcomes" role="radiogroup" aria-label="Outcome">
          {OUTCOMES.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={outcome === o.value}
              className={`call-log-outcome${outcome === o.value ? " is-active" : ""}`}
              onClick={() => pickOutcome(o.value)}
            >
              <span className="call-log-outcome-label">{o.label}</span>
              <span className="call-log-outcome-hint">{o.hint}</span>
            </button>
          ))}
        </div>

        <label className="call-log-field">
          <span>Notes</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What was said, or what to do next"
          />
        </label>

        <label className="call-log-field">
          <span>Follow up on</span>
          <input
            type="date"
            min={today}
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
          />
          <small className="call-log-hint">{hint}</small>
        </label>

        <div className="call-log-actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button
            disabled={!outcome || saving}
            onClick={() => onSave({ outcome, notes: notes.trim() || null, followUp: followUp || null })}
          >
            {saving ? "Saving…" : "Save call"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
