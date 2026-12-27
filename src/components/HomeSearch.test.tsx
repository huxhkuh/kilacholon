import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { referenceEntries } from "@/data/reference";
import HomeSearch from "./HomeSearch";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function Destination() {
  const {pathname,search}=useLocation();
  return <span data-testid="url">{pathname}{search}</span>;
}
function setup() {
  render(<MemoryRouter>
    <HomeSearch entries={referenceEntries}/><Destination/>
  </MemoryRouter>);
  return screen.getByRole("combobox");
}
describe("Home search", () => {
  it("only opens after typing, supports escape, arrows and direct navigation", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ok:true, json: async () =>
      (await import("@/data/generated/reference-search.json")).default}));
    const input = setup();
    fireEvent.focus(input);
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.change(input,{target:{value:"ריבית ד"}});
    expect(screen.getByRole("option")).toHaveTextContent("ריבית דריבית");
    fireEvent.keyDown(input,{key:"ArrowDown"});
    expect(input).toHaveAttribute("aria-activedescendant", screen.getByRole("option").id);
    await waitFor(() => expect(screen.getByRole("listbox")).toHaveAttribute("aria-busy", "false"));
    fireEvent.keyDown(input,{key:"Escape"});
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(input).toHaveValue("ריבית ד");
    fireEvent.keyDown(input,{key:"ArrowUp"});
    fireEvent.keyDown(input,{key:"Enter"});
    expect(screen.getByTestId("url")).toHaveTextContent("/entry/ribit-deribit");
  });
  it("submits to the full search by default", () => {
    const input = setup();
    fireEvent.change(input,{target:{value:"   קרן סל   "}});
    expect(input).not.toHaveAttribute("aria-activedescendant");
    fireEvent.submit(screen.getByRole("search"));
    expect(screen.getByTestId("url")).toHaveTextContent("/search?q="+encodeURIComponent("קרן סל"));
  });
  it("offers typo suggestions without replacing the query and can clear it", () => {
    const input = setup();
    fireEvent.change(input,{target:{value:"אינפלציא"}});
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("href","/entry/inflatzia");
    expect(input).toHaveValue("אינפלציא");
    fireEvent.click(screen.getByRole("button",{name:"ניקוי החיפוש"}));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(input).toHaveValue("");
  });
});
