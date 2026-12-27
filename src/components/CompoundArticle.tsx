import { useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft, ArrowUpLeft, Bookmark, BookmarkCheck, ChevronDown, ChevronLeft,
  Ellipsis, History, MessageCircle, Pencil, Printer, Share2, ZoomIn, ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { entries as seeds, getCategory, getEntry, type Entry } from "@/data/content";
import { useAuth } from "@/hooks/useAuth";
import { useSavedEntries } from "@/hooks/useSavedEntries";
import { appUrl, isSafeExternalUrl } from "@/lib/urls";
import { readingTimeLabel, isTopicRequest } from "@/lib/entry-search";
import { annualCompoundAmount } from "@/lib/compound-interest";
import HistorySection from "@/components/wiki/HistorySection";
import TalkSection from "@/components/wiki/TalkSection";
import WikiText from "@/components/wiki/WikiText";
import CompoundCalculator from "./CompoundCalculator";
import coins from "@/assets/compound-coins.webp";
import "@/compound-article.css";

const nextQuestions: Record<string, string> = {
  tashua: "מה ההבדל בין ריבית לתשואה?",
  "kupat-gemel": "איך הכסף מצטבר בקופת גמל?",
  pension: "איך החיסכון הופך לקצבה חודשית?",
};
const seed = getEntry("ribit-deribit", seeds);
const originalNumber = new Intl.NumberFormat("en-US", {maximumFractionDigits:2, minimumFractionDigits:2});

function WorkedExample() {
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

type Props = { entry: Entry; entries: Entry[]; preview?: boolean };

export default function CompoundArticle({entry, entries, preview = false}: Props) {
  const {user} = useAuth();
  const {hash, search} = useLocation();
  const {isSaved, toggleSaved} = useSavedEntries();
  const [font, setFont] = useState(19);
  const [history, setHistory] = useState(false);
  const [talk, setTalk] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const {slug} = entry;
  const canonical = preview ? "https://huxhkuh.github.io/kilacholon/entry/ribit-deribit/" : appUrl("/entry/" + slug);
  const saved = isSaved(slug);
  const category = getCategory(entry.category);
  const edit = "/edit/" + slug;
  const links = entry.related.map(s => getEntry(s, entries)).filter((e): e is Entry => !!e && !isTopicRequest(e));
  const sources = entry.sources?.filter(s => isSafeExternalUrl(s.url)) ?? [];
  const date = new Date(entry.updatedAt).toLocaleDateString("he-IL");
  const authored = entry.fullDescription !== seed?.fullDescription;

  useEffect(() => {
    if (preview) return;
    const tab = new URLSearchParams(search).get("tab");
    let destination = tab === "history" || tab === "talk" ? tab : "";
    if (hash) {
      try { destination = decodeURIComponent(hash.slice(1)); } catch { return; }
    }
    const target = destination && document.getElementById(destination);
    if (!target) return;
    if (target instanceof HTMLDetailsElement) target.open = true;
    const frame = requestAnimationFrame(() => {
      (target.querySelector("summary") ?? target).focus({preventScroll: true});
      target.scrollIntoView?.({block:"start"});
    });
    return () => cancelAnimationFrame(frame);
  },[hash,search,preview]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(canonical);
      toast.success("הקישור לערך הועתק");
      setManualCopy(false);
    } catch { setManualCopy(true); }
  }

  return <article className="ci" style={{"--ci-text": font + "px"} as CSSProperties}>
    <header className="ci-hero">
      <div className="ci-top">
        <nav aria-label="מיקום באתר">
          <Link to="/">ראשי</Link><ChevronLeft aria-hidden="true" />
          {category && <Link to={"/category/" + category.slug}>{category.name}</Link>}
          <span>{readingTimeLabel(entry)}</span>
        </nav>
        <div role="group" aria-label="פעולות קריאה" className="ci-tools">
          <button type="button" title={saved ? "הסרה מהשמורים" : "שמירה לקריאה"} aria-pressed={saved}
            aria-label={saved ? "הסרה מהשמורים" : "שמירה לקריאה"} onClick={()=>toggleSaved(slug)}>
            {saved ? <BookmarkCheck/> : <Bookmark/>}<span>{saved?"נשמר":"שמירה"}</span>
          </button>
          <button type="button" title="העתקת קישור לערך" aria-label="העתקת קישור לערך" onClick={copyLink}><Share2/></button>
          <DropdownMenu dir="rtl">
            <DropdownMenuTrigger asChild><button type="button" title="כלי קריאה" aria-label="כלי קריאה"><Ellipsis/></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={()=>setFont(x=>x+2)} disabled={font>=25}><ZoomIn/>הגדלת טקסט</DropdownMenuItem>
              <DropdownMenuItem onSelect={()=>setFont(x=>x-2)} disabled={font<=17}><ZoomOut/>הקטנת טקסט</DropdownMenuItem>
              <DropdownMenuItem onSelect={()=>window.print()}><Printer/>הדפסה</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {manualCopy && <div className="ci-copy"><label>קישור להעתקה <input dir="ltr" readOnly onFocus={e=>e.currentTarget.select()} value={canonical}/></label>
        <button onClick={()=>setManualCopy(false)}>סגירה</button></div>}
      <div className="ci-intro" id="summary">
        <h1>{entry.title}<span aria-hidden="true">.</span></h1>
        <p>{entry.shortDescription !== seed?.shortDescription ? entry.shortDescription :
          <>הריבית שקיבלתם מצטרפת לחיסכון. בפעם הבאה תקבלו ריבית גם על הכסף שהפקדתם וגם על <strong>הריבית שכבר צברתם.</strong></>}</p>
        <img src={coins} width="720" height="369" alt="" />
      </div>
    </header>

    <CompoundCalculator/>

    <div className="ci-read">
      <div id="full">
        {authored ? <div className="ci-authored">
          <WikiText knownEntries={entries} text={entry.fullDescription} className="article-content" />
        </div> : <WorkedExample/>}
      </div>
      {entry.faq.length>0 && <section id="faq" className="ci-chapter">
        <h2>שאלות שעולות בדרך</h2>
        {entry.faq.map(item=><details key={item.q} className="ci-answer">
          <summary>{item.q}<ChevronDown aria-hidden="true" /></summary><p>{item.a}</p>
        </details>)}
      </section>}
      {links.length > 0 && <section id="related" className="ci-chapter ci-next">
        <h2>מה עוד תרצו להבין?</h2>
        {links.map(e=><Link to={"/entry/"+e.slug} key={e.slug}>
          <span>{nextQuestions[e.slug] ?? e.title}</span><ArrowLeft aria-hidden="true"/>
        </Link>)}
      </section>}
      <section className="ci-sources" id="sources">
        <h2>מקורות ועדכונים</h2>
        {sources.map(s=><a href={s.url} key={s.url} rel="noopener noreferrer" target="_blank"><bdi>{s.title}</bdi><ArrowUpLeft/></a>)}
        <div className="ci-review">
          {preview ? <Link to={"/entry/"+slug+"/?tab=history"}><History/>עודכן ב־{date}</Link>
            : <details id="history" onToggle={e=>setHistory(e.currentTarget.open)}>
              <summary aria-label={"מה השתנה? עודכן ב־"+date}><History/>עודכן ב־{date}<ChevronDown/></summary>
              {history && <HistorySection slug={slug}/>}
            </details>}
          <Link to={user ? edit : "/auth?returnTo="+encodeURIComponent(edit)}><Pencil/>הצעת שיפור{!user && " (בכניסה לחשבון)"}</Link>
          {preview && <Link to={"/entry/"+slug+"/?tab=talk"}><MessageCircle/>שאלות והצעות מהקוראים</Link>}
        </div>
        {!preview && <details id="talk" className="ci-answer" onToggle={e=>setTalk(e.currentTarget.open)}>
          <summary>שאלות והצעות מהקוראים<ChevronDown/></summary>
          {talk && <TalkSection slug={slug}/>}
        </details>}
      </section>
    </div>
  </article>;
}
