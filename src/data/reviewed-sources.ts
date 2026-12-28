type Source = { title: string; url: string };

const mortgages = {
  title: "בנק ישראל — מסלולי משכנתה, שיעור המימון ומילון מונחים",
  url: "https://www.boi.org.il/information/bank-paymnts/financial-education/competition-in-mortgages/",
};
const inflation = {
  title: "בנק ישראל — האינפלציה, מדד המחירים לצרכן והתחזיות לאינפלציה",
  url: "https://www.boi.org.il/roles/statistics/inflation-expectations-and-inflation-forecasts/inflation-expectations-and-inflation-forecasts/",
};
const monetaryPolicy = {
  title: "בנק ישראל — יעד האינפלציה וקביעת הריבית",
  url: "https://www.boi.org.il/roles/monetary-policy/conducting-monetary-policy/",
};
const householdBudget = {
  title: "בנק ישראל — ניהול תקציב והיערכות להוצאות חד־פעמיות (PDF, עמ׳ 8–12)",
  url: "https://www.boi.org.il/media/dq3ldai0/בנק-ישראל_התנהלות-פיננסית-בחברה-הערבית-heb_22092022.pdf?v=2GsP3AMHEDI#page=8",
};
const securities = {
  title: "הבורסה לניירות ערך בתל אביב — מניות, איגרות חוב וקרנות סל",
  url: "https://www.tase.co.il/he/content/knowledge_center/securities_derivatives",
};
const indices = {
  title: "הבורסה לניירות ערך בתל אביב — מדדים ומדידת תשואה",
  url: "https://www.tase.co.il/he/content/knowledge_center/indices/",
};
const pensionRights = {
  title: "משרד העבודה — הזכות לביטוח פנסיוני",
  url: "https://www.gov.il/he/pages/pension-insurance",
};
const coverage = {
  title: "כל־זכות — כיסוי ביטוחי לנכות ולשאירים בחיסכון הפנסיוני",
  url: "https://www.kolzchut.org.il/he/כיסוי_ביטוחי_במסגרת_הביטוח_הפנסיוני",
};

