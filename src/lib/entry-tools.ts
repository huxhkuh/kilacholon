import names from "@/data/generated/calculators.json";

// Keep the worked examples themselves in the reader's on-demand bundle.
const calculators = new Set(names);
export function isCalculatorEntry(slug: string) {
  return calculators.has(slug);
}
