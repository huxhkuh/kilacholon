import { type ApprovedRevision, type Entry } from "@/data/content";
import { referenceBySlug } from "@/data/reference";
import { isRequestText, isTopicRequest } from "./entry-search";
import originalLinks from "@/data/generated/reference-sources.json";

type Revision = ApprovedRevision & { author_id: string; change_summary?: string | null; status?: string };
type Action = "כתיבת ערך" | "תיקון" | "עריכה" | "הוספת דוגמה" | "הוספת מקור" | "הצעת נושא";
export type Contribution = {
  id: string; slug: string; title: string; at: string; action: Action; category: string;
};
export type Writer = {
  id: string; order: number; changes: Contribution[]; articles: Map<string, Contribution>;
  originals: number; corrections: number; edits: number; sources: Set<string>; domains: string[];
};
const linksBySlug = new Map<string, string[]>(Object.entries(originalLinks));

function normalizedLink(link: string) {
  try {
    const url = new URL(link.replace(/[.,;:!?]+$/, ""));
    if (url.username || url.password || !/^https?:$/.test(url.protocol)) return "";
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    url.searchParams.sort();
    return url.host + url.pathname.replace(/\/$/, "") + url.search;
  } catch { return ""; }
}

function urls(body: string) {
  return (body.match(/https?:\/\/[^\s<>"'[\]{}|]+/giu) ?? []).map(raw => {
    const value = raw.replace(/[.,;:!?]+$/, "");
    // Keep paired parentheses inside e.g. Wikipedia paths, drop the Markdown wrapper.
    const extra = (value.match(/\)/g)?.length ?? 0) - (value.match(/\(/g)?.length ?? 0);
    return normalizedLink(extra > 0 && value.endsWith(")") ? value.slice(0, -extra) : value);
  }).filter(Boolean);
}

export function communityStats(rows: Revision[], base: ReadonlyMap<string, Entry> = referenceBySlug) {
  const writers = new Map<string, Writer>();
  const known = new Map<string, Set<string>>();
  const activity: Contribution[] = [];
  const published = rows.filter(row => row.author_id && (!row.status || row.status === "approved"))
    .map(row => ({row, at: row.reviewed_at || row.created_at}))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.row.author_id.localeCompare(b.row.author_id));

  for (const {row, at} of published) {
    const {author_id: id, entry_slug: slug, category, title} = row;
    let writer = writers.get(id);
    if (!writer) {
      writer = { id, order: writers.size + 1, changes: [], articles: new Map(), originals: 0, edits: 0,
        corrections: 0, sources: new Set(), domains: [] };
      writers.set(id, writer);
    }
    let action: Action = "הצעת נושא";
    if (!isRequestText(row.summary, row.content)) {
      const seed = base.get(slug);
      const original = !known.has(slug) && (!seed || isTopicRequest(seed));
      let links = known.get(slug);
      if (!links) {
        links = new Set([...(linksBySlug.get(slug) ?? []), ...(seed?.sources ?? []).map(s => s.url)].map(normalizedLink));
        for (const url of urls(seed?.fullDescription ?? "")) links.add(url);
        known.set(slug, links);
      }
      // Reverting an edit, restoring a link or carrying it forward earns no extra credit.
      for (const link of urls(row.content)) {
        if (!links.has(link)) writer.sources.add(link);
        links.add(link);
      }
      if (original) { writer.originals++; action = "כתיבת ערך"; }
      else {
        writer.edits++;
        const reason = row.change_summary?.trim() ?? "";
        if (/^(?:תיקו[ןנ]|תוק[ןנ]|הגהה|תיקנתי)/.test(reason)) {
          writer.corrections++;
          action = "תיקון";
        } else if (reason.startsWith("הוספת דוגמה")) action = "הוספת דוגמה";
        else if (reason.startsWith("הוספת מקור")) action = "הוספת מקור";
        else action = "עריכה";
      }
    }
    const item = { id, slug, title, at, action, category };
    writer.changes.push(item);
    activity.push(item);
  }
  for (const writer of writers.values()) {
    writer.changes.reverse();
    for (const change of writer.changes) {
      if (change.action !== "הצעת נושא" && !writer.articles.has(change.slug)) writer.articles.set(change.slug, change);
    }
    writer.domains = [...new Set([...writer.articles.values()].map(article => article.category))];
  }
  return { writers, activity: activity.reverse() };
}

export function achievements(writer?: Writer) {
  return [
    { title: "הצעד הראשון", description: "תרומה ראשונה שאושרה", total: 1, count: writer?.changes.length ?? 0 },
    { title: "עין חדה", description: "10 תיקונים שאושרו", total: 10, count: writer?.corrections ?? 0 },
    { title: "חוקר", description: "20 מקורות חדשים ושונים", total: 20, count: writer?.sources.size ?? 0 },
    { title: "מייסד", description: "בין מאה הכותבים הראשונים", total: 1, count: writer && writer.order <= 100 ? 1 : 0 },
  ];
}
