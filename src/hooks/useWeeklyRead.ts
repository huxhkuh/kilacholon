import { useEffect, useMemo } from "react";
import { useApprovedRevisions } from "@/hooks/usePublishedEntries";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { isRequestText } from "@/lib/entry-search";

const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" });
const storageKey = "michlchala:weekly-read:v1";
export function weekOf(date = new Date()) {
  const sunday = new Date(localDate.format(date) + "T00:00:00Z");
  sunday.setUTCDate(sunday.getUTCDate() - sunday.getUTCDay());
  return sunday.toISOString().slice(0, 10);
}

let suspendedUntil = 0;
export async function recordRead(ids: string[]) {
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ||
      Date.now() < suspendedUntil) return;
  async function send() {
    const week = weekOf();
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    const seen = new Set<string>(stored?.week === week && Array.isArray(stored.ids) ? stored.ids : []);
    const missing = [...new Set(ids)].filter(id => !seen.has(id));
    if (!missing.length) return;
    // Verify that storage is writable before reporting. Do not generate a visitor identifier.
    localStorage.setItem(storageKey, JSON.stringify({ week, ids: [...seen] }));
    for (let i = 0; i < missing.length; i += 20) {
      const batch = missing.slice(i, i + 20);
      const { data, error } = await supabase.rpc("record_weekly_reads", { p_writers: batch, p_week: week });
      if (error || data !== true) {
        suspendedUntil = Date.now() + 60_000;
        return;
      }
      for (const id of batch) seen.add(id);
      localStorage.setItem(storageKey, JSON.stringify({ week, ids: [...seen] }));
    }
  }
  try {
    if (navigator.locks) await navigator.locks.request(storageKey, send);
    else await send();
  } catch { /* Counting is optional. A failed report never interrupts reading. */ }
}

export function useWeeklyRead(slug?: string) {
  const { user, loading } = useAuth();
  const { data } = useApprovedRevisions();
  const ids = useMemo(() => (data ?? []).filter(r => r.entry_slug === slug &&
    r.author_id && r.author_id !== user?.id && !isRequestText(r.summary, r.content)).map(r => r.author_id),
  [slug, data, user?.id]);
  useEffect(() => {
    if (!slug || !ids.length || loading) return;
    let timer: number;
    function schedule() {
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") timer = window.setTimeout(() => {
        document.removeEventListener("visibilitychange", schedule);
        if (document.visibilityState === "visible") void recordRead(ids);
      }, 8000);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", schedule); };
  }, [ids, slug, loading]);
}
