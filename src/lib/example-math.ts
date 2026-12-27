import type { Operation } from "@/data/illustrations/types";

export const operations: Record<Operation, { sign: string; run: (a: number, b: number) => number }> = {
  pairs:   { sign: "←", run: (a, b) => (b * (b - 1) - a * (a - 1)) / 2 },
  sum:     { sign: "+", run: (a, b) => a + b },
  minus:   { sign: "−", run: (a, b) => a - b },
  times:   { sign: "×", run: (a, b) => a * b },
  divide:  { sign: "÷", run: (a, b) => a / b },
  percent: { sign: "×", run: (a, b) => a * b / 100 },
  share:   { sign: "÷", run: (a, b) => a / b * 100 },
  change:  { sign: "←", run: (a, b) => (b / a - 1) * 100 },
  grow:    { sign: "+", run: (a, b) => a * (1 + b / 100) },
};
export function calculate(op: Operation, a: number, b: number) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0) return null;
  const result = operations[op].run(a, b);
  return Number.isFinite(result) ? result : null;
}

const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
const precise = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 });
export function formatExample(n: number) {
  return n && Math.abs(n) < .01 ? precise.format(n) : decimal.format(n);
}

export function expression(op: Operation, a: number, b: number) {
  const x = formatExample(a), y = formatExample(b);
  switch (op) {
    case "pairs": return formatExample(b * (b - 1) / 2) + " − " + formatExample(a * (a - 1) / 2);
    case "change": return "(" + y + " ÷ " + x + " − 1) × 100";
    case "share": return x + " ÷ " + y + " × 100";
    case "grow": return x + " × (1 + " + y + " ÷ 100)";
    case "percent": return x + " × " + y + " ÷ 100";
    default: return x + " " + operations[op].sign + " " + y;
  }
}

// A fraction of a known group cannot exceed one. Return on capital and
// debt-to-income ratios have no such ceiling, even though they use the same formula.
const proportions = new Set([
  "methods-nonresponse","methods-publication-bias","fin-dual-class","fin-equal-weight-index",
  "fin-seasoned-offering","macro-world-bank","household-mortgage-mix","household-purchase-order-finance",
  "methods-administrative-data","methods-base-rate","methods-employment-rate","methods-job-matching",
  "methods-labour-participation","methods-monte-carlo","micro-market-power",
]);
const cappedPayouts = new Set(["household-insurance-claim", "household-insurance-deductible", "household-mortgage"]);

export function scenarioResult(slug: string, op: Operation, a: number, b: number) {
  let value = calculate(op, a, b);
  let warning = "";
  if (value !== null) {
    if (op === "pairs" && (![a,b].every(Number.isSafeInteger) || Math.max(a,b)>1000000)) warning = "יש להזין מספרי משתמשים שלמים עד מיליון.";
    if (slug === "methods-propensity-score" && b > 1) warning = "ההסתברות צריכה להיות גדולה מאפס ולכל היותר אחת.";
    if (proportions.has(slug) && a > b) warning = "החלק שנבחר גדול מהסך הכולל. בדקו את שני הנתונים.";
    if (op === "percent" && b > 100) warning = "בדוגמה הזו אפשר לבחור שיעור של עד 100%.";
    if (slug === "methods-qaly" && b > 1) warning = "משקל האיכות בדוגמה נע בין אפס לאחת.";
    if (slug === "fin-green-bond" && b > a) warning = "הסכום שהוקצה מתוך הגיוס גדול מסכום הגיוס.";
    if (slug === "fin-bid-ask" && b > a) warning = "בספר פקודות ללא התאמה מיידית, מחיר הקנייה לא יכול לעלות על מחיר המכירה.";
    if (slug === "fin-debt-seniority") value = Math.min(100, value);
    if (cappedPayouts.has(slug)) value = Math.max(0, value);
  }
  return { value: warning ? null : value, warning };
}
