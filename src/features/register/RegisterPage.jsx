import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { submitContact } from "../../services/outbox.js";
import { useRealtime } from "../../hooks/useRealtime";
import { useDebouncedCallback } from "../../hooks/useDebouncedCallback";
import { useRegisterQuery, patchRegisterCell, REGISTER_KEY } from "../../hooks/useRegisterQuery";
import { fetchColleges } from "../../services/colleges.service.js";
import { Search } from "lucide-react";
import { todayYmd } from "../../utils/helpers";
import { RegisterTable } from "./RegisterTable";
import { StartHereCard } from "../onboarding/StartHereCard";
import "./RegisterPage.css";
import { LogoLoader } from "../../components/ui/LogoLoader";

const NO_DELEGATES = [];
const NO_DATES = [];

const FIELD =
  "w-full rounded-xl border border-[#dcdad5] bg-white px-3 py-2 text-[13px] text-[#111318] transition-colors focus:border-[#2a2d33] focus:outline-none focus:ring-2 focus:ring-[#2a2d33]/10";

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
  const { data, error: loadError, isPending } = useRegisterQuery(collegeFilter);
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
    <div className="register-page flex flex-col gap-4">
      <div>
        <h1 className="page-title">Register</h1>
        <p className="page-sub">
          Daily contact sheet · <span className="register-sub-desktop">Today is the rightmost column · </span>Tick and record outcome for each delegate you reach.
        </p>
      </div>

      <StartHereCard />

      {error || loadError ? <p className="login-error">{error || loadError.message || "Failed to load register"}</p> : null}
      {notice ? (
        <p className="m-0 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#92400e]">
          {notice}
        </p>
      ) : null}

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/90 bg-gradient-to-b from-white to-[#f4f5f7] p-3 shadow-[0_1px_2px_rgba(17,24,39,0.06),0_12px_28px_rgba(17,24,39,0.08)] md:p-4">
        <label className="relative min-w-0 flex-[1_1_100%] md:flex-[1_1_260px]">
          <span className="sr-only">Search delegates in the register</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#5b6069]" />
          <input
            type="search"
            className={`${FIELD} pl-9`}
            placeholder="Search name or reg number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search delegates in the register"
          />
        </label>
        {showCollegeFilter ? (
          <label className="flex min-w-0 flex-1 flex-col gap-1 md:min-w-[170px] md:flex-none">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5b6069]">College</span>
            <select className={FIELD} value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)}>
              <option value="all">All colleges</option>
              {colleges.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.code}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="m-0 rounded-full bg-[#15171b] px-3 py-1.5 text-[11.5px] font-semibold text-white">
            {user?.role === "college_manager"
              ? `Scope: ${user.college_code || user.college_name || "your college"}`
              : "Scope: your assigned delegates"}
          </p>
        )}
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
