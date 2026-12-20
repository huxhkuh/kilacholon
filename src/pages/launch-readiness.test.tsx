import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { categories, entries } from "@/data/content";
import CategoryCard from "@/components/CategoryCard";
import TopicArtwork from "@/components/TopicArtwork";
import Header from "@/components/Header";
import CategoryPage from "./CategoryPage";

const state = vi.hoisted(() => ({ entries: [] as unknown[], isCommunityLoading: false, communityError: null as Error | null }));
vi.mock("@/hooks/usePublishedEntries", () => ({ usePublishedEntries: () => state }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: null, isEditor: false, isAdmin: false, signOut: vi.fn() }) }));
vi.mock("@/components/Layout", () => ({ default: ({ children }: { children: ReactNode }) => <main>{children}</main> }));

beforeEach(() => { state.entries = entries; state.isCommunityLoading = false; state.communityError = null; });
afterEach(cleanup);

describe("launch readiness: category artwork and navigation", () => {
  it("reuses the existing artwork for a matching category, without inventing imagery for an unmatched one", () => {
    const { container } = render(<><TopicArtwork category={categories.find(c => c.slug === "beginners")!} /><TopicArtwork category={categories.find(c => c.slug === "bonds")!} /></>);
    expect(container.querySelector(".topic-art")).toHaveStyle({ backgroundPosition: "96% 2%" });
    expect(container.querySelector(".topic-art-fallback svg")).toBeTruthy();
    expect(container.querySelector(".topic-art")).toHaveAttribute("aria-hidden", "true");
  });
  it("does not promise articles for an empty category", () => {
    const faq = categories.find(c => c.slug === "faq")!;
    render(<MemoryRouter><CategoryCard category={faq} count={0} /></MemoryRouter>);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/category/faq");
    expect(screen.getByText("בקרוב")).toBeVisible();
    expect(screen.queryByText("לכל הערכים")).not.toBeInTheDocument();
  });
  it("distinguishes an empty topic from an unsuccessful search", () => {
    state.entries = [];
    render(<MemoryRouter initialEntries={["/category/faq"]}><Routes><Route path="/category/:slug" element={<CategoryPage />} /></Routes></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "התחום הזה עדיין נבנה" })).toBeVisible();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "לכל תחומי הידע" })).toHaveAttribute("href", "/categories");
  });
  it("does not claim there are no published values when the community request failed", () => {
    state.entries = []; state.communityError = new Error("offline");
    render(<MemoryRouter initialEntries={["/category/faq"]}><Routes><Route path="/category/:slug" element={<CategoryPage />} /></Routes></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "אין כרגע ערכים זמינים בתחום הזה" })).toBeVisible();
    expect(screen.queryByText("עדיין לא פורסמו כאן ערכים.", { exact: false })).not.toBeInTheDocument();
  });
  it("keeps reset and filtering available for populated categories", async () => {
    render(<MemoryRouter initialEntries={["/category/beginners"]}><Routes><Route path="/category/:slug" element={<CategoryPage />} /></Routes></MemoryRouter>);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "לא-קיים-xyz-123" } });
    await screen.findByRole("heading", { name: "לא נמצאו ערכים בסינון הזה" });
    fireEvent.click(screen.getByRole("button", { name: "איפוס החיפוש" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "לא נמצאו ערכים בסינון הזה" })).not.toBeInTheDocument());
  });
  it("closes the mobile sheet even when selecting the current page", async () => {
    render(<MemoryRouter initialEntries={["/"]}><Header /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "פתיחת תפריט ניווט" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("button", { name: "סגירה" })).toBeVisible();
    fireEvent.click(within(dialog).getByRole("link", { name: "ראשי" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
