import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { loadCatalog } from "@/data/catalog";
import { illustrations } from "@/data/illustrations";
import { explanationParts, isTopicRequest, searchEntries } from "@/lib/entry-search";
import { parseArticle } from "@/data/reference";
import { calculate, scenarioResult } from "@/lib/example-math";
import ArticleExample from "./ArticleExample";

const catalog = (await loadCatalog()).filter(entry => !isTopicRequest(entry));
afterEach(cleanup);

describe("Article illustrations", () => {
  it("pairs each article with one complete example or the dedicated compound-interest chart", () => {
    expect(Object.keys(illustrations).sort()).toEqual(catalog.map(e=>e.slug).filter(s=>s!=="ribit-deribit").sort());
    for (const [slug, [question, kind, fields, a, b, units]] of Object.entries(illustrations)) {
      const labels = fields.split("|");
      expect(question, slug).toMatch(/\?$/);
      if (kind === "order") {
        expect(a).toBe(10);
        expect(fields).toBe(slug === "fin-market-order" ? "MKT" : "LMT");
        continue;
      }
      expect(labels.every(label=>label.trim()), slug).toBe(true);
      if (typeof a === "string") {
        const points = a.split("|");
        expect(points, slug).toHaveLength(labels.length);
        expect(points.every(value => value.trim()), slug).toBe(true);
        if (kind === "bars") expect(points.every(n=>Number(n)>=0 && Number.isFinite(Number(n))), slug).toBe(true);
      } else if (kind !== "flow" && kind !== "bars" && kind !== "facts" && typeof b === "number") {
        expect(labels, slug).toHaveLength(3);
        if (units) expect(units.split("|"), slug).toHaveLength(3);
        expect(scenarioResult(slug,kind,a,b).value, slug).not.toBeNull();
      } else throw Error(slug);
    }
  });
  it("finds the trading names and preserves the English title on direct loads", () => {
    for (const [slug, name, code, label] of [
      ["fin-market-order", "Market Order", "MKT", "פקודת שוק"],
      ["fin-limit-order", "Limit Order", "LMT", "פקודת לימיט"],
    ]) {
      const entry = catalog.find(e => e.slug === slug)!;
      expect(parseArticle(entry, slug).englishTitle).toBe(name + " (" + code + ")");
      for (const query of [name, code.toLowerCase(), label]) {
        expect(searchEntries(catalog, query)[0]?.slug).toBe(slug);
      }
    }
  });
  it("compares full, partial and unfilled orders for both sides of the same book", () => {
    const demo = (slug: string) => <ArticleExample data={illustrations[slug]} entry={catalog.find(e => e.slug === slug)!}/>;
    const view = render(demo("fin-market-order"));
    const result = () => screen.getByRole("status").textContent;
    const choose = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
    expect(result()).toContain("$1,006");
    expect(result()).toContain("$100.60");
    const quantity = (n: number) => fireEvent.change(screen.getByRole("slider"), { target: { value: String(n) } });
    quantity(1);
    expect(result()).toContain("נקנתה מניה אחת");
    quantity(4);
    expect(result()).toContain("$100.00");
    quantity(5);
    expect(result()).toContain("$501");
    expect(result()).toContain("$100.20");
    choose("Limit (LMT)");
    expect(result()).toContain("נקנו 4 מתוך 5");
    quantity(10);
    expect(result()).toContain("נקנו 4 מתוך 10");
    expect(result()).toContain("$400");
    choose("$99");
    expect(result()).toContain("אין ביצוע");
    choose("$101");
    expect(result()).toContain("$1,006");
    choose("מכירה");
    expect(result()).toContain("נמכרו 4 מתוך 10");
    expect(result()).toContain("$396");
    choose("$100");
    expect(result()).toContain("אין ביצוע");
    choose("$98");
    expect(result()).toContain("$984");
    choose("Market (MKT)");
    expect(result()).toContain("$98.40");
    view.rerender(demo("fin-limit-order"));
    expect(result()).toContain("נקנו 4 מתוך 10");
  });
  it("keeps all writing prompts out of the main explanation", () => {
    for (const entry of catalog) {
      const { explanation } = explanationParts(entry);
      expect(explanation, entry.slug).not.toMatch(/^## (?:נושאים להרחבת הערך|שאלות להרחבה|כיווני הרחבה)$/m);
    }
  });
  it("handles denominators, percentages, changes and impossible inputs", () => {
    expect(calculate("change", 100, 92)).toBeCloseTo(-8);
    expect(calculate("percent", 100000, .5)).toBe(500);
    expect(calculate("share", 15, 20)).toBe(75);
    expect(calculate("pairs", 5, 6)).toBe(5);
    expect(calculate("divide", 30, 0)).toBeNull();
    expect(calculate("change", 0, 10)).toBeNull();
    expect(scenarioResult("household-insurance-deductible","minus",300,700).value).toBe(0);
    expect(scenarioResult("methods-nonresponse","share",101,100).value).toBeNull();
    expect(scenarioResult("macro-debt-gdp-ratio","share",120,100).value).toBe(120);
    expect(scenarioResult("fin-green-bond","minus",10,15).value).toBeNull();
  });
  it("updates monthly and annual contributions and lets readers restore the example", () => {
    const entry = catalog.find(e=>e.slug==="keren-hishtalmut")!;
    const view = render(<ArticleExample data={illustrations[entry.slug]} entry={entry} />);
    const total = () => view.container.querySelector(".ex-result")!.textContent;
    expect(total()).toContain("14,400");
    fireEvent.change(screen.getAllByRole("textbox")[0], {target:{value:"800"}});
    expect(total()).toContain("1,700");
    expect(total()).toContain("20,400");
    fireEvent.change(screen.getAllByRole("slider")[1], {target:{value:"1000"}});
    expect(total()).toContain("21,600");
    fireEvent.click(screen.getByText("איפוס"));
    expect(total()).toContain("14,400");
  });
  it("falls back to the text when a community article has no illustration", () => {
    render(<ArticleExample entry={catalog[0]} />);
    expect(screen.getByText(catalog[0].example)).toBeTruthy();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
