import { describe, expect, it } from "vitest";
import { referenceEntries } from "@/data/reference";
import { nearbyEntries, searchEntries, resolveEntry } from "./entry-search";

describe("Hebrew discovery", () => {
  it.each([
    ["מה זה ריבית דריבית?", "ribit-deribit"],
    ["רבית דרבית", "ribit-deribit"],
    ["קרן הש", "keren-hishtalmut"],
    ["מניות", "mania"],
    ["אג״ח", "agach"],
    ["איגרת חוב", "agach"],
    ["תמ”ג", "tamag"],
    ["gDp", "tamag"],
    ["ETF", "keren-sal"],
    ["אינפלציה", "inflatzia"],
    ["משכנתא", "household-mortgage"],
    ["משכנתא הפוכה", "household-reverse-mortgage"],
    ["פקדון", "pikadon-bankai"],
    ["עו״ש", "household-current-account"],
    ["דמי ניהול", "dmei-nihul"],
  ])("ranks %s by meaning", (term, slug) => {
    expect(searchEntries(referenceEntries,term)[0]?.slug).toBe(slug);
  });
  it("does not turn short words into unrelated substrings", () => {
    const unrelated = { ...referenceEntries[0], title:"מסלול משכנתה", aliases:[], tags:[], slug:"example",
      shortDescription:"", searchText:"מסגרת אשראי" };
    expect(searchEntries([unrelated], "מס")).toEqual([]);
  });
  it("offers actual articles after a typo and keeps exact routing strict", () => {
    for (const typo of ["אינפלציא", "אינפליצה", "קרן השתלמוט"]) {
      expect(searchEntries(referenceEntries,typo)).toEqual([]);
      const offers = nearbyEntries(referenceEntries,typo);
      expect(offers[0]?.slug).toBe(typo.startsWith("קרן") ? "keren-hishtalmut" : "inflatzia");
      expect(resolveEntry(referenceEntries,typo)).toBeUndefined();
    }
    expect(nearbyEntries(referenceEntries,"ללא כל התאמה אפשרית")).toEqual([]);
  });
});
