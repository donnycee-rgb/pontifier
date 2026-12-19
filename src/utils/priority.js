// Ranks delegates for the "who to call next" list. Everything here uses data the
// /delegates endpoint already returns: status, last_contact_date, next_follow_up.

function daysBetween(fromYmd, toYmd) {
  const a = new Date(`${fromYmd}T12:00:00`);
  const b = new Date(`${toYmd}T12:00:00`);
  return Math.round((b - a) / 86400000);
}

// Returns null when the delegate should not be on the call list today.
export function scoreDelegate(d, today) {
  if (d.status === "confirmed" || d.status === "lost") return null;
  if (d.last_contact_date === today) return null; // already reached today

  const reasons = [];
  let score = 0;

  if (d.next_follow_up) {
    if (d.next_follow_up > today) return null; // scheduled for later
    score += 40;
    const late = daysBetween(d.next_follow_up, today);
    reasons.push(late > 0 ? `Follow-up ${late}d overdue` : "Follow-up due today");
  }

  if (d.status === "soft_yes") {
    score += 30;
    reasons.push("Soft yes");
  } else if (d.status === "cold") {
    score += 15;
    reasons.push("Cold");
  }

  if (!d.last_contact_date) {
    score += 20;
    reasons.push("Never contacted");
  } else {
    const idle = Math.min(daysBetween(d.last_contact_date, today), 14);
    score += idle * 2;
    if (idle >= 3) reasons.push(`Last reached ${idle}d ago`);
  }

  return { score, reasons };
}

export function buildCallList(delegates, today, limit = 50) {
  const ranked = [];
  for (const d of delegates) {
    const s = scoreDelegate(d, today);
    if (s) ranked.push({ delegate: d, ...s });
  }
  ranked.sort((a, b) => b.score - a.score || a.delegate.name.localeCompare(b.delegate.name));
  return ranked.slice(0, limit);
}
