import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import {
  avatarAllowed, colorNames, decodeAvatar, encodeAvatar, example, initialAvatar,
  palettes, presets, randomAvatar, shuffleAvatar, styles, visibleSkinTones,
} from "./avatar";
import { PortraitArt } from "./PortraitArt";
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
  // SVG attributes can be reinserted in a different order after e.g. a wink.
  const current = () => container.querySelector(".portrait-preview svg")!;
  const initial = current().cloneNode(true);
  click("שטריימל");
  expect(current().isEqualNode(initial)).toBe(false);
  click("ביטול השינוי האחרון");
  expect(current().isEqualNode(initial)).toBe(true);
  click("הפתיעו אותי");
  click("חזרה לדמות ההתחלתית");
  expect(current().isEqualNode(initial)).toBe(true);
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

it("uses the selected colour independently of the hat and scopes gradients to each portrait", () => {
  const { container } = render(<>{styles.hat.map((_, hat) =>
    <PortraitArt key={hat} pick={{ ...example, hat, hatColor: 8 }} size={hat % 2 ? 36 : 256} />)}</>);
  const allIds = Array.from(container.querySelectorAll("[id]"), el => el.id);
  expect(new Set(allIds).size).toBe(allIds.length);
  for (const svg of container.querySelectorAll("svg")) {
    const felt = svg.querySelector('[id$="-hat-felt"] stop[offset=".61"]');
    expect(felt?.getAttribute("stop-color")).toBe(palettes.hatColor[8]);
    for (const el of svg.querySelectorAll('[fill^="url"], [stroke^="url"]')) {
      for (const value of [el.getAttribute("fill"), el.getAttribute("stroke")]) {
        if (value?.startsWith("url(#")) expect(svg.contains(document.getElementById(value.slice(5, -1)))).toBe(true);
      }
    }
  }
});

it("preserves old skin codes and keeps the active shade visible in both swatch lists", () => {
  const original = ["#ffdfbf", "#fac69b", "#edae79", "#d58b5e", "#b9734e", "#965639", "#764531", "#58322a"];
  for (const [index, hex] of original.entries()) {
    const restored = decodeAvatar("michlchala:v1:002100" + index + "20010")!;
    expect(palettes.skin[restored.skin]).toBe(hex);
    expect(visibleSkinTones(restored.skin, false)).toContain(index);
  }
  expect(new Set(visibleSkinTones(1, true))).toEqual(new Set(palettes.skin.keys()));
  expect(colorNames.skin).toHaveLength(palettes.skin.length);
  const values = Array.from({ length: 1000 }, (_, i) => randomAvatar(() => (i + .5) / 1000).skin);
  expect(values.filter(i => [8, 0, 9, 10, 1, 2].includes(i))).toHaveLength(900);
  expect(values.every(i => visibleSkinTones(1, false).includes(i))).toBe(true);
});

it("allows a stored extended tone and a new light tone to be picked and saved", async () => {
  const save = vi.fn();
  render(<AvatarEditor initial={{...example, skin: 7}} action="שמירה" onSave={save} />);
  const button = (name: string) => screen.getByRole("button", { name });
  fireEvent.click(button("פנים"));
  expect(button("ערמון כהה").getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button("עוד גוונים"));
  fireEvent.click(button("קקאו"));
  fireEvent.click(button("פחות גוונים"));
  expect(button("קקאו").getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button("ורדרד"));
  fireEvent.click(button("שמירה"));
  await waitFor(() => expect(save).toHaveBeenCalledWith({...example, skin: 9}));
}, 20000);

it("bounds the three v2 formats and never includes the display name", () => {
  const symbol = { ...presets.symbol, symbol: 8, background: 15, accessory: 1 };
  const animal = { ...presets.animal, animal: 5, animalHat: 4, glasses: 3, texture: 2, accessory: 2 };
  const portrait = { ...example, shape: 1, age: 2, eyes: 3, brows: 2, nose: 3, accessory: 3 };
  for (const pick of [symbol, animal, portrait]) {
    const code = encodeAvatar(pick);
    expect(code).toMatch(/^michlchala:v2:[sap][0-9a-f]+$/);
    expect(decodeAvatar(code)).toEqual(pick);
    expect(safeReturnPath("/avatar?pick=" + code)).toBe("/avatar?pick=" + code);
    for (const bad of [code.slice(0, -1), code + "0", code.slice(0, -1) + "6",
      code.replace("v2:", "v3:"), code.replace(/v2:../, "v2:xf"), code.replace(/v2:(.)./, "v2:$1f")]) {
      expect(decodeAvatar(bad)).toBeNull();
    }
  }
});

it("starts with a stable symbol and leaves accessory selection to the user", () => {
  for (let i = 0; i < 100; i++) {
    const pick = initialAvatar("user-" + i);
    expect(pick.kind).toBe("symbol");
    expect(pick.symbol).toBeLessThan(8);
    expect(avatarAllowed(pick, 0)).toBe(true);
    for (const mode of ["portrait", "animal", "symbol"] as const) {
      const choice = shuffleAvatar(mode, () => i / 100);
      expect(choice.accessory ?? 0).toBe(0);
      const code = encodeAvatar(choice);
      expect(encodeAvatar(decodeAvatar(code)!)).toEqual(code);
    }
  }
});

it("retains independent choices across modes and blocks unearned accessories", async () => {
  const save = vi.fn();
  render(<AvatarEditor initial={presets.symbol} action="שמירה" onSave={save} />);
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const click = (name: string) => fireEvent.click(button(name));
  click("פרפר");
  click("חיה");
  click("שועל");
  click("סמל");
  expect(button("פרפר").getAttribute("aria-pressed")).toBe("true");
  click("חיה");
  expect(button("שועל").getAttribute("aria-pressed")).toBe("true");
  click("אביזרים");
  expect(button(/כוכב ראשון/).hasAttribute("disabled")).toBe(true);
  expect(button(/עיטור זהב/).hasAttribute("disabled")).toBe(true);
  click("מחשבון");
  click("שמירה");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ ...presets.animal, animal: 1, accessory: 3 }));
}, 20000);

it("renders achievement pins only at the corresponding approved contribution count", () => {
  for (const [accessory, threshold] of [[4, 1], [5, 10]]) {
    const avatarUrl = encodeAvatar({ ...presets.symbol, accessory });
    const { container, rerender, unmount } = render(<UserAvatar userId="a" avatarUrl={avatarUrl} contributions={threshold - 1} />);
    expect(container.querySelector(".avatar-with-pin")).toBeNull();
    rerender(<UserAvatar userId="a" avatarUrl={avatarUrl} contributions={threshold} />);
    expect(container.querySelector(".avatar-with-pin")).not.toBeNull();
    unmount();
  }
});

it("applies each face refinement to the artwork while keeping v1 defaults", () => {
  const { container, rerender } = render(<PortraitArt pick={example} />);
  const original = container.firstElementChild!.cloneNode(true);
  for (const field of ["shape", "age", "eyes", "nose", "brows"]) {
    for (let i = 0; i < 4; i++) {
      rerender(<PortraitArt pick={{ ...example, [field]: i }} />);
      expect(container.firstElementChild!.isEqualNode(original)).toBe(i === 0);
    }
  }
});
