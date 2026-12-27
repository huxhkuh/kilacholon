import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import Categories from "./Categories";
import CategoryPage from "./CategoryPage";
import Dictionary from "./Dictionary";

vi.mock("@/components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/hooks/usePublishedEntries", async () => {
  const { referenceEntries } = await import("@/data/reference");
  return { usePublishedEntries: () => ({ entries: referenceEntries }) };
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function PageControls() {
  const { search } = useLocation();
  const navigate = useNavigate();
  return <><span data-testid="params">{search}</span><button onClick={() => navigate(-1)}>חזרה</button></>;
}

function open(path: string) {
  return render(<MemoryRouter initialEntries={[path]}>
    <PageControls />
    <Routes>
      <Route path="/dictionary" element={<Dictionary />} />
      <Route path="/categories" element={<Categories />} />
      <Route path="/category/:slug" element={<CategoryPage />} />
      <Route path="/entry/:slug" element={<p>עמוד הערך</p>} />
    </Routes>
  </MemoryRouter>);
}

const params = () => new URLSearchParams(screen.getByTestId("params").textContent ?? "");

it("restores an expanded dictionary, resets its page on filtering and ranks exact titles first", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ok:true, json: async () =>
    (await import("@/data/generated/reference-search.json")).default}));
  const { container } = open("/dictionary?page=2");
  expect(container.querySelectorAll(".dictionary-entry")).toHaveLength(120);
  fireEvent.click(screen.getByRole("button", { name: "ערכים באות ר" }));
  expect(params().get("letter")).toBe("ר");
  expect(params().has("page")).toBe(false);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ריבית דריבית" } });
  expect(params().has("letter")).toBe(false);
  expect(container.querySelector(".dictionary-entry")).toHaveAttribute("href", "/entry/ribit-deribit");
  await waitFor(() => expect(container.querySelector(".dictionary-list")).toHaveAttribute("aria-busy", "false"));
  expect(container.querySelector(".dictionary-entry")).toHaveAttribute("href", "/entry/ribit-deribit");
  fireEvent.click(screen.getByRole("button", { name: "איפוס" }));
  expect(params().size).toBe(0);
});

it("keeps the category filters in advanced search and clears them without leaving the category", () => {
  const { container } = open("/category/microeconomics?type=full&level=בינוני&q=עלות");
  const advanced = new URL(screen.getByRole<HTMLAnchorElement>("link", { name: "חיפוש מתקדם" }).href);
  expect(Object.fromEntries(advanced.searchParams)).toEqual({
    category: "microeconomics", type: "full", level: "בינוני", q: "עלות",
  });
  fireEvent.click(screen.getByRole("button", { name: "איפוס" }));
  expect(params().size).toBe(0);
  expect(container.querySelectorAll(".entry-card")).toHaveLength(24);
});

it("restores the expanded category and the reader's place after returning from an entry", async () => {
  const { container } = open("/category/microeconomics");
  fireEvent.click(screen.getByRole("button", { name: "הצגת ערכים נוספים" }));
  expect(params().get("page")).toBe("2");
  const links = () => container.querySelectorAll(".entry-card-link");
  fireEvent.click(links()[30]);
  expect(screen.getByText("עמוד הערך")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "חזרה" }));
  expect(links()).toHaveLength(48);
  await waitFor(() => expect(links()[30]).toHaveFocus());
});

it("keeps the subject directory free of zero-result destinations", () => {
  const { container } = open("/categories");
  expect(container.querySelectorAll(".browse-card img").length).toBeGreaterThan(0);
  expect(screen.queryByText("0 ערכים")).toBeNull();
});
