// Anchor a reference to a passage and a distinctive source label, never to a
// paragraph or source position. Editorial drift is checked at build time.
export type ReadingSource = { title: string; url: string };
export const passages = new Map<string, [string, string][]>([
  ["fin-market-order", [
    ["בטופס שנפתח", "Interactive Brokers"],
    ["את הקיצור MKT", "IBI"],
    ["פקודה אחת יכולה להתפצל", "Investor.gov"],
  ]],
  ["fin-limit-order", [
    ["את הקיצור LMT", "IBI"],
    ["שדה מחיר שנקרא", "Interactive Brokers"],
    ["כיוון הגבול מתהפך", "Investor.gov"],
    ["קונים שהיו לפניכם", "Fidelity"],
    ["החלק שלא בוצע יפקע", "Fidelity"],
  ]],
  ["mania", [["להיחשף למניות של חברות רבות", "איך קרן עוקבת"]]],
  ["keren-sal", [
    ["בישראל קרן סל", "רשות ניירות ערך בישראל"],
    ["שווי הנכסים הנקי ליחידה (NAV)", "Investor.gov — חישוב"],
    ["בארה״ב נסחרות", "סוגי קרנות ETF"],
  ]],
  ["dividend", [["החברה מחלקת מניות חדשות", "OpenStax"]]],
  ["pension", [
    ["בישראל קיימת חובת הפרשה", "משרד העבודה"],
    ["אומדן קצבת הזקנה", "רשות שוק ההון — דוח"],
  ]],
  ["mas-revachei-hon", [["טופס 1322", "טופס 1322"], ["מימוש הפסד", "מדריך לדוח השנתי"]]],
  ["dmei-nihul", [["דמי ניהול מהפקדה נגבים", "כל־זכות"]]],
  ["pizur-sikunim", [["פיזור תלוי", "Investor.gov — חלוקת"]]],
  ["inflatzia", [["מדד המחירים משקלל", "מדדי מחירים וסל הצריכה"]]],
  ["ribit-bank-israel", [["בהחזקה ארוכה", "הבנק הפדרלי של ניו יורק"]]],
  ["tamag", [["בגישת ההוצאה", "הבנק הפדרלי של סנט לואיס"]]],
  ["macham", [["מח״מ מתוקן נגזר", "FINRA"]]],
  ["mitalon", [["ועדת NBER", "NBER"]]],
  ["adam-smith", [
    ["בפרק השביעי של הספר הראשון", "עושר העמים"],
    ["הרגשות המוסריים", "סטנפורד"],
    ["מפעל סיכות", "עושר העמים"],
  ]],
  ["efficient-market-hypothesis", [["הגרסה החלשה", "CFA Institute"]]],
  ["market-failure", [["במובן הכלכלי המצומצם", "יעילות פארטו"]]],
  ["behavioral-economics", [["מדריאן ושיאה", "מדריאן ושיאה"]]],
  ["quantity-theory-money", [["V את מהירות המחזור", "מוניטריזם"]]],
  ["nash-equilibrium", [["תגובה מיטבית לאסטרטגיות", "CORE Econ — תגובות"]]],
  ["fin-green-bond", [["המנפיק מגדיר אילו", "ICMA"], ["יכולת ההחזר תלויה", "אוניברסיטת קורנל"]]],
  ["household-loan-guarantor", [["ערבות להלוואה היא", "בנק ישראל — חוק הערבות"]]],
  ["household-mortgage", [["משכנתה יכולה לכלול", "בנק ישראל — מסלולי"], ["במשכנתה בנקאית בישראל", "זכות לפירעון מוקדם"]]],
  ["household-liability-insurance", [["66 לחוק חוזה הביטוח", "הכנסת"]]],
  ["household-insured-salary", [["תחילה מזהים בתלוש", "חובת ביטוח פנסיוני"]]],
  ["household-pension-statement", [["דוח פנסיה שנתי", "דוחות רבעוניים"]]],
  ["household-pension-transfer", [["ניוד חיסכון פנסיוני", "מעבר בין"]]],
  ["macro-output-gap", [["פער התוצר משווה", "מהו פער התוצר"]]],
  ["macro-monetary-transmission", [
    ["תמסורת מוניטרית היא", "הבנק המרכזי האירופי"],
    ["לווה בריבית משתנה", "הבנק של אנגליה"],
  ]],
  ["macro-sovereign-risk-premium", [["מרווח התשואה הוא", "BIS — פירוק"]]],
  ["macro-original-sin-currency", [["חוב של תושב המשק", "תושבות הנושה"], ["החטא הקדמון בספרות", "Eichengreen"]]],
  ["micro-shutdown", [["כלל ההשבתה שואל", "OpenStax"]]],
  ["micro-credible-commitment", [["התחייבות אמינה משנה", "האנציקלופדיה לפילוסופיה"]]],
  ["micro-decoy-effect", [["אפקט הפיתיון מתאר", "Huber"]]],
  ["micro-quantal-response", [["במודל תגובה הסתברותית", "Goeree"]]],
  ["methods-sampling", [["דגימה הסתברותית", "הלשכה הסטטיסטית של קנדה"]]],
  ["methods-correlation", [["מתאם פירסון", "NIST — חישוב"]]],
  ["methods-relative-absolute", [["שינוי מוחלט הוא", "Eurostat"]]],
  ["methods-p-value", [["ערך p הוא", "בדיקת השערות"]]],
  ["methods-simpson-paradox", [["פרדוקס סימפסון מתרחש", "פנסילבניה"]]],
  ["methods-natural-experiment", [["ניסוי טבעי נוצר", "נובל"]]],
  ["methods-instrumental-variables", [["משתנה עזר הוא", "אקונומטריקה עם R"]]],
  ["methods-cointegration", [["קו־אינטגרציה מתארת", "נובל"]]],
  ["methods-quantile-regression", [["רגרסיה כמותונית מתארת", "טורונטו"]]],
  ["methods-causality", [["סיבתיות במחקר כלכלי", "J-PAL — איך"]]],
  ["methods-propensity-score", [["ציון נטייה הוא", "התאמה לפי ציון נטייה"]]],
  ["methods-randomized-trial", [["בניסוי מבוקר אקראי מחלקים", "J-PAL — תכנון"]]],
  ["methods-quantiles", [["אחוזון הוא ערך", "הגדרה וחישוב של אחוזונים"]]],
  ["methods-base-rate", [["שיעור הבסיס הוא", "הסתברות מותנית"]]],
  ["methods-confidence-interval", [["רווח סמך מציג", "הבנת רווחי סמך"]]],
  ["methods-meta-analysis", [["מטא־אנליזה משלבת", "Cochrane"]]],
]);

export function citedIn(slug: string, text: string, sources: ReadingSource[]) {
  const rules = passages.get(slug);
  if (!rules) return [];
  return sources.flatMap((source, index) =>
    rules.some(([phrase, label]) => text.includes(phrase) && source.title.includes(label))
      ? [{ source, number: index + 1 }] : []);
}
