import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import Dictionary from "./Dictionary";

vi.mock("@/components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/hooks/usePublishedEntries", async () => {
  const { referenceEntries } = await import("@/data/reference");
  return { usePublishedEntries: () => ({ entries: referenceEntries }) };
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function HistoryControls() {
  const navigate = useNavigate();
  const { search } = useLocation();
  return <><span data-testid="filters">{search}</span><button onClick={() => navigate(-1)}>חזרה</button></>;
}

function open(query = "") {
  return render(<MemoryRouter initialEntries={["/dictionary" + query]}>
    <HistoryControls />
    <Routes>
      <Route path="/dictionary" element={<Dictionary />} />
      <Route path="/entry/:slug" element={<p>קריאת ערך</p>} />
    </Routes>
  </MemoryRouter>);
}

const filters = () => new URLSearchParams(screen.getByTestId("filters").textContent ?? "");
const view = (name: string) => screen.getByRole("radio", { name });

it("starts with a list and keeps the selected filters when switching either way", () => {
  const { container } = open("?letter=א&type=full");
  expect(view("רשימה")).toBeChecked();
  expect(container.querySelector(".dictionary-tile")).toBeNull();
  const list = [...container.querySelectorAll(".dictionary-entry")].map(a => a.getAttribute("href"));
  fireEvent.click(view("גלריה"));
  expect(view("גלריה")).toBeChecked();
  expect(Object.fromEntries(filters())).toEqual({ letter: "א", type: "full", view: "gallery" });
  expect([...container.querySelectorAll(".dictionary-tile")].map(a => a.getAttribute("href"))).toEqual(list);
  fireEvent.click(view("רשימה"));
  expect(Object.fromEntries(filters())).toEqual({ letter: "א", type: "full" });
});

it("keeps the gallery through search, letter filtering and reset, with only the first page of lazy images", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () =>
    (await import("@/data/generated/reference-search.json")).default }));
  const { container } = open("?view=gallery&q=ריבית+דריבית&type=full&letter=ר");
  await waitFor(() => expect(container.querySelector(".dictionary-gallery")).toHaveAttribute("aria-busy", "false"));
  expect(container.querySelector(".dictionary-tile")).toHaveAttribute("href", "/entry/ribit-deribit");
  fireEvent.click(screen.getByRole("button", { name: "איפוס" }));
  expect(Object.fromEntries(filters())).toEqual({ view: "gallery" });
  expect(container.querySelectorAll(".dictionary-tile img[loading='lazy']")).toHaveLength(60);
});

it("restores the expanded gallery and focused tile on back", async () => {
  const { container } = open("?view=gallery");
  fireEvent.click(screen.getByRole("button", { name: "הצגת ערכים נוספים" }));
  const tiles = () => container.querySelectorAll(".dictionary-tile");
  fireEvent.click(tiles()[84]);
  expect(screen.getByText("קריאת ערך")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "חזרה" }));
  expect(Object.fromEntries(filters())).toEqual({ view: "gallery", page: "2" });
  expect(tiles()).toHaveLength(120);
  await waitFor(() => expect(tiles()[84]).toHaveFocus());
});

it("narrows the gallery to one field and retains that field in list view", () => {
  const { container } = open("?view=gallery&page=all&letter=א");
  const select = screen.getByRole("combobox", { name: "סינון לפי תחום" });
  fireEvent.change(select, { target: { value: "pension" } });
  expect(Object.fromEntries(filters())).toEqual({ view: "gallery", category: "pension" });
  const tiles = [...container.querySelectorAll(".dictionary-tile")].map(a => a.getAttribute("href"));
  expect(tiles).toContain("/entry/pension");
  expect(tiles).not.toContain("/entry/ribit-deribit");
  fireEvent.click(view("רשימה"));
  expect([...container.querySelectorAll(".dictionary-entry")].map(a => a.getAttribute("href"))).toEqual(tiles);
  fireEvent.click(screen.getByRole("button", { name: "איפוס" }));
  expect(select).toHaveValue("");
});

it("uses the same letter filter on narrow screens and desktop", () => {
  const { container } = open("?view=gallery");
  const letters = screen.getByLabelText("בחירת אות ראשונה");
  fireEvent.change(letters, { target: { value: "א" } });
  expect(filters().get("letter")).toBe("א");
  expect(screen.getByRole("button", { name: "ערכים באות א" })).toHaveAttribute("aria-pressed", "true");
  expect(container.querySelector(".dictionary-tile h2")?.textContent).toMatch(/^א/);
  fireEvent.click(screen.getByRole("button", { name: "ערכים באות ר" }));
  expect(letters).toHaveValue("ר");
});
