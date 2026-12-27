import type { Entry } from "../data/content.ts";

const topics: Record<string, string> = {
  beginners: "market", stocks: "growth", indices: "allocation", bonds: "bond",
  etf: "fund", pension: "time", gemel: "wallet", tax: "tax", economy: "globe",
  people: "books", theory: "study", microeconomics: "scales", research: "research",
  "labor-environment": "sustainability", banking: "bank", insurance: "shield",
  household: "house", business: "business", faq: "study",
};

// Use exact slugs so similar terms in different fields can have distinct artwork.
// Group entries by the basename of their illustration in public/subjects.
const byArt: Record<string, string> = {
  // Personal finance and banking
  safe: "household-escrow-account household-safe-deposit pikadon-bankai",
  cards: `
    household-business-card-clearing household-buy-now-pay-later household-cashback
    household-debit-card household-deferred-card household-prepaid-card household-revolving-credit
  `,
  calendar: `
    fin-accrued-interest fin-calendar-spread fin-variation-margin household-annuity-loan
    household-business-seasonality household-cash-calendar household-irregular-expenses
    household-loan-schedule household-payment-terms household-standing-order memutza-aluyot
    methods-event-study methods-seasonal-adjustment micro-scarcity
  `,
  umbrella: `
    household-insurance-deductible household-insurance-duplication household-insurance-exclusions
    household-liability-insurance household-life-insurance household-pension-disability
    household-pet-insurance household-travel-insurance
  `,
  contract: `
    fin-covenant fin-forward fin-futures fin-private-placement fin-rights-issue fin-tender-offer
    household-cheque household-insurance-beneficiary household-insurance-policy
    household-loan-guarantor household-mortgage-preapproval macro-paris-club
    macro-sovereign-restructuring macro-trade-finance micro-credible-commitment
    micro-exclusive-dealing micro-hold-up micro-incomplete-contracts micro-resale-price-maintenance
    micro-screening principal-agent
  `,
  savings: `
    household-mortgage-downpayment household-pension-contributions household-sinking-fund keren-herum
    keren-kaspit macro-golden-rule-saving
  `,
  receipt: `
    dmei-nihul fin-cash-flow-statement household-bank-fees household-home-purchase-costs
    household-invoice-factoring household-receivables-collection household-subscription-audit
    micro-transaction-costs
  `,
  mortgage: `
    household-bridge-loan household-fixed-mortgage household-indexed-mortgage household-mortgage
    household-reverse-mortgage household-variable-mortgage methods-housing-affordability
  `,
  retirement: "household-pension-conversion household-retirement-income kupat-gemel pension",


  // Investing and markets
  trading: `
    efficient-market-hypothesis fin-bid-ask fin-call-auction fin-market-maker fin-market-order
    fin-short-selling
  `,
  bull: "fin-call-option fin-ipo fin-market-cap fin-seasoned-offering mania",
  target: `
    fin-implementation-shortfall fin-information-ratio fin-limit-order fin-stop-order
    fin-tracking-difference fin-tracking-error household-financial-goals macro-inflation-targeting
    macro-nominal-gdp-targeting macro-price-level-targeting micro-profit-max
  `,
  dividend: "dividend fin-preferred-stock",
  register: "fin-free-cash-flow household-business-refunds household-customer-deposit",
  outlook: `
    fin-discounted-cash-flow fin-implied-volatility fin-terminal-value household-business-cashflow
    macro-inflation-expectations methods-forecast-error methods-nowcasting
  `,
  ladder: `
    fin-bond-ladder fin-financial-leverage household-debt-repayment household-equal-principal
    macro-middle-income-trap macro-poverty-trap
  `,
  portfolio: `
    fin-free-float fin-money-weighted-return macro-financial-account macro-net-international-position
    pizur-sikunim tik-hashkaot
  `,
  swap: `
    fin-buyback fin-cash-conversion-cycle fin-convertible-bond fin-interest-swap fin-repo
    fin-securities-lending household-bank-switching household-loan-refinancing
    household-mortgage-refinancing household-pension-transfer izun-mihdash macro-liquidity-swap-lines
    macro-remittances macro-velocity-money methods-reverse-causality micro-marginal-rate-substitution
    micro-switching-costs
  `,


  // Macroeconomics and trade
  policy: `
    crowding-out macro-central-bank-balance-sheet macro-central-bank-independence
    macro-fiscal-dominance macro-neutral-interest-rate macro-open-market-operations
    macro-quantitative-easing macro-quantitative-tightening macro-taylor-rule ribit-bank-israel
  `,
  forex: `
    fin-adr fin-currency-swap macro-currency-board macro-dollarization macro-effective-exchange-rate
    macro-exchange-rate-regimes macro-interest-rate-parity macro-original-sin-currency
    macro-real-exchange-rate macro-sterilized-intervention sikun-matah
  `,
  freight: `
    macro-customs-union macro-export-credit-agency macro-global-value-chains
    macro-non-tariff-barriers macro-tariff macro-trade-creation-diversion
  `,
  trade: `
    comparative-advantage macro-balance-payments macro-current-account macro-marshall-lerner
    macro-terms-of-trade macro-trade-balance macro-wto
  `,
  plant: `
    industrial-policy macro-aggregate-supply macro-potential-output methods-agglomeration
    micro-cournot micro-economies-scale micro-fixed-variable-costs micro-monopoly
    micro-producer-surplus
  `,
  prices: `
    inflatzia macro-core-inflation macro-disinflation macro-exchange-rate-pass-through
    macro-real-interest-rate
  `,
  downturn: `
    fin-impairment fin-maximum-drawdown fin-put-option household-overdraft macro-currency-crisis
    macro-stagflation macro-sudden-stop micro-loss-aversion mitalon secular-stagnation
  `,
  mint: `
    macro-broad-money macro-monetary-base macro-money-creation macro-seigniorage monetarism
    quantity-theory-money
  `,
  reserves: `
    household-business-reserve macro-fiscal-space macro-foreign-reserves macro-interest-on-reserves
    macro-reserve-requirements macro-sovereign-wealth-fund
  `,


  // Firms, consumers and decisions
  gears: `
    macro-automatic-stabilizers macro-capital-deepening macro-monetary-transmission
    macro-total-factor-productivity methods-instrumental-variables micro-incentive-compatibility
    micro-marginal-product micro-mechanism-design robert-solow
  `,
  storefront: `
    household-business-shutdown household-startup-budget micro-contestable-market
    micro-entry-barriers micro-hotelling-location micro-market-power micro-monopolistic-competition
    micro-product-differentiation micro-shutdown
  `,
  choice: `
    adverse-selection household-buy-or-rent household-equipment-buy-lease kenneth-arrow
    macro-impossible-trinity methods-counterfactual micro-decoy-effect micro-default-effect
    micro-endowment-effect micro-income-substitution micro-marginal-analysis micro-opportunity-cost
    micro-preferences micro-sunk-cost micro-utility public-choice
  `,
  strategy: `
    fin-collar fin-covered-call game-theory micro-backward-induction micro-dominant-strategy
    micro-oligopoly micro-prisoners-dilemma micro-repeated-games micro-stackelberg micro-ultimatum
    nash-equilibrium
  `,
  matching: `
    fin-clearing fin-settlement fin-spin-off household-debt-consolidation methods-job-matching
    methods-matching methods-propensity-score methods-skills-mismatch methods-synthetic-control
    micro-coordination-game micro-matching micro-substitutes-complements
  `,
  production: `
    macro-structural-transformation micro-diminishing-returns micro-economies-scope
    micro-marginal-cost micro-production-function micro-returns-scale micro-supply-elasticity
    micro-vertical-integration tamag
  `,
  stopwatch: `
    fin-option-time-value fin-theta household-grace-period household-loan-prepayment
    household-project-pricing macro-policy-time-inconsistency methods-time-use micro-present-bias
    micro-search-costs
  `,
  pricing: `
    fin-clean-dirty fin-etf-nav-premium fin-option-premium household-total-ownership-cost
    household-unit-price macro-deflation methods-hedonic-pricing methods-shadow-price micro-anchoring
    micro-bertrand micro-consumer-surplus micro-double-marginalization micro-limit-pricing
    micro-menu-costs-micro micro-predatory-pricing micro-price-discrimination micro-price-dispersion
    micro-two-part-tariff
  `,
  signal: `
    macro-forward-guidance micro-information-rent micro-revelation-principle micro-salience
    micro-signaling
  `,


  // Research methods
  microscope: `
    methods-causality methods-confounding methods-internal-validity methods-local-treatment-effect
    methods-multiple-testing methods-natural-experiment methods-replication
    methods-sensitivity-analysis
  `,
  regression: `
    methods-autocorrelation methods-correlation methods-fixed-effects methods-heteroskedasticity
    methods-interaction methods-multicollinearity methods-ols methods-omitted-variable-bias
    methods-quantile-regression methods-regression methods-regression-discontinuity
    methods-simpson-paradox
  `,
  measure: `
    fin-diluted-eps fin-sharpe-ratio fin-vega macro-debt-gdp-ratio macro-output-gap
    methods-cost-effectiveness methods-index-base methods-measurement-error
    methods-partial-identification methods-qaly methods-relative-absolute
  `,
  abacus: `
    fin-cost-capital fin-depreciation fin-ebitda machpil-revach macro-fiscal-multiplier
    micro-average-cost
  `,
  distribution: `
    methods-bayesian-econometrics methods-clustered-errors methods-confidence-interval
    methods-mean-median methods-p-value methods-quantiles methods-statistical-power
    methods-treatment-heterogeneity methods-variance
  `,
  survey: `
    methods-contingent-valuation methods-noncompliance methods-nonresponse methods-survey-weights
    micro-willingness-to-pay
  `,
  sample: `
    methods-attrition methods-bootstrap methods-capture-recapture methods-publication-bias
    methods-sampling methods-selection-bias methods-small-area-estimation
  `,
  chance: `
    methods-base-rate methods-intention-to-treat methods-monte-carlo methods-randomization-inference
    methods-randomized-trial micro-mixed-strategy micro-quantal-response
  `,
  datasets: `
    fin-order-book household-credit-report methods-administrative-data methods-missing-data
    methods-panel-data methods-satellite-accounts
  `,


  // Labour, resources and infrastructure
  work: `
    methods-employment-rate methods-labour-churning methods-labour-participation
    methods-underemployment micro-monopsony
  `,
  hardhat: "household-construction-payment methods-land-value-capture",
  power: "macro-supply-shock methods-rebound-effect micro-free-rider micro-natural-monopoly",
  nature: `
    elinor-ostrom methods-ecosystem-services methods-natural-capital methods-water-footprint
    micro-common-pool micro-tragedy-commons
  `,
  education: "human-capital methods-class-size methods-education-returns methods-school-value-added",
  oil: "macro-dutch-disease macro-resource-curse methods-resource-rent",
  transit: "methods-commuting-cost methods-travel-cost micro-congestion micro-peak-load",
  emissions: "methods-marginal-abatement micro-externalities",
  income: `
    household-business-owner-draw household-disability-insurance household-insured-salary
    household-salary-advance household-variable-income methods-wage-decomposition
    micro-income-elasticity universal-basic-income
  `,


  // Economic thought, institutions and commerce
  quill: "adam-smith david-ricardo",
  typewriter: "gary-becker john-maynard-keynes milton-friedman",
  idea: "behavioral-economics daniel-kahneman joseph-stiglitz",
  history: "austrian-school karl-marx macro-bretton-woods macro-gold-standard macro-triffin-dilemma",
  compass: "hayek",
  justice: `
    fin-debt-seniority fin-dual-class household-financial-power-attorney institutional-economics
    macro-fiscal-rules methods-environmental-justice micro-all-pay-auction micro-auctions
    micro-coase-theorem micro-property-rights micro-winners-curse ronald-coase
  `,
  innovation: "creative-destruction joseph-schumpeter",
  parcels: `
    household-inventory-finance household-purchase-order-finance household-supplier-credit
    macro-import-quota micro-bundling
  `,
  archive: `
    fin-book-building household-bank-statement household-business-finance-handover
    household-financial-records household-insurance-claim household-pension-statement
    methods-backtesting methods-preregistration
  `,


  // Finance, data and networks
  security: `
    household-cyber-insurance household-payment-fraud macro-capital-controls methods-anonymization
  `,
  digital: "household-bank-transfer household-digital-wallet household-open-banking",
  credit: `
    fin-credit-rating fin-credit-spread fin-interest-coverage household-business-credit-line
    household-consumer-loan household-credit-score household-mortgage-affordability
    macro-sovereign-risk-premium
  `,
  curve: `
    aggregate-demand fin-convexity fin-delta fin-gamma fin-key-rate-duration fin-volatility-smile
    laffer-curve macro-business-cycle macro-demand-shock macro-j-curve macro-steady-state-growth
    methods-cointegration methods-difference-in-differences methods-log-transform
    methods-moving-average methods-parallel-trends methods-regression-kink methods-stationarity
    micro-cross-elasticity micro-demand micro-indifference-curves micro-isoquant
    micro-price-elasticity-demand micro-supply phillips-curve
  `,
  bonds: `
    fin-asset-backed fin-callable-bond fin-contingent-convertible fin-payment-in-kind
    fin-securitization macro-debt-management macro-heavily-indebted-countries tshua-lapidyon
  `,
  risk: `
    fin-basis-risk fin-credit-default-swap fin-protective-put fin-recovery-rate fin-sortino-ratio
    household-business-payment-risk household-financial-stress-test hyman-minsky macro-debt-overhang
    macro-lender-last-resort macro-sovereign-default macro-sovereign-rollover-risk
    methods-statistical-life moral-hazard
  `,
  network: `
    fin-central-counterparty macro-economic-policy-coordination methods-spatial-econometrics
    methods-spillovers micro-club-goods micro-interoperability micro-network-effects
    micro-platform-tipping micro-two-sided public-goods
  `,


  // Entries that share their illustration with a category page
  allocation: `
    fin-capital-structure fin-equal-weight-index fin-index-reconstitution fin-stock-split
    haktsaat-nechasim household-mortgage-mix mehu-madad micro-concentration
  `,
  bank: `
    household-current-account household-joint-account liquidity-trap macro-bis macro-world-bank
    stanley-fischer
  `,
  bond: "agach fin-floating-note fin-puttable-bond fin-zero-coupon",
  books: "classical-economics keynesian-economics",
  business: `
    fin-enterprise-value fin-goodwill fin-income-statement fin-working-capital micro-economic-profit
  `,
  fund: "fin-etf-creation-redemption fin-leveraged-etf fin-synthetic-etf keren-sal",
  globe: `
    macro-development-aid macro-foreign-direct-investment macro-imf macro-optimal-currency-area
    macro-special-drawing-rights
  `,
  growth: `
    endogenous-growth fin-internal-rate-return fin-return-invested-capital fin-total-return-index
    macro-economic-convergence macro-solow-growth-model ribit-deribit tashua
  `,
  house: "household-family-money household-home-insurance household-rent-budget",
  market: `
    macro-purchasing-power-parity micro-giffen micro-marginal-utility micro-normal-inferior
    micro-perfect-competition
  `,
  research: `
    methods-external-validity methods-meta-analysis methods-robustness methods-systematic-review
  `,
  scales: `
    fin-balance-sheet fin-equalization fin-put-call-parity household-net-worth
    household-pension-actuarial macro-balanced-budget-multiplier macro-debt-sustainability
    macro-fiscal-consolidation macro-primary-balance market-failure methods-cost-benefit
    micro-deadweight-loss micro-market-equilibrium micro-social-preferences pareto-efficiency
  `,
  shield: `
    fin-circuit-breaker fin-covered-bond fin-immunization household-financial-resilience
    household-loan-collateral household-mortgage-insurance household-pension-continuity
    household-pension-survivors
  `,
  study: "keren-hishtalmut",
  sustainability: "fin-green-bond methods-life-cycle-assessment",
  tax: "macro-ricardian-equivalence macro-structural-deficit mas-revachei-hon",
  time: `
    fin-net-present-value fin-time-weighted-return household-balloon-loan macham
    methods-social-discount
  `,
  wallet: `
    household-business-separation household-household-budget micro-budget-constraint
    micro-mental-accounting
  `,
};

const subjects = new Map<string, string>();
for (const [art, group] of Object.entries(byArt)) {
  for (const slug of group.trim().split(/\s+/)) {
    if (subjects.has(slug)) throw new Error(`Duplicate subject artwork assignment for ${slug}`);
    subjects.set(slug, art);
  }
}

export function subjectArt({ category, slug }: Pick<Entry, "category" | "slug">) {
  return subjects.get(slug) ?? categoryArt(category);
}

export function categoryArt(category: string) {
  return Object.prototype.hasOwnProperty.call(topics, category) ? topics[category] : "study";
}
