import { citedIn, type ReadingSource } from "@/lib/article-citations";
import ReadingQuiz from "./ReadingQuiz";
import { contactLink } from "@/lib/site-info";
import ReadingLevel from "@/components/ReadingLevel";
import { lazy, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft, ArrowUp, ArrowUpLeft, Bookmark, BookmarkCheck, BookOpen, ChevronDown, ChevronLeft, Clock3,
  Ellipsis, Flag, History, Lightbulb, Link2, Pencil, Printer, RotateCcw, Share2, ZoomIn, ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { entries as seeds, getCategory, getEntry, type Entry } from "@/data/content";
import { useAuth } from "@/hooks/useAuth";
import { useSavedEntries } from "@/hooks/useSavedEntries";
import { appUrl, isSafeExternalUrl } from "@/lib/urls";
import { explanationParts, readerFaq, isStubEntry, readingTimeLabel, isTopicRequest } from "@/lib/entry-search";
import { subjectArt } from "@/lib/subject-art";
import { illustrations } from "@/data/illustrations";
import ArticleExample from "./ArticleExample";
import ArticleContributors from "./ArticleContributors";
import { activeStep } from "@/data/paths";
import PathContinuation from "@/components/PathContinuation";
import CompoundArticle from "./CompoundArticle";
import HistorySection from "@/components/wiki/HistorySection";
import TalkSection from "@/components/wiki/TalkSection";
import WikiText from "@/components/wiki/WikiText";
import "@/article.css";
import TopicArt from "./TopicArt";
import "@/compound-article.css";
import "./quick-contribution.css";

const CompoundCalculator = lazy(() => import("./CompoundCalculator"));

const fontKey = "michlchala:reading-font:v1";
const defaultFont = 19;

function preferredFont() {
  try {
    const size = Number(localStorage.getItem(fontKey));
    return [17, 19, 21, 23, 25].includes(size) ? size : defaultFont;
  } catch { return defaultFont; }
}

// Keep scrolling independent of React renders, notably the interactive charts.
function ReadingProgress() {
  const progress = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = progress.current;
    const article = bar?.closest("article");
    if (!bar || !article) return;
    const header = document.querySelector(".site-header");
    let frame = 0;
    function update() {
      frame = 0;
      const top = header?.getBoundingClientRect().bottom ?? 0;
      const start = article.getBoundingClientRect().top - top;
      // Finish when the last reading section is visible, before suggestions and comments.
      const end = article.querySelector("#faq") ?? article.querySelector("#pros-cons") ?? article.querySelector("#full");
      const distance = (end ?? article).getBoundingClientRect().bottom - window.innerHeight - start;
      const fraction = distance > 0 ? Math.min(1, Math.max(0, -start / distance)) : 0;
      bar.hidden = distance <= 0;
      bar.style.top = top + "px";
      bar.style.transform = "scaleX(" + fraction + ")";
      bar.setAttribute("aria-valuenow", String(Math.round(fraction * 100)));
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(article);
    if (header) observer?.observe(header);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, {passive: true});
    update();
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={progress} role="progressbar" className="ci-progress" aria-label="התקדמות בקריאת הערך" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} />;
}

// Use the rendered headings so custom articles and edited articles have the same navigation.
function readingSections(article: HTMLElement) {
  const sections = new Map<string, string>();
  if (article.querySelector("#example")) sections.set("example", "דוגמה");
  for (const heading of article.querySelectorAll<HTMLElement>("#why > h2, #full h2")) {
    const target = heading.closest<HTMLElement>("[id]");
    if (target?.id && heading.textContent && !sections.has(target.id)) sections.set(target.id, heading.textContent);
  }
  if (article.querySelector(":scope > .ci-read > #pros-cons")) sections.set("pros-cons", "שימושים ומגבלות");
  if (article.querySelector("#faq")) sections.set("faq", "שאלות ותשובות");
  if (article.querySelector("#quiz")) sections.set("quiz", "בדיקת הבנה");
  if (article.querySelector("#learning-path")) sections.set("learning-path", "המשך מסלול הקריאה");
  if (article.querySelector("#related")) sections.set("related", "להמשך הקריאה");
  return [...sections];
}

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

function SourceNumber({ source, number }: { source: ReadingSource; number: number }) {
  return <a className="ci-cite" href={source.url} rel="noopener noreferrer" target="_blank"
    title={source.title} aria-label={`מקור ${number} · ${source.title} (נפתח בלשונית חדשה)`}>
    <bdi dir="ltr">[{number}]</bdi>
  </a>;
}

