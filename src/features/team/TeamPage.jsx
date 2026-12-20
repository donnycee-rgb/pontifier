import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { fetchUsers, deactivateUser, activateUser, deleteUser } from "../../services/users.service.js";
import { TeamMemberCard } from "./TeamMemberCard";
import { CreateUserForm } from "./CreateUserForm";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import "./TeamPage.css";
import { LogoLoader } from "../../components/ui/LogoLoader";

const USERS_KEY = ["users"];
const NO_MEMBERS = [];

export function TeamPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState("");

  // Loads once. After that the cards change in place, so nothing flashes or reloads.
  const { data, error: loadError, isPending } = useQuery({
    queryKey: USERS_KEY,
    enabled: user?.role === "admin",
    queryFn: async () => (await fetchUsers()).users || [],
  });
  const members = data ?? NO_MEMBERS;

  if (user?.role !== "admin") {
    return <Navigate to="/register" replace />;
  }

  // Updates the cached list straight away
  function changeMembers(fn) {
    queryClient.setQueryData(USERS_KEY, (old) => (old ? fn(old) : old));
  }
  // Gets the server's version in the background
  function refresh() {
    return queryClient.invalidateQueries({ queryKey: USERS_KEY });
  }

  async function onDeactivate(id) {
    setError("");
    changeMembers((list) => list.map((m) => (m.id === id ? { ...m, is_active: false } : m)));
    try {
      await deactivateUser(id);
    } catch (e) {
      setError(e.message || "Deactivate failed");
    } finally {
      refresh();
    }
  }

  async function onActivate(id) {
    setError("");
    changeMembers((list) => list.map((m) => (m.id === id ? { ...m, is_active: true } : m)));
    try {
      await activateUser(id);
    } catch (e) {
      setError(e.message || "Activate failed");
    } finally {
      refresh();
    }
  }

  async function onDelete(id) {
    setError("");
    changeMembers((list) => list.filter((m) => m.id !== id));
    try {
      await deleteUser(id);
    } catch (e) {
      setError(e.message || "Delete failed");
    } finally {
      refresh();
    }
  }

  // The new member appears at once; their stats and college fill in when the background refresh lands
  function onCreated(created) {
    if (created?.id) {
      changeMembers((list) => [
        {
          assigned_delegates_count: 0,
          delegates_contacted_today: 0,
          delegates_contacted_this_week: 0,
          ...created,
        },
        ...list.filter((m) => m.id !== created.id),
      ]);
    }
    refresh();
  }

  return (
    <div className="team-page">
      <div className="team-page-header">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-sub">Manage campaign accounts · Campaign Lead: Javas Abich</p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          New user
        </Button>
      </div>

      {error || loadError ? <p className="login-error">{error || loadError.message || "Failed to load team"}</p> : null}
      {isPending ? <LogoLoader size={44} /> : null}

      {!isPending ? (
        <div className="team-grid">
          {members.map((m) => (
            <TeamMemberCard
              key={m.id}
              member={m}
              currentUserId={user?.id}
              onDeactivate={onDeactivate}
              onActivate={onActivate}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : null}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create user">
        <CreateUserForm
          onCreated={onCreated}
          onCancel={() => {
            setCreateOpen(false);
            refresh();
          }}
        />
      </Modal>
    </div>
  );
}