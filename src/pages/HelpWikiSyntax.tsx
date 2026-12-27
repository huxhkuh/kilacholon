import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { guideTitle } from "@/lib/brand";
import WikiText from "@/components/wiki/WikiText";

const examples = [
  ["כותרת פרק", "## איך מחשבים את ההפקדה?"],
  ["הדגשה", "סכום ההפקדה הוא **1,200 ש״ח**."],
  ["רשימה", "* הפקדת העובד\n* הפקדת המעסיק"],
  ["קישור למושג", "[[keren-hishtalmut|קרן השתלמות]]"],
  ["קישור למקור", "[https://gemelnet.cma.gov.il/ גמל נט]"],
  ["סימון הסבר קצר", "{{בקצרה}}"],
  ["לקריאה נוספת", "{{להעמקה|keren-hishtalmut}}"],
  ["סימון מידע שדורש אימות", "הנתון הזה דורש אימות. {{חסר מקור}}"],
  ["ציטוט", "{{ציטוט|ציטוט לדוגמה}}"],
];

export default function WritingGuide() {
  return (
    <Layout>
      <article className="container max-w-3xl py-10 md:py-16 text-lg leading-relaxed">
        <h1 className="heading-display text-4xl md:text-5xl text-primary">{guideTitle}</h1>
        <p className="mt-5">חשבו על שאלה שמישהו שאל אתכם. פתחו בתשובה קצרה, המחישו אותה בדוגמה והוסיפו מקור שאפשר לבדוק.</p>

        <section className="my-8 bg-secondary/50 rounded-lg p-5 md:p-7 border-r-4 border-gold">
          <h2 className="heading-display text-2xl text-primary">כמה כסף נכנס לקרן בכל חודש?</h2>
          <p className="mt-4">כשעובד ומעסיק מפקידים יחד ל<Link to="/entry/keren-hishtalmut" className="underline underline-offset-4 text-primary">קרן השתלמות</Link>, ההפקדה החודשית היא הסכום של שתי ההפקדות.</p>
          <p className="mt-3"><strong>דוגמה.</strong> העובד הפקיד 300 ש״ח והמעסיק הוסיף 900 ש״ח. באותו חודש נכנסו לקרן 1,200 ש״ח. אלה סכומים להמחשה בלבד.</p>
          <p className="border-t border-border mt-5 pt-4 text-base">את סכומי ההפקדה בפועל בודקים בדוח האישי. להשוואת נתוני הקרנות אפשר להיעזר ב<a href="https://gemelnet.cma.gov.il/" className="underline underline-offset-4 text-primary" target="_blank" rel="noopener noreferrer">גמל נט של רשות שוק ההון</a>.</p>
        </section>

        <h2 className="heading-display text-2xl text-primary">מהרעיון לטיוטה</h2>
        <ol className="list-decimal pr-6 mt-4 space-y-4 marker:text-gold-deep marker:font-bold">
          <li>חפשו את הנושא ב<Link to="/dictionary" className="underline underline-offset-4">מילון המושגים</Link>. מצאתם הסבר קיים? בחרו ב״הצעת שיפור״ בסוף העמוד.</li>
          <li>בכתיבת ערך חדש בחרו שם ותחום, כתבו תקציר קצר והסבירו רעיון אחד בכל פסקה. השתמשו ב״קישור למושג״ כדי להפנות להסבר קיים.</li>
          <li>בחרו ב״הוספת דוגמה״ והראו את דרך החישוב. ציינו את התקופה, את יחידת המידה ואת ההנחות שלכם.</li>
          <li>בחרו ב״הוספת מקור״ וציינו מי פרסם את המידע. כשנתון תלוי בתאריך, כתבו מתי הוא נבדק. הימנעו מפרטים אישיים ומהמלצות השקעה אישיות.</li>
          <li>בדקו את התוצאה ב״תצוגה מקדימה״. אפשר להכין טיוטה במכשיר גם כאורחים. כדי לשלוח אותה לבדיקת עורך צריך להיכנס לחשבון.</li>
        </ol>
        <div className="my-8 flex flex-wrap gap-4 items-center">
          <Button asChild><Link to="/edit?draft=1">כתיבת ערך חדש</Link></Button>
          <Link className="text-link" to="/edit?draft=1&topic=1">הצעת נושא לכתיבה</Link>
        </div>
        <details className="border-t border-border py-5">
          <summary className="cursor-pointer font-semibold text-primary">עריכה מתקדמת וסימני עיצוב</summary>
          <p className="my-3">אפשר להפעיל ״עריכה מתקדמת״ כדי לערוך ישירות את סימני העיצוב. כך הם ייראו לאחר הפרסום.</p>
          {examples.map(([label, text]) => (
            <div key={label} className="py-4 border-b border-border text-base">
              <strong>{label}</strong>
              <pre className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm bg-secondary p-3 rounded mt-2">{text}</pre>
              <WikiText text={text} />
            </div>
          ))}
        </details>
      </article>
    </Layout>
  );
}
