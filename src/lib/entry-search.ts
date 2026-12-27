import type { Entry } from "@/data/content";

/** Ignore Hebrew vowel marks and punctuation while preserving meaningful words. */
export const normalizeSearch = (value: string) => value
  .normalize("NFKD")
  .replace(/־/g, " ").replace(/[\u0591-\u05c7]/g, "")
  .toLocaleLowerCase("he")
  .replace(/["׳״]/g, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ")
  .trim();

// The legacy tag is persisted on revisions. Never present it as a subject.
const STUB_TAG = "קצרמר";
export const TOPIC_SUMMARY = "נושא שממתין לכתיבה";
export const TOPIC_CONTENT = "עדיין אין הסבר לנושא הזה. אפשר להציע הגדרה, דוגמה ומקור לקריאה נוספת.";
export const readerSummary = (text: string) => text.replace(/^קצרמר:\s*/, "");
export const topicTags = (tags: string[]) => tags.filter(tag => tag.trim() !== STUB_TAG);
export const isStubEntry = (entry: Entry) => entry.contentStatus === "stub" || entry.tags.includes(STUB_TAG);

export function isRequestText(summary: string, content: string) {
  const body = content.trim();
  return body === TOPIC_CONTENT || (!body && !summary.trim())
    || (/^(?:## [^\n]+\s+)?זהו ערך ריק \(קצרמר\)/.test(body)
      && summary.startsWith("ערך זה הוא קצרמר"));
}

export function isTopicRequest(entry: Entry) {
  // Search index rows intentionally omit the body until the article is opened.
  if (!isStubEntry(entry) || entry.contentFile) return false;
  return isRequestText(entry.shortDescription, entry.fullDescription);
}

/** Keep editorial prompts below the reading material in both reading views. */
export function explanationParts(entry: Entry) {
  const body = entry.fullDescription;
  const start = isStubEntry(entry) ? body.search(/^## (?:נושאים להרחבת הערך|שאלות להרחבה|כיווני הרחבה)\s*$/m) : -1;
  return start > 0
    ? { explanation: body.slice(0, start), questions: body.slice(start) }
    : { explanation: body, questions: "" };
}

/** Resolve an exact slug first, then a unique normalized title or alias. */
export function resolveEntry(entries: Entry[], key: string): Entry | undefined {
  const value = key.trim();
  const direct = entries.find(entry => entry.slug === value);
  if (direct) return direct;
  const normalized = normalizeSearch(value);
  if (!normalized) return undefined;
  const titles = entries.filter(entry => normalizeSearch(entry.title) === normalized);
  if (titles.length) return titles.length === 1 ? titles[0] : undefined;
  const matches = entries.filter(entry => entry.aliases?.some(alias => normalizeSearch(alias) === normalized));
  return matches.length === 1 ? matches[0] : undefined;
}

export const readingMinutes = (entry: Entry) => entry.readingTime ?? Math.max(1, Math.ceil(
  [entry.fullDescription, entry.whyImportant, entry.example, ...entry.pros, ...entry.cons,
    ...entry.faq.map(item => `${item.q} ${item.a}`)].join(" ").split(/\s+/).length / 180,
));

export function readingTimeLabel(entry: Entry) {
  const minutes = readingMinutes(entry);
  return minutes === 1 ? "דקת קריאה" : `${minutes} דקות קריאה`;
}

export function searchEntries(entries: Entry[], query: string) {
  const normalized = normalizeSearch(query);
  if (!normalized) return entries;
  const words = normalized.split(/\s+/);
  return entries.map(entry => {
    const title = normalizeSearch(entry.title);
    const tags = normalizeSearch([...topicTags(entry.tags), ...(entry.aliases ?? [])].join(" "));
    const summary = normalizeSearch(entry.shortDescription);
    const body = entry.searchText ?? normalizeSearch(`${entry.fullDescription} ${entry.whyImportant} ${entry.example}`);
    const all = `${title} ${tags} ${summary} ${body}`;
    if (!words.every(word => all.includes(word))) return { entry, score: 0 };
    const score = (title === normalized ? 100 : title.includes(normalized) ? 50 : 0)
      + words.reduce((sum, word) => sum + (title.includes(word) ? 20 : 0)
        + (tags.includes(word) ? 10 : 0) + (summary.includes(word) ? 5 : 0) + 1, 0);
    return { entry, score };
  }).filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title, "he"))
    .map(result => result.entry);
}
