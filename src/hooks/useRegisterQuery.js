import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchRegister } from "../services/register.service.js";

export const REGISTER_KEY = ["register"];

// Switching the college filter keeps the current rows on screen until the new ones arrive
export function useRegisterQuery(collegeFilter) {
  return useQuery({
    queryKey: [...REGISTER_KEY, collegeFilter],
    queryFn: () => fetchRegister(collegeFilter !== "all" ? { college_id: collegeFilter } : {}),
    placeholderData: keepPreviousData,
  });
}

// Changes one cell in the cached register, so a tick shows up at once without reloading anything.
// Follows the same rules the server uses when several people log the same delegate on the same day.
export function patchRegisterCell(queryClient, { delegate_id, contact_date, was_contacted, outcome, byMe }) {
  queryClient.setQueriesData({ queryKey: REGISTER_KEY }, (old) => {
    if (!old?.delegates) return old;
    return {
      ...old,
      delegates: old.delegates.map((d) => {
        if (d.id !== delegate_id) return d;
        const prev = d.entries?.[contact_date];
        const cell = {
          was_contacted: Boolean(prev?.was_contacted || was_contacted),
          outcome: byMe ? outcome : prev?.outcome || outcome,
          has_my_entry: Boolean(prev?.has_my_entry || (byMe && was_contacted)),
        };
        return { ...d, entries: { ...d.entries, [contact_date]: cell } };
      }),
    };
  });
}
