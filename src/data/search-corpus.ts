import type { Entry } from "./content";
import searchUrl from "./generated/reference-search.json?url";

export type SearchCorpus = Record<string, string>;

// Vite embeds the hashed URL only. Fetching JSON on demand allows a real
// network retry even if a browser would cache a failed dynamic module import.
export async function fetchSearchCorpus(): Promise<SearchCorpus> {
  const response = await fetch(searchUrl);
  if (!response.ok) throw new Error("Search index unavailable");
  const data = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data) || !Object.keys(data).length ||
      !Object.values(data).every(text => typeof text === "string")) {
    throw new Error("Invalid search index");
  }
  return data;
}

export function includeBodyTerms(entries: Entry[], corpus: SearchCorpus) {
  // Only versioned metadata records need enrichment. An approved revision
  // contains its own body and must never inherit text from the old article.
  return entries.map(entry => entry.contentFile && !entry.fullDescription &&
    typeof corpus[entry.contentFile] === "string"
    ? { ...entry, searchText: corpus[entry.contentFile] }
    : entry);
}
