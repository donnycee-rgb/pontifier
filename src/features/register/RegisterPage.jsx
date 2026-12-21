import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { submitContact } from "../../services/outbox.js";
import { useRealtime } from "../../hooks/useRealtime";
import { useDebouncedCallback } from "../../hooks/useDebouncedCallback";
import { useRegisterQuery, patchRegisterCell, REGISTER_KEY } from "../../hooks/useRegisterQuery";
import { fetchColleges } from "../../services/colleges.service.js";
import { todayYmd } from "../../utils/helpers";
import { RegisterTable } from "./RegisterTable";
import { StartHereCard } from "../onboarding/StartHereCard";
import "./RegisterPage.css";
import { LogoLoader } from "../../components/ui/LogoLoader";

const NO_DELEGATES = [];
const NO_DATES = [];

export function RegisterPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [colleges, setColleges] = useState([]);
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [pendingByDelegate, setPendingByDelegate] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // The sheet loads once. After that it changes cell by cell, so ticking someone never reloads the page.
  const { data, error: loadError, isPending, isPlaceholderData } = useRegisterQuery(collegeFilter);
  const delegates = data?.delegates ?? NO_DELEGATES;
  const dates = data?.dates ?? NO_DATES;

  useEffect(() => {
    if (user?.role !== "admin") return;
    fetchColleges()
      .then((d) => setColleges(d.colleges || []))
      .catch(() => {});
  }, [user?.role]);

  // A fresh copy from the server, fetched in the background while the sheet stays on screen
  const refreshSoon = useDebouncedCallback(
    () => queryClient.invalidateQueries({ queryKey: REGISTER_KEY }),
    1500
  );

  // Someone else ticked a delegate: update that one cell. Without the details, fall back to a quiet refresh.
  useRealtime(["register_updated"], (payload) => {
    if (payload?.delegate_id && payload.contact_date && payload.contacted_by) {
      patchRegisterCell(queryClient, {
        delegate_id: payload.delegate_id,
        contact_date: payload.contact_date,
        was_contacted: payload.was_contacted,
        outcome: payload.outcome,
        byMe: payload.contacted_by === user?.id,
      });
    } else {
      refreshSoon();
    }
  });

  // A new day means a new column: pick up the new week from the server
  useEffect(() => {
    let lastDay = todayYmd();
    const checkDayChange = setInterval(() => {
      const now = todayYmd();
      if (now !== lastDay) {
        lastDay = now;
        queryClient.invalidateQueries({ queryKey: REGISTER_KEY });
      }
    }, 60000);
    return () => clearInterval(checkDayChange);
  }, [queryClient]);

  const onRequestTick = useCallback((delegateId) => {
    setPendingByDelegate((p) => ({ ...p, [delegateId]: true }));
  }, []);

  const onSelectOutcome = useCallback(
    async (delegateId, outcome) => {
      const today = todayYmd();
      try {
        const result = await submitContact({
          delegate_id: delegateId,
          contact_date: today,
          was_contacted: true,
          outcome,
          notes: null,
        });
        setPendingByDelegate((p) => {
          const next = { ...p };
          delete next[delegateId];
          return next;
        });
        setNotice(result.queued ? "Saved offline. It will sync when you are back online." : "");
        // Show the result straight away; nothing else needs to be fetched
        patchRegisterCell(queryClient, {
          delegate_id: delegateId,
          contact_date: today,
          was_contacted: true,
          outcome,
          byMe: true,
        });
      } catch (e) {
        setError(e.message || "Failed to save entry");
        setPendingByDelegate((p) => {
          const next = { ...p };
          delete next[delegateId];
          return next;
        });
      }
    },
    [queryClient]
  );

  const showCollegeFilter = user?.role === "admin";

  // Name search runs on the loaded rows, so it responds instantly without another request
  const q = search.trim().toLowerCase();
  const visibleDelegates = q
    ? delegates.filter((d) => `${d.name} ${d.reg_number || ""} ${d.college || ""}`.toLowerCase().includes(q))
    : delegates;

  return (
    <div className="register-page">
      <h1 className="page-title">Register</h1>
      <p className="page-sub">
        Daily contact sheet · <span className="register-sub-desktop">Today is the rightmost column · </span>Tick and record outcome for each delegate you reach.
      </p>

      <StartHereCard />
      {error || loadError ? <p className="login-error">{error || loadError.message || "Failed to load register"}</p> : null}
      {notice ? <p className="register-hint mono">{notice}</p> : null}

      <div className="register-toolbar panel">
        {showCollegeFilter ? (
          <label className="register-filter">
            <span className="register-filter-label mono">College</span>
            <select
              className="register-filter-select"
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
            >
              <option value="all">All colleges</option>
              {colleges.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.code}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="register-scope mono">
            {user?.role === "college_manager"
              ? `Scope: ${user.college_code || user.college_name || "your college"}`
              : "Scope: your assigned delegates"}
          </p>
        )}
        <input
          type="search"
          className="register-search"
          placeholder="Search name or reg number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search delegates in the register"
        />
        <p className="register-hint mono register-toolbar-end">
          {visibleDelegates.length}{q ? ` of ${delegates.length}` : ""} in view{isPlaceholderData ? " · updating…" : ""}
        </p>
      </div>

      {isPending ? <LogoLoader size={44} /> : null}

      {!isPending ? (
        <RegisterTable
          dates={dates}
          todayStr={todayYmd()}
          delegates={visibleDelegates}
          pendingByDelegate={pendingByDelegate}
          onRequestTick={onRequestTick}
          onSelectOutcome={onSelectOutcome}
          readOnly={false}
        />
      ) : null}
    </div>
  );
}