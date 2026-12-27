import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { entries } from "@/data/content";
import WikiText from "./WikiText";

const target = {
  ...entries[0], slug: "mania", title: "מניה", shortDescription: "קצרמר: חלק בבעלות על חברה.",
  fullDescription: "", contentFile: "reference/mania.json",
};

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal("PointerEvent", class extends MouseEvent {
    pointerType: string;
    constructor(name: string, init: PointerEventInit) {
      super(name, init);
      this.pointerType = init.pointerType;
    }
  });
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderLinks(text: string, previewLinks = true) {
  render(<MemoryRouter>
    <Routes>
      <Route path="/" element={<WikiText text={text} knownEntries={[target]} previewLinks={previewLinks} />} />
      <Route path="/entry/mania" element={<h1>הערך המלא</h1>} />
    </Routes>
  </MemoryRouter>);
}

it("shows only index data on keyboard focus, closes on Escape and preserves the original link", () => {
  renderLinks("[[mania#example|מניות]]");
  const link = screen.getByRole("link");
  expect(link.getAttribute("href")).toBe("/entry/mania#example");
  expect(document.querySelector("img")).toBeNull();
  act(() => link.focus());
  const tooltip = screen.getByRole("tooltip");
  expect(link.getAttribute("aria-describedby")).toBe(tooltip.id);
  expect(tooltip.textContent).toContain("מניה. חלק בבעלות על חברה.");
  expect(document.body.textContent).not.toContain("קצרמר");
  expect(document.querySelectorAll(".reference-preview img")).toHaveLength(1);
  expect(document.querySelector("a a")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(document.activeElement).toBe(link);
  fireEvent.click(link);
  expect(screen.getByRole("heading")).toBeTruthy();
});

it("delays pointer previews and resolves markdown article URLs with fragments", () => {
  vi.useFakeTimers();
  renderLinks("[מניות](/entry/mania?view=static#example)");
  fireEvent.pointerMove(screen.getByRole("link"), { pointerType: "mouse" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  act(() => vi.advanceTimersByTime(350));
  expect(screen.getByRole("tooltip").textContent).toContain("מניה");
});

it("navigates directly after touch, including synthesized focus after pointerup", () => {
  vi.useFakeTimers();
  renderLinks("[[mania]]");
  const link = screen.getByRole("link");
  fireEvent.pointerMove(link, { pointerType: "touch" });
  fireEvent.pointerDown(link, { pointerType: "touch" });
  fireEvent.pointerUp(link, { pointerType: "touch" });
  act(() => link.focus());
  act(() => vi.advanceTimersByTime(350));
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.click(link);
  expect(screen.getByRole("heading")).toBeTruthy();
});

it("leaves other links and unresolved references alone", () => {
  renderLinks("[[missing]] [מקור](https://example.org) [חיפוש](/search) [חסר](/entry/missing) [[#example]]");
  expect(screen.getAllByRole("link")).toHaveLength(4);
  for (const link of screen.getAllByRole("link")) {
    act(() => link.focus());
    expect(screen.queryByRole("tooltip")).toBeNull();
  }
});

it("does not change editor and history previews without the reader opt-in", () => {
  renderLinks("[[mania]]", false);
  act(() => screen.getByRole("link").focus());
  expect(screen.queryByRole("tooltip")).toBeNull();
});
