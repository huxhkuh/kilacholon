import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { referenceEntries } from "@/data/reference";
import corpus from "@/data/generated/reference-search.json";
import { includeBodyTerms } from "@/data/search-corpus";
import { searchEntries } from "@/lib/entry-search";
import { useSearchCorpus } from "./useSearchCorpus";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("ignores mismatched article versions and preserves community revisions", () => {
  const indexed = referenceEntries.find(row => row.contentFile)!;
  const community = { ...indexed, contentFile: undefined, fullDescription: "תוספת חדשה" };
  const outdated = { ...indexed, contentFile: "old-version.json" };
  const enriched = includeBodyTerms([community,outdated,indexed], corpus);
  expect(enriched[0]).toBe(community);
  expect(enriched[1]).toBe(outdated);
  expect(enriched[2].searchText).toBeTruthy();
  expect(indexed.searchText).toBeUndefined();
});

it("defers the body index, shares requests, retries failure, and reuses the result across pages", async () => {
  const request = vi.fn().mockResolvedValueOnce({ok:false})
    .mockResolvedValueOnce({ok:true, json: async () => corpus});
  vi.stubGlobal("fetch", request);
  const first = renderHook((query: string) => useSearchCorpus(referenceEntries,query), {initialProps:""});
  expect(request).not.toHaveBeenCalled();
  expect(first.result.current.pending).toBe(false);
  first.rerender("החלופה הטובה");
  const second = renderHook(() => useSearchCorpus(referenceEntries,"ירידת מחירים"));
  expect(first.result.current.pending).toBe(true);
  expect(first.result.current.entries).toBe(referenceEntries);
  expect(request).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(second.result.current.failed).toBe(true));
  expect(first.result.current.failed).toBe(true);
  act(() => first.result.current.retry());
  await waitFor(() => expect(second.result.current.pending).toBe(false));
  expect(second.result.current.failed).toBe(false);
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls.every(([url]) => String(url).includes("reference-search"))).toBe(true);
  expect(searchEntries(first.result.current.entries,"החלופה הטובה").some(entry => entry.slug === "micro-opportunity-cost")).toBe(true);
  first.unmount();
  second.unmount();
  const third = renderHook(() => useSearchCorpus(referenceEntries,"מיסוי הכנסות"));
  expect(third.result.current.pending).toBe(false);
  expect(request).toHaveBeenCalledTimes(2);
});