const reviewed = new Map<string, Source[]>([
  ["household-household-budget", [householdBudget]],
  ["household-cash-calendar", [{
    title: "CFPB — דף עבודה למעקב שבועי אחר הכנסות, הוצאות ויתרה (באנגלית, PDF)",
    url: "https://www.consumerfinance.gov/documents/10038/cfpb_creating-cash-flow-budget_tool_2021-08.pdf#page=1",
  }]],
  ["household-irregular-expenses", [householdBudget]],
  ["keren-herum", [{
    title: "CFPB — מדריך להקמת קרן חירום ולשימוש בה (באנגלית)",
    url: "https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/",
  }]],
  ["pikadon-bankai", [{
    title: "בנק ישראל — סוגי פיקדונות, ריבית ותחנות יציאה",
    url: "https://www.boi.org.il/information/bank-paymnts/savingsandinvestmentproducts/pikadon/",
  }]],
  ["ribit-deribit", [{
    title: "בנק ישראל — מחשבון להשוואת חלופות חיסכון והלוואה",
    url: "https://www.boi.org.il/boi_files/lomdot-inflation/04112026/index.html",
  }, {
    title: "בנק ישראל — דוגמה לחישוב ריבית דריבית לשנתיים (PDF)",
    url: "https://www.boi.org.il/media/q1mi1qro/פעילות-לבני-נוער-מדריך-למנחה.pdf#page=14",
  }]],
  ["keren-kaspit", [{
    title: "בנק ישראל — מאפייני קרן כספית, נזילות ומיסוי",
    url: "https://www.boi.org.il/information/bank-paymnts/savingsandinvestmentproducts/moneyfund/",
  }]],
  ["inflatzia", [inflation, {
    title: "בנק ישראל — מדדי מחירים וסל הצריכה",
    url: "https://www.boi.org.il/roles/statistics/real-economic-activity/price-indices/",
  }]],
  ["macro-inflation-expectations", [inflation]],
  ["macro-inflation-targeting", [monetaryPolicy]],
  ["ribit-bank-israel", [monetaryPolicy]],
  ["household-mortgage", [mortgages]],
  ["household-mortgage-mix", [mortgages]],
  ["household-mortgage-preapproval", [mortgages]],
  ["household-fixed-mortgage", [mortgages]],
  ["household-variable-mortgage", [mortgages]],
  ["household-indexed-mortgage", [mortgages]],
  ["household-mortgage-downpayment", [mortgages]],
  ["household-mortgage-affordability", [mortgages]],
  ["household-mortgage-refinancing", [mortgages]],
  ["household-loan-schedule", [mortgages]],
  ["household-grace-period", [mortgages]],
  ["household-balloon-loan", [mortgages]],
  ["mania", [securities]],
  ["agach", [securities]],
  ["keren-sal", [securities]],
  ["mehu-madad", [indices]],
  ["tashua", [indices]],
  ["pizur-sikunim", [{
    title: "הבורסה לניירות ערך בתל אביב — דוגמה לפיזור בין מנפיקים במדדי תל־בונד",
    url: "https://www.tase.co.il/he/content/knowledge_center/indices_overview/",
  }]],
  ["keren-hishtalmut", [{
    title: "רשות המסים — הטבות מס בהפקדה לקרן השתלמות ובמשיכת כספים",
    url: "https://www.gov.il/he/pages/study-fund-guide",
  }, {
    title: "כל־זכות — קרן השתלמות, תקופת הוותק ותנאי המשיכה",
    url: "https://www.kolzchut.org.il/he/קרן_השתלמות",
  }]],
  ["kupat-gemel", [{
    title: "כל־זכות — קופת גמל ותנאי משיכה",
    url: "https://www.kolzchut.org.il/he/קופת_גמל",
  }]],
  ["pension", [pensionRights, {
    title: "כל־זכות — סוגי החיסכון הפנסיוני",
    url: "https://www.kolzchut.org.il/he/חיסכון_פנסיוני",
  }]],
  ["household-pension-contributions", [pensionRights, {
    title: "כל־זכות — העברת כספים לביטוח פנסיוני ולקרן השתלמות על ידי המעסיק",
    url: "https://www.kolzchut.org.il/he/העברת_כספים_לביטוח_פנסיוני_ולקרן_השתלמות_על_ידי_המעסיק",
  }]],
  ["household-insured-salary", [{
    title: "כל־זכות — חובת ביטוח פנסיוני והשכר הקובע להפרשות",
    url: "https://www.kolzchut.org.il/he/חובת_ביטוח_פנסיוני_לעובדים",
  }]],
  ["household-pension-statement", [{
    title: "כל־זכות — דוחות רבעוניים ושנתיים של קרן הפנסיה",
    url: "https://www.kolzchut.org.il/he/דו%22חות_רבעוניים_ושנתיים_של_קרן_הפנסיה",
  }]],
  ["household-pension-transfer", [{
    title: "כל־זכות — מעבר בין גופים פנסיוניים ובין מכשירים פנסיוניים",
    url: "https://www.kolzchut.org.il/he/מעבר_בין_גופים_פנסיוניים_ובין_מכשירים_פנסיוניים",
  }]],
  ["household-pension-continuity", [{
    title: "כל־זכות — שמירה על רצף זכויות פנסיוניות במהלך הפסקת עבודה",
    url: "https://www.kolzchut.org.il/he/שמירה_על_רצף_זכויות_פנסיוניות_במהלך_הפסקת_עבודה",
  }]],
  ["household-pension-disability", [coverage]],
  ["household-pension-survivors", [coverage]],
  ["dmei-nihul", [{
    title: "רשות שוק ההון — איך משווים דמי ניהול בפנסיה, בגמל ובביטוח",
    url: "https://www.gov.il/he/service/management_fee_calculator",
  }, {
    title: "כל־זכות — דמי ניהול מהפקדות ומהצבירה בחיסכון הפנסיוני",
    url: "https://www.kolzchut.org.il/he/דמי_ניהול_חשבון_ביטוח_פנסיוני",
  }]],
  ["methods-sampling", [{
    title: "הלשכה המרכזית לסטטיסטיקה — בחירת שיטת דגימה ודגימה הסתברותית (PDF)",
    url: "https://www.cbs.gov.il/he/publications/LochutTlushim/2025/הנחיות%20%20לסקרים%20קובץ%20ראשי.pdf#page=9",
  }]],
  ["methods-correlation", [{
    title: "הלשכה לסטטיסטיקה של קנדה — מתאם וסיבתיות בדוגמאות ובתרשימים (באנגלית)",
    url: "https://www.statcan.gc.ca/en/wtc/data-literacy/catalogue/892000062021002",
  }, {
    title: "NIST — חישוב מקדם המתאם הליניארי (באנגלית)",
    url: "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/correlat.htm",
  }]],
  ["methods-causality", [{
    title: "J-PAL — איך מעריכים מה היה קורה ללא ההתערבות (באנגלית)",
    url: "https://www.povertyactionlab.org/why-randomize",
  }, {
    title: "J-PAL — מחקר על השפעת הכשרה מקצועית והפניה לעבודה בקניה (באנגלית)",
    url: "https://www.povertyactionlab.org/evaluation/impact-tech-training-and-job-referrals-youth-kenya",
  }]],
  ["methods-randomized-trial", [{
    title: "J-PAL — תכנון ניסוי אקראי ותוקף הממצאים (באנגלית)",
    url: "https://www.povertyactionlab.org/resource/elements-randomized-evaluation?lang=en",
  }, {
    title: "J-PAL — ניסוי בהקצאה אקראית לתוכניות ייעוץ למחפשי עבודה בצרפת (באנגלית)",
    url: "https://www.povertyactionlab.org/evaluation/counseling-unemployed-france-oppcve",
  }]],
]);

// The older mortgage URL is an alias of the same guide. The Treasury portal
// redirects to a construction notice. Prefer topic pages to the bank homepage.
const superseded = new Set([
  "https://www.boi.org.il/information/bank-paymnts/financial-education/הרפורמה-להגברת-שקיפות-המידע-והתחרות-במשכנתאות/",
  "https://haotzarsheli.mof.gov.il/",
  "https://www.boi.org.il/",
]);

export function withReviewedSources<T extends { slug: string; sources?: Source[] }>(entry: T): T {
  const selected = reviewed.get(entry.slug);
  if (!selected) return entry;
  const retained = (entry.sources ?? []).filter(source =>
    !superseded.has(source.url) && !selected.some(item => item.url === source.url)
  );
  return { ...entry, sources: [...selected, ...retained] };
}
