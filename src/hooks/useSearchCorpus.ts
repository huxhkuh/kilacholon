import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Entry } from "@/data/content";
import { fetchSearchCorpus, includeBodyTerms, type SearchCorpus } from "@/data/search-corpus";
import { normalizeSearch } from "@/lib/entry-search";

// Share a single in-flight request across autocomplete, results and browsing.
// The index contains only public words, never queries or community data.
type Snapshot = "idle" | "loading" | "failed" | SearchCorpus;
let snapshot: Snapshot = "idle";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const current = () => snapshot;
function publish(next: Snapshot) {
  snapshot = next;
  listeners.forEach(listener => listener());
}
function load() {
  if (snapshot !== "idle" && snapshot !== "failed") return;
  publish("loading");
  fetchSearchCorpus().then(publish, () => publish("failed"));
}

export function useSearchCorpus(entries: Entry[], query: string) {
  const state = useSyncExternalStore(subscribe, current);
  const hasIndexed = useMemo(() => entries.some(item => !!item.contentFile), [entries]);
  const searching = hasIndexed && !!normalizeSearch(query);
  useEffect(() => {
    if (searching && state === "idle") load();
  }, [searching, state]);
  const corpus = typeof state === "object" && searching ? state : null;
  const enriched = useMemo(() => corpus ? includeBodyTerms(entries, corpus) : entries, [entries, corpus]);
  return {
    entries: enriched,
    pending: searching && (state === "idle" || state === "loading"),
    failed: searching && state === "failed",
    warm: () => { if (hasIndexed && state === "idle") load(); },
    retry: load,
  };
}
