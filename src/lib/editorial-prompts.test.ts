import { describe, expect, it } from "vitest";
import { entries, type Entry } from "../data/content";
import { explanationParts, readerFaq } from "./entry-search";

const reader = { q: "האם אפשר להרחיב את הכיסוי?", a: "הדבר תלוי בתנאי הפוליסה." };
const writer = { q: "מה צריך להרחיב לגבי תביעה?", a: "איזה תיעוד שומרים ומתי פונים למוקד לפני הוצאה." };
const body = "## ביטוח\nהסבר לקוראים.";
const prompts = "## כיווני הרחבה\nיש להוסיף דוגמה.";
const stub: Entry = {
  ...entries[0], tags: [], contentStatus: "stub", faq: [reader, writer],
  fullDescription: `${body}\n\n${prompts}`,
};

describe("editorial prompts", () => {
  it("keeps reader questions and moves the entire writer FAQ alongside existing prompts", () => {
    expect(readerFaq(stub)).toEqual([reader]);
    const { explanation, questions } = explanationParts(stub);
    expect(explanation.trim()).toBe(body);
    expect(questions).toContain(prompts);
    expect(questions).toContain(writer.q);
    expect(questions).toContain(writer.a);
    expect(questions).not.toContain(reader.q);
    expect(stub.faq).toEqual([reader, writer]);
  });

  it("handles an editorial-only FAQ on a legacy stub with no prompt heading", () => {
    const entry = { ...stub, tags: ["קצרמר"], contentStatus: undefined, faq: [writer], fullDescription: body };
    expect(readerFaq(entry)).toEqual([]);
    expect(explanationParts(entry)).toEqual({ explanation: body, questions: `${writer.q} ${writer.a}` });
  });

  it.each([
    ["מה עוד יש להרחיב", "יש לפרט"],
    ["נושאים להרחבה", "יש לפרט"],
    ["להרחבה בהמשך", "נדרש להסביר"],
    ["מה נדרש להרחיב", "הערך המלא יבחן"],
    ["להרחבה", "יש לבחון"],
  ])("preserves facts after the instruction under %s", (heading, instruction) => {
    const note = `## ${heading}\n${instruction} את הנושא.`;
    const fact = "הסדר מחייב גם תיאום בין נושים.";
    const entry = { ...stub, faq: [], fullDescription: `${body}\n${note} ${fact}` };
    expect(explanationParts(entry)).toEqual({ explanation: `${body}\n${fact}`, questions: note });
  });

  it("does not hide a further reading section or change completed articles", () => {
    const fullDescription = `${body}\n## להרחבה\nדוגמה נוספת לקוראים.`;
    expect(explanationParts({ ...stub, faq: [], fullDescription })).toEqual({ explanation: fullDescription, questions: "" });
    const article: Entry = { ...stub, contentStatus: "article" };
    expect(readerFaq(article)).toEqual(stub.faq);
    expect(explanationParts(article)).toEqual({ explanation: stub.fullDescription, questions: "" });
  });
});
