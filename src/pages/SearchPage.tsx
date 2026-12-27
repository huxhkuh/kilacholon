import { useDeferredValue, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, RotateCcw, Search as SearchIcon, X } from "lucide-react";
import Layout from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import EntryCard from "@/components/EntryCard";
import EntryFilter from "@/components/EntryFilters";
import { categories, getCategory } from "@/data/content";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { useSavedEntries } from "@/hooks/useSavedEntries";
import { isStubEntry, isTopicRequest, searchEntries } from "@/lib/entry-search";
import { entryCountLabel, explanationOptions } from "@/lib/discovery";

const PAGE_SIZE = 24;
export default function SearchPage() {
  const { entries, isCommunityLoading, communityError } = usePublishedEntries();
  const { isSaved } = useSavedEntries();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const category = params.get("category") ?? "";
  const saved = params.get("saved") === "1";
  const requestedType = params.get("type") ?? "";
  const type = saved && requestedType === "topics" ? "" : requestedType;
  const topics = type === "topics";
  const level = topics ? "" : params.get("level") ?? "";
  const sort = params.get("sort") ?? "";
  const [visible, setVisible] = useState(PAGE_SIZE);
  const update = (key: string, value: string) => {
    setVisible(PAGE_SIZE);
    setParams(previous => { const next = new URLSearchParams(previous); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  };
  const results = useMemo(() => {
    let filtered = entries.filter(entry => isTopicRequest(entry) === topics
      && (!category || entry.category === category)
      && (!level || entry.level === level)
      && (!saved || isSaved(entry.slug))
      && (type !== "stub" || isStubEntry(entry))
      && (type !== "full" || !isStubEntry(entry)));
    filtered = searchEntries(filtered, deferredQuery);
    if (sort === "az") filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title, "he"));
    if (sort === "recent") filtered = [...filtered].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return filtered;
  }, [entries, category, level, saved, isSaved, topics, type, deferredQuery, sort]);
  const hasFilters = !!(query || category || level || (!topics && type) || sort);
  const reset = () => {
    setVisible(PAGE_SIZE);
    setParams(saved ? { saved: "1" } : topics ? { type: "topics" } : {}, { replace: true });
  };
  const status = topics
    ? results.length === 1 ? "נושא אחד" : `${results.length} נושאים`
    : entryCountLabel(results.length);
  const waiting = topics && isCommunityLoading;
  const listError = topics && communityError;
  return (
    <Layout>
      <div className="container page-space">
        <div className="page-heading">
          <h1>{topics ? "נושאים שממתינים לכתיבה" : saved ? "השמורים שלי" : "כל הידע. חיפוש אחד."}</h1>
          {topics ? <p>בחרו נושא שתרצו להסביר או <Link className="underline underline-offset-4" to="/edit?draft=1&topic=1">הציעו נושא חדש</Link>.</p>
            : <p>{saved ? "הערכים ששמרתם מחכים כאן. הרשימה נשמרת בדפדפן הזה." : "חפשו מושג, גלו קשרים והעמיקו בנושאים שמעניינים אתכם."}</p>}
        </div>
        <div className="search-field mb-4">
          <SearchIcon aria-hidden="true" />
          <label className="sr-only" htmlFor="entry-search">{topics ? "חיפוש בנושאים לכתיבה" : saved ? "חיפוש בשמורים" : "חיפוש במיכלכלה"}</label>
          <Input id="entry-search" type="search" placeholder={topics ? "חיפוש נושא לכתיבה…" : "חפשו מושג, שאלה או נושא…"} value={query} onChange={event => update("q", event.target.value)} />
          {query && <Button size="icon" variant="ghost" aria-label="ניקוי החיפוש" onClick={() => update("q", "")}><X /></Button>}
        </div>
        <div className={topics ? "filter-bar topic-filters" : "filter-bar"}>
          <EntryFilter label="תחום" value={category} onChange={value => update("category", value)} options={[{ value: "all", label: "כל התחומים" }, ...categories.map(item => ({ value: item.slug, label: item.name }))]} />
          {!topics && <>
            <EntryFilter label="רמת היכרות" value={level} onChange={value => update("level", value)} options={[{ value: "all", label: "כל הרמות" }, ...["מתחילים", "בינוני", "מתקדם"].map(value => ({ value, label: value }))]} />
            <EntryFilter label="סוג ההסבר" value={type} onChange={value => update("type", value)} options={explanationOptions} />
          </>}
          <EntryFilter label="מיון" value={sort} onChange={value => update("sort", value)} options={[{ value: "all", label: "רלוונטיות" }, { value: "az", label: "לפי א׳–ב׳" }, { value: "recent", label: "עודכנו לאחרונה" }]} />
          <Button variant="ghost" disabled={!hasFilters} onClick={reset}><RotateCcw />איפוס</Button>
        </div>
        <div className="results-summary">
          <p role="status" aria-live="polite">{waiting ? "טוען נושאים…" : listError ? "טעינת הנושאים נכשלה" : status}</p>
          {query && <span>תוצאות עבור ״{query}״</span>}
        </div>
        {listError || waiting ? null : results.length ? <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy={query !== deferredQuery}>
            {results.slice(0, visible).map(entry => topics
              ? <Link className="entry-card gap-2" key={entry.slug} to={`/entry/${entry.slug}`}>
                  <span className="text-sm font-medium text-gold-deep">{getCategory(entry.category)?.name}</span>
                  <h2 className="text-2xl font-bold break-words">{entry.title}</h2>
                  <span className="text-link mt-auto">לפרטי הנושא <ArrowLeft className="size-4" aria-hidden="true" /></span>
                </Link>
              : <EntryCard key={entry.slug} entry={entry} />)}
          </div>
          {visible < results.length && <div className="load-more">
            <p>מוצגים {visible} מתוך {results.length}</p>
            <Button variant="outline" size="lg" onClick={() => setVisible(count => count + PAGE_SIZE)}>{topics ? "הצגת נושאים נוספים" : "הצגת ערכים נוספים"}</Button>
          </div>}
        </> : <div className="empty-state">
          <h2>{saved && !hasFilters ? "עדיין לא שמרתם ערכים" : topics && !hasFilters ? "כרגע אין נושאים שממתינים לכתיבה" : "לא נמצאו תוצאות"}</h2>
          {saved && !hasFilters && <p>לחצו על סמל הסימנייה ליד ערך כדי לשמור אותו לקריאה בהמשך.</p>}
          {hasFilters && <p>נסו מונח קצר יותר, כתיב אחר או הסירו חלק מהסינונים.</p>}
          <div className="flex gap-3 flex-wrap justify-center">
            {hasFilters && <Button variant="outline" onClick={reset}>איפוס החיפוש</Button>}
            {saved ? <Button asChild variant="outline"><Link to="/search">לגילוי ערכים</Link></Button> : <>
              <Button asChild variant="outline"><Link to={topics ? "/search?type=stub" : "/dictionary"}>{topics ? "ערכים שמחכים להרחבה" : "למילון המושגים"}</Link></Button>
              {!topics && <Button asChild><Link to="/edit?draft=1&topic=1">הצעת נושא לכתיבה</Link></Button>}
            </>}
          </div>
        </div>}
      </div>
    </Layout>
  );
}
