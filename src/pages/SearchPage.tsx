import { readingLevel, levelOptions, levelFromParam } from "@/lib/reading-level";
import { useSearchCorpus } from "@/hooks/useSearchCorpus";
import SearchRetry from "@/components/SearchRetry";
import { useBrowseReturn, useBrowseParams } from "./useBrowseParams";
import { useDeferredValue, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, RotateCcw, Search as SearchIcon, SlidersHorizontal, X } from "lucide-react";
import Layout from "@/components/Layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import EntryCard from "@/components/EntryCard";
import EntryFilter from "@/components/EntryFilters";
import { categories, getCategory } from "@/data/content";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { useSavedEntries } from "@/hooks/useSavedEntries";
import { isStubEntry, isTopicRequest, nearbyEntries, searchEntries } from "@/lib/entry-search";
import { entryCountLabel, explanationOptions } from "@/lib/discovery";
import { isCalculatorEntry } from "@/lib/entry-tools";
import "./search-results.css";

const PAGE_SIZE = 24;
const sortOptions = [
  { value: "all", label: "רלוונטיות" },
  { value: "az", label: "לפי א׳–ב׳" },
  { value: "recent", label: "עודכנו לאחרונה" },
];
const searchTypes = [...explanationOptions, {value: "calculator", label: "עם מחשבון"}];
export default function SearchPage() {
  const { entries, isCommunityLoading, communityError } = usePublishedEntries();
  const { savedSlugs } = useSavedEntries();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const category = params.get("category") ?? "";
  const saved = params.get("saved") === "1";
  const requestedType = params.get("type") ?? "";
  const type = saved && requestedType === "topics" ? "" : requestedType;
  const topics = type === "topics";
  const calculators = type === "calculator";
  const selectedLevel = topics ? undefined : levelFromParam(params.get("level"));
  const level = selectedLevel?.value ?? "";
  const sort = params.get("sort") ?? "";
  const { visible, more } = useBrowseParams(PAGE_SIZE);
  const update = (key: string, value: string) => {
    setParams(previous => { const next = new URLSearchParams(previous); next.delete("page"); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  };
  const candidates = useMemo(() => entries.filter(entry => isTopicRequest(entry) === topics
      && (!category || entry.category === category)
      && (!level || readingLevel(entry).value === level)
      && (!saved || savedSlugs.includes(entry.slug))
      && (!calculators || isCalculatorEntry(entry.slug))
      && (type !== "stub" || isStubEntry(entry))
      && (type !== "full" || !isStubEntry(entry))),
    [entries, category, level, saved, savedSlugs, topics, calculators, type]);
  const { entries: searchable, pending, failed, retry, warm } = useSearchCorpus(candidates, query);
  const busy = pending || query !== deferredQuery;
  const results = useMemo(() => {
    let filtered = searchEntries(searchable, deferredQuery);
    if (sort === "az") filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title, "he"));
    if (sort === "recent") filtered = [...filtered].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return filtered;
  }, [searchable, deferredQuery, sort]);
  const alternatives = useMemo(() => results.length || query !== deferredQuery ? [] : nearbyEntries(candidates, deferredQuery),
    [results.length, query, deferredQuery, candidates]);
  const activeFilters = [
    ["category", getCategory(category)?.name],
    ["level", selectedLevel?.label],
    ["type", searchTypes.find(option => option.value === type)?.label],
    ["sort", sortOptions.find(option => option.value === sort)?.label],
  ].filter((filter): filter is [string, string] => !!filter[1]);
  const count = activeFilters.length;
  const hasFilters = !!query || count > 0;
  const availableCategories = useMemo(() => {
    const active = new Set(entries.filter(entry => isTopicRequest(entry) === topics
      && (!saved || savedSlugs.includes(entry.slug))
      && (!calculators || isCalculatorEntry(entry.slug))).map(entry => entry.category));
    return categories.filter(item => item.slug === category || active.has(item.slug));
  }, [entries, topics, savedSlugs, saved, calculators, category]);
  const reset = () => {
    setParams(saved ? { saved: "1" } : topics ? { type: "topics" } : {}, { replace: true });
  };
  const status = topics
    ? results.length === 1 ? "נושא אחד" : `${results.length} נושאים`
    : entryCountLabel(results.length);
  const waiting = topics && isCommunityLoading;
  const rememberLink = useBrowseReturn(busy || waiting);
  const listError = topics && communityError;
  return (
    <Layout>
      <div onClickCapture={rememberLink} className="container page-space search-results">
        <div className="page-heading">
          {(calculators || saved || topics) && <img className="subject-image" alt="" width="512" height="341"
            src={import.meta.env.BASE_URL + "subjects/" + (saved ? "books" : calculators ? "abacus" : "quill") + ".webp"} />}
          <h1>{topics ? "נושאים שממתינים לכתיבה" : saved ? "השמורים שלי" : calculators ? "ערכים עם מחשבון" : "כל הידע. חיפוש אחד."}</h1>
          {topics ? <p>בחרו נושא שתרצו להסביר או <Link className="underline underline-offset-4" to="/edit?draft=1&topic=1">הציעו נושא חדש</Link>.</p>
            : <p>{saved ? "הערכים ששמרתם מחכים כאן. הרשימה נשמרת בדפדפן הזה." : calculators ? "בחרו ערך, שנו את המספרים בדוגמה וראו איך התוצאה משתנה." : "חפשו מושג, גלו קשרים והעמיקו בנושאים שמעניינים אתכם."}</p>}
        </div>
        <div className="search-field mb-4">
          <SearchIcon aria-hidden="true" />
          <label className="sr-only" htmlFor="entry-search">{topics ? "חיפוש בנושאים לכתיבה" : saved ? "חיפוש בשמורים" : "חיפוש במיכלכלה"}</label>
          <Input id="entry-search" type="search" onFocus={warm} placeholder={topics ? "חיפוש נושא לכתיבה…" : "חפשו מושג, שאלה או נושא…"} value={query} onChange={event => update("q", event.target.value)} />
          {query && <Button size="icon" variant="ghost" aria-label="ניקוי החיפוש" onClick={() => update("q", "")}><X /></Button>}
        </div>
        <button className="mobile-filters" type="button" aria-controls="search-filters" aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen(current => !current)}>
          <SlidersHorizontal aria-hidden="true" />{filtersOpen ? "סגירת אפשרויות הסינון" : "סינון ומיון"}
          {count > 0 && <span>({count})</span>}
        </button>
        <div id="search-filters" className={topics ? "filter-bar topic-filters" : "filter-bar"}>
          <EntryFilter label="תחום" value={category} onChange={value => update("category", value)} options={[{ value: "all", label: "כל התחומים" }, ...availableCategories.map(item => ({ value: item.slug, label: item.name }))]} />
          {!topics && <>
            <EntryFilter label="רמת היכרות" value={level} onChange={value => update("level", value)} options={levelOptions} />
            <EntryFilter label="סוג ההסבר" value={type} onChange={value => update("type", value)} options={searchTypes} />
          </>}
          <EntryFilter label="מיון" value={sort} onChange={value => update("sort", value)} options={sortOptions} />
          <Button variant="ghost" disabled={!hasFilters} onClick={reset}><RotateCcw />איפוס</Button>
        </div>
        <div className="results-summary">
          <p role="status" aria-live="polite">{waiting ? "טוען נושאים…" : listError ? "טעינת הנושאים נכשלה" : busy ? "מחפשים…" : status}</p>
          {query && <span>תוצאות עבור ״{query}״</span>}
        </div>
        {!filtersOpen && count > 0 && <div className="filter-selection">
          {activeFilters.map(([key, label]) => <button key={key} type="button" aria-label={"הסרת הסינון " + label}
            onClick={() => update(key, "")}>{label}<X aria-hidden="true" /></button>)}
        </div>}
        {failed && <SearchRetry retry={retry} />}
        {listError || waiting || (busy && !results.length) ? null : results.length ? <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy={busy}>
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
            <Button variant="outline" size="lg" onClick={more}>{topics ? "הצגת נושאים נוספים" : "הצגת ערכים נוספים"}</Button>
          </div>}
        </> : <div className="empty-state">
          <img className="subject-image" width={130} height={87} src={import.meta.env.BASE_URL + "subjects/" + (saved && !hasFilters ? "books" : "outlook") + ".webp"} alt="" />
          <h2>{saved && !hasFilters ? "עדיין לא שמרתם ערכים" : topics && !hasFilters ? "כרגע אין נושאים שממתינים לכתיבה" : failed ? "לא נמצאה התאמה בחיפוש החלקי" : "לא נמצאו תוצאות"}</h2>
          {saved && !hasFilters && <p>לחצו על סמל הסימנייה ליד ערך כדי לשמור אותו לקריאה בהמשך.</p>}
          {alternatives.length ? <div className="search-alternatives">
            <p>אולי התכוונתם ל…</p>
            {alternatives.map(item => <Link key={item.slug} to={"/entry/" + item.slug}>
              {item.title}<ArrowLeft aria-hidden="true" />
            </Link>)}
          </div> : hasFilters && <p>נסו מונח קצר יותר, כתיב אחר או הסירו חלק מהסינונים.</p>}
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
