import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { Button } from "../../components/ui/Button";
import { passwordStrength } from "../../utils/helpers";
import { describeApiError } from "../../utils/apiError";
import { changePasswordRequest } from "../../services/auth.service.js";
import "./ChangePasswordPage.css";

export function ChangePasswordPage() {
  const { user, updateUser, isAuthenticated, ready, setSessionFromAuthPayload } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (ready && !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (ready && user && !user.is_first_login) {
    return <Navigate to={user.role === "admin" ? "/dashboard" : "/register"} replace />;
  }

  const strength = passwordStrength(next);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (next !== confirm) {
      setError({ title: "New password and confirmation do not match.", lines: [] });
      return;
    }
    setLoading(true);
    try {
      const data = await changePasswordRequest(current, next, confirm);
      setSessionFromAuthPayload(data);
      updateUser({ is_first_login: false });
      navigate(user?.role === "admin" ? "/dashboard" : "/register", { replace: true });
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="change-pw-page">
      <div className="change-pw-card card">
        <h1 className="change-pw-title">Change password required</h1>
        <p className="change-pw-lead">
          For security, you must set a new password before you can use Campaign HQ. This step cannot be skipped.
        </p>

        <form className="change-pw-form" onSubmit={handleSubmit}>
          <PasswordInput label="Current password" name="current" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          <PasswordInput label="New password" name="new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
          <div className="change-pw-strength">
            <div className="change-pw-strength-bar">
              <div
                className="change-pw-strength-fill"
                style={{
                  width: `${Math.min(100, (strength.score / 5) * 100)}%`,
                  background: strength.color,
                }}
              />
            </div>
            <span className="mono change-pw-strength-label" style={{ color: strength.color }}>
              {strength.label}
            </span>
          </div>
          <PasswordInput label="Confirm new password" name="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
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
            {loading ? "Saving" : "Update password and continue"}
          </Button>
        </form>
      </div>
    </div>
  );
}
