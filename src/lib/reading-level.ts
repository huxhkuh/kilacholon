import type { Entry } from "../data/content.ts";

// Keep the published article schema and existing filter URLs intact.
const levels = [
  { value: "מתחילים", label: "מתחילים", rank: 1 },
  { value: "בינוני", label: "ביניים", rank: 2 },
  { value: "מתקדם", label: "מתקדמים", rank: 3 },
  { value: "מומחים", label: "מומחים", rank: 4 },
] as const;

export const levelOptions = [{ value: "all", label: "כל הרמות" }, ...levels];
export const levelFromParam = (value: string | null) =>
  levels.find(level => level.value === value || level.label === value);

// These ratios assume prior knowledge of benchmarks and risk measures.
const riskRatios = new Set(["fin-sharpe-ratio", "fin-sortino-ratio", "fin-information-ratio"]);

// Formal models, higher-order sensitivities and inference with multiple prerequisites.
const expertTopics = new Set([
  "micro-stackelberg", "micro-quantal-response", "micro-revelation-principle",
  "fin-convexity", "fin-key-rate-duration", "fin-gamma",
  "methods-cointegration", "methods-bayesian-econometrics",
]);

export function readingLevel(entry: Pick<Entry, "slug" | "level">) {
  if (entry.level === "מתקדם" && expertTopics.has(entry.slug)) return levels[3];
  if (entry.level === "בינוני" && riskRatios.has(entry.slug)) return levels[2];
  return levelFromParam(entry.level) ?? levels[1];
}
