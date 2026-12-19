// Tracks whether the app can be installed, and runs the install prompt when the browser allows it.
// States: "available" (the browser will show an install prompt), "ios" (iPhone Safari needs the
// manual Add to Home Screen steps), "installed" (already running as an app), "unavailable".

let deferredPrompt = null;
const listeners = new Set();

export function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    window.navigator.standalone === true
  );
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function getInstallState() {
  if (isStandalone()) return "installed";
  if (deferredPrompt) return "available";
  if (isIOS()) return "ios";
  return "unavailable";
}

function emit() {
  const state = getInstallState();
  listeners.forEach((fn) => fn(state));
}

export function subscribeInstall(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function promptInstall() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  emit();
}

// Call once at startup.
export function startInstallTracking() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep the prompt so the Install button can trigger it
    deferredPrompt = e;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    emit();
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", emit);
}
