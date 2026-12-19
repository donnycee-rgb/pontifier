import { useEffect, useState } from "react";
import { fetchColleges } from "../../services/colleges.service.js";
import { createUser } from "../../services/users.service.js";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import "./CreateUserForm.css";

export function CreateUserForm({ onCreated, onCancel }) {
  const [colleges, setColleges] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("team_member");
  const [collegeId, setCollegeId] = useState("");
  const [invite, setInvite] = useState(null); // { url, expires, user, emailed, emailError } once the account exists
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchColleges()
      .then((d) => {
        const list = d.colleges || [];
        setColleges(list);
        setCollegeId((prev) => prev || (list.length ? String(list[0].id) : ""));
      })
      .catch(() => setColleges([]));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      const body = {
        name: name.trim(),
        email: email.trim(),
        role,
        college_id: role === "college_manager" ? Number(collegeId) : undefined,
      };
      const data = await createUser(body);
      setInvite({
        url: data.invite_url,
        expires: data.invite_expires_at,
        user: data.user,
        emailed: Boolean(data.email_sent),
        emailError: data.email_error || "",
      });
    } catch (err) {
      setError(err.message || "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(invite.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy automatically. Select the link and copy it manually.");
    }
  }

  function handleDone() {
    if (invite?.user) onCreated(invite.user);
    onCancel();
  }

  return (
    <div className="create-user">
      {invite ? (
        <div className="create-user-done">
          {invite.emailed ? (
            <>
              <p className="create-user-done-title">Invite emailed to {invite.user?.email}</p>
              <p className="create-user-done-text">
                {invite.user?.name || "The new member"} will get a branded email with a link to set their password. The link
                works once and expires
                {invite.expires ? ` on ${new Date(invite.expires).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}` : " in 7 days"}.
              </p>
              <div className="create-user-actions">
                <Button type="button" variant="ghost" onClick={copyLink}>
                  {copied ? "Copied" : "Copy link instead"}
                </Button>
                <Button type="button" onClick={handleDone}>
                  Done
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="create-user-done-title">Account created for {invite.user?.name || "the new member"}</p>
              <p className="create-user-done-text">
                The invite email could not be sent{invite.emailError ? ` (${invite.emailError})` : ""}. Send this link to the
                new member by hand. They set their own password through it. The link works once and expires
                {invite.expires ? ` on ${new Date(invite.expires).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}` : " in 7 days"}.
              </p>
              <div className="create-user-link mono">{invite.url}</div>
              <div className="create-user-actions">
                <Button type="button" variant="secondary" onClick={copyLink}>
                  {copied ? "Copied" : "Copy link"}
                </Button>
                <Button type="button" onClick={handleDone}>
                  Done
                </Button>
              </div>
            </>
          )}
          {error ? <p className="login-error">{error}</p> : null}
        </div>
      ) : (
        <form className="create-user-form" onSubmit={handleSubmit}>
          {error ? <p className="login-error">{error}</p> : null}
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label className="create-user-label">
            <span>Role</span>
            <select className="create-user-select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="admin">admin</option>
              <option value="college_manager">college_manager</option>
              <option value="team_member">team_member</option>
            </select>
          </label>
          {role === "college_manager" ? (
            <label className="create-user-label">
              <span>College</span>
              <select
                className="create-user-select"
                value={collegeId}
                onChange={(e) => setCollegeId(e.target.value)}
                required
              >
                {colleges.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="create-user-actions">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating" : "Create invite"}
            </Button>
            <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
