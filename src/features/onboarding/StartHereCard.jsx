import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, X } from "lucide-react";
import { START_STEPS, getOnboarding, markStep, dismissOnboarding } from "./onboarding";
import "./Onboarding.css";

export function StartHereCard() {
  const [state, setState] = useState(getOnboarding);
  if (state.dismissed) return null;

  const doneCount = START_STEPS.filter((s) => state.done.includes(s.id)).length;
  const allDone = doneCount === START_STEPS.length;

  return (
    <section className="start-here" aria-label="Start here">
      <div className="start-here-head">
        <div>
          <h2 className="start-here-title">Start here</h2>
          <p className="start-here-sub">
            {allDone ? "You're all set." : `${doneCount} of ${START_STEPS.length} done. Tap a step to open it.`}
          </p>
        </div>
        <button
          type="button"
          className="start-here-dismiss"
          onClick={() => setState(dismissOnboarding())}
          aria-label="Hide start here"
        >
          <X size={16} />
        </button>
      </div>
      <ol className="start-here-list">
        {START_STEPS.map((step) => {
          const done = state.done.includes(step.id);
          return (
            <li key={step.id}>
              <Link
                to={step.to}
                className={`start-here-step${done ? " is-done" : ""}`}
                onClick={() => setState(markStep(step.id))}
              >
                <span className="start-here-check" aria-hidden="true">
                  {done ? <Check size={13} /> : null}
                </span>
                <span className="start-here-text">
                  <span className="start-here-step-title">{step.title}</span>
                  <span className="start-here-step-hint">{step.hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
