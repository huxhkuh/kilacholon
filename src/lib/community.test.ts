import { expect, it, vi } from "vitest";
import type { Entry } from "@/data/content";
import { achievements, communityStats, type Writer } from "./community";
import { TOPIC_CONTENT, TOPIC_SUMMARY } from "./entry-search";

// Keep fixtures independent of catalog growth and of the full article download.
vi.mock("@/data/reference", () => ({ referenceBySlug: new Map() }));
vi.mock("@/data/generated/reference-sources.json", () => ({
  default: { imported: ["https://catalog.example.org/existing/"] },
}));

type Row = Parameters<typeof communityStats>[0][number];
const at = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, n)).toISOString();
function row(n: number, overrides: Partial<Row> = {}): Row {
  return {
    author_id: "writer", entry_slug: "demo", title: "דוגמה", category: "stocks",
    summary: "תקציר", content: "גוף הערך", tags: [], change_summary: null,
    created_at: at(n), reviewed_at: null, status: "approved", ...overrides,
  };
}
function seed(overrides: Partial<Entry> = {}): Entry {
  return {
    slug: "demo", title: "דוגמה", category: "stocks", level: "מתחילים", tags: [],
    shortDescription: "תקציר", fullDescription: "הסבר", whyImportant: "", example: "",
    pros: [], cons: [], faq: [], related: [], views: 0, updatedAt: at(0), ...overrides,
  };
}
const base = (...entries: Entry[]) => new Map(entries.map(entry => [entry.slug, entry]));
const unlocked = (writer?: Writer) => achievements(writer).filter(a => a.count >= a.total).map(a => a.title);

it("orders by first approval, skips unapproved and unidentified rows, and credits the first 100 distinct writers", () => {
  const rows = Array.from({ length: 101 }, (_, i) => row(i, {
    author_id: "writer-" + i, reviewed_at: at(101 - i),
  }));
  const { writers, activity } = communityStats([
    ...rows, row(0, { author_id: "writer-100" }), row(0, { author_id: "" }),
    row(0, { author_id: "pending", status: "pending" }), row(0, { author_id: "rejected", status: "rejected" }),
  ]);
  expect(writers.size).toBe(101);
  expect(activity).toHaveLength(102);
  expect(activity[0]).toMatchObject({ id: "writer-0", at: at(101) });
  expect(writers.get("writer-100")?.order).toBe(1);
  expect(writers.get("writer-1")?.order).toBe(100);
  expect(unlocked(writers.get("writer-1"))).toContain("מייסד");
  expect(writers.get("writer-0")?.order).toBe(101);
  expect(unlocked(writers.get("writer-0"))).toEqual(["הצעד הראשון"]);
  expect(unlocked()).toEqual([]);
});

it("awards the first contribution, tenth correction and twentieth distinct source only at their thresholds", () => {
  const revisions = Array.from({ length: 10 }, (_, i) => row(i, {
    change_summary: "תיקון נקודתי",
    content: "https://data.example.org/report/" + i + " https://data.example.org/table/" + i,
  }));
  const forRows = (rows: Row[]) => communityStats(rows, base(seed())).writers.get("writer")!;
  const first = forRows(revisions.slice(0, 1));
  expect(unlocked(first)).toContain("הצעד הראשון");
  const almost = forRows([...revisions.slice(0, 9), row(9, {
    content: "https://data.example.org/table/9", change_summary: "הוספת מקור",
  })]);
  expect(almost.corrections).toBe(9);
  expect(almost.sources.size).toBe(19);
  expect(unlocked(almost)).not.toContain("עין חדה");
  expect(unlocked(almost)).not.toContain("חוקר");
  const full = forRows(revisions);
  expect(full.corrections).toBe(10);
  expect(full.sources.size).toBe(20);
  expect(unlocked(full)).toEqual(expect.arrayContaining(["עין חדה", "חוקר"]));
});