function Explanation({entry, entries, sources}: Props & { sources: ReadingSource[] }) {
  const {explanation} = explanationParts(entry);
  const titled = /^(?:#{2,6}\s|={2,6}[^=])/.test(explanation.trimStart());
  return <>
    {entry.whyImportant && <section id="why" className="ci-chapter">
      <h2>{entry.category === "people" ? "מה הרעיון המרכזי?" : "למה זה חשוב?"}</h2>
      <p>{entry.whyImportant}</p>
    </section>}
    <section id="full" className="ci-chapter" aria-label="הסבר">
      {!titled && <h2>{entry.category === "people" ? "הרקע והרעיונות" : "איך זה עובד?"}</h2>}
      <WikiText previewLinks knownEntries={entries} text={explanation} className="article-content"
        afterParagraph={entry.communityRevision ? undefined : text => citedIn(entry.slug, text, sources).map(ref =>
          <sup key={ref.number}><SourceNumber {...ref}/></sup>)} />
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
  const {hash, search, key} = useLocation();
  const navigate = useNavigate();
  const article = useRef<HTMLElement>(null);
  const nextSection = useRef<string | null>(null);
  const [sections, setSections] = useState<[string,string][]>([]);
  const {isSaved, toggleSaved} = useSavedEntries();
  const [font, setFont] = useState(preferredFont);
  const [history, setHistory] = useState(false);
  const [talk, setTalk] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const {slug} = entry;
  const canonical = appUrl("/entry/" + slug);
  const compound = slug === seed?.slug;
  const waiting = isTopicRequest(entry);
  const {questions} = explanationParts(entry);
  const faq = readerFaq(entry);
  const report = contactLink("תיקון בערך " + entry.title, canonical);
  const short = isStubEntry(entry);
  const titleStyle = entry.title.length > 23 ? "ci-title-long" : entry.title.length > 15 ? "ci-title-medium" : "";
  const saved = isSaved(slug);
  const category = getCategory(entry.category);
  const edit = "/edit/" + encodeURIComponent(slug);
  const editLink = user ? edit : "/auth?returnTo=" + encodeURIComponent(edit);
  const path = activeStep(new URLSearchParams(search).get("path"), slug)?.path;
  const links = entry.related.filter(s => !path?.steps.includes(s)).map(s => getEntry(s, entries)).filter((e): e is Entry => !!e && !isTopicRequest(e));
  const sources = entry.sources?.filter(s => isSafeExternalUrl(s.url)) ?? [];
  const date = new Date(entry.updatedAt).toLocaleDateString("he-IL");
  // An appended example or source should leave the custom worked example intact.
  const workedExample = compound && (entry.fullDescription === seed.fullDescription ||
    entry.fullDescription.startsWith(seed.fullDescription + "\n\n"));

  useEffect(() => {
    const tab = new URLSearchParams(search).get("tab");
    let destination = tab === "history" || tab === "talk" ? tab : "";
    if (hash) {
      try { destination = decodeURIComponent(hash.slice(1)); } catch { return; }
    }
    const target = destination && document.getElementById(destination);
    if (!target || !article.current?.contains(target)) return;
    const panel = target.closest("details");
    if (panel) panel.open = true;
    const frame = requestAnimationFrame(() => {
      const focus = target.matches("details") ? target.querySelector("summary") ?? target
        : target.querySelector<HTMLElement>("h1,h2,h3") ?? target;
      if (focus.tabIndex < 0) focus.tabIndex = -1;
      focus.focus({preventScroll: true});
      target.scrollIntoView?.({block:"start"});
    });
    return () => cancelAnimationFrame(frame);
  },[hash,search,slug,key]);

  function changeFont(value: number) {
    setFont(value);
    try { localStorage.setItem(fontKey, String(value)); }
    catch { /* Keep reading controls available when browser storage is blocked. */ }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(canonical);
      toast.success("הקישור לערך הועתק");
      setManualCopy(false);
    } catch { setManualCopy(true); }
  }

  return <article ref={article} className="ci" style={{"--ci-text": font + "px"} as CSSProperties}>
    {!waiting && <ReadingProgress/>}
    <header className="ci-hero" id="article-start">
      <div className="ci-top">
        <nav aria-label="מיקום באתר">
          <Link to="/">ראשי</Link><ChevronLeft aria-hidden="true" />
          {category && <Link to={"/category/" + category.slug}>{category.name}</Link>}
        </nav>
        <div role="group" aria-label="פעולות קריאה" className="ci-tools">
          <button type="button" title={saved ? "הסרה מהשמורים" : "שמירה לקריאה"} aria-pressed={saved}
            aria-label={saved ? "הסרה מהשמורים" : "שמירה לקריאה"} onClick={()=>toggleSaved(slug)}>
            {saved ? <BookmarkCheck/> : <Bookmark/>}<span>{saved?"נשמר":"שמירה"}</span>
          </button>
          <button type="button" title="העתקת קישור לערך" aria-label="העתקת קישור לערך" onClick={copyLink}><Share2/></button>
          <DropdownMenu dir="rtl" onOpenChange={open => {
            if (open && !waiting && article.current) setSections(readingSections(article.current));
          }}>
            <DropdownMenuTrigger asChild><button type="button" title="כלי קריאה" aria-label="כלי קריאה"><Ellipsis/></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="ci-reading-menu" collisionPadding={12} onCloseAutoFocus={event => {
              const id = nextSection.current;
              if (!id) return;
              event.preventDefault();
              nextSection.current = null;
              navigate({search, hash: "#" + encodeURIComponent(id)});
            }}>
              <DropdownMenuItem onSelect={()=>changeFont(font+2)} disabled={font>=25}><ZoomIn/>הגדלת טקסט</DropdownMenuItem>
              <DropdownMenuItem onSelect={()=>changeFont(font-2)} disabled={font<=17}><ZoomOut/>הקטנת טקסט</DropdownMenuItem>
              {font !== defaultFont && <DropdownMenuItem onSelect={()=>changeFont(defaultFont)}><RotateCcw/>חזרה לגודל הרגיל</DropdownMenuItem>}
              <DropdownMenuItem onSelect={()=>window.print()}><Printer/>הדפסה</DropdownMenuItem>
              <DropdownMenuItem onSelect={()=>{nextSection.current = "sources";}}><BookOpen/>{sources.length ? "מקורות ועדכונים" : "עדכונים"}</DropdownMenuItem>
              {report ? <DropdownMenuItem asChild><a href={report}><Flag/>דיווח על טעות במייל</a></DropdownMenuItem>
                : <DropdownMenuItem onSelect={()=>{nextSection.current = "talk";}}><Flag/>דיווח על טעות</DropdownMenuItem>}
              {sections.length > 0 && <>
                <DropdownMenuSeparator/>
                <DropdownMenuLabel>דילוג בערך</DropdownMenuLabel>
                {sections.map(([id,label]) => <DropdownMenuItem key={id} onSelect={()=>{nextSection.current = id;}}>{label}</DropdownMenuItem>)}
              </>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {manualCopy && <div className="ci-copy"><label>קישור להעתקה <input dir="ltr" readOnly onFocus={e=>e.currentTarget.select()} value={canonical}/></label>
        <button onClick={()=>setManualCopy(false)}>סגירה</button></div>}
      <PathContinuation slug={slug} entries={entries} intro />
      <div className="ci-intro" id="summary">
        {!waiting && <div className="ci-meta">
          <ReadingLevel entry={entry} />
          <span>{!short && <Clock3 aria-hidden="true" />}{short ? "הערך בקצרה" : readingTimeLabel(entry)}</span>
        </div>}
        <h1 className={titleStyle}><bdi dir="rtl">{entry.title}</bdi>{!/[?!.]$/.test(entry.title) && <span aria-hidden="true">.</span>}</h1>
        <p>
          {entry.englishTitle && <bdi className="ci-english" lang="en" dir="ltr">{entry.englishTitle}</bdi>}
          {!compound || entry.shortDescription !== seed?.shortDescription ? entry.shortDescription :
          <>הריבית שקיבלתם מצטרפת לחיסכון. בפעם הבאה תקבלו ריבית גם על הכסף שהפקדתם וגם על <strong>הריבית שכבר צברתם.</strong></>}
          {sources.length > 0 && !entry.communityRevision && <span className="ci-references">
            <a href="#sources">מקורות לערך</a>
            {sources.map((source, i) => <SourceNumber key={source.url} source={source} number={i + 1}/>)}
          </span>}
        </p>
        <img className={compound ? undefined : "ci-subject"} src={import.meta.env.BASE_URL + "subjects/" + subjectArt(entry) + ".webp"}
          width={compound ? 720 : 512} height={compound ? 369 : 341} alt="" />
        <ArticleContributors slug={slug} editLink={editLink} waiting={waiting} />
      </div>
    </header>

    {!waiting && (compound ? <CompoundCalculator/> : <ArticleExample entry={entry} data={Object.prototype.hasOwnProperty.call(illustrations, slug) ? illustrations[slug] : undefined} />)}
    <div className="ci-read">
      {waiting ? <section id="full"><h2>נושא שממתין לכתיבה</h2><p>אפשר להתחיל בהסבר קצר, להוסיף דוגמה ומקור ולשלוח לבדיקה.</p></section>
        : workedExample ? <div id="full"><CompoundArticle/>
          {entry.fullDescription.length > seed.fullDescription.length &&
            <WikiText text={entry.fullDescription.slice(seed.fullDescription.length).trimStart()} knownEntries={entries} className="article-content" />}
        </div>
        : <Explanation entry={entry} entries={entries} sources={sources}/>}
      {faq.length>0 && <section id="faq" className="ci-chapter">
        <h2>שאלות שעולות בדרך</h2>
        {faq.map(item=><details key={item.q} className="ci-answer">
          <summary>{item.q}<ChevronDown aria-hidden="true" /></summary><p>{item.a}</p>
        </details>)}
      </section>}
      {!waiting && !entry.communityRevision && <ReadingQuiz slug={slug} />}
      {!waiting && <aside className="quick-callout" aria-labelledby="quick-title">
        <h2 id="quick-title">יש לך דוגמה טובה יותר?</h2>
        <p>גם משפט אחד מהחיים יכול לעזור למי שקורא את הערך בפעם הראשונה.</p>
        <div>
          <Link to={edit + "?quick=example"}><Lightbulb aria-hidden="true"/>הוספת דוגמה</Link>
          <Link to={edit + "?quick=source"}><Link2 aria-hidden="true"/>הוספת מקור</Link>
          <Link to={edit + "?quick=fix"}><Pencil aria-hidden="true"/>תיקון קטן</Link>
        </div>
      </aside>}
      <PathContinuation slug={slug} entries={entries} />
      {links.length > 0 && <section id="related" className="ci-chapter ci-next">
        <h2>מה עוד תרצו להבין?</h2>
        {links.map(e=><Link to={"/entry/"+e.slug} key={e.slug}>
          <TopicArt entry={e} />
          <span>{!compound && (nextQuestions[e.slug] || illustrations[e.slug]?.[0]) && <small>{e.title}</small>}{nextQuestions[e.slug] ?? illustrations[e.slug]?.[0] ?? e.title}<br /><ReadingLevel entry={e} /></span><ArrowLeft aria-hidden="true"/>
        </Link>)}
      </section>}
      <section className="ci-sources" id="sources">
        <h2>{sources.length ? "מקורות ועדכונים" : "עדכונים"}</h2>
        {sources.length > 0 && entry.communityRevision && <p>המקורות שלהלן שייכים לגרסת הבסיס. עריכות הקהילה עשויות לכלול טענות נוספות.</p>}
        {sources.map((s,i)=><a href={s.url} key={i} rel="noopener noreferrer" target="_blank"><bdi dir="ltr">[{i + 1}]</bdi><bdi>{s.title}</bdi><ArrowUpLeft aria-hidden="true"/></a>)}
        {!compound && !waiting && <p className="ci-disclaimer">הדוגמאות להמחשה בלבד. התנאים בפועל תלויים במוצר, במדינה ובמועד הבדיקה.</p>}
        <div className="ci-review">
          {report && <a href={report} className="text-primary underline underline-offset-4"><Flag aria-hidden="true"/>דיווח על טעות במייל</a>}
          <details id="history" onToggle={e=>setHistory(e.currentTarget.open)}>
            <summary aria-label={"מה השתנה? עודכן ב־"+date}><History/>עודכן ב־<time dateTime={entry.updatedAt}>{date}</time><ChevronDown/></summary>
            {history && <HistorySection slug={slug}/>}
          </details>
          <details className="ci-improve" id="improve">
            <summary><Pencil/>{waiting ? "כתיבת הערך" : "הצעת שיפור"}<ChevronDown/></summary>
            {questions && <WikiText text={questions} knownEntries={entries} className="ci-prompts"/>}
            <Link to={editLink}>{user ? "פתיחת עורך התוכן" : "כניסה לחשבון והמשך לכתיבה"}<ArrowLeft/></Link>
          </details>
        </div>
        <details id="talk" className="ci-answer" onToggle={e=>{if(e.currentTarget.open) setTalk(true)}}>
          <summary>שאלות והצעות מהקוראים<ChevronDown/></summary>
          {talk && <TalkSection slug={slug}/>}
        </details>
      </section>
      <Link className="ci-back-top" to={{search,hash:"#article-start"}}><ArrowUp aria-hidden="true"/>חזרה לראש הערך</Link>
    </div>
  </article>;
}
