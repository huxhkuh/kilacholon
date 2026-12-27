import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { referenceEntries, referenceBySlug } from "@/data/reference";
import { learningPaths, activeStep, pathLink } from "@/data/paths";
import { isCalculatorEntry } from "@/lib/entry-tools";
import { illustrations } from "@/data/illustrations";
import { subjectArt, categoryArt } from "@/lib/subject-art";
import LearningPaths from "./LearningPaths";
import PathContinuation from "./PathContinuation";

afterEach(() => {
  cleanup();
  localStorage.removeItem("mikhlala:read-entries");
});

it("resolves every step of every path without crossing into a different path", () => {
  expect(new Set(learningPaths.map(p => p.id)).size).toBe(learningPaths.length);
  for (const path of learningPaths) {
    expect(new Set(path.steps).size).toBe(4);
    path.steps.forEach((slug, index) => {
      expect(referenceBySlug.has(slug)).toBe(true);
      expect(activeStep(path.id, slug)).toEqual({ path, index });
      expect(pathLink(path, index)).toBe("/entry/" + slug + "?path=" + path.id);
    });
  }
  expect(activeStep("saving", "adam-smith")).toBeUndefined();
  expect(activeStep(null, "inflatzia")).toBeUndefined();
});

it("links to the first unopened article and lets readers restart a completed path", () => {
  const [first, second] = learningPaths;
  localStorage.setItem("mikhlala:read-entries", JSON.stringify([first.steps[0], first.steps[2], ...second.steps]));
  const { container } = render(<MemoryRouter><LearningPaths entries={referenceEntries} /></MemoryRouter>);
  const links = container.querySelectorAll(".path-tile");
  expect(links).toHaveLength(learningPaths.length);
  expect(links[0]).toHaveAttribute("href", pathLink(first, 1));
  expect(links[1]).toHaveAttribute("href", pathLink(second, 0));
});

it("provides a real next step and a way back, without showing the path on standalone visits", () => {
  const path = learningPaths[1];
  const { container, unmount } = render(<MemoryRouter initialEntries={[pathLink(path, 1)]}>
    <PathContinuation slug={path.steps[1]} entries={referenceEntries} />
  </MemoryRouter>);
  expect(container.querySelector("[aria-current=step]")).toHaveAttribute("href", pathLink(path, 1));
  expect(container.querySelector(".path-forward")).toHaveAttribute("href", pathLink(path, 2));
  expect(screen.getByText("לכל המסלולים")).toHaveAttribute("href", "/#paths");
  unmount();
  render(<MemoryRouter><PathContinuation slug={path.steps[1]} entries={referenceEntries} /></MemoryRouter>);
  expect(screen.queryByRole("navigation")).toBeNull();
});

it("lists exactly the readers that have interactive numeric controls", () => {
  const actual = referenceEntries.filter(e => isCalculatorEntry(e.slug));
  expect(actual).toEqual(referenceEntries.filter(e =>
    e.slug === "ribit-deribit" || typeof illustrations[e.slug]?.[3] === "number"
  ));
});

it("assigns one distinct illustration per reader and gives community entries a category fallback", () => {
  const art = new Set(referenceEntries.map(subjectArt));
  expect(art.size).toBe(referenceEntries.length);
  expect(subjectArt({slug: "new-topic", category: "business"})).toBe(categoryArt("business"));
  expect(categoryArt("constructor")).toBe("study");
});
