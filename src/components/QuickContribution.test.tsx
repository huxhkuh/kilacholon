import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { type Entry } from "@/data/content";
import { draftKey, safeReturnPath } from "@/lib/edit-drafts";
import { explanationParts } from "@/lib/entry-search";
import { proposeChange, quickKey } from "@/lib/quick-contribution";
import EditEntry from "@/pages/EditEntry";
import WikiText from "./wiki/WikiText";

const { session, latest, insert, published } = vi.hoisted(() => ({
  session: { loading: false, user: null as { id: string } | null },
  published: { entries: [] as Entry[], communityError: false },
  latest: vi.fn(),
  insert: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => {
    expect(table).toBe("entry_revisions");
    const query = {
      select: () => query, eq: () => query, order: () => query, limit: latest, insert,
    };
    return query;
  },
} }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => session }));
vi.mock("@/hooks/usePublishedEntries", () => ({ usePublishedEntries: () => published }));
vi.mock("@/components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => children }));

const entry: Entry = {
  title: "דוגמה", slug: "demo", category: "beginners", level: "מתחילים",
  shortDescription: "הקדמה לערך", fullDescription: "הסבר ראשון.\n\nהסבר שני.", tags: ["תגית"],
  whyImportant: "", example: "", pros: [], cons: [], faq: [], related: [], views: 0, updatedAt: "2026-01-01",
};
const empty = { text: "", before: "", url: "" };
const path = "/edit/demo?quick=example";
const example = "בכל יום שישי הכנסתי מטבע לקופה.";

beforeEach(() => {
  session.user = null;
  published.entries = [entry];
  published.communityError = false;
  latest.mockResolvedValue({ data: [], error: null });
  insert.mockResolvedValue({ error: null });
});
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.resetAllMocks(); });

function AuthTarget() {
  const returnTo = new URLSearchParams(useLocation().search).get("returnTo");
  return <p>{safeReturnPath(returnTo)}</p>;
}
function open(url = path) {
  return render(<MemoryRouter initialEntries={[url]}>
    <Routes>
      <Route path="/edit/:slug" element={<EditEntry/>}/>
      <Route path="/auth" element={<AuthTarget/>}/>
    </Routes>
  </MemoryRouter>);
}
function write(value: string) {
  fireEvent.change(screen.getByLabelText("הדוגמה שלך"), { target: { value } });
}
const submit = () => fireEvent.click(screen.getByRole("button", { name: /שליחה/ }));

it("keeps a guest's quick draft through sign-in and sends only a pending full revision on explicit confirmation", async () => {
  localStorage.setItem(draftKey("demo"), "other draft");
  localStorage.setItem(quickKey("demo", "fix"), "other correction");
  const guest = open();
  write(example);
  submit();
  expect(screen.getByText(path)).toBeInTheDocument();
  expect(insert).not.toHaveBeenCalled();
  guest.unmount();
  session.user = { id: "writer" };
  open();
  expect(screen.getByLabelText("הדוגמה שלך")).toHaveValue(example);
  expect(insert).not.toHaveBeenCalled();
  submit();
  expect(await screen.findByRole("status")).toHaveTextContent("נשלחה לבדיקה");
  expect(insert).toHaveBeenCalledWith({
    entry_slug: "demo", title: entry.title, category: entry.category, tags: entry.tags,
    summary: entry.shortDescription, content: entry.fullDescription + "\n\n'''דוגמה נוספת''' · " + example,
    is_new_entry: false, author_id: "writer", status: "pending", change_summary: "הוספת דוגמה קצרה",
  });
  expect(localStorage.getItem(draftKey("demo"))).toBe("other draft");
  expect(localStorage.getItem(quickKey("demo", "fix"))).toBe("other correction");
  expect(localStorage.getItem(quickKey("demo", "example"))).toBeNull();
});

it("keeps suggestions on conflicts, failed reads and failed review submissions", async () => {
  session.user = { id: "writer" };
  latest.mockResolvedValueOnce({ error: new Error("offline") });
  insert.mockResolvedValueOnce({ error: new Error("rejected") });
  open();
  write(example);
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent("השליחה לא הצליחה");
  expect(insert).not.toHaveBeenCalled();
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent("השליחה לא הצליחה");
  latest.mockResolvedValueOnce({ data: [{ content: "עודכן" }] });
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent("פורסמה גרסה חדשה");
  expect(insert).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(quickKey("demo", "example"))).toContain(example);
});

it("keeps the guest's suggestion on screen when browser storage is blocked", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  open();
  write(example);
  submit();
  expect(screen.getByRole("alert")).toHaveTextContent("להעתיק את הטקסט");
  expect(screen.getByLabelText("הדוגמה שלך")).toHaveValue(example);
  expect(insert).not.toHaveBeenCalled();
});

it("keeps the approved draft's complete body, summary and tags when adding a source", async () => {
  session.user = { id: "writer" };
  const current = { ...entry, communityRevision: true, fullDescription: "הסבר שכתבה הקהילה", tags: ["תגית", "קצרמר"] };
  published.entries = [current];
  const summary = "קצרמר: " + current.shortDescription;
  latest.mockResolvedValueOnce({ data: [{
    title: current.title, category: current.category, tags: current.tags,
    content: current.fullDescription, summary,
  }] });
  open("/edit/demo?quick=source");
  fireEvent.change(screen.getByLabelText("קישור למקור"), { target: { value: "HTTPS://example.org/CaseSensitive" } });
  submit();
  await screen.findByRole("status");
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({
    summary, tags: current.tags, change_summary: "הוספת מקור",
    content: current.fullDescription + "\n\n'''מקור נוסף''' · [https://example.org/CaseSensitive example.org]",
  }));
});

it("renders a working source link with its complete URL before invisible stub questions", () => {
  const prompts = "## כיווני הרחבה\nשאלה למחבר";
  const stub = { ...entry, fullDescription: entry.fullDescription + "\n\n" + prompts, contentStatus: "stub" as const };
  const url = "https://example.org/data?q=1&topic=%2F#table";
  const { revision } = proposeChange(stub, "source", { ...empty, url, text: "טבלת נתונים" });
  expect(revision.tags).toEqual(["תגית", "קצרמר"]);
  const parts = explanationParts({ ...stub, fullDescription: revision.content });
  expect(parts.questions).toContain(prompts);
  render(<WikiText text={parts.explanation} />);
  expect(screen.getByRole("link", { name: "טבלת נתונים" })).toHaveAttribute("href", url);
});

it.each(["javascript:alert(1)", "https://user:secret@example.org/", "https://abc ]", "https://example.org"])(
  "rejects unsafe or existing sources %s", url => {
    const article = { ...entry, sources: [{ url: "https://example.org/", title: "מקור" }] };
    expect(proposeChange(article, "source", { ...empty, url }).revision).toBeUndefined();
  },
);

it("applies only one unambiguous correction and won't replace the body of an incomplete entry", () => {
  const draft = { ...empty, before: "הסבר", text: "$& טקסט חדש" };
  expect(proposeChange(entry, "fix", draft).error).toContain("כמה פעמים");
  const fixed = proposeChange(entry, "fix", { ...draft, before: "ראשון" }).revision;
  expect(fixed.content).toBe("הסבר $& טקסט חדש.\n\nהסבר שני.");
  expect(fixed.summary).toBe(entry.shortDescription);
  expect(proposeChange({ ...entry, contentFile: "demo.json" }, "example", draft).revision).toBeUndefined();
});
