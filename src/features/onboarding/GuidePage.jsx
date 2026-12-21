import { useNavigate } from "react-router-dom";
import { resetOnboarding, markStep } from "./onboarding";
import { Button } from "../../components/ui/Button";
import "./Onboarding.css";

const OUTCOMES = [
  { label: "Confirmed", text: "The delegate has confirmed they are with us." },
  { label: "Soft yes", text: "Keen, but not yet committed. Follow up later." },
  { label: "No response", text: "You called and got no answer or reply. Still log it." },
  { label: "Rejected", text: "The delegate has said no. Record it and move on." },
];

export function GuidePage() {
  const navigate = useNavigate();

  function showChecklistAgain() {
    resetOnboarding();
    navigate("/register");
  }

  return (
    <div className="guide-page">
      <h1 className="page-title">How we call</h1>
      <p className="page-sub">A one-page guide for every team member.</p>

      <section className="guide-card">
        <h2 className="guide-h">Every call gets logged</h2>
        <p>Log every call, even when nobody answers. The register only stays accurate if every attempt is recorded.</p>
      </section>

      <section className="guide-card">
        <h2 className="guide-h">The daily routine</h2>
        <ol className="guide-steps">
          <li>Open the Call list and start with the top of your list.</li>
          <li>Tap Log a call, record the outcome, and save.</li>
          <li>Check the Register: today is the rightmost column, and each delegate's outcome is recorded there.</li>
        </ol>
      </section>

      <section className="guide-card">
        <h2 className="guide-h">What each outcome means</h2>
        <dl className="guide-outcomes">
          {OUTCOMES.map((o) => (
            <div key={o.label}>
              <dt>{o.label}</dt>
              <dd>{o.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="guide-card">
        <h2 className="guide-h">When you are stuck</h2>
        <p>Ask your campaign lead before guessing. A wrong outcome is harder to fix than a question.</p>
      </section>

      <div className="guide-actions">
        <Button variant="secondary" type="button" onClick={() => { markStep("guide"); navigate("/register"); }}>
          Back to the Register
        </Button>
        <Button variant="ghost" type="button" onClick={showChecklistAgain}>
          Show the start checklist again
        </Button>
      </div>
    </div>
  );
}
