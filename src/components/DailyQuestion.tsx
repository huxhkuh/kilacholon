import { useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, X } from "lucide-react";
import { referenceBySlug } from "@/data/reference";
import TopicArt from "./TopicArt";
import "./daily-question.css";

type Question = {
  slug: string;
  context: string;
  prompt: string;
  answers: [string, string, string];
  correct: 0 | 1 | 2;
  explanation: string;
};

const questions: Question[] = [
  {
    slug: "keren-hishtalmut",
    context: "העובד מפקיד 300 ₪ בחודש לקרן השתלמות והמעסיק מוסיף 900 ₪.",
    prompt: "כמה יופקד בקרן בשנה שלמה?",
    answers: ["1,200 ₪", "14,400 ₪", "10,800 ₪"], correct: 1,
    explanation: "בכל חודש נכנסים לקרן 1,200 ₪ משני המקורות יחד. ב־12 חודשים מצטברים 14,400 ₪ בהפקדות.",
  },
  {
    slug: "pizur-sikunim",
    context: "מניה שהייתה 2% מתיק ההשקעות איבדה את כל ערכה. שאר הנכסים נשארו באותו שווי.",
    prompt: "בכמה ירד שווי התיק?",
    answers: ["2%", "50%", "100%"], correct: 0,
    explanation: "ההפסד במניה היה מלא, אבל חלקה בתיק היה רק שני שקלים מכל מאה.",
  },
  {
    slug: "methods-mean-median",
    context: "חמישה עובדים מרוויחים 5,000, 6,000, 7,000, 8,000 ו־24,000 ₪ בחודש.",
    prompt: "מה השכר החציוני בקבוצה?",
    answers: ["8,000 ₪", "10,000 ₪", "7,000 ₪"], correct: 2,
    explanation: "באמצע הרשימה המסודרת נמצא השכר השלישי, 7,000 ₪. שני עובדים מרוויחים פחות ושניים יותר.",
  },
  {
    slug: "inflatzia",
    context: "בחשבון נשארו 100,000 ₪ ללא ריבית, ובאותו זמן המחירים עלו.",
    prompt: "מה קרה לכוח הקנייה של הכסף?",
    answers: ["גדל", "נשאר קבוע", "קטן"], correct: 2,
    explanation: "כשהמחירים עולים, אותו סכום כסף מספיק לקנייה של פחות מוצרים ושירותים.",
  },
  {
    slug: "agach",
    context: "איגרת חוב בערך נקוב של 10,000 ₪ משלמת ריבית קבועה של 4% פעם בשנה.",
    prompt: "כמה ריבית משולמת בכל שנה לפני מס?",
    answers: ["400 ₪", "40 ₪", "4,000 ₪"], correct: 0,
    explanation: "אחוז אחד מהערך הנקוב הוא 100 ₪. ארבעה אחוזים הם 400 ₪.",
  },
  {
    slug: "micro-opportunity-cost",
    context: "סדנה באולם מכניסה 8,000 ₪ ועולה 4,000 ₪. באותו זמן אפשר להשכיר את האולם ולקבל 3,000 ₪ נטו.",
    prompt: "כמה מרוויחים מהסדנה מעבר להשכרה?",
    answers: ["4,000 ₪", "1,000 ₪", "3,000 ₪"], correct: 1,
    explanation: "אחרי ההוצאות נשארים 4,000 ₪ מהסדנה. מפחיתים את דמי השכירות שעליהם מוותרים ומקבלים פער של 1,000 ₪.",
  },
  {
    slug: "mehu-madad",
    context: "במדד יש שתי מניות. מניה במשקל 80% עולה ב־10% והמניה השנייה יורדת ב־10%.",
    prompt: "איך השתנה המדד לפי משקלי הפתיחה?",
    answers: ["עלה ב־6%", "לא השתנה", "ירד ב־6%"], correct: 0,
    explanation: "על כל 100 ₪ במדד, המניה הגדולה הוסיפה 8 ₪ והשנייה גרעה 2 ₪. יחד נותרה עלייה של 6 ₪.",
  },
  {
    slug: "ribit-deribit",
    context: "במשך 20 שנה הפקדתם 500 ₪ בכל חודש, בלי סכום התחלתי.",
    prompt: "כמה כסף הפקדתם בסך הכול, בלי הריבית?",
    answers: ["10,000 ₪", "120,000 ₪", "231,000 ₪"], correct: 1,
    explanation: "ב־20 שנה יש 240 הפקדות של 500 ₪. כל ריבית שהצטברה בחיסכון מתווספת לסכום ההפקדות.",
  },
  {
    slug: "fin-balance-sheet",
    context: "במאזן של חברה רשומים נכסים של 150 מיליון ₪ והתחייבויות של 90 מיליון ₪.",
    prompt: "כמה הון עצמי יש לחברה?",
    answers: ["240 מיליון", "90 מיליון", "60 מיליון"], correct: 2,
    explanation: "ההון העצמי הוא ההפרש בין הנכסים להתחייבויות. כשמפחיתים 90 מיליון מ־150 מיליון נשארים 60 מיליון ₪.",
  },
  {
    slug: "dmei-nihul",
    context: "היתרה לחישוב דמי הניהול קבועה ועומדת על 100,000 ₪. דמי הניהול השנתיים הם 0.5%.",
    prompt: "כמה יעלו דמי הניהול לשנה?",
    answers: ["500 ₪", "50 ₪", "5,000 ₪"], correct: 0,
    explanation: "אחוז אחד מהיתרה הוא 1,000 ₪. חצי אחוז הוא מחצית מהסכום הזה, כלומר 500 ₪.",
  },
  {
    slug: "tashua",
    context: "שווי השקעה עלה מ־20,000 ₪ ל־30,000 ₪ בחמש שנים, בלי הפקדות או משיכות נוספות.",
    prompt: "מה הייתה התשואה הכוללת בתקופה?",
    answers: ["10%", "33.3%", "50%"], correct: 2,
    explanation: "הרווח הוא 10,000 ₪. מחלקים אותו בסכום ההתחלתי של 20,000 ₪ ומקבלים חצי, כלומר 50%.",
  },
  {
    slug: "micro-marginal-cost",
    context: "ייצור 50 יחידות עולה 900 ₪. ייצור 55 יחידות עולה 980 ₪.",
    prompt: "כמה עולה בממוצע כל יחידה נוספת?",
    answers: ["80 ₪", "16 ₪", "18 ₪"], correct: 1,
    explanation: "חמש היחידות הנוספות עולות יחד 80 ₪. מחלקים בחמש ומקבלים 16 ₪ לכל יחידה שנוספה.",
  },
];

