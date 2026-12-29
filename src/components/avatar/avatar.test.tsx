import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { decodeAvatar, encodeAvatar, example, initialAvatar, palettes, randomAvatar, styles } from "./avatar";
import { UserAvatar } from "./UserAvatar";
import { updateAvatar } from "./account";
import AvatarEditor from "./AvatarEditor";
import { safeReturnPath } from "@/lib/edit-drafts";

const api = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => {
    const query = { ...api, select: () => query };
    api.update.mockReturnValue(query);
    api.eq.mockReturnValue(query);
    return query;
  } },
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllEnvs(); });

it("round-trips every style and colour with stable, bounded v1 codes", () => {
  expect(encodeAvatar(example)).toBe("michlchala:v1:002100120010");
  for (const [field, values] of Object.entries({...styles, ...palettes})) {
    for (const index of values.keys()) {
      const pick = {...example, [field]: index};
      expect(decodeAvatar(encodeAvatar(pick))).toEqual(pick);
    }
  }
  expect(initialAvatar("a")).toEqual(initialAvatar("a"));
  expect(initialAvatar("b")).not.toEqual(initialAvatar("a"));
  expect(decodeAvatar(encodeAvatar(randomAvatar()))).toBeTruthy();
  for (const bad of ["", "michlchala:v1:ffffffffffff", "michlchala:v1:0011001200zz", "data:image/svg+xml,<svg/>"]) {
    expect(decodeAvatar(bad)).toBeNull();
  }
});

it("preserves the avatar choice through login without allowing unrelated destinations", () => {
  const path = "/avatar?pick=" + encodeAvatar(example);
  expect(safeReturnPath(path)).toBe(path);
  expect(safeReturnPath("/avatar?pick=https://elsewhere.example/")).toBe("/profile");
  expect(safeReturnPath(path + "&next=other")).toBe("/profile");
});

it("keeps approved storage photos and draws deterministic fallbacks for other URLs and failed images", () => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://project.example");
  const url = "https://project.example/storage/v1/object/public/avatars/a/avatar.png?v=42";
  const view = render(<UserAvatar userId="a" avatarUrl={url}/>);
  expect(view.container.querySelector("img")?.getAttribute("src")).toBe(url);
  fireEvent.error(view.container.querySelector("img")!);
  expect(view.container.querySelector("svg")).not.toBeNull();
  view.rerender(<UserAvatar userId="a" avatarUrl="https://other.example/a.png"/>);
  expect(view.container.querySelector("img")).toBeNull();
});

it("previews changes, undoes, resets and saves only when requested", async () => {
  const save = vi.fn();
  const { container } = render(<AvatarEditor initial={example} onSave={save} action="שמירה בפרופיל" />);
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const current = () => container.querySelector(".portrait-preview")?.innerHTML;
  const initial = current();
  click("שטריימל");
  expect(current()).not.toEqual(initial);
  click("ביטול השינוי האחרון");
  expect(current()).toEqual(initial);
  click("הפתיעו אותי");
  click("חזרה לדמות ההתחלתית");
  expect(current()).toEqual(initial);
  click("זקן");
  click("זקן ארוך");
  click("נחושת");
  expect(save).not.toHaveBeenCalled();
  click("שמירה בפרופיל");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ ...example, beard: 4, hairColor: 4 }));
}, 20000);

it("writes only to the current profile, refreshing the header and bylines on a confirmed save", async () => {
  const client = new QueryClient();
  const code = encodeAvatar(example);
  client.setQueryData(["article-contributors", "a"], []);
  api.single.mockResolvedValueOnce({ data: null, error: null });
  await expect(updateAvatar(client, "me", code)).rejects.toThrow();
  expect(client.getQueryData(["account-avatar", "me"])).toBeUndefined();
  const profile = { avatar_url: code, display_name: "יוסף" };
  api.single.mockResolvedValueOnce({ data: profile, error: null });
  await updateAvatar(client, "me", code);
  expect(api.update).toHaveBeenCalledWith({ avatar_url: code });
  expect(api.eq).toHaveBeenCalledWith("id", "me");
  expect(client.getQueryData(["account-avatar", "me"])).toEqual(profile);
  expect(client.getQueryState(["article-contributors", "a"])?.isInvalidated).toBe(true);
  client.clear();
});
