import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { formatDateTime } from "../../utils/helpers";
import { outcomeLabel } from "../../utils/statusFormat";

// Outcome chips: colour only for the outcome itself, everything else stays neutral
function outcomeVariant(outcome) {
  if (outcome === "confirmed") return "success";
  if (outcome === "soft_yes") return "warning";
  if (outcome === "rejected") return "danger";
  return "muted";
}

export function RecentActivity({ rows }) {
  const list = rows || [];

  return (
    <div className="card">
      <h3 className="chart-card-title">Recent register activity</h3>
      <div className="recent-desktop">
      <Table>
        <thead>
          <tr>
            <th>Time</th>
            <th>User</th>
            <th>Delegate</th>
            <th>Action</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>
          {list.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ color: "var(--text2)" }}>
                No activity yet.
              </td>
            </tr>
          ) : null}
          {list.map((r) => (
            <tr key={r.id}>
              <td className="mono recent-time">{formatDateTime(r.created_at)}</td>
              <td>{r.contacted_by_name || "—"}</td>
              <td>
                <span className="recent-delegate">{r.delegate_name}</span>
                {r.college_name ? <span className="mono recent-college">{r.college_name}</span> : null}
              </td>
              <td className="recent-action">{r.was_contacted ? "Contact" : "Logged"}</td>
              <td>
                {r.outcome ? (
                  <Badge variant={outcomeVariant(r.outcome)}>{outcomeLabel(r.outcome)}</Badge>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      </div>

      {/* Phones: one compact card per entry */}
      <ul className="recent-mobile">
        {list.length === 0 ? <li className="recent-empty">No activity yet.</li> : null}
        {list.map((r) => (
          <li key={r.id} className="recent-item">
            <div className="recent-item-top">
              <span className="recent-delegate">{r.delegate_name}</span>
              {r.outcome ? (
                <Badge variant={outcomeVariant(r.outcome)}>{outcomeLabel(r.outcome)}</Badge>
              ) : null}
            </div>
            <div className="recent-item-meta">
              <span>{r.contacted_by_name || "—"}</span>
              <span>{r.was_contacted ? "Contact" : "Logged"}</span>
              {r.college_name ? <span className="mono">{r.college_name}</span> : null}
            </div>
            <div className="recent-time mono">{formatDateTime(r.created_at)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
