import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { ArrowRight, Lightbulb, History, Pencil, Bookmark, BookmarkCheck, Printer, Share2, ChevronDown } from "lucide-react";
import { lazy, useEffect, useState } from "react";
import Layout from "@/components/Layout";
import EntryCard from "@/components/EntryCard";
import Infobox from "@/components/wiki/Infobox";
import WikiText from "@/components/wiki/WikiText";
import TalkSection from "@/components/wiki/TalkSection";
import HistorySection from "@/components/wiki/HistorySection";
import { getEntry, getCategory, type Entry } from "@/data/content";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useSavedEntries } from "@/hooks/useSavedEntries";
import { appUrl, isSafeExternalUrl } from "@/lib/urls";
import { toast } from "sonner";
import "@/article.css";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { useReadEntries } from "@/hooks/useReadEntries";
import { explanationParts, isTopicRequest, isStubEntry, readingTimeLabel, resolveEntry } from "@/lib/entry-search";

const CompoundArticle = lazy(() => import("@/components/CompoundArticle"));

export default function EntryPage() {
  const { slug = "" } = useParams();
  const { entries, isLoading, isCommunityLoading, catalogError, communityError, retry } = usePublishedEntries(slug);
  const { markRead } = useReadEntries();
  const entry = getEntry(slug, entries);
  const { search, hash } = useLocation();
  const legacyTab = new URLSearchParams(search).get("tab");

  useEffect(() => {
    if (!entry) return;
    const description = isTopicRequest(entry) ? "נושא שממתין לכתיבה במיכלכלה" : entry.shortDescription.slice(0, 155);
    const canonical = appUrl(`/entry/${entry.slug}`);
    document.title = `${entry.title} — מיכלכלה`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", document.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonical);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonical);
    if (!entry.contentFile && !isTopicRequest(entry) && legacyTab !== "history" && legacyTab !== "talk") markRead(entry.slug);
  }, [entry, markRead, legacyTab]);

  if (!entry) {
    const match = resolveEntry(entries, slug);
    if (match) return <Navigate replace to={{ pathname: `/entry/${match.slug}`, search, hash }} />;
  }
  if (entry?.contentFile || (!entry && (isLoading || isCommunityLoading || communityError))) {
    return <Layout><div className="container py-16 max-w-3xl">
      <h1 className="heading-display text-3xl text-primary mb-4">{entry?.title ?? 'טעינת ערך'}</h1>
      {entry && <p className="mb-5 text-muted-foreground">{entry.shortDescription}</p>}
      {catalogError || (!entry && communityError) ? <div role="alert"><p>תוכן הערך לא נטען כרגע. זו בעיית טעינה, ולא הודעה שהערך אינו קיים.</p>
        <div className="flex flex-wrap gap-3 mt-5"><Button onClick={retry}>ניסיון נוסף</Button>
          {entry?.contentFile && <Button variant="outline" asChild><a href={`${appUrl(`/entry/${entry.slug}`)}?view=static`}>פתיחת דף הקריאה</a></Button>}
          <Button variant="outline" asChild><Link to="/dictionary">לכל הערכים</Link></Button></div>
      </div> : <p role="status">טוען את תוכן הערך…</p>}
    </div></Layout>;
  }

  if (!entry) {
    return (
      <Layout>
        <div className="container py-24 text-center">
          <h1 className="heading-display text-3xl text-primary mb-4">הערך לא נמצא</h1>
          <Button asChild><Link to="/">חזרה לעמוד הבית</Link></Button>
        </div>
      </Layout>
    );
  }

  if (entry.slug === "ribit-deribit" && !isTopicRequest(entry)) {
    return <Layout><CompoundArticle entry={entry} entries={entries} /></Layout>;
  }
  return <Layout><ReadingPage key={slug} entry={entry} entries={entries} /></Layout>;
}

