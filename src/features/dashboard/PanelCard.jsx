// Shared card frame for the dashboard panels.
// tone="dark": charcoal header with a silver diagonal sheen. tone="light": glassy white header.
export function PanelCard({ icon, title, sub, aside, tone = "light", className = "", bodyClassName = "", children }) {
  const dark = tone === "dark";
  return (
    <section
      style={{ padding: 0 }}
      className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-b from-white to-[#f4f5f7] shadow-[0_1px_2px_rgba(17,24,39,0.06),0_12px_28px_rgba(17,24,39,0.08)] ${className}`}
    >
      <header
        className={`relative flex items-center gap-3 overflow-hidden px-4 py-3 ${
          dark ? "bg-gradient-to-r from-[#1b1d22] via-[#2a2d33] to-[#3a3d44] text-white" : "text-[#111318]"
        }`}
      >
        {dark ? (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 600 60" preserveAspectRatio="none">
            <defs>
              <linearGradient id="pf-head-sheen" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="60%" stopColor="#ffffff" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
              </linearGradient>
            </defs>
            <path d="M260 60 C 360 40, 420 0, 520 0 L600 0 L600 60 Z" fill="url(#pf-head-sheen)" />
            <path d="M380 60 C 460 44, 520 14, 600 8 L600 60 Z" fill="#ffffff" fillOpacity="0.06" />
          </svg>
        ) : null}
        {icon ? (
          <span className={`relative flex shrink-0 ${dark ? "text-white" : "text-[#1a1c20]"}`} aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <div className="relative min-w-0 flex-1">
          <h2 className="m-0 text-[14.5px] font-bold leading-tight tracking-tight">{title}</h2>
          {sub ? <p className={`m-0 mt-0.5 text-[11px] leading-snug ${dark ? "text-[#c9ccd2]" : "text-[#5b6069]"}`}>{sub}</p> : null}
        </div>
        {aside ? <div className="relative shrink-0">{aside}</div> : null}
      </header>
      <div className={`relative flex-1 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
