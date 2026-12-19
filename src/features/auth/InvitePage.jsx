import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { BrandMark } from "../../components/ui/BrandMark";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { Button } from "../../components/ui/Button";
import { passwordStrength } from "../../utils/helpers";
import { describeApiError } from "../../utils/apiError";
import { fetchInvite, acceptInvite } from "../../services/auth.service.js";
import "./ChangePasswordPage.css";

// Opened from an invite link. The new member sets their own password here, and is signed in straight away.
export function InvitePage() {
  const { token } = useParams();
  const { setSessionFromAuthPayload } = useAuth();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null); // { name, email } once the link is checked
  const [status, setStatus] = useState("checking"); // checking | ready | invalid
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchInvite(token)
      .then((data) => {
        if (!cancelled) {
          setInvite(data);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("invalid");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const strength = passwordStrength(next);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (next !== confirm) {
      setError({ title: "The two passwords do not match.", lines: [] });
      return;
    }
    setLoading(true);
    try {
      const data = await acceptInvite(token, next, confirm);
      setSessionFromAuthPayload(data);
      navigate(data.user?.role === "admin" ? "/dashboard" : "/register", { replace: true });
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="change-pw-page">
      <div className="change-pw-card card">
        {status === "checking" ? <p className="change-pw-lead">Checking your invite…</p> : null}

        {status === "invalid" ? (
          <>
            <h1 className="change-pw-title">This link has expired</h1>
            <p className="change-pw-lead">
              The invite link is invalid or has expired. Ask the campaign admin for a new one.
            </p>
            <Link to="/login" className="invite-back">Back to login</Link>
          </>
        ) : null}

        {status === "ready" && invite ? (
          <>
            <BrandMark size={44} className="login-brand-mark" />
            <h1 className="change-pw-title">Welcome, {(invite.name || "").split(" ")[0] || "there"}</h1>
            <p className="change-pw-lead">
              Set your password to join the team. Account: <span className="mono">{invite.email}</span>
            </p>

            <form className="change-pw-form" onSubmit={handleSubmit}>
              <PasswordInput label="New password" name="new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
              <div className="change-pw-strength">
                <div className="change-pw-strength-bar">
                  <div
                    className="change-pw-strength-fill"
                    style={{ width: `${Math.min(100, (strength.score / 5) * 100)}%`, background: strength.color }}
                  />
                </div>
                <span className="mono change-pw-strength-label" style={{ color: strength.color }}>
                  {strength.label}
                </span>
              </div>
              <PasswordInput label="Confirm password" name="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
              {error ? (
                <div className="change-pw-error" role="alert">
                  <strong>{error.title}</strong>
                  {error.lines.length ? (
                    <ul style={{ margin: "0.35rem 0 0", paddingLeft: "1.1rem" }}>
                      {error.lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              <Button type="submit" className="change-pw-submit" disabled={loading}>
                {loading ? "Saving" : "Set password and continue"}
              </Button>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
}