function ReadingPage({ entry, entries }: { entry: Entry; entries: Entry[] }) {
  const { slug } = entry;
  const { user } = useAuth();
  const { isSaved, toggleSaved } = useSavedEntries();
  const [fontSize, setFontSize] = useState(18);
  const [showUpdates, setShowUpdates] = useState(false);
  const [loadTalk, setLoadTalk] = useState(false);
  const { hash, search } = useLocation();
  const category = getCategory(entry.category);
  const request = isTopicRequest(entry);
  const short = isStubEntry(entry);
  const saved = isSaved(slug);
  const related = entry.related.map(id => getEntry(id, entries))
    .filter((item): item is Entry => !!item && !isTopicRequest(item));
  const sources = entry.sources?.filter(source => isSafeExternalUrl(source.url)) ?? [];
  const hasUses = entry.pros.length > 0 || entry.cons.length > 0;
  const { explanation, questions } = explanationParts(entry);
  const hasHeading = /^(?:#{2,6}\s|={2,6}[^=])/.test(explanation.trimStart());
  const summary = short ? "הערך בקצרה" : "בקצרה";
  const sections = [
    { id: "summary", label: summary },
    ...(entry.example ? [{ id: "example", label: "דוגמה פשוטה" }] : []),
    ...(entry.whyImportant ? [{ id: "why", label: "למה זה חשוב?" }] : []),
    { id: "full", label: "להעמקה" },
    ...(hasUses ? [{ id: "pros-cons", label: "שימושים ומגבלות" }] : []),
    ...(entry.faq.length ? [{ id: "faq", label: "שאלות נפוצות" }] : []),
    ...(sources.length ? [{ id: "sources", label: "מקורות והרחבה" }] : []),
    ...(related.length ? [{ id: "related", label: "כדאי להכיר גם" }] : []),
    { id: "talk", label: "שאלות והצעות מהקוראים" },
  ];

  // Resolve saved links once the asynchronous article has mounted.
  useEffect(() => {
    const tab = new URLSearchParams(search).get("tab");
    let id = tab === "talk" || tab === "history" ? tab : "";
    if (hash) {
      try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    }
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    if (target instanceof HTMLDetailsElement) target.open = true;
    const frame = requestAnimationFrame(() => {
      (target.querySelector("summary") ?? target).focus({ preventScroll: true });
      target.scrollIntoView?.({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, search]);

  const navigation = (
    <ul>{sections.map(section => (
      <li key={section.id}><a href={`#${section.id}`} onClick={() => {
        const talk = document.querySelector<HTMLDetailsElement>(".reading-page #talk");
        if (section.id === "talk" && talk) talk.open = true;
      }}>{section.label}</a></li>
    ))}</ul>
  );

  const editPath = `/edit/${slug}`;
  const edit = (
    <div className="entry-action">
      <Button size="sm" variant="outline" asChild>
        <Link to={user ? editPath : `/auth?returnTo=${encodeURIComponent(editPath)}`}>
          <Pencil aria-hidden="true" />{request ? "כתיבת הערך" : "הצעת שיפור"}
        </Link>
      </Button>
      {!user && <span>נדרשת כניסה</span>}
    </div>
  );

  return (
    <article className="container reading-page">
      <div className="reading-main">
        <header>
          <nav aria-label="מיקום באתר" className="reading-crumb">
            <Link to="/">ראשי</Link>
            {category && <>
              <ArrowRight className="size-3.5 rotate-180" aria-hidden="true" />
              <Link to={`/category/${category.slug}`}>{category.name}</Link>
            </>}
          </nav>
          <h1 className="heading-display">{entry.title}</h1>
          <div className="reading-meta">
            {!request && category?.name !== entry.level && <span>{entry.level}</span>}
            {!request && <span>{readingTimeLabel(entry)}</span>}
            <details id="history" onToggle={event => setShowUpdates(event.currentTarget.open)}>
              <summary aria-label={`מה השתנה? עודכן ב־${new Date(entry.updatedAt).toLocaleDateString("he-IL")}`} title="מה השתנה?">
                <History aria-hidden="true" className="size-4" />
                <span>עודכן ב־<time dateTime={entry.updatedAt}>{new Date(entry.updatedAt).toLocaleDateString("he-IL")}</time></span>
              </summary>
              {showUpdates && <div className="entry-revisions">
                <h2>מה השתנה?</h2>
                <HistorySection slug={slug} />
              </div>}
            </details>
          </div>
        </header>
        {request ? (
          <section className="entry-request">
            <h2>נושא שממתין לכתיבה</h2>
            <p>אפשר להתחיל בהסבר קצר, להוסיף דוגמה ומקור ולשלוח לבדיקה.</p>
            {edit}
          </section>
        ) : <>
          <section id="summary" className="entry-lead" style={{ fontSize }}>
            <h2>{summary}</h2>
            <p>{entry.shortDescription}</p>
          </section>
          <div className="article-tools" role="group" aria-label="כלי קריאה">
            <Button variant="outline" size="sm" onClick={() => toggleSaved(slug)} aria-pressed={saved}>
              {saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
              {saved ? "נשמר לקריאה" : "שמירה לקריאה"}
            </Button>
            <div className="reading-buttons">
              <button title="העתקת קישור" aria-label="העתקת קישור" onClick={async () => {
                try { await navigator.clipboard.writeText(appUrl(`/entry/${slug}`)); toast.success("הקישור הועתק"); }
                catch { toast.error("לא ניתן להעתיק אוטומטית. אפשר להעתיק את כתובת העמוד."); }
              }}><Share2 aria-hidden="true" /></button>
              <button title="הדפסה" aria-label="הדפסה" onClick={() => window.print()}><Printer aria-hidden="true" /></button>
              <button title="הקטנת טקסט" aria-label="הקטנת טקסט" disabled={fontSize <= 16} onClick={() => setFontSize(size => Math.max(16, size - 1))}>א−</button>
              <button title="הגדלת טקסט" aria-label="הגדלת טקסט" disabled={fontSize >= 24} onClick={() => setFontSize(size => Math.min(24, size + 1))}>א+</button>
            </div>
          </div>
          <details className="mobile-chapters">
            <summary>מה נלמד כאן?</summary>
            <nav aria-label="פרקי הערך">{navigation}</nav>
          </details>
          <div className="entry-prose" style={{ fontSize }}>
            {entry.example && <section id="example">
              <h2><Lightbulb aria-hidden="true" />דוגמה פשוטה</h2>
              <p>{entry.example}</p>
            </section>}
            {entry.whyImportant && <section id="why">
              <h2>למה זה חשוב?</h2>
              <p>{entry.whyImportant}</p>
            </section>}
            <section id="full" aria-label="הסבר">
              {!hasHeading && <h2>להעמקה</h2>}
              <WikiText text={explanation} knownEntries={entries} className="article-content" />
            </section>
            {hasUses && <section id="pros-cons">
              <h2>שימושים ומגבלות</h2>
              <div className="entry-lists">
                {[{title: "מה אפשר ללמוד", items: entry.pros}, {title: "מגבלות וטעויות נפוצות", items: entry.cons}]
                  .map(({ title, items }) => items.length > 0 && <div key={title}>
                    <h3>{title}</h3>
                    <ul>{items.map((text, i) => <li key={i}>{text}</li>)}</ul>
                  </div>)}
              </div>
            </section>}
            {entry.faq.length > 0 && <section id="faq">
              <h2>שאלות נפוצות</h2>
              {entry.faq.map(({ q, a }, i) => <details key={i}>
                <summary>{q}<ChevronDown aria-hidden="true" /></summary>
                <p>{a}</p>
              </details>)}
            </section>}
            {sources.length > 0 && <section id="sources">
              <h2>מקורות והרחבה</h2>
              <ul>{sources.map((source, i) => <li key={i}>
                <a href={source.url} target="_blank" rel="noopener noreferrer"><bdi>{source.title}</bdi></a>
              </li>)}</ul>
              <p className="mt-4 text-sm text-muted-foreground">הדוגמאות המספריות נועדו להמחשה, אלא אם צוין אחרת. התנאים בפועל תלויים במוצר, במדינה ובמועד הבדיקה.</p>
            </section>}
          </div>
          <Infobox entry={entry} />
          <div className="entry-feedback">
            {questions ? <WikiText text={questions} knownEntries={entries} className="entry-gaps" />
              : short && <p>נשמח לעוד דוגמאות ומקורות שיעזרו להרחיב את ההסבר.</p>}
            {edit}
          </div>
          {related.length > 0 && (
            <section id="related">
              <h2>כדאי להכיר גם</h2>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {related.map(item => <EntryCard key={item.slug} entry={item} compact />)}
              </div>
            </section>
          )}
        </>}
        <details id="talk" onToggle={event => { if (event.currentTarget.open) setLoadTalk(true); }}>
          <summary>שאלות והצעות מהקוראים<ChevronDown aria-hidden="true" /></summary>
          {loadTalk && <TalkSection slug={slug} />}
        </details>
      </div>
      {!request && <nav className="entry-chapters" aria-label="פרקי הערך">
        <h2>מה נלמד כאן?</h2>
        {navigation}
      </nav>}
    </article>
  );
}
