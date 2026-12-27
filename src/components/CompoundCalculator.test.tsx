import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CompoundCalculator from "./CompoundCalculator";

beforeEach(() => {
  // jsdom has no layout. Give Recharts a fixed viewport for these interactions.
  vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockReturnValue({ ...document.body.getBoundingClientRect(), width: 480, height: 260 });
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  render(<CompoundCalculator />);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const textbox = (name: RegExp) => screen.getByRole<HTMLInputElement>("textbox", { name });
const slider = (name: string) => screen.getByRole<HTMLInputElement>("slider", { name });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const change = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } });
const type = (name: RegExp, value: string) => {
  const input = textbox(name);
  fireEvent.focus(input);
  change(input, value);
  fireEvent.blur(input);
};
const total = () => screen.getByText(/^סכום מצטבר אחרי/).parentElement?.querySelector("strong")?.textContent;

describe("CompoundCalculator", () => {
  it("synchronizes exact typed values, decimal rates, sliders and recalculated totals", () => {
    expect(total()).toBe("231,020 ₪");
    type(/הפקדה חודשית/, "1,237 ₪");
    type(/ריבית שנתית/, "4.5%");
    expect(slider("הפקדה חודשית").value).toBe("1237");
    expect(slider("ריבית שנתית").value).toBe("4.5");
    change(slider("הפקדה חודשית"), "1000");
    change(slider("תקופת החיסכון"), "1");
    expect(textbox(/הפקדה חודשית/).value).toBe("1,000");
    expect(textbox(/תקופת החיסכון/).value).toBe("1");
    expect(total()).toBe("12,251 ₪");
  });

  it("shows opening and year-end deposits at zero interest and clears a removed initial amount", () => {
    change(slider("ריבית שנתית"), "0");
    change(slider("תקופת החיסכון"), "2");
    click("הוספת סכום התחלתי");
    type(/סכום התחלתי/, "2,500");
    expect(total()).toBe("14,500 ₪");
    fireEvent.click(screen.getByText("פירוט לפי שנה"));
    const table = within(screen.getByRole("table"));
    const rows = () => table.getAllByRole("row").slice(1)
      .map(row => within(row).getAllByRole("cell").map(cell => cell.textContent));
    expect(rows()).toEqual([
      ["2,500", "0", "2,500"],
      ["8,500", "0", "8,500"],
      ["14,500", "0", "14,500"],
    ]);
    click("הסרת הסכום ההתחלתי");
    expect(total()).toBe("12,000 ₪");
    type(/הפקדה חודשית/, "0");
    expect(total()).toBe("0 ₪");
    expect(rows()[2]).toEqual(["0", "0", "0"]);
  });

  it("enforces the allowed term and resets all fields, including the optional opening deposit", () => {
    const years = textbox(/תקופת החיסכון/);
    fireEvent.focus(years);
    change(years, "55");
    expect(screen.getByRole("alert").textContent).toContain("40");
    fireEvent.blur(years);
    expect(years.value).toBe("40");
    type(/הפקדה חודשית/, "0");
    type(/ריבית שנתית/, "0");
    click("הוספת סכום התחלתי");
    change(slider("סכום התחלתי"), "5000");
    expect(total()).toBe("5,000 ₪");
    click("איפוס");
    expect(total()).toBe("231,020 ₪");
    expect(years.value).toBe("20");
    expect(textbox(/הפקדה חודשית/).value).toBe("500");
    expect(textbox(/ריבית שנתית/).value).toBe("6");
    expect(screen.queryByRole("slider", { name: "סכום התחלתי" })).toBeNull();
    click("הוספת סכום התחלתי");
    expect(textbox(/סכום התחלתי/).value).toBe("0");
  });
});
