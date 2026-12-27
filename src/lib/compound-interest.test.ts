import { describe, expect, it } from "vitest";
import { annualCompoundAmount, compoundSeries, defaultScenario } from "./compound-interest";

describe("compoundSeries", () => {
  it("starts at year zero and reports cumulative deposits and interest at each anniversary", () => {
    const points = compoundSeries(defaultScenario);
    expect(points).toHaveLength(21);
    expect(points[0]).toEqual({ year: 0, deposits: 0, interest: 0, total: 0 });
    expect(points[1].total).toBeCloseTo(6167.78118645, 7);
    expect(points[20].deposits).toBe(120000);
    expect(points[20].interest).toBeCloseTo(111020.44758074, 7);
    expect(points[20].total).toBeCloseTo(231020.44758074, 7);
  });

  it("includes the opening amount and all end-of-month deposits at zero interest", () => {
    expect(compoundSeries({ initial: 1000, monthly: 100, years: 2, rate: 0 })).toEqual([
      { year: 0, deposits: 1000, interest: 0, total: 1000 },
      { year: 1, deposits: 2200, interest: 0, total: 2200 },
      { year: 2, deposits: 3400, interest: 0, total: 3400 },
    ]);
  });

  it("credits monthly interest on an opening deposit even without contributions", () => {
    const [, point] = compoundSeries({ initial: 10000, monthly: 0, years: 1, rate: 6 });
    expect(point.total).toBeCloseTo(10616.778118645, 7);
    expect(point.deposits).toBe(10000);
  });

  it.each([
    { initial: 10000, monthly: 100, years: 1, rate: 4.5 },
    { initial: 500000, monthly: 10000, years: 40, rate: 15 },
  ])("matches the ordinary annuity formula without monthly rounding at $rate%", scenario => {
    const r = scenario.rate / 1200;
    compoundSeries(scenario).forEach((point, year) => {
      const growth = (1 + r) ** (12 * year);
      const expected = scenario.initial * growth + scenario.monthly * (growth - 1) / r;
      expect(point.year).toBe(year);
      expect(point.total).toBeCloseTo(expected, 4);
    });
  });
});

describe("annualCompoundAmount", () => {
  it("earns interest on the accumulated balance once per year", () => {
    expect(annualCompoundAmount(1000, 5, 2)).toBeCloseTo(1102.5);
    expect(annualCompoundAmount(10000, 6, 1)).toBeCloseTo(10600);
  });

  it("preserves principal at zero rate or zero elapsed years", () => {
    expect(annualCompoundAmount(1000, 0, 20)).toBe(1000);
    expect(annualCompoundAmount(1000, 6, 0)).toBe(1000);
  });
});
