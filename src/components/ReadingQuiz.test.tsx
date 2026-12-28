import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { learningPaths } from "@/data/paths";
import { readingQuizzes } from "@/data/reading-quiz";
import ReadingQuiz from "./ReadingQuiz";

it("provides complete questions with distinct answers for every path", () => {
  const prompts = new Set<string>();
  for (const slug of new Set(learningPaths.flatMap(path => path.steps))) {
    const questions = readingQuizzes[slug];
    expect(questions?.length, slug).toBeGreaterThanOrEqual(2);
    for (const [prompt, choices, correct, explanation] of questions) {
      expect(prompts.has(prompt)).toBe(false);
      prompts.add(prompt);
      expect(new Set(choices).size).toBe(3);
      expect(choices[correct]?.trim()).toBeTruthy();
      expect(explanation.trim()).toBeTruthy();
    }
  }
});

it("locks an answer, explains it, counts the score and supports another attempt", () => {
  const slug = "ribit-deribit";
  const { container, rerender } = render(<ReadingQuiz slug={slug} />);
  fireEvent.click(container.querySelector("summary")!);
  const questions = readingQuizzes[slug];
  questions.forEach(([, choices, correct, explanation], index) => {
    const choice = index ? correct : (correct + 1) % choices.length;
    fireEvent.click(screen.getByText(choices[choice]));
    fireEvent.click(screen.getByText(choices[correct], {selector: "button bdi"}));
    expect(screen.getByRole("status").textContent).toContain(explanation);
    fireEvent.click(container.querySelector(".rq-action")!);
  });
  expect(screen.getByRole("heading").textContent).toContain("2 מתוך 3");
  expect(document.activeElement).toBe(screen.getByRole("heading"));
  fireEvent.click(screen.getByText("לניסיון נוסף"));
  expect(screen.getByRole("heading").textContent).toContain("1 מתוך 3");
  expect(screen.getByRole("status").textContent).toBe("");
  rerender(<ReadingQuiz slug="unlisted" />);
  expect(container.childElementCount).toBe(0);
});
