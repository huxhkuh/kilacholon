import { ArrowLeft, ChevronDown } from "lucide-react";
import { annualCompoundAmount } from "@/lib/compound-interest";

const originalNumber = new Intl.NumberFormat("en-US", {maximumFractionDigits:2, minimumFractionDigits:2});

export default function CompoundArticle() {
  const first = annualCompoundAmount(1000, 5, 1);
  const second = annualCompoundAmount(1000, 5, 2);
  return <>
    <section id="why" className="ci-chapter">
      <h2 id="איך_הסכום_גדל">מאיפה הגיעו עוד שני שקלים וחצי?</h2>
      <p>נניח שהפקדתם 1,000 ₪ בריבית קבועה של 5% לשנה. בסוף השנה הראשונה נוספו לחיסכון 50 ₪. מה יקרה בשנה השנייה אם לא תפקידו עוד כסף?</p>
      <ol className="ci-steps" aria-label="דוגמה להפקדה חד־פעמית בריבית שנתית">
        <li><span>ביום ההפקדה</span><strong><bdi>1,000 ₪</bdi></strong></li>
        <li><ArrowLeft aria-hidden="true"/><span>אחרי שנה</span><strong><bdi>{first.toLocaleString("en-US")} ₪</bdi></strong></li>
        <li><ArrowLeft aria-hidden="true"/><span>אחרי שנתיים</span><strong><bdi>{originalNumber.format(second)} ₪</bdi></strong></li>
      </ol>
      <p>בשנה השנייה קיבלתם שוב 50 ₪ על הסכום המקורי, ועוד <strong>2.50 ₪ על הריבית של השנה הראשונה</strong>. עכשיו גם התוספת הזו יכולה לצבור ריבית.</p>
    </section>
    <section className="ci-chapter" id="הנוסחה_וההנחות">
      <h2>איך מחשבים ריבית דריבית?</h2>
      <p>אם מפקידים סכום פעם אחת ומשאירים את הכסף בחיסכון, בכל תקופה מכפילים את היתרה באותו גורם.</p>
      <div className="ci-equation">
        <bdi dir="ltr" aria-label="הסכום הסופי שווה לסכום ההתחלתי כפול אחת ועוד שיעור הריבית, בחזקת מספר התקופות">A = P × (1 + r)<sup>n</sup></bdi>
        <dl>{[["A","סכום סופי"],["P","סכום התחלתי"],["r","ריבית לתקופה"],["n","מספר התקופות"]].map(([symbol,text])=>
          <div key={symbol}><dt>{symbol}</dt><dd>{text}</dd></div>)}</dl>
      </div>
      <p>בדוגמה שלנו, 5% נכתבים כ־0.05. מציבים בנוסחה משמאל לימין ומקבלים</p>
      <p dir="ltr" className="ci-math">1,000 × 1.05<sup>2</sup> = 1,102.50 ₪</p>
      <details className="ci-answer">
        <summary>ומה משתנה כשמפקידים בכל חודש?<ChevronDown aria-hidden="true" /></summary>
        <p>כל הפקדה צוברת ריבית רק מהיום שבו נכנסה לחיסכון. במחשבון למעלה מחלקים את הריבית השנתית הנומינלית ב־12. בכל חודש מוסיפים ליתרה הקודמת את הריבית החודשית ורק אז את ההפקדה החדשה. למשל, 6% נומינליים לשנה הם 0.5% לחודש. המרה מריבית שנתית אפקטיבית מחייבת חישוב אחר.</p>
      </details>
    </section>
    <section className="ci-chapter" id="pros-cons">
      <h2 id="תשואות_משתנות_וחובות">האם הזמן תמיד עובד לטובתנו?</h2>
      <p>בריבית חיובית קבועה, כל שנה מוסיפה ריבית על בסיס גדול יותר. גם בחוב הריבית יכולה להצטרף לקרן, לפי תנאי ההסכם, ואז הסכום שצריך להחזיר גדל.</p>
      <p id="זמן_אינו_הבטחת_רווח">בהשקעה שהתשואה שלה משתנה, גם הפסדים מצטברים. עלייה של 20% ואחריה ירידה של 20% הופכות 100 ₪ ל־120 ₪ ואז ל־96 ₪. משך ההשקעה אינו מבטיח רווח, וגם דמי ניהול ומסים משפיעים על התוצאה.</p>
    </section>
  </>;
}
