import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { recordRead, useWeeklyRead, weekOf } from "./useWeeklyRead";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({supabase: {rpc}}));
vi.mock("@/hooks/useAuth", () => ({useAuth: () => ({user: {id: "self"}, loading: false})}));
vi.mock("@/hooks/usePublishedEntries", () => ({
  useApprovedRevisions: () => ({data: ["one", "self", "one", "two"].map(author_id =>
    ({entry_slug: "article", author_id, summary: "summary", content: "content"}))}),
}));

beforeEach(() => {
  vi.useFakeTimers();
  rpc.mockReset().mockResolvedValue({data:true});
  localStorage.clear();
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it("rolls the week over at midnight Sunday in Israel, including daylight saving", () => {
  expect(weekOf(new Date("2026-12-26T21:59Z"))).toBe("2026-12-20");
  expect(weekOf(new Date("2026-12-26T22:00Z"))).toBe("2026-12-27");
  expect(weekOf(new Date("2026-06-27T21:00Z"))).toBe("2026-06-28");
});

it("counts each contributor once per browser per week, without an article or reader ID", async () => {
  await recordRead(["a","a","b"]);
  await recordRead(["b","a"]);
  await recordRead(["c","a"]);
  expect(rpc).toHaveBeenCalledTimes(2);
  expect(rpc).toHaveBeenNthCalledWith(1,"record_weekly_reads",{p_week:weekOf(),p_writers:["a","b"]});
  expect(rpc).toHaveBeenNthCalledWith(2,"record_weekly_reads",{p_week:weekOf(),p_writers:["c"]});
  vi.setSystemTime(Date.now()+7*86400000);
  await recordRead(["a"]);
  expect(rpc).toHaveBeenCalledTimes(3);
});

it("only counts after eight visible seconds, filtering the author and repeated contributions", async () => {
  let visibility = "visible";
  vi.spyOn(document,"visibilityState","get").mockImplementation(() => visibility as DocumentVisibilityState);
  const hook = renderHook(() => useWeeklyRead("article"));
  await act(() => vi.advanceTimersByTimeAsync(7999));
  visibility = "hidden";
  document.dispatchEvent(new Event("visibilitychange"));
  await act(() => vi.advanceTimersByTimeAsync(10000));
  expect(rpc).not.toHaveBeenCalled();
  visibility = "visible";
  document.dispatchEvent(new Event("visibilitychange"));
  await act(() => vi.advanceTimersByTimeAsync(8000));
  expect(rpc).toHaveBeenCalledWith("record_weekly_reads",{p_week:weekOf(),p_writers:["one","two"]});
  hook.unmount();
});

it("skips reporting with blocked storage", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  await recordRead(["a"]);
  expect(rpc).not.toHaveBeenCalled();
});
