import { useSearchCorpus } from "@/hooks/useSearchCorpus";
import SearchRetry from "@/components/SearchRetry";
import { useDeferredValue, useMemo, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, RotateCcw, Search, X } from "lucide-react";
import Layout from "@/components/Layout";
import EntryCard from "@/components/EntryCard";
import EntryFilter from "@/components/EntryFilters";
import TopicArt from "@/components/TopicArt";
import { entryCountLabel, explanationOptions } from "@/lib/discovery";
import { getCategory, getEntriesByCategory } from "@/data/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { isStubEntry, isTopicRequest, searchEntries } from "@/lib/entry-search";
import { useBrowseParams, useBrowseReturn } from "./useBrowseParams";
import "./browse.css";

const levels = ["מתחילים", "בינוני", "מתקדם"];
const levelOptions = [{ value: "all", label: "כל הרמות" }, ...levels.map(value => ({ value, label: value }))];

export default function CategoryPage() {
  const { slug = "" } = useParams();
  const { entries: published } = usePublishedEntries();
  const category = getCategory(slug);
  const { params, query, type, visible, update, more, reset } = useBrowseParams(24);
  const level = levels.find(value => value === params.get("level")) ?? "";
  const input = useRef<HTMLInputElement>(null);
  const deferredQuery = useDeferredValue(query);
  const entries = useMemo(() => getEntriesByCategory(slug, published).filter(entry => !isTopicRequest(entry)), [slug, published]);
  const { entries: searchable, pending, failed, retry, warm } = useSearchCorpus(entries, query);
  const busy = pending || query !== deferredQuery;
  const rememberLink = useBrowseReturn(busy);
  const results = useMemo(() => searchEntries(searchable.filter(entry =>
    (!level || level === entry.level) && (!type || (type === "stub") === isStubEntry(entry))
  ), deferredQuery), [searchable, level, type, deferredQuery]);
  const advanced = new URLSearchParams({ category: slug });
  if (query) advanced.set("q", query);
  if (level) advanced.set("level", level);
  if (type) advanced.set("type", type);

  if (!category) return <Layout><div className="container page-space">
    <div className="page-heading"><h1>התחום לא נמצא</h1><p>אפשר להמשיך דרך רשימת תחומי הידע.</p></div>
    <Button asChild><Link to="/categories">לכל תחומי הידע</Link></Button>
  </div></Layout>;

  return <Layout><div onClickCapture={rememberLink} className="container browse">
    <nav className="browse-crumbs" aria-label="מיקום באתר">
      <Link to="/">ראשי</Link><ChevronLeft aria-hidden="true" />
      <Link to="/categories">תחומי ידע</Link><ChevronLeft aria-hidden="true" />
      <span aria-current="page">{category.name}</span>
    </nav>
    <header className="browse-title">
      <div><h1>{category.name}<span className="brand-dot" aria-hidden="true">.</span></h1>
        <p>{category.description}</p>
      </div>
      <TopicArt category={category} eager />
    </header>
    {entries.length > 0 ? <>
      <div className="category-filters">
        <div className="search-field">
          <Search aria-hidden="true" />
          <label htmlFor="category-search" className="sr-only">חיפוש בתחום</label>
          <Input ref={input} id="category-search" type="search" onFocus={warm} placeholder={`חיפוש בתחום ${category.name}`}
            value={query} onChange={event => update({ q: event.target.value })} />
          {query && <Button size="icon" variant="ghost" aria-label="ניקוי החיפוש"
            onClick={() => { update({ q: "" }); input.current?.focus(); }}><X /></Button>}
        </div>
        <EntryFilter label="רמת היכרות" value={level} onChange={value => update({ level: value })} options={levelOptions} />
        <EntryFilter label="סוג ההסבר" value={type} onChange={value => update({ type: value })} options={explanationOptions} />
      </div>
      <div className="results-summary">
        <p role="status">{busy ? "מחפשים…" : <>{entryCountLabel(results.length)}{results.length < entries.length && ` מתוך ${entries.length}`}</>}</p>
        {(query || level || type) && <button className="browse-reset" onClick={reset}><RotateCcw />איפוס</button>}
        <Link to={`/search?${advanced}`} className="text-link">חיפוש מתקדם <ArrowLeft aria-hidden="true" /></Link>
      </div>
      {failed && <SearchRetry retry={retry} />}
      {results.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy={busy}>
        {results.slice(0, visible).map(entry => <EntryCard key={entry.slug} entry={entry} />)}
      </div> : busy || failed ? null : <div className="empty-state">
        <h2>לא נמצאו ערכים בסינון הזה</h2><p>נסו חיפוש אחר או הסירו את הסינונים.</p>
        <Button variant="outline" onClick={reset}>איפוס החיפוש</Button>
      </div>}
      {results.length > visible && <div className="load-more">
        <p>מוצגים {visible} מתוך {results.length}</p>
        <Button variant="outline" size="lg" onClick={more}>הצגת ערכים נוספים</Button>
      </div>}
    </> : <div className="empty-state">
      <h2>עדיין אין ערכים בתחום הזה</h2>
      <Button asChild variant="outline"><Link to="/edit?draft=1&topic=1">הצעת נושא לכתיבה</Link></Button>
      <Link to="/categories" className="text-link">לכל תחומי הידע <ArrowLeft /></Link>
    </div>}
  </div></Layout>;
}