it("counts topic suggestions as contributions but reserves authorship for the first substantive version", () => {
  const topic = { summary: TOPIC_SUMMARY, content: TOPIC_CONTENT, tags: ["קצרמר"] };
  const { writers, activity } = communityStats([
    row(3, { change_summary: "תיקון נקודתי" }),
    row(1, { ...topic, author_id: "asker" }),
    row(2, { change_summary: "תיקון ראשון" }),
    row(4, { entry_slug: "open" }),
    row(5, { entry_slug: "short", change_summary: "הוספת דוגמה קצרה" }),
  ], base(
    seed({ slug: "open", shortDescription: TOPIC_SUMMARY, fullDescription: TOPIC_CONTENT, contentStatus: "stub" }),
    seed({ slug: "short", contentStatus: "stub" }),
  ));
  const asker = writers.get("asker")!;
  expect(asker).toMatchObject({ originals: 0, edits: 0, corrections: 0, domains: [] });
  expect(asker.articles.size).toBe(0);
  expect(unlocked(asker)).toContain("הצעד הראשון");
  expect(writers.get("writer")).toMatchObject({ originals: 2, edits: 2, corrections: 1 });
  expect(activity.map(c => c.action)).toEqual(["הוספת דוגמה", "כתיבת ערך", "תיקון", "כתיבת ערך", "הצעת נושא"]);
});

it("keeps every action newest-first but shows one latest title and category per article", () => {
  const { writers } = communityStats([
    row(1), row(4, { title: "שם מעודכן", category: "bonds", change_summary: "  הגהה  " }),
    row(2, { entry_slug: "another", category: "bonds" }),
    row(3, { change_summary: "הוספת מקור" }),
  ], base(seed()));
  const writer = writers.get("writer")!;
  expect(writer.changes.map(c => c.action)).toEqual(["תיקון", "הוספת מקור", "כתיבת ערך", "עריכה"]);
  expect(writer).toMatchObject({ originals: 1, edits: 3, corrections: 1, domains: ["bonds"] });
  expect(writer.articles.size).toBe(2);
  expect(writer.articles.get("demo")).toMatchObject({ title: "שם מעודכן", category: "bonds", at: at(4) });
  expect(writer.sources.size).toBe(0);
});

it("does not credit base article links, seed source lists or references from metadata-only catalog entries", () => {
  const { writers } = communityStats([
    row(1, { content: "[https://data.example.org/a?utm_source=site מקור] https://data.example.org/b#section" }),
    row(2, { entry_slug: "imported", content: "[https://catalog.example.org/existing#note כותרת]" }),
  ], base(
    seed({ fullDescription: "[https://data.example.org/a רישום]", sources: [{ title: "נתונים", url: "https://data.example.org/b/" }] }),
    seed({ slug: "imported", contentFile: "imported.json", fullDescription: "" }),
  ));
  const writer = writers.get("writer")!;
  expect(writer.sources.size).toBe(0);
  expect(writer.edits).toBe(2);
});

it("ignores tracking, fragments, reordered parameters, duplicate links and restorations across authors", () => {
  const source = "https://DATA.example.org/item/?b=2&a=1&utm_source=mail#table";
  const same = "http://data.example.org/item?a=1&b=2&UTM_CAMPAIGN=post&fbclid=abc&gclid=xyz";
  const { writers } = communityStats([
    row(1, { content: "[" + source + " מקור] [שוב](" + same + ")" }),
    row(2, { author_id: "editor", content: source }),
    row(3, { author_id: "editor", content: "הסרה זמנית" }),
    row(4, { author_id: "editor", content: same }),
    row(5, { author_id: "editor", content: same + " https://data.example.org/item?b=3&a=1." }),
    row(6, { entry_slug: "other", content: source }),
  ].reverse());
  expect(writers.get("writer")?.sources).toEqual(new Set(["data.example.org/item?a=1&b=2"]));
  expect(writers.get("editor")?.sources).toEqual(new Set(["data.example.org/item?a=1&b=3"]));
});

it("ignores links with credentials, invalid URLs, and unsupported schemes", () => {
  const writer = communityStats([row(1, { content: "https://user:pass@example.org https://?bad ftp://example.org" })]).writers.get("writer");
  expect(writer?.sources.size).toBe(0);
});

it("keeps distinct wiki source links with parentheses in their paths", () => {
  const content = "[https://example.org/Bank_(finance) כותרת] [https://example.org/Bank_(river) עוד מקור]";
  expect(communityStats([row(1, { content })]).writers.get("writer")?.sources.size).toBe(2);
});

it("avoids double credit for the same plain URL and Markdown reference at the end of a sentence", () => {
  const content = "https://example.org/data ואפשר לבדוק גם [כאן](https://example.org/data).";
  expect(communityStats([row(1, { content })]).writers.get("writer")?.sources).toEqual(new Set(["example.org/data"]));
});

it("accepts article slugs that coincide with inherited object properties", () => {
  const result = communityStats([row(1, { entry_slug: "constructor" })]);
  expect(result.writers.get("writer")?.originals).toBe(1);
});
