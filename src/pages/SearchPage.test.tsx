import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { afterEach, it, expect, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SearchPage from "./SearchPage";

vi.mock("@/components/Layout", () => ({ default: ({children}: {children: ReactNode}) => children }));
vi.mock("@/hooks/usePublishedEntries", async () => {
  const {referenceEntries} = await import("@/data/reference");
  const entries = referenceEntries.filter(e => ["ribit-deribit","adam-smith","fin-green-bond","inflatzia"].includes(e.slug));
  return {usePublishedEntries: () => ({entries})};
});
vi.mock("@/hooks/useSavedEntries", () => ({
  useSavedEntries: () => ({savedSlugs:["ribit-deribit","adam-smith"],isSaved:()=>false,toggleSaved:vi.fn()}),
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const show = (query:string) => render(<MemoryRouter initialEntries={["/search?" + query]}><SearchPage /></MemoryRouter>);

it("lists calculators only and preserves the saved collection on reset", () => {
  show("saved=1&type=calculator");
  expect(screen.getByText("ריבית דריבית")).toBeInTheDocument();
  expect(screen.queryByText("אדם סמית")).toBeNull();
  expect(screen.queryByText("איגרת חוב ירוקה")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"איפוס"}));
  expect(screen.getByText("אדם סמית")).toBeInTheDocument();
  expect(screen.queryByText("איגרת חוב ירוקה")).toBeNull();
});
it("offers a nearby article after a typo", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ok: true, json: async () => (await import("@/data/generated/reference-search.json")).default}));
  show("q=אינפלציא");
  expect(await screen.findByRole("link",{name:"אינפלציה"})).toHaveAttribute("href","/entry/inflatzia");
});
it("keeps suggestions within the current filters", () => {
  show("q=אינפלציא&saved=1");
  expect(screen.queryByRole("link",{name:"אינפלציה"})).toBeNull();
});

it("removes one mobile filter while preserving the remaining filters and saved list", () => {
  show("saved=1&type=calculator&category=beginners&page=2");
  fireEvent.click(screen.getByRole("button",{name:"הסרת הסינון עם מחשבון"}));
  expect(screen.getByRole("button",{name:"הסרת הסינון מושגי יסוד"})).toBeInTheDocument();
  expect(screen.getByText("ריבית דריבית")).toBeInTheDocument();
  expect(screen.queryByText("אדם סמית")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"הסרת הסינון מושגי יסוד"}));
  expect(screen.getByText("אדם סמית")).toBeInTheDocument();
  expect(screen.queryByText("איגרת חוב ירוקה")).toBeNull();
});
