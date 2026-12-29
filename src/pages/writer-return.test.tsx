import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { readDraft, safeReturnPath } from "@/lib/edit-drafts";
import Auth from "./Auth";
import EditEntry from "./EditEntry";

const { session, auth } = vi.hoisted(() => ({
  session: { loading: false, user: null as { id: string } | null },
  auth: {
    signInWithOtp: vi.fn().mockResolvedValue({ error: null }),
    signUp: vi.fn().mockResolvedValue({ error: null, data: { session: null } }),
    resend: vi.fn().mockResolvedValue({ error: null }),
  },
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => session }));
vi.mock("@/hooks/usePublishedEntries", () => ({ usePublishedEntries: () => ({ entries: [] }) }));
vi.mock("@/components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  session.user = null;
  vi.clearAllMocks();
});

function openPage(path: string) {
  return render(<MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/edit" element={<EditEntry />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/profile" element={<p>הפרופיל שלי</p>} />
    </Routes>
  </MemoryRouter>);
}

const email = "writer@example.invalid";
const callback = (target: string) => new URL(
  `auth/?returnTo=${encodeURIComponent(target)}`,
  new URL(import.meta.env.BASE_URL, window.location.origin),
);

it.each([
  ["/edit?draft=1", "", "כותרת הערך", "/edit"],
  ["/edit?draft=1&topic=1", "/topic", "שם הנושא", "/edit?topic=1"],
])("restores the latest guest draft after email sign-in from %s", async (start, key, label, target) => {
  const editor = openPage(start);
  const title = "טיוטת בדיקה מקומית";
  fireEvent.change(screen.getByLabelText(label), { target: { value: title } });
  // Follow the link immediately, before the autosave timer fires.
  fireEvent.click(screen.getByRole("link", { name: "התחברות לשליחה" }));
  expect(readDraft(key)?.title).toBe(title);
  expect(readDraft(key === "" ? "/topic" : "")).toBeNull();
  fireEvent.change(screen.getByLabelText("אימייל"), { target: { value: email } });
  fireEvent.click(screen.getByRole("checkbox", { name: "כללי הקהילה מקובלים עליי" }));
  fireEvent.click(screen.getByRole("button", { name: "שלחו לי קישור כניסה" }));
  await screen.findByRole("alert");
  const url = new URL(auth.signInWithOtp.mock.calls[0][0].options.emailRedirectTo);
  expect(url.href).toBe(callback(target).href);
  editor.unmount();

  session.user = { id: "test-writer" };
  openPage("/auth/" + url.search);
  expect(await screen.findByLabelText(label)).toHaveValue(title);
  expect(screen.queryByRole("link", { name: "התחברות לשליחה" })).toBeNull();
});

it("retains the article destination for confirmation and resend", async () => {
  const path = "/edit/ribit-deribit";
  openPage("/auth?returnTo=" + encodeURIComponent(path));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "הרשמה" }));
  fireEvent.change(screen.getByLabelText("שם תצוגה"), { target: { value: "כותב בדיקה" } });
  fireEvent.change(screen.getByLabelText("אימייל"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^סיסמה/, { selector: "input" }), { target: { value: "local-test-123" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "כללי הקהילה מקובלים עליי" }));
  fireEvent.click(screen.getByRole("button", { name: "הרשמה לאתר" }));
  await screen.findByRole("alert");
  expect(auth.signUp.mock.calls[0][0].options.emailRedirectTo).toBe(callback(path).href);
  fireEvent.mouseDown(screen.getByRole("tab", { name: "סיסמה" }));
  fireEvent.click(screen.getByRole("button", { name: "שליחה מחדש של אישור אימייל" }));
  await screen.findByRole("alert");
  expect(auth.resend.mock.calls[0][0].options.emailRedirectTo).toBe(callback(path).href);
});

it("uses the intended fallback for a disallowed return destination", () => {
  const path = "/settings";
  expect(safeReturnPath(path, "/edit")).toBe("/edit");
  session.user = { id: "test-writer" };
  openPage("/auth/?returnTo=" + encodeURIComponent(path));
  expect(screen.getByText("הפרופיל שלי")).toBeInTheDocument();
});

it("keeps unsaved text on screen until the writer explicitly continues without storage", () => {
  openPage("/edit?draft=1");
  const title = "טיוטה שטרם נשמרה";
  fireEvent.change(screen.getByLabelText("כותרת הערך"), { target: { value: title } });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  fireEvent.click(screen.getByRole("link", { name: "התחברות לשליחה" }));
  expect(screen.getByLabelText("כותרת הערך")).toHaveValue(title);
  expect(screen.getByRole("alert")).toHaveTextContent("העתיקו את הטקסט");
  fireEvent.click(screen.getByRole("link", { name: /העתקתי את הטקסט/ }));
  expect(screen.getByLabelText("אימייל")).toBeInTheDocument();
});