// Use the calendar date in Israel, so the rotation also works on 23- and 25-hour days.
function todaysQuestion() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem" }).formatToParts(new Date());
  const field = (name: string) => Number(parts.find(part => part.type === name)?.value);
  return (Date.UTC(field("year"), field("month") - 1, field("day")) / 86_400_000) % questions.length;
}

export default function DailyQuestion() {
  const navigate = useNavigate();
  const [start] = useState(todaysQuestion);
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useLayoutEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    title.current?.focus();
  }, [step]);
  const question = questions[(start + step) % questions.length];
  const entry = referenceBySlug.get(question.slug);
  if (!entry) return null;
  const answered = choice !== null;
  const correct = choice === question.correct;

  function next() {
    setChoice(null);
    setStep(previous => (previous + 1) % questions.length);
  }

  return <section className="daily-question" id="daily-question" aria-labelledby="daily-title" dir="rtl">
    <div className="container daily-inner">
      <div className="daily-copy">
        <p className="daily-label">{step === 0 ? "שאלת היום" : "עוד שאלה"}</p>
        <p className="daily-context" id="daily-context">{question.context}</p>
        <h2 id="daily-title" ref={title} tabIndex={-1} aria-describedby="daily-context">{question.prompt}</h2>
      </div>
      <TopicArt entry={entry} />
      <div className="daily-options" role="group" aria-labelledby="daily-title" aria-describedby="daily-context">
        {question.answers.map((answer, i) => {
          const right = answered && i === question.correct;
          const wrong = choice === i && !right;
          return <button type="button" key={i} aria-pressed={choice === i}
            aria-disabled={answered} tabIndex={answered ? -1 : 0}
            className={right ? "daily-right" : wrong ? "daily-wrong" : undefined}
            onClick={() => { if (!answered) setChoice(i); }}>
            <span aria-hidden="true">{right ? <Check /> : wrong ? <X /> : "אבג"[i]}</span>
            <bdi dir="rtl">{answer}</bdi>
          </button>;
        })}
      </div>
      <div role="status" aria-atomic="true" className="daily-feedback">
        {answered && <p><strong>{correct ? "נכון!" : "התשובה הנכונה היא"} <bdi dir="rtl">{question.answers[question.correct]}</bdi>. </strong>{question.explanation}</p>}
      </div>
      {answered && <div className="daily-actions">
        <Link to={`/entry/${entry.slug}`}>לקריאה על {entry.title}</Link>
        <button type="button" onClick={() => navigate(`/entry/${entry.slug}#sources`)}>למקורות הערך</button>
        <button type="button" onClick={next}>לשאלה הבאה <ArrowLeft aria-hidden="true" /></button>
      </div>}
    </div>
  </section>;
}
