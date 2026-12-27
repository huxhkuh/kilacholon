import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { referenceBySlug } from "@/data/reference";
import DailyQuestion from "./DailyQuestion";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-28T08:00:00Z"));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const mount = () => render(<MemoryRouter><DailyQuestion /></MemoryRouter>);
const prompt = () => screen.getByRole("heading", { level: 2 });
const options = () => within(screen.getByRole("group")).getAllByRole("button");

it("shows a correction once and resets the next question with keyboard focus", () => {
  mount();
  const initial = prompt().textContent;
  const [incorrect, correct] = options();
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  fireEvent.click(incorrect);
  expect(screen.getByRole("status")).toHaveTextContent("התשובה הנכונה היא 120,000 ₪");
  expect(screen.getByRole("link")).toHaveAttribute("href", "/entry/ribit-deribit");
  fireEvent.click(correct);
  expect(incorrect).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "לשאלה הבאה" }));
  vi.advanceTimersByTime(20);
  expect(prompt()).toHaveFocus();
  expect(prompt().textContent).not.toBe(initial);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(screen.queryByRole("link")).toBeNull();
});

it("offers a complete cycle of 12 distinct questions with real articles and correct solutions", () => {
  mount();
  const initial = prompt().textContent;
  const answers = ["120,000 ₪", "60 מיליון", "500 ₪", "50%", "16 ₪", "14,400 ₪", "2%", "7,000 ₪", "קטן", "400 ₪", "1,000 ₪", "עלה ב־6%"];
  const articles = new Set<string>();
  for (const answer of answers) {
    expect(options()).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: answer }));
    expect(screen.getByRole("status")).toHaveTextContent("נכון!");
    const slug = screen.getByRole("link").getAttribute("href")!.slice("/entry/".length);
    expect(referenceBySlug.has(slug)).toBe(true);
    articles.add(slug);
    fireEvent.click(screen.getByRole("button", { name: "לשאלה הבאה" }));
  }
  expect(articles.size).toBe(12);
  expect(prompt().textContent).toBe(initial);
});

it.each(["2026-12-27T22:00:00Z", "2026-07-20T21:00:00Z"])("changes at midnight in Israel (%s)", midnight => {
  const time = Date.parse(midnight);
  const at = (instant: number) => {
    vi.setSystemTime(instant);
    const view = mount();
    const question = prompt().textContent;
    view.unmount();
    return question;
  };
  expect(at(time - 1)).not.toBe(at(time));
  expect(at(time)).toBe(at(time + 3_600_000));
});
