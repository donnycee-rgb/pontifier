// "Start here" progress for a new team member. Stored on this device only, so it is a
// convenience and never blocks anything. A step ticks when the person opens it.
const KEY = "campaign_hq_onboarding";

export const START_STEPS = [
  { id: "guide", title: "Read How we call", hint: "One page, about two minutes", to: "/guide" },
  { id: "calllist", title: "Open the Call list", hint: "The delegates to call today", to: "/call-list" },
  { id: "first-call", title: "Log your first call", hint: "Tap a delegate, then Log a call", to: "/call-list" },
  { id: "register", title: "Find your delegates in the Register", hint: "Tick and record each outcome", to: "/register" },
  { id: "account", title: "Check your account", hint: "Confirm your name and contact", to: "/account" },
];

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : null;
    return { done: Array.isArray(v?.done) ? v.done : [], dismissed: Boolean(v?.dismissed) };
  } catch {
    return { done: [], dismissed: false };
  }
}

function write(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage can be unavailable; the card simply shows again next time */
  }
}

export function getOnboarding() {
  return read();
}

export function markStep(id) {
  const s = read();
  if (!s.done.includes(id)) {
    s.done.push(id);
    write(s);
  }
  return s;
}

export function dismissOnboarding() {
  const s = { ...read(), dismissed: true };
  write(s);
  return s;
}

export function resetOnboarding() {
  write({ done: [], dismissed: false });
}
