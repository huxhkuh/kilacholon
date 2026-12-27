import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entries } from "@/data/content";
import WritingField from "./WritingField";

const catalog = [{ ...entries[0], slug: "fund", title: "קרן השתלמות", aliases: ["קה״ש"] }];

function Editor({ source = "" }: { source?: string }) {
  const [value, setValue] = useState(source);
  return (
    <MemoryRouter>
      <WritingField id="content" label="תוכן הערך" entries={catalog} value={value}
        onChange={setValue} busy={false} guest suggest={async () => null} />
    </MemoryRouter>
  );
}

const field = () => screen.getByRole("textbox", { name: "תוכן הערך" });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("WritingField", () => {
  it("preserves existing syntax without rendering HTML or exposing markup in ordinary writing", () => {
    const source = "## כותרת\n\n[[fund]] {{קצרמר}} <img src=x> **הדגשה**";
    render(<Editor source={source} />);
    expect(field().textContent).toContain("קרן השתלמות");
    expect(field().textContent).not.toMatch(/קצרמר|\[\[|##|\*\*|<img/);
    expect(field().querySelector("img")).toBeNull();
    field().append(" עוד");
    fireEvent.input(field());
    click("הוספת דוגמה");
    click("עריכה מתקדמת");
    expect((field() as HTMLTextAreaElement).value).toBe(source + " עוד\n\n## דוגמה מהחיים\n\n");
  });

  it("resolves a Hebrew alias to the original entry and uses the canonical slug", () => {
    render(<Editor />);
    click("קישור למושג");
    fireEvent.change(screen.getByLabelText("חיפוש לפי שם או כינוי"), { target: { value: 'קה"ש' } });
    click("קרן השתלמות");
    expect(field().textContent).toContain("קרן השתלמות");
    click("עריכה מתקדמת");
    expect((field() as HTMLTextAreaElement).value).toBe("[[fund|קרן השתלמות]]");
  });

  it("requires a valid web address and a name for a source", () => {
    render(<Editor />);
    click("הוספת מקור");
    const dialog = within(screen.getByRole("dialog"));
    const save = dialog.getByRole("button", { name: "הוספת מקור" });
    const address = dialog.getByLabelText("כתובת הקישור");
    fireEvent.change(address, { target: { value: "https://example.org/" } });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(address, { target: { value: "javascript:alert(1)" } });
    fireEvent.change(dialog.getByLabelText("שם המקור"), { target: { value: "דוח שנתי" } });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(address, { target: { value: "https://example.org/" } });
    fireEvent.click(save);
    click("עריכה מתקדמת");
    expect((field() as HTMLTextAreaElement).value).toBe("[https://example.org/ דוח שנתי]");
  });
});
