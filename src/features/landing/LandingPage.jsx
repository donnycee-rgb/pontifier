import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css";
import { BrandMark } from "../../components/ui/BrandMark";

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

// What a new member can expect. Deliberately no policy: the manifesto is not out yet.
const STEPS = [
  "Tell your college lead you are in. They will point you to the delegates in your college.",
  "The campaign admin creates your account. You set your own password the first time you log in.",
  "Join the first team briefing. The date is confirmed by the team before it is announced.",
  "Start with a call list. Every person you reach is logged, so the next person knows where things stand.",
];

const TEAM = [
  "Every delegate who opens a door for us",
  "Every new member who picks up the phone",
  "Every college still finding its voice",
  "Every person who stands with Arete in Action",
];

const STATS = [
  { value: "136+", label: "Delegates engaged in 2026" },
  { value: "5", label: "Colleges reached in 2026" },
  { value: "2027", label: "Elections ahead" },
  { value: "1", label: "Standard: Arete" },
];

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [heroRef, heroIn] = useInView(0.05);
  const [statsRef, statsIn] = useInView(0.2);
  const [welcomeRef, welcomeIn] = useInView(0.15);
  const [teamRef, teamIn] = useInView(0.15);
  const [manifestoRef, manifestoIn] = useInView(0.15);
  const [joinRef, joinIn] = useInView(0.15);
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
            <BrandMark size={28} className="lp-brand-mark" />
            <span>Pontifex <span className="lp-brand-sub">Arete in Action</span></span>
          </span>
          <nav className="lp-nav-links">
            <a href="#welcome">Welcome</a>
            <a href="#manifesto">Manifesto</a>
            <a href="#join">Join</a>
            <Link to="/login" className="lp-btn lp-btn--dark">Team login</Link>
          </nav>
          <button type="button" className="lp-menu-btn" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <span className={menuOpen ? "is-open" : ""} />
          </button>
        </div>
        {menuOpen && (
          <div className="lp-mobile-menu">
            <a href="#welcome" onClick={closeMenu}>Welcome</a>
            <a href="#manifesto" onClick={closeMenu}>Manifesto</a>
            <a href="#join" onClick={closeMenu}>Join</a>
            <Link to="/login" className="lp-btn lp-btn--dark" onClick={closeMenu}>Team login</Link>
          </div>
        )}
      </header>

      <section className="lp-hero" ref={heroRef}>
        <div className={`lp-hero-text reveal ${heroIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">JKUSA 2027 · Welcome</p>
          <h1 className="lp-title">
            Welcome, <span>new members.</span>
          </h1>
          <p className="lp-lead">
            Arete in Action is growing into the 2027 elections.
            <br />
            Here is where you fit in, and what comes next.
          </p>
          <div className="lp-hero-actions">
            <a href="#join" className="lp-btn lp-btn--outline">How to join</a>
            <a href="#welcome" className="lp-btn lp-btn--ghost">Read the welcome</a>
          </div>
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

      <section className="lp-gratitude" id="welcome" ref={welcomeRef}>
        <div className={`lp-gratitude-text reveal ${welcomeIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">A welcome from the team</p>
          <h2 className="lp-heading">
            You are not joining late.
            <br />
            <span>You are joining the standard.</span>
          </h2>
          <p>
            Arete in Action started with a simple idea: every student deserves
            a representative who works for them, answers for them, and keeps
            showing up. The people who built the 2026 campaign proved that
            idea can run on real conversations, careful follow-up and a team
            that shows up when it counts.
          </p>
          <p>
            You are arriving at a good moment. The 2027 elections are ahead,
            and the groundwork is already in place: the lists, the calls, the
            follow-ups and the people who know how each college works.
          </p>
          <p>
            Learn the system, meet the people, and ask questions early. Nobody
            is expected to know everything on day one.
          </p>
          <p className="lp-sign">The Pontifex team · Campaign lead: Javas Abich</p>
        </div>
        <figure className={`lp-gratitude-photo reveal ${welcomeIn ? "is-in" : ""}`}>
          <img src="/images/javas2.jpg" alt="Javas Abich — the campaign journey" />
          <figcaption>
            <span>Campaign lead</span>
            <span>JKUSA 2027</span>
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
            Every name on the team list is someone who gave their time, their
            voice and their trust. New members join that same circle.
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

      <section className="lp-journey" id="manifesto" ref={manifestoRef}>
        <figure className={`lp-journey-photo reveal ${manifestoIn ? "is-in" : ""}`}>
          <img src="/images/javas3.jpg" alt="Javas Abich — Arete in Action campaign" />
          <blockquote>
            <p>Excellence is a discipline, not a destination.</p>
            <cite>— Arete in Action</cite>
          </blockquote>
        </figure>
        <div className={`lp-journey-text reveal ${manifestoIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">The manifesto</p>
          <h2 className="lp-heading">
            Coming soon.
            <br />
            <span>We will not guess at it.</span>
          </h2>
          <p>
            The official JKUSA 2027 manifesto is still awaited. Until it is
            released, this page will not list policies or promises. Anything
            you read elsewhere about our positions before then is not from the
            campaign.
          </p>
          <p>
            When the manifesto is ready, it will be published here first, in
            full. Questions in the meantime are welcome through your college
            lead.
          </p>
        </div>
      </section>

      <section className="lp-team lp-join" id="join" ref={joinRef}>
        <div className={`lp-team-head reveal ${joinIn ? "is-in" : ""}`}>
          <p className="lp-eyebrow">Join the team</p>
          <h2 className="lp-heading">
            Four steps <span>to get started.</span>
          </h2>
        </div>
        <div className="lp-team-grid">
          {STEPS.map((line, i) => (
            <div key={line} className={`lp-team-card reveal ${joinIn ? "is-in" : ""}`} style={{ transitionDelay: `${i * 100}ms` }}>
              <span className="lp-team-num">{String(i + 1).padStart(2, "0")}</span>
              <p>{line}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-closing" ref={closeRef}>
        <div className={`lp-closing-inner reveal ${closeIn ? "is-in" : ""}`}>
          <h2 className="lp-closing-title">
            Arete in Action. <span>Always.</span>
          </h2>
          <p>
            Welcome to the team. The standard is set, and there is room for
            you in it.
          </p>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div>
            <p className="lp-footer-name">Javas Abich</p>
            <p className="lp-footer-sub">Arete in Action · JKUSA 2027</p>
          </div>
          <Link to="/login" className="lp-btn lp-btn--dark">Team login</Link>
        </div>
        <p className="lp-footer-copy">Pontifex Campaign HQ · JKUSA 2027 Student Elections · Welcome.</p>
      </footer>
    </div>
  );
}
