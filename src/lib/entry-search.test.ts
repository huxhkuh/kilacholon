import { describe, expect, it } from "vitest";
import type { Entry } from "@/data/content";
import { isStubEntry, isTopicRequest, normalizeSearch, readerSummary, readingTimeLabel, resolveEntry, searchEntries, topicTags, TOPIC_CONTENT } from "./entry-search";

const entry = (slug: string, title: string, body = "", tags: string[] = []): Entry => ({
  slug, title, category: "economy", fullDescription: body, tags, shortDescription: "",
  level: "מתחילים", whyImportant: "", example: "", pros: [], cons: [], faq: [],
  related: [], views: 0, updatedAt: "2026-09-01",
});

describe("encyclopedia search", () => {
  it("finds Hebrew abbreviations regardless of quote style and vowel marks", () => {
    expect(normalizeSearch('אִינְפְלַצְיָה')).toBe("אינפלציה");
    expect(searchEntries([entry("bonds", 'אג״ח ממשלתיות')], 'אגח')).toHaveLength(1);
    expect(searchEntries([entry("bonds", 'אג״ח ממשלתיות')], 'אג"ח')).toHaveLength(1);
  });
  it("ranks exact and partial titles above mentions in the article body", () => {
    const input = [entry("body", "תוצר", "אינפלציה"), entry("partial", "אינפלציה צפויה"), entry("exact", "אינפלציה")];
    expect(searchEntries(input, "אינפלציה").map(item => item.slug)).toEqual(["exact", "partial", "body"]);
    expect(input[0].slug).toBe("body");
  });
  it("requires every search word and searches tags as well", () => {
    const input = [entry("found", "ריבית", "", ["ריאלית"]), entry("missing", "ריבית נומינלית")];
    expect(searchEntries(input, "ריבית ריאלית").map(item => item.slug)).toEqual(["found"]);
  });
});

describe("reading and writing routes", () => {
  const fund = { ...entry("keren-hishtalmut", "קרן השתלמות"), aliases: ["קופה לדוגמה"] };
  it("prefers actual slugs, resolves unique Hebrew titles and aliases and never guesses", () => {
    expect(resolveEntry([fund], "קרן־השתלמות")).toBe(fund);
    expect(resolveEntry([fund], "קֶרֶן-השתלמות")).toBe(fund);
    expect(resolveEntry([fund], "קופה לדוגמה")).toBe(fund);
    const other = { ...fund, slug: "other", title: "מושג אחר" };
    expect(resolveEntry([fund, other], "קופה לדוגמה")).toBeUndefined();
    expect(resolveEntry([fund, other], "other")).toBe(other);
    expect(resolveEntry([fund], "קרן")).toBeUndefined();
  });

  it("keeps short articles distinct from old and new placeholder requests and unloaded articles", () => {
    const brief = entry("short", "מושג", "יש כאן הסבר", ["קצרמר", "כלכלה"]);
    expect(isStubEntry(brief)).toBe(true);
    expect(isTopicRequest(brief)).toBe(false);
    expect(isTopicRequest({ ...brief, fullDescription: "", contentFile: "short.json" })).toBe(false);
    expect(isTopicRequest({ ...brief, fullDescription: TOPIC_CONTENT })).toBe(true);
    expect(isTopicRequest({ ...brief, shortDescription: "ערך זה הוא קצרמר.", fullDescription: "## מושג\n\nזהו ערך ריק (קצרמר) שעדיין לא נכתב." })).toBe(true);
    expect(topicTags(brief.tags)).toEqual(["כלכלה"]);
    expect(searchEntries([brief], "קצרמר")).toEqual([]);
    expect(readerSummary("קצרמר: הגדרה חשובה")).toBe("הגדרה חשובה");
    expect(readingTimeLabel(brief)).toBe("דקת קריאה");
    expect(readingTimeLabel({ ...brief, readingTime: 2 })).toBe("2 דקות קריאה");
  });
});
