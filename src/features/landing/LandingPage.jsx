import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css";

// Reveals an element the first time it scrolls into view
function useInView(threshold = 0.15) {
  const ref = useRef(null);
  // Browsers without IntersectionObserver show content straight away
  const [inView, setInView] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setInView(true); },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
}

const TEAM = [
  "Every delegate who opened a door",
  "Every team member who made a call",
  "Every college that believed in the vision",
  "Every voice that stood with Arete",
];

const STATS = [
  { value: "136+", label: "Delegates engaged" },
  { value: "5", label: "Colleges reached" },
  { value: "Weeks", label: "of dedication" },
  { value: "1", label: "unified vision" },
];

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [heroRef, heroIn] = useInView(0.05);
  const [statsRef, statsIn] = useInView(0.2);
  const [gratRef, gratIn] = useInView(0.15);
  const [teamRef, teamIn] = useInView(0.15);
  const [journeyRef, journeyIn] = useInView(0.15);
  const [closeRef, closeIn] = useInView(0.3);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="lp">
      <header className={`lp-nav ${scrolled ? "is-scrolled" : ""}`}>
        <div className="lp-nav-inner">
          <span className="lp-brand">
            Pontifex <span className="lp-brand-sub">Arete in Action</span>
          </span>
          <nav className="lp-nav-links">
            <a href="#gratitude">Gratitude</a>
            <a href="#journey">The journey</a>
            <Link to="/login" className="lp-btn lp-btn--dark">Team login</Link>
          </nav>
          <button type="button" className="lp-menu-btn" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <span className={menuOpen ? "is-open" : ""} />
          </button>
        </div>
        {menuOpen && (
          <div className="lp-mobile-menu">
            <a href="#gratitude" onClick={closeMenu}>Gratitude</a>
            <a href="#journey" onClick={closeMenu}>The journey</a>
            <Link to="/login" className="lp-btn lp-btn--dark" onClick={closeMenu}>Team login</Link>
          </div>
        )}
      </header>

      <section className="lp-hero" ref={heroRef}>
        <div className={`lp-hero-text reveal ${heroIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">JKUSA 2026 · Academic Affairs Secretary</p>
          <h1 className="lp-title">
            Thank <span>you.</span>
          </h1>
          <p className="lp-lead">
            We ran with everything we had.
            <br />
            Arete in Action — always.
          </p>
          <a href="#gratitude" className="lp-btn lp-btn--outline">Read our message</a>
        </div>
        <div className={`lp-hero-photo reveal ${heroIn ? "is-in" : ""}`}>
          <img src="/images/javas1.jpg" alt="Javas Abich" />
        </div>
      </section>

      <section className="lp-stats" ref={statsRef}>
        {STATS.map((s, i) => (
          <div key={s.label} className={`lp-stat reveal ${statsIn ? "is-in" : ""}`} style={{ transitionDelay: `${i * 80}ms` }}>
            <span className="lp-stat-value">{s.value}</span>
            <span className="lp-stat-label">{s.label}</span>
          </div>
        ))}
      </section>

      <section className="lp-gratitude" id="gratitude" ref={gratRef}>
        <div className={`lp-gratitude-text reveal ${gratIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">A message from Javas</p>
          <h2 className="lp-heading">
            The campaign is over.
            <br />
            <span>The gratitude is not.</span>
          </h2>
          <p>
            To every person who believed in Arete in Action — thank you.
            Not the kind of thank you that is said in passing, but the kind
            that is felt deeply and carried forward. You gave this campaign
            meaning that goes far beyond any election result.
          </p>
          <p>
            We knocked on every door we could find. We made calls at odd hours.
            We showed up for every college, every delegate, every conversation.
            That is not nothing. That is everything.
          </p>
          <p>
            The outcome did not go our way. But the standard we held ourselves
            to — the standard of Arete — that does not change with a result.
            Excellence was never about winning. It was always about how we ran.
          </p>
          <p className="lp-sign">— Javas Abich</p>
        </div>
        <figure className={`lp-gratitude-photo reveal ${gratIn ? "is-in" : ""}`}>
          <img src="/images/javas2.jpg" alt="Javas Abich — the campaign journey" />
          <figcaption>
            <span>The candidate</span>
            <span>JKUSA 2026</span>
          </figcaption>
        </figure>
      </section>

      <section className="lp-team" id="team" ref={teamRef}>
        <div className={`lp-team-head reveal ${teamIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">Our people</p>
          <h2 className="lp-heading">
            This was never <span>one person.</span>
          </h2>
          <p className="lp-lead">
            Every number on that dashboard represented a human being who gave
            their time, their voice, and their trust. This page is for them.
          </p>
        </div>
        <div className="lp-team-grid">
          {TEAM.map((line, i) => (
            <div key={line} className={`lp-team-card reveal ${teamIn ? "is-in" : ""}`} style={{ transitionDelay: `${i * 100}ms` }}>
              <span className="lp-team-num">{String(i + 1).padStart(2, "0")}</span>
              <p>{line}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-journey" id="journey" ref={journeyRef}>
        <figure className={`lp-journey-photo reveal ${journeyIn ? "is-in" : ""}`}>
          <img src="/images/javas3.jpg" alt="Javas Abich — Arete in Action campaign" />
          <blockquote>
            <p>Excellence is a discipline, not a destination.</p>
            <cite>— Arete in Action</cite>
          </blockquote>
        </figure>
        <div className={`lp-journey-text reveal ${journeyIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">What we built</p>
          <h2 className="lp-heading">
            136 delegates. 5 colleges.
            <br />
            <span>One standard.</span>
          </h2>
          <p>
            In the weeks of this campaign, the Pontifex team built something
            real — a system, a network, and a culture of accountability that
            did not exist before. That infrastructure belongs to every person
            who contributed to it.
          </p>
          <p>
            The relationships formed across colleges, the conversations had
            in corridors and lecture halls, the commitment shown by every
            team member — these are not erased by a result. They are the
            foundation of what comes next.
          </p>
        </div>
      </section>

      <section className="lp-closing" ref={closeRef}>
        <div className={`lp-closing-inner reveal ${closeIn ? "is-in" : ""}`}>
          <h2 className="lp-closing-title">
            Arete in Action. <span>Always.</span>
          </h2>
          <p>
            The campaign is complete. The standard lives on.
            Thank you for every moment of this journey.
          </p>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div>
            <p className="lp-footer-name">Javas Abich</p>
            <p className="lp-footer-sub">Arete in Action · JKUSA 2026</p>
          </div>
          <Link to="/login" className="lp-btn lp-btn--dark">Team login</Link>
        </div>
        <p className="lp-footer-copy">Pontifex Campaign HQ · JKUSA 2026 Student Election · Thank you.</p>
      </footer>
    </div>
  );
}
