import { useEffect, useState } from "react";
import "./LogoLoader.css";

const DEFAULT_MESSAGES = ["Loading your campaign", "Pulling the latest numbers", "Almost ready"];

// The Pontifex mark draws itself, fades away, and draws again until the page is ready.
// Messages rotate underneath so the wait keeps moving. Pass `fullscreen` for a whole page,
// or leave it off to show it inside a section.
export function LogoLoader({ messages = DEFAULT_MESSAGES, fullscreen = false, size = 56 }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (messages.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % messages.length), 2400);
    return () => clearInterval(timer);
  }, [messages]);

  return (
    <div className={`logo-loader ${fullscreen ? "logo-loader--full" : ""}`.trim()} role="status">
      <svg className="logo-loader-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" className="logo-loader-tile" />
        <g fill="none" stroke="#F9FAFB" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path pathLength="1" style={{ "--d": "0s" }} d="M4.5 9.5 Q9.5 7.4 15 10 V14.5 Q9.5 12.2 4.5 14.2 Z" />
          <path pathLength="1" style={{ "--d": "0.12s" }} d="M27.5 9.5 Q22.5 7.4 17 10 V14.5 Q22.5 12.2 27.5 14.2 Z" />
          <path pathLength="1" style={{ "--d": "0.24s" }} d="M16 10 V15" />
          <path pathLength="1" style={{ "--d": "0.36s" }} d="M5 18 H27" />
          <path pathLength="1" style={{ "--d": "0.48s" }} d="M6.5 18 Q16 28.5 25.5 18" />
        </g>
      </svg>
      {messages.length ? (
        <p className="logo-loader-text" key={index}>
          {messages[index]}
        </p>
      ) : null}
      <span className="sr-only">Loading</span>
    </div>
  );
}
