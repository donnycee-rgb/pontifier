// Silver ribbon waves behind the main content, as in the design reference.
export function ShellBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="absolute inset-x-0 top-0 h-[900px] w-full" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMin slice">
        <defs>
          <linearGradient id="pf-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f1f2f4" />
            <stop offset="55%" stopColor="#e7e9ec" />
            <stop offset="100%" stopColor="#dfe1e5" />
          </linearGradient>
          <linearGradient id="pf-ribbon-light" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="35%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#d9dce1" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="pf-ribbon-dark" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#c3c7cd" stopOpacity="0" />
            <stop offset="40%" stopColor="#a9aeb6" stopOpacity="0.85" />
            <stop offset="75%" stopColor="#8d939c" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#c9ccd2" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="pf-ribbon-mid" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="1200" height="900" fill="url(#pf-bg)" />

        {/* Broad white sweep from the top centre down to the right */}
        <path d="M330 0 C 520 120, 760 210, 1200 250 L1200 0 Z" fill="url(#pf-ribbon-light)" />
        {/* Dark silver ribbon across the top right */}
        <path d="M560 0 C 700 120, 860 150, 1000 70 C 1080 26, 1140 10, 1200 4 L1200 0 Z" fill="url(#pf-ribbon-dark)" />
        <path d="M760 0 C 860 70, 960 92, 1200 120 L1200 160 C 980 140, 860 110, 730 0 Z" fill="#ffffff" fillOpacity="0.55" />
        {/* Thin highlight edge along the ribbon */}
        <path d="M560 0 C 700 120, 860 150, 1000 70 C 1080 26, 1140 10, 1200 4" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="2" />

        {/* Soft swooshes behind the middle row of cards */}
        <path d="M0 520 C 260 420, 520 470, 760 380 C 940 312, 1080 300, 1200 330 L1200 420 C 1060 380, 930 400, 770 460 C 520 556, 240 500, 0 600 Z" fill="url(#pf-ribbon-mid)" opacity="0.7" />
        <path d="M0 760 C 220 640, 420 700, 640 640 C 860 580, 1020 600, 1200 560" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.5" />
        <path d="M0 800 C 240 700, 460 740, 680 690 C 880 640, 1040 650, 1200 620 L1200 900 L0 900 Z" fill="#d6d9de" fillOpacity="0.45" />
      </svg>
    </div>
  );
}
