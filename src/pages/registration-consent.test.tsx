import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import Auth from "./Auth";

const auth = vi.hoisted(() => ({
  signInWithOtp: vi.fn().mockResolvedValue({ error: null }),
  signUp: vi.fn().mockResolvedValue({ error: null, data: { session: null } }),
  signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock("@/components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function openAuth(tab: string) {
  render(<MemoryRouter initialEntries={["/auth?returnTo=/edit"]}><Auth /></MemoryRouter>);
  fireEvent.mouseDown(screen.getByRole("tab", { name: tab }));
}

const email = "writer@example.invalid";
const password = "local-test-123";
const displayName = "כינוי בדיקה";

it.each([
  { tab: "הרשמה", action: "הרשמה לאתר", method: "signUp" },
  { tab: "קישור כניסה", action: "שלחו לי קישור כניסה", method: "signInWithOtp" },
] as const)("requires the current community agreement before creating accounts via $method", async ({ tab, action, method }) => {
  openAuth(tab);
  fireEvent.change(screen.getByLabelText("אימייל"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^שם תצוגה/), { target: { value: displayName } });
  if (method === "signUp") fireEvent.change(screen.getByLabelText(/^סיסמה/, { selector: "input" }), { target: { value: password } });

  const submit = screen.getByRole("button", { name: action });
  const checkbox = screen.getByRole("checkbox", { name: "כללי הקהילה מקובלים עליי" });
  expect(checkbox).toBeRequired();
  expect(checkbox).not.toBeChecked();
  expect(checkbox).toHaveAccessibleDescription(/במילים שלי ובכבוד.*מקורות אמינים.*פרטיות.*רשות לפרסם/);
  fireEvent.click(submit);
  expect(checkbox).toBeInvalid();
  // A direct submit event skips native constraint validation.
  fireEvent.submit(submit.closest("form")!);
  expect(auth[method]).not.toHaveBeenCalled();

  fireEvent.click(checkbox);
  expect(checkbox).toBeValid();
  fireEvent.click(submit);
  await screen.findByRole("alert");
  expect(auth[method]).toHaveBeenCalledTimes(1);
  const request = auth[method].mock.calls[0][0];
  expect(request.options.data).toEqual({ display_name: displayName, community_rules_version: "community-v1" });
  if (method === "signInWithOtp") expect(request.options.shouldCreateUser).toBe(true);
  expect(request.options.emailRedirectTo).not.toContain(email);
  expect(screen.queryByText(email, { exact: false })).toBeNull();
});

it("opens the rules and privacy information separately without clearing or accepting the form", () => {
  openAuth("קישור כניסה");
  const field = screen.getByLabelText("אימייל");
  fireEvent.change(field, { target: { value: email } });
  for (const [name, href] of [["תנאי השימוש", "/terms"], ["מדיניות הפרטיות", "/privacy"]]) {
    const link = screen.getByRole("link", { name: new RegExp(name) });
    expect(link).toHaveAttribute("href", href);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  }
  expect(field).toHaveValue(email);
  expect(screen.getByRole("checkbox")).not.toBeChecked();
});

it("keeps password sign-in for existing users independent of registration consent", async () => {
  openAuth("סיסמה");
  expect(screen.queryByRole("checkbox")).toBeNull();
  fireEvent.change(screen.getByLabelText("אימייל"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("סיסמה", { selector: "input" }), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "כניסה" }));
  await screen.findByRole("alert");
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email, password });
  expect(auth.signInWithOtp).not.toHaveBeenCalled();
  expect(auth.signUp).not.toHaveBeenCalled();
});

it("sends an existing-account-only link without signup metadata or consent", async () => {
  openAuth("קישור כניסה");
  fireEvent.change(screen.getByLabelText("אימייל"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^שם תצוגה/), { target: { value: "x" } });
  const existing = screen.getByRole("switch", { name: "כבר יש לי חשבון" });
  expect(existing).not.toBeChecked();
  fireEvent.click(existing);
  expect(screen.queryByLabelText(/^שם תצוגה/)).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "שלחו לי קישור כניסה" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("אם יש חשבון לכתובת הזו");
  expect(auth.signInWithOtp).toHaveBeenCalledWith({
    email, options: { shouldCreateUser: false, emailRedirectTo: expect.stringContaining("returnTo=%2Fedit") },
  });
  expect(auth.signInWithOtp.mock.calls[0][0].options).not.toHaveProperty("data");
});

it("requires a fresh agreement when switching back to account creation", () => {
  openAuth("קישור כניסה");
  const existing = screen.getByRole("switch", { name: "כבר יש לי חשבון" });
  fireEvent.change(screen.getByLabelText("אימייל"), { target: { value: email } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(existing);
  fireEvent.click(existing);
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(screen.getByLabelText("אימייל")).toHaveValue(email);
  fireEvent.click(screen.getByRole("button", { name: "שלחו לי קישור כניסה" }));
  expect(auth.signInWithOtp).not.toHaveBeenCalled();
});

it("does not reveal whether an existing-account-only address is registered", async () => {
  auth.signInWithOtp.mockResolvedValueOnce({ error: { code: "user_not_found", message: "User not found" } });
  openAuth("קישור כניסה");
  fireEvent.click(screen.getByRole("switch", { name: "כבר יש לי חשבון" }));
  fireEvent.change(screen.getByLabelText("אימייל"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "שלחו לי קישור כניסה" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("אם יש חשבון לכתובת הזו");
});
