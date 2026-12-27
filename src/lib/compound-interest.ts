export type Scenario = {
  initial: number;
  monthly: number;
  years: number;
  /** Nominal annual rate, in percent. */
  rate: number;
};

export const defaultScenario: Scenario = { initial: 0, monthly: 500, years: 20, rate: 6 };

/** One initial deposit, with interest credited once per year. */
export function annualCompoundAmount(initial: number, rate: number, years: number): number {
  return initial * (1 + rate / 100) ** years;
}

/** Year-end balances, starting with the opening deposit at year zero. */
export function compoundSeries({ initial, monthly, years, rate }: Scenario) {
  const monthlyRate = rate / 100 / 12;
  const points = [{ year: 0, deposits: initial, interest: 0, total: initial }];
  let interest = 0;

  let deposits = initial;
  for (let month = 1; month <= years * 12; month++) {
    // This month's deposit arrives after interest is credited.
    interest += (deposits + interest) * monthlyRate;
    deposits = initial + monthly * month;
    if (month % 12 === 0) {
      points.push({ year: month / 12, deposits, interest, total: deposits + interest });
    }
  }
  return points;
}
