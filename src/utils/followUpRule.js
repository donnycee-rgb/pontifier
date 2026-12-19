// Suggested days until the next follow-up, by call outcome.
// null means no follow-up is suggested. Change the numbers here to change the rule everywhere.
const DAYS_BY_OUTCOME = {
  soft_yes: 3,
  no_response: 1,
  confirmed: null,
  rejected: null,
};

function addDays(ymd, days) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// Returns a YYYY-MM-DD string, or null when no follow-up is suggested.
export function suggestFollowUp(outcome, todayYmd) {
  const days = DAYS_BY_OUTCOME[outcome];
  if (days == null) return null;
  return addDays(todayYmd, days);
}
