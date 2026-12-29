import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useApprovedRevisions } from "@/hooks/usePublishedEntries";
import ArticleContributors from "./ArticleContributors";

const db = vi.hoisted(() => ({
  revisions: vi.fn(),
  profiles: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from(table: string) {
    let ids: string[] = [];
    let offset = 0;
    const query = {
      select(fields: string) { db.select(table, fields); return query; },
      eq(field: string, value: string) { db.eq(field, value); return query; },
      order() { return query; },
      range(start: number) { offset = start; return query; },
      in(_key: string, values: string[]) { ids = values; return query; },
      abortSignal(signal: AbortSignal) {
        return table === "entry_revisions" ? db.revisions(offset) : db.profiles(ids, signal);
      },
    };
    return query;
  },
} }));
const revision = (author_id: string, entry_slug = "a", status = "approved") => ({ author_id, entry_slug, status });
const ok = (data: unknown[]) => ({ data, error: null });
let client: QueryClient;
beforeEach(() => {
  vi.resetAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
  db.profiles.mockImplementation(async (ids: string[]) => ok([...ids].reverse().map(id =>
    ({ id, display_name: "שם " + id, avatar_url: null }))));
});
afterEach(() => { cleanup(); client.clear(); });

// A second observer mirrors the article's existing subscription.
function Page({ slug }: { slug: string }) {
  useApprovedRevisions();
  return <ArticleContributors key={slug} slug={slug} editLink={"/edit/" + slug} waiting={false} />;
}
const page = (slug: string) => <QueryClientProvider client={client}>
  <MemoryRouter><Page slug={slug} /></MemoryRouter>
</QueryClientProvider>;

it("uses every page of the shared approved revision query and credits each writer once", async () => {
  db.revisions.mockResolvedValueOnce(ok(Array.from({ length: 500 }, () => revision("אחד"))))
    .mockResolvedValueOnce(ok([revision("אחר", "b"), revision("טיוטה", "a", "pending"),
      revision("נדחה", "a", "rejected"), revision("שני")]));
  render(page("a"));
  await screen.findByText("שם שני");
  expect(screen.getByRole("link", { name: "שם שני" }).getAttribute("href")).toBe("/community?writer=" + encodeURIComponent("שני"));
  expect(db.eq).toHaveBeenCalledWith("status", "approved");
  expect(db.revisions.mock.calls).toEqual([[0], [500]]);
  expect(db.select).toHaveBeenCalledWith("profiles", "id, display_name, avatar_url, contributions_count");
  expect(db.profiles.mock.calls.map(([ids]) => ids)).toEqual([["אחד", "שני"]]);
  expect(screen.getAllByRole("listitem").map(item => item.textContent)).toEqual(["שם אחד", "שם שני"]);
});

it("invites contributions without inventing authors or requesting profiles for a seed article", async () => {
  db.revisions.mockResolvedValue(ok([revision("אחר", "b")]));
  render(page("a"));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(screen.getByRole("link", { name: "הציעו שיפור לערך" }).getAttribute("href")).toBe("/edit/a");
  expect(db.profiles).not.toHaveBeenCalled();
  expect(screen.queryByRole("list")).toBeNull();
});

it("requests the remaining names on expansion, with bounded query sizes", async () => {
  db.revisions.mockResolvedValue(ok(Array.from({ length: 46 }, (_, i) => revision(String(i)))));
  render(page("a"));
  await screen.findByText("שם 2");
  expect(db.profiles).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("שם 45")).toBeNull();
  const toggle = screen.getByRole("button", { name: "ועוד 43" });
  fireEvent.click(toggle);
  await screen.findByText("שם 45");
  expect(db.profiles.mock.calls.map(([ids]) => ids.length)).toEqual([3, 40, 3]);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(toggle);
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
});

it("does not expose identifiers or an email when a profile is missing or malformed", async () => {
  db.revisions.mockResolvedValue(ok([revision("missing-id"), revision("email-id")]));
  db.profiles.mockResolvedValue(ok([{ id: "email-id", display_name: "mail@example.invalid", avatar_url: null }]));
  render(page("a"));
  const names = await screen.findAllByText("כותב");
  expect(names).toHaveLength(2);
  expect(document.body.textContent).not.toMatch(/missing-id|email-id|mail@/);
});

it("isolates late profile responses from the next article and supports retry", async () => {
  db.revisions.mockResolvedValue(ok([revision("א"), revision("ב", "b")]));
  let finish!: (rows: ReturnType<typeof ok>) => void;
  const paused = new Promise<ReturnType<typeof ok>>(resolve => { finish = resolve; });
  db.profiles.mockReturnValueOnce(paused).mockResolvedValueOnce({ error: "offline" }).mockResolvedValueOnce({ error: "offline" });
  const view = render(page("a"));
  await waitFor(() => expect(db.profiles).toHaveBeenCalledTimes(1));
  view.rerender(page("b"));
  fireEvent.click(await screen.findByRole("button", { name: "טעינה חוזרת של שמות הכותבים" }));
  await screen.findByText("שם ב");
  await act(async () => { finish(ok([{ id: "א", display_name: "שם א" }])); await paused; });
  expect(screen.queryByText("שם א")).toBeNull();
  expect(screen.getByText("שם ב")).toBeTruthy();
});
