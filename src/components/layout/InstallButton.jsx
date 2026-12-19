import { useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { getInstallState, subscribeInstall, promptInstall } from "../../services/install.js";
import { Modal } from "../ui/Modal";
import "./InstallButton.css";

// Shows only when the app can be installed. It disappears once the app is installed.
export function InstallButton() {
  const state = useSyncExternalStore(subscribeInstall, getInstallState, () => "unavailable");
  const [iosOpen, setIosOpen] = useState(false);

  if (state === "available") {
    return (
      <button type="button" className="install-btn" onClick={promptInstall}>
        <Download size={15} />
        <span>Install app</span>
      </button>
    );
  }

  if (state === "ios") {
    return (
      <>
        <button type="button" className="install-btn" onClick={() => setIosOpen(true)}>
          <Download size={15} />
          <span>Add to Home Screen</span>
        </button>
        <Modal open={iosOpen} onClose={() => setIosOpen(false)} title="Add Campaign HQ to your Home Screen">
          <ol className="install-steps">
            <li>Tap the Share button at the bottom of Safari (the square with an arrow).</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong>. The app opens from your Home Screen like any other app.</li>
          </ol>
        </Modal>
      </>
    );
  }

  return null;
}
