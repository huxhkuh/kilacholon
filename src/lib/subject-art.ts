import type { Entry } from "../data/content.ts";

const topics: Record<string, string> = {
  beginners: "market", stocks: "growth", indices: "allocation", bonds: "bond",
  etf: "fund", pension: "time", gemel: "wallet", tax: "tax", economy: "globe",
  people: "books", theory: "study", microeconomics: "scales", research: "research",
  "labor-environment": "sustainability", banking: "bank", insurance: "shield",
  household: "house", business: "business", faq: "study",
};

// The original series has individual filenames. Each additional piece uses its
// article slug. Unpublished and community articles can still use their category.
const originals = new Map<string, string>(Object.entries({
  "mania": "bull",
  "haktsaat-nechasim": "allocation",
  "keren-sal": "fund",
  "tashua": "growth",
  "pension": "retirement",
  "keren-hishtalmut": "study",
  "dmei-nihul": "receipt",
  "mas-revachei-hon": "tax",
  "tik-hashkaot": "portfolio",
  "agach": "bond",
  "inflatzia": "prices",
  "household-cash-calendar": "calendar",
  "keren-herum": "savings",
  "pikadon-bankai": "safe",
  "izun-mihdash": "swap",
  "ribit-bank-israel": "policy",
  "micro-production-function": "production",
  "sikun-matah": "forex",
  "dividend": "dividend",
  "machpil-revach": "abacus",
  "tshua-lapidyon": "bonds",
  "macham": "time",
  "mitalon": "downturn",
  "adam-smith": "quill",
  "john-maynard-keynes": "typewriter",
  "hayek": "compass",
  "methods-water-footprint": "nature",
  "daniel-kahneman": "idea",
  "fin-market-order": "trading",
  "keynesian-economics": "books",
  "macro-money-creation": "mint",
  "comparative-advantage": "trade",
  "creative-destruction": "innovation",
  "micro-market-equilibrium": "scales",
  "household-insurance-policy": "contract",
  "macro-bretton-woods": "history",
  "micro-auctions": "justice",
  "micro-opportunity-cost": "choice",
  "micro-mechanism-design": "gears",
  "moral-hazard": "risk",
  "household-current-account": "bank",
  "micro-demand": "curve",
  "micro-network-effects": "network",
  "human-capital": "education",
  "industrial-policy": "plant",
  "universal-basic-income": "income",
  "game-theory": "strategy",
  "methods-measurement-error": "measure",
  "household-financial-goals": "target",
  "methods-administrative-data": "datasets",
  "micro-matching": "matching",
  "fin-circuit-breaker": "shield",
  "household-credit-score": "credit",
  "household-unit-price": "pricing",
  "fin-bond-ladder": "ladder",
  "methods-time-use": "stopwatch",
  "macro-inflation-expectations": "outlook",
  "fin-income-statement": "business",
  "fin-free-cash-flow": "register",
  "fin-green-bond": "sustainability",
  "household-financial-records": "archive",
  "household-debit-card": "cards",
  "household-digital-wallet": "digital",
  "household-payment-fraud": "security",
  "household-household-budget": "wallet",
  "household-family-money": "house",
  "household-mortgage": "mortgage",
  "household-construction-payment": "hardhat",
  "household-life-insurance": "umbrella",
  "household-inventory-finance": "parcels",
  "macro-foreign-reserves": "reserves",
  "household-startup-budget": "storefront",
  "macro-supply-shock": "power",
  "micro-signaling": "signal",
  "micro-normal-inferior": "market",
  "macro-tariff": "freight",
  "macro-foreign-direct-investment": "globe",
  "macro-resource-curse": "oil",
  "methods-natural-experiment": "microscope",
  "methods-monte-carlo": "chance",
  "methods-sampling": "sample",
  "methods-regression": "regression",
  "methods-variance": "distribution",
  "methods-systematic-review": "research",
  "methods-survey-weights": "survey",
  "methods-labour-participation": "work",
  "methods-commuting-cost": "transit",
  "methods-marginal-abatement": "emissions",
  "ribit-deribit": "compound-coins"
}));
const illustrated = new Set(`
adverse-selection aggregate-demand austrian-school behavioral-economics
classical-economics crowding-out david-ricardo efficient-market-hypothesis
elinor-ostrom endogenous-growth gary-becker hyman-minsky
institutional-economics joseph-schumpeter joseph-stiglitz karl-marx
kenneth-arrow keren-kaspit kupat-gemel laffer-curve
liquidity-trap market-failure mehu-madad memutza-aluyot
milton-friedman monetarism nash-equilibrium pareto-efficiency
phillips-curve pizur-sikunim principal-agent public-choice
fin-accrued-interest fin-adr fin-asset-backed fin-balance-sheet
fin-basis-risk fin-bid-ask fin-book-building fin-buyback
fin-calendar-spread fin-call-auction fin-call-option fin-callable-bond
fin-capital-structure fin-cash-conversion-cycle fin-cash-flow-statement fin-central-counterparty
fin-clean-dirty fin-clearing fin-collar fin-contingent-convertible
fin-convertible-bond fin-convexity fin-cost-capital fin-covenant
fin-covered-bond fin-covered-call fin-credit-default-swap fin-credit-rating
fin-credit-spread fin-currency-swap fin-debt-seniority fin-delta
fin-depreciation fin-diluted-eps fin-discounted-cash-flow fin-dual-class
fin-ebitda fin-enterprise-value fin-equal-weight-index fin-equalization
fin-etf-creation-redemption fin-etf-nav-premium fin-financial-leverage fin-floating-note
fin-forward fin-free-float fin-futures fin-gamma
fin-goodwill fin-immunization fin-impairment fin-implementation-shortfall
fin-implied-volatility fin-index-reconstitution fin-information-ratio fin-interest-coverage
fin-interest-swap fin-internal-rate-return fin-ipo fin-key-rate-duration
fin-leveraged-etf fin-limit-order fin-market-cap fin-market-maker
fin-maximum-drawdown fin-money-weighted-return fin-net-present-value fin-option-premium
fin-option-time-value fin-order-book fin-payment-in-kind fin-preferred-stock
fin-private-placement fin-protective-put fin-put-call-parity fin-put-option
fin-puttable-bond fin-recovery-rate fin-repo fin-return-invested-capital
fin-rights-issue fin-seasoned-offering fin-securities-lending fin-securitization
fin-settlement fin-sharpe-ratio fin-short-selling fin-sortino-ratio
fin-spin-off fin-stock-split fin-stop-order fin-synthetic-etf
fin-tender-offer fin-terminal-value fin-theta fin-time-weighted-return
fin-total-return-index fin-tracking-difference fin-tracking-error fin-variation-margin
fin-vega fin-volatility-smile fin-working-capital fin-zero-coupon
household-annuity-loan household-balloon-loan household-bank-fees household-bank-statement
household-bank-switching household-bank-transfer household-bridge-loan household-business-card-clearing
household-business-cashflow household-business-credit-line household-business-finance-handover household-business-owner-draw
household-business-payment-risk household-business-refunds household-business-reserve household-business-seasonality
household-business-separation household-business-shutdown household-buy-now-pay-later household-buy-or-rent
household-cashback household-cheque household-consumer-loan household-credit-report
household-customer-deposit household-cyber-insurance household-debt-consolidation household-debt-repayment
household-deferred-card household-disability-insurance household-equal-principal household-equipment-buy-lease
household-escrow-account household-financial-power-attorney household-financial-resilience household-financial-stress-test
household-fixed-mortgage household-grace-period household-home-insurance household-home-purchase-costs
household-indexed-mortgage household-insurance-beneficiary household-insurance-claim household-insurance-deductible
household-insurance-duplication household-insurance-exclusions household-insured-salary household-invoice-factoring
household-irregular-expenses household-joint-account household-liability-insurance household-loan-collateral
household-loan-guarantor household-loan-prepayment household-loan-refinancing household-loan-schedule
household-mortgage-affordability household-mortgage-downpayment household-mortgage-insurance household-mortgage-mix
household-mortgage-preapproval household-mortgage-refinancing household-net-worth household-open-banking
household-overdraft household-payment-terms household-pension-actuarial household-pension-continuity
household-pension-contributions household-pension-conversion household-pension-disability household-pension-statement
household-pension-survivors household-pension-transfer household-pet-insurance household-prepaid-card
household-project-pricing household-purchase-order-finance household-receivables-collection household-rent-budget
household-retirement-income household-reverse-mortgage household-revolving-credit household-safe-deposit
household-salary-advance household-sinking-fund household-standing-order household-subscription-audit
macro-aggregate-supply macro-automatic-stabilizers macro-balance-payments macro-balanced-budget-multiplier
macro-bis macro-broad-money macro-business-cycle macro-capital-controls
macro-capital-deepening macro-central-bank-balance-sheet macro-central-bank-independence macro-core-inflation
macro-currency-board macro-currency-crisis macro-current-account macro-customs-union
macro-debt-gdp-ratio macro-debt-management macro-debt-overhang macro-debt-sustainability
macro-deflation macro-demand-shock macro-development-aid macro-disinflation
macro-dollarization macro-dutch-disease macro-economic-convergence macro-economic-policy-coordination
macro-effective-exchange-rate macro-exchange-rate-pass-through macro-exchange-rate-regimes macro-export-credit-agency
macro-financial-account macro-fiscal-consolidation macro-fiscal-dominance macro-fiscal-multiplier
macro-fiscal-rules macro-fiscal-space macro-forward-guidance macro-global-value-chains
macro-gold-standard macro-golden-rule-saving macro-heavily-indebted-countries macro-imf
macro-import-quota macro-impossible-trinity macro-inflation-targeting macro-interest-on-reserves
macro-interest-rate-parity macro-j-curve macro-lender-last-resort macro-liquidity-swap-lines
macro-marshall-lerner macro-middle-income-trap macro-monetary-base macro-monetary-transmission
macro-net-international-position macro-neutral-interest-rate macro-nominal-gdp-targeting macro-non-tariff-barriers
macro-open-market-operations macro-optimal-currency-area macro-original-sin-currency macro-output-gap
macro-paris-club macro-policy-time-inconsistency macro-potential-output macro-poverty-trap
macro-price-level-targeting macro-primary-balance macro-purchasing-power-parity macro-quantitative-easing
macro-quantitative-tightening macro-real-exchange-rate macro-real-interest-rate macro-remittances
macro-reserve-requirements macro-ricardian-equivalence macro-seigniorage macro-solow-growth-model
macro-sovereign-default macro-sovereign-restructuring macro-sovereign-risk-premium macro-sovereign-rollover-risk
macro-sovereign-wealth-fund macro-special-drawing-rights macro-stagflation macro-steady-state-growth
macro-sterilized-intervention macro-structural-deficit macro-structural-transformation macro-sudden-stop
macro-taylor-rule macro-terms-of-trade macro-total-factor-productivity macro-trade-balance
macro-trade-creation-diversion macro-trade-finance macro-triffin-dilemma macro-velocity-money
macro-world-bank macro-wto micro-all-pay-auction micro-anchoring
micro-average-cost micro-backward-induction micro-bertrand micro-budget-constraint
micro-bundling micro-club-goods micro-coase-theorem micro-common-pool
micro-concentration micro-congestion micro-consumer-surplus micro-contestable-market
micro-coordination-game micro-cournot micro-credible-commitment micro-cross-elasticity
micro-deadweight-loss micro-decoy-effect micro-default-effect micro-diminishing-returns
micro-dominant-strategy micro-double-marginalization micro-economic-profit micro-economies-scale
micro-economies-scope micro-endowment-effect micro-entry-barriers micro-exclusive-dealing
micro-externalities micro-fixed-variable-costs micro-free-rider micro-giffen
micro-hold-up micro-hotelling-location micro-incentive-compatibility micro-income-elasticity
micro-income-substitution micro-incomplete-contracts micro-indifference-curves micro-information-rent
micro-interoperability micro-isoquant micro-limit-pricing micro-loss-aversion
micro-marginal-analysis micro-marginal-cost micro-marginal-product micro-marginal-rate-substitution
micro-marginal-utility micro-market-power micro-mental-accounting micro-menu-costs-micro
micro-mixed-strategy micro-monopolistic-competition micro-monopoly micro-monopsony
micro-natural-monopoly micro-oligopoly micro-peak-load micro-perfect-competition
micro-platform-tipping micro-predatory-pricing micro-preferences micro-present-bias
micro-price-discrimination micro-price-dispersion micro-price-elasticity-demand micro-prisoners-dilemma
micro-producer-surplus micro-product-differentiation micro-profit-max micro-property-rights
micro-quantal-response micro-repeated-games micro-resale-price-maintenance micro-returns-scale
micro-revelation-principle micro-salience micro-scarcity micro-screening
micro-search-costs micro-shutdown micro-social-preferences micro-stackelberg
micro-substitutes-complements micro-sunk-cost micro-supply micro-supply-elasticity
methods-agglomeration methods-anonymization methods-attrition methods-autocorrelation
methods-backtesting methods-base-rate methods-bayesian-econometrics methods-bootstrap
methods-capture-recapture methods-causality methods-class-size methods-clustered-errors
methods-cointegration methods-confidence-interval methods-confounding methods-contingent-valuation
methods-correlation methods-cost-benefit methods-cost-effectiveness methods-counterfactual
methods-difference-in-differences methods-ecosystem-services methods-education-returns methods-employment-rate
methods-environmental-justice methods-event-study methods-external-validity methods-fixed-effects
methods-forecast-error methods-hedonic-pricing methods-heteroskedasticity methods-housing-affordability
methods-index-base methods-instrumental-variables methods-intention-to-treat methods-interaction
methods-internal-validity methods-job-matching methods-labour-churning methods-land-value-capture
methods-life-cycle-assessment methods-local-treatment-effect methods-log-transform methods-matching
methods-mean-median methods-meta-analysis methods-missing-data methods-moving-average
methods-multicollinearity methods-multiple-testing methods-natural-capital methods-noncompliance
methods-nonresponse methods-nowcasting methods-ols methods-omitted-variable-bias
methods-p-value methods-panel-data methods-parallel-trends methods-partial-identification
methods-preregistration methods-propensity-score methods-publication-bias methods-qaly
methods-quantile-regression methods-quantiles methods-randomization-inference methods-randomized-trial
methods-rebound-effect methods-regression-discontinuity methods-regression-kink methods-relative-absolute
methods-replication methods-resource-rent methods-reverse-causality methods-robustness
methods-satellite-accounts methods-school-value-added methods-seasonal-adjustment methods-selection-bias
methods-sensitivity-analysis methods-shadow-price methods-simpson-paradox methods-skills-mismatch
methods-small-area-estimation methods-social-discount methods-spatial-econometrics methods-spillovers
methods-stationarity methods-statistical-life methods-statistical-power methods-synthetic-control
methods-travel-cost methods-treatment-heterogeneity methods-underemployment methods-wage-decomposition
public-goods quantity-theory-money robert-solow ronald-coase
secular-stagnation stanley-fischer tamag household-supplier-credit
household-total-ownership-cost household-travel-insurance household-variable-income household-variable-mortgage
micro-switching-costs micro-tragedy-commons micro-transaction-costs micro-two-part-tariff
micro-two-sided micro-ultimatum micro-utility micro-vertical-integration
micro-willingness-to-pay micro-winners-curse
`.trim().split(/\s+/));

export function subjectArt({ category, slug }: Pick<Entry, "category" | "slug">) {
  return originals.get(slug) ?? (illustrated.has(slug) ? "term-" + slug : categoryArt(category));
}

export function categoryArt(category: string) {
  return Object.prototype.hasOwnProperty.call(topics, category) ? topics[category] : "study";
}
