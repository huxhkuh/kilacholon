import { lazy, useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft, ArrowUpLeft, Bookmark, BookmarkCheck, ChevronDown, ChevronLeft,
  Ellipsis, History, Pencil, Printer, Share2, ZoomIn, ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { entries as seeds, getCategory, getEntry, type Entry } from "@/data/content";
import { useAuth } from "@/hooks/useAuth";
import { useSavedEntries } from "@/hooks/useSavedEntries";
import { appUrl, isSafeExternalUrl } from "@/lib/urls";
import { readingTimeLabel, isTopicRequest } from "@/lib/entry-search";
import { explanationParts, isStubEntry } from "@/lib/entry-search";
import { subjectArt } from "@/lib/subject-art";
import { illustrations } from "@/data/illustrations";
import ArticleExample from "./ArticleExample";
import CompoundArticle from "./CompoundArticle";
import HistorySection from "@/components/wiki/HistorySection";
import TalkSection from "@/components/wiki/TalkSection";
import WikiText from "@/components/wiki/WikiText";
import "@/article.css";
import coins from "@/assets/compound-coins.webp";
import "@/compound-article.css";

const CompoundCalculator = lazy(() => import("./CompoundCalculator"));

const nextQuestions: Record<string, string> = {
  "ribit-deribit": "איך הריבית שצברנו מתחילה לצבור ריבית בעצמה?",
  "fin-credit-rating": "איך בודקים אם המנפיק יוכל להחזיר את הכסף?",
  "fin-covenant": "אילו מגבלות אפשר לקבוע למנפיק?",
  tashua: "מה ההבדל בין ריבית לתשואה?",
  "kupat-gemel": "איך הכסף מצטבר בקופת גמל?",
  pension: "איך החיסכון הופך לקצבה חודשית?",
};
const seed = getEntry("ribit-deribit", seeds);
type Props = { entry: Entry; entries: Entry[] };

function Explanation({entry, entries}: Props) {
  const {explanation} = explanationParts(entry);
  const titled = /^(?:#{2,6}\s|={2,6}[^=])/.test(explanation.trimStart());
  return <>
    {entry.whyImportant && <section id="why" className="ci-chapter">
      <h2>{entry.category === "people" ? "מה הרעיון המרכזי?" : "למה זה חשוב?"}</h2>
      <p>{entry.whyImportant}</p>
    </section>}
    <section id="full" className="ci-chapter" aria-label="הסבר">
      {!titled && <h2>{entry.category === "people" ? "הרקע והרעיונות" : "איך זה עובד?"}</h2>}
      <WikiText knownEntries={entries} text={explanation} className="article-content" />
    </section>
    {(entry.pros.length > 0 || entry.cons.length > 0) && <section className="ci-chapter ci-uses" id="pros-cons" aria-label="שימושים ומגבלות">
      {[["מה אפשר ללמוד מזה?", entry.pros], ["מה חשוב להביא בחשבון?", entry.cons]].map(([title, items]: [string,string[]]) =>
        items.length > 0 && <div key={title}><h2>{title}</h2>
        <ul>{items.map((text, i) => <li key={i}>{text}</li>)}</ul></div>)}
    </section>}
  </>;
}

export default function ReadingArticle({entry, entries}: Props) {
  const {user} = useAuth();
  const {hash, search} = useLocation();
  const {isSaved, toggleSaved} = useSavedEntries();
  const [font, setFont] = useState(19);
  const [history, setHistory] = useState(false);
  const [talk, setTalk] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const {slug} = entry;
  const canonical = appUrl("/entry/" + slug);
  const compound = slug === seed?.slug;
  const waiting = isTopicRequest(entry);
  const {questions} = explanationParts(entry);
  const short = isStubEntry(entry);
  const titleStyle = entry.title.length > 23 ? "ci-title-long" : entry.title.length > 15 ? "ci-title-medium" : "";
  const saved = isSaved(slug);
  const category = getCategory(entry.category);
  const edit = "/edit/" + slug;
  const links = entry.related.map(s => getEntry(s, entries)).filter((e): e is Entry => !!e && !isTopicRequest(e));
  const sources = entry.sources?.filter(s => isSafeExternalUrl(s.url)) ?? [];
  const date = new Date(entry.updatedAt).toLocaleDateString("he-IL");
  const authored = entry.fullDescription !== seed?.fullDescription;

  useEffect(() => {
    const tab = new URLSearchParams(search).get("tab");
    let destination = tab === "history" || tab === "talk" ? tab : "";
    if (hash) {
      try { destination = decodeURIComponent(hash.slice(1)); } catch { return; }
    }
    const target = destination && document.getElementById(destination);
    if (!target) return;
    const panel = target.closest("details");
    if (panel) panel.open = true;
    const frame = requestAnimationFrame(() => {
      (target.querySelector("summary") ?? target).focus({preventScroll: true});
      target.scrollIntoView?.({block:"start"});
    });
    return () => cancelAnimationFrame(frame);
  },[hash,search,slug]);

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
          {!waiting && <span>{short ? "הערך בקצרה" : readingTimeLabel(entry)}</span>}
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
        <h1 className={titleStyle}><bdi dir="rtl">{entry.title}</bdi>{!/[?!.]$/.test(entry.title) && <span aria-hidden="true">.</span>}</h1>
        <p>{!compound || entry.shortDescription !== seed?.shortDescription ? entry.shortDescription :
          <>הריבית שקיבלתם מצטרפת לחיסכון. בפעם הבאה תקבלו ריבית גם על הכסף שהפקדתם וגם על <strong>הריבית שכבר צברתם.</strong></>}</p>
        {compound ? <img src={coins} width="720" height="369" alt="" />
          : <img className="ci-subject" src={import.meta.env.BASE_URL + "subjects/" + subjectArt(entry) + ".webp"} width="512" height="341" alt="" />}
      </div>
    </header>

    {!waiting && (compound ? <CompoundCalculator/> : <ArticleExample entry={entry} data={Object.prototype.hasOwnProperty.call(illustrations, slug) ? illustrations[slug] : undefined} />)}
    <div className="ci-read">
      {waiting ? <section id="full"><h2>נושא שממתין לכתיבה</h2><p>אפשר להתחיל בהסבר קצר, להוסיף דוגמה ומקור ולשלוח לבדיקה.</p></section>
        : compound && !authored ? <div id="full"><CompoundArticle/></div>
        : <Explanation entry={entry} entries={entries}/>}
      {entry.faq.length>0 && <section id="faq" className="ci-chapter">
        <h2>שאלות שעולות בדרך</h2>
        {entry.faq.map(item=><details key={item.q} className="ci-answer">
          <summary>{item.q}<ChevronDown aria-hidden="true" /></summary><p>{item.a}</p>
        </details>)}
      </section>}
      {links.length > 0 && <section id="related" className="ci-chapter ci-next">
        <h2>מה עוד תרצו להבין?</h2>
        {links.map(e=><Link to={"/entry/"+e.slug} key={e.slug}>
          <span>{!compound && <small>{e.title}</small>}{nextQuestions[e.slug] ?? illustrations[e.slug]?.[0] ?? e.title}</span><ArrowLeft aria-hidden="true"/>
        </Link>)}
      </section>}
      <section className="ci-sources" id="sources">
        <h2>{sources.length ? "מקורות ועדכונים" : "עדכונים"}</h2>
        {sources.map((s,i)=><a href={s.url} key={i} rel="noopener noreferrer" target="_blank"><bdi>{s.title}</bdi><ArrowUpLeft/></a>)}
        {!compound && !waiting && <p className="ci-disclaimer">הדוגמאות להמחשה בלבד. התנאים בפועל תלויים במוצר, במדינה ובמועד הבדיקה.</p>}
        <div className="ci-review">
          <details id="history" onToggle={e=>setHistory(e.currentTarget.open)}>
            <summary aria-label={"מה השתנה? עודכן ב־"+date}><History/>עודכן ב־<time dateTime={entry.updatedAt}>{date}</time><ChevronDown/></summary>
            {history && <HistorySection slug={slug}/>}
          </details>
          <details className="ci-improve" id="improve">
            <summary><Pencil/>{waiting ? "כתיבת הערך" : "הצעת שיפור"}<ChevronDown/></summary>
            {questions && <WikiText text={questions} knownEntries={entries} className="ci-prompts"/>}
            <Link to={user ? edit : "/auth?returnTo="+encodeURIComponent(edit)}>{user ? "פתיחת עורך התוכן" : "כניסה לחשבון והמשך לכתיבה"}<ArrowLeft/></Link>
          </details>
        </div>
        <details id="talk" className="ci-answer" onToggle={e=>{if(e.currentTarget.open) setTalk(true)}}>
          <summary>שאלות והצעות מהקוראים<ChevronDown/></summary>
          {talk && <TalkSection slug={slug}/>}
        </details>
      </section>
    </div>
  </article>;
}
