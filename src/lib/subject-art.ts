import type { Entry } from "../data/content.ts";

const topics: Record<string, string> = {
  beginners: "wallet", stocks: "growth", indices: "allocation", bonds: "bond",
  etf: "fund", pension: "time", gemel: "wallet", tax: "tax", economy: "globe",
  people: "books", theory: "study", microeconomics: "scales", research: "research",
  "labor-environment": "sustainability", banking: "bank", insurance: "shield",
  household: "house", business: "business", faq: "study",
};

// More specific imagery takes precedence over a broad category.
const subjects: [RegExp, string][] = [
  [/^keren-hishtalmut$/, "study"],
  [/^(keren-sal|kupat-gemel|keren-kaspit|tik-hashkaot)$/, "fund"],
  [/^(haktsaat-nechasim|izun-mihdash|pizur-sikunim|mehu-madad)$/, "allocation"],
  [/^(tashua|mania|machpil-revach)$/, "growth"],
  [/^(inflatzia|dmei-nihul|mas-revachei-hon)$/, "tax"],
  [/^(agach|tshua-lapidyon|macham)$/, "bond"],
  [/^(ribit-bank-israel|pikadon-bankai)$/, "bank"],
  [/^(sikun-matah|tamag|comparative-advantage)$/, "globe"],
  [/(?:green-bond|climate|carbon|renewable|pollution|forest|natural-capital|water-|emissions|environmental)/, "sustainability"],
  [/(?:mortgage|housing|buy-or-rent|real-estate|home-|house-price)/, "house"],
  [/(?:consumer|basket|purchasing-power|price-index|shopping|unit-price|cartel|retail|monopoly|oligopoly|substitute|demand-curve)/, "market"],
  [/(?:pension|retirement|discounting|time-|duration|maturity)/, "time"],
  [/(?:bank-|banks|central-bank|lender|banking|reserve-requirement|deposit-insurance)/, "bank"],
  [/(?:-tax|budget-deficit|accounting|invoice|cost-of-sales)/, "tax"],
  [/(?:school|class-size|education|training|tuition|human-capital)/, "study"],
  [/(?:wage|employment|labor-|unemployment|job-search|minimum-wage)/, "business"],
  [/(?:world-|exchange-rate|capital-flows|trade-|currency-|global-|exports|imports)/, "globe"],
  [/(?:portfolio|diversification|allocation|concentration|asset-mix)/, "allocation"],
];

export function subjectArt({ category, slug }: Pick<Entry, "category" | "slug">) {
  if (category === "people") return "books";
  return subjects.find(([pattern]) => pattern.test(slug))?.[1] ?? topics[category] ?? "study";
}
