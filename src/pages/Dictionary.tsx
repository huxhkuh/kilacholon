import ReadingLevel from "@/components/ReadingLevel";
import { readingLevel, levelOptions, levelFromParam } from "@/lib/reading-level";
import { useSearchCorpus } from "@/hooks/useSearchCorpus";
import SearchRetry from "@/components/SearchRetry";
import { useDeferredValue, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ChevronLeft, LayoutGrid, List, RotateCcw, Search, X } from "lucide-react";
import Layout from "@/components/Layout";
import TopicArt from "@/components/TopicArt";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { categories, getCategory, type Entry } from "@/data/content";
import { Badge } from "@/components/ui/badge";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { useReadEntries } from "@/hooks/useReadEntries";
import { isStubEntry, isTopicRequest, normalizeSearch, searchEntries } from "@/lib/entry-search";
import { entryCountLabel, explanationOptions } from "@/lib/discovery";
import { appUrl } from "@/lib/urls";
import { useBrowseParams, useBrowseReturn } from "./useBrowseParams";
import "./browse.css";

const LETTERS = Array.from("אבגדהוזחטיכלמנסעפצקרשת");
const finalLetters: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
function firstLetter(title: string) {
  const letter = normalizeSearch(title)[0] ?? "";
  return LETTERS.includes(letter) ? letter : finalLetters[letter] ?? "#";
}

function GalleryTile({ entry, read }: { entry: Entry; read: boolean }) {
  return <Link to={`/entry/${entry.slug}`} className="dictionary-tile">
    <TopicArt entry={entry} />
    <h2>{entry.title}</h2>
    <span className="dictionary-tile-topic">
      {getCategory(entry.category)?.name}
      {isStubEntry(entry) && <span> · בקצרה</span>}
    </span>
    <ReadingLevel entry={entry} />
    {read && <CheckCircle2 className="dictionary-tile-read" aria-label="נקרא" />}
  </Link>;
}

export default function Dictionary() {
  const { entries: published } = usePublishedEntries();
  const entries = useMemo(() => published.filter(entry => !isTopicRequest(entry))
    .sort((a, b) => a.title.localeCompare(b.title, "he")), [published]);
  const { isRead } = useReadEntries();
  const readCount = entries.filter(entry => isRead(entry.slug)).length;
  const input = useRef<HTMLInputElement>(null);
  const { params, query, type, visible, update, more, showAll, reset } = useBrowseParams(60);
  const navigate = useNavigate();
  const gallery = params.get("view") === "gallery";
  function switchView(showGallery: boolean) {
    const next = new URLSearchParams(params);
    if (showGallery) next.set("view", "gallery");
    else next.delete("view");
    navigate({ search: next.toString() }, { replace: true });
  }
  const availableCategories = useMemo(() => {
    const used = new Set(entries.map(entry => entry.category));
    return categories.filter(item => used.has(item.slug));
  }, [entries]);
  const category = availableCategories.find(item => item.slug === params.get("category"));
  const level = levelFromParam(params.get("level"))?.value;
  const requestedLetter = params.get("letter") ?? "";
  const letter = requestedLetter.length === 1 && LETTERS.includes(requestedLetter) || requestedLetter === "#" ? requestedLetter : "";
  const deferredQuery = useDeferredValue(query);
  const { entries: searchable, pending, failed, retry, warm } = useSearchCorpus(entries, query);
  const busy = pending || query !== deferredQuery;
  const rememberLink = useBrowseReturn(busy);
  const matching = useMemo(() => searchEntries(searchable, deferredQuery)
    .filter(entry => (!category || category.slug === entry.category)
      && (!level || readingLevel(entry).value === level) && (!type || (type === "stub") === isStubEntry(entry))),
    [searchable, deferredQuery, type, category, level]);
  const available = new Set(matching.map(entry => firstLetter(entry.title)));
  const filtered = letter ? matching.filter(entry => firstLetter(entry.title) === letter) : matching;
  // Keep ranked matches together when searching, so an exact title is always first.
  const ranked = !!normalizeSearch(deferredQuery);
  const shown = filtered.slice(0, visible);
  const grouped = new Map<string, Entry[]>();
  for (const entry of gallery ? [] : shown) {
    const key = ranked ? "results" : firstLetter(entry.title);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(entry);
  }
  const letters = available.has("#") || letter === "#" ? [...LETTERS, "#"] : LETTERS;
  return <Layout><div onClickCapture={rememberLink} className="container browse browse-dictionary">
    <nav className="browse-crumbs" aria-label="מיקום באתר">
      <Link to="/">ראשי</Link><ChevronLeft aria-hidden="true" /><span aria-current="page">מילון מושגים</span>
    </nav>
    <header className="browse-title">
      <div><h1>{gallery ? "המילון המאויר" : "מילון מושגים"}<span className="brand-dot" aria-hidden="true">.</span></h1>
        <p>{gallery ? "בחרו תחום, אות או איור שמסקרן אתכם." : "חפשו מילה או בחרו אות כדי לדפדף במילון."}</p>
      </div>
      <TopicArt art="books" eager />
    </header>
    <div className="dictionary-toolbar">
      <div className="search-field">
        <Search aria-hidden="true" /><label htmlFor="dictionary-search" className="sr-only">חיפוש במילון המושגים</label>
        <Input ref={input} id="dictionary-search" type="search" onFocus={warm} placeholder="איזה מושג מסקרן אתכם?"
          value={query} onChange={event => update({ q: event.target.value, letter: "" })} />
        {query && <Button size="icon" variant="ghost" aria-label="ניקוי החיפוש"
          onClick={() => { update({ q: "" }); input.current?.focus(); }}><X /></Button>}
      </div>
      <select className="dictionary-category-filter" aria-label="סינון לפי תחום" value={category?.slug ?? ""}
        onChange={event => update({ category: event.target.value, letter: "" })}>
        <option value="">כל התחומים</option>
        {availableCategories.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select>
      <select className="dictionary-level-filter" aria-label="סינון לפי רמת קריאה" value={level ?? ""}
        onChange={event => update({ level: event.target.value, letter: "" })}>
        {levelOptions.map(item => <option key={item.value} value={item.value === "all" ? "" : item.value}>{item.label}</option>)}
      </select>
      <select className="dictionary-letter-filter" aria-label="בחירת אות ראשונה" value={letter}
        onChange={event => update({ letter: event.target.value })}>
        <option value="">כל האותיות</option>
        {letters.map(item => <option key={item} value={item} disabled={!available.has(item) && item !== letter}>
          {item === "#" ? "לועזית ומספרים" : item}
        </option>)}
      </select>
      <ToggleGroup type="single" value={type || "all"} onValueChange={value => {
        if (value) update({ type: value === "all" ? "" : value });
      }} aria-label="סוג ההסבר" dir="rtl">
        {explanationOptions.map(option => <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>)}
      </ToggleGroup>
    </div>
    <nav className="alphabet-nav" aria-label="סינון לפי אות ראשונה">
      <button type="button" className={!letter ? "selected" : ""} aria-pressed={!letter}
        onClick={() => update({ letter: "" })}>הכול</button>
      {letters.map(item => <button key={item} type="button" disabled={!available.has(item) && letter !== item}
        aria-label={item === "#" ? "אותיות לועזיות ומספרים" : `ערכים באות ${item}`}
        aria-pressed={letter === item} className={letter === item ? "selected" : ""}
        onClick={() => update({ letter: item === letter ? "" : item })}>{item}</button>)}
    </nav>
    <div className="dictionary-summary">
      <div className="results-summary">
        <p role="status">{busy ? "מחפשים…" : <>{entryCountLabel(filtered.length)}{letter === "#" ? " באותיות לועזיות ובמספרים" : letter ? ` באות ${letter}` : ranked ? " בחיפוש" : " במילון"}</>}</p>
        {(query || type || letter || category || level) && <button className="browse-reset" onClick={reset}><RotateCcw />איפוס</button>}
        {readCount > 0 && <span>קראתם {entryCountLabel(readCount)} בדפדפן הזה</span>}
      </div>
      <fieldset className="dictionary-view">
        <legend className="sr-only">תצוגת המילון</legend>
        <label>
          <input type="radio" name="view" value="list" checked={!gallery} onChange={() => switchView(false)} />
          <span><List aria-hidden="true" />רשימה</span>
        </label>
        <label>
          <input type="radio" name="view" value="gallery" checked={gallery} onChange={() => switchView(true)} />
          <span><LayoutGrid aria-hidden="true" />גלריה</span>
        </label>
      </fieldset>
    </div>
    {failed && <SearchRetry retry={retry} />}
    {gallery ? <div className="dictionary-gallery" aria-busy={busy}>
      {shown.map(entry => <GalleryTile key={entry.slug} entry={entry} read={isRead(entry.slug)} />)}
    </div> : <div className="dictionary-list" aria-busy={busy}>
      {[...grouped].map(([initial, list]) => <section key={initial} className={ranked ? "" : "dictionary-group"} aria-labelledby={`letter-${initial}`}>
        <h2 id={`letter-${initial}`} className={ranked ? "sr-only" : "dictionary-letter"}>{ranked ? "תוצאות החיפוש" : initial}</h2>
        <div className="min-w-0">{list.map(entry => <Link key={entry.slug} to={`/entry/${entry.slug}`} className="dictionary-entry">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2 items-center">
              <h3>{entry.title}</h3>
              <ReadingLevel entry={entry} />
              {isStubEntry(entry) && <Badge variant="secondary">בקצרה</Badge>}
              {isRead(entry.slug) && <CheckCircle2 className="size-4 text-muted-foreground" aria-label="נקרא" />}
            </div>
            <p className="line-clamp-2">{entry.shortDescription}</p>
          </div>
          <span className="dictionary-category">{getCategory(entry.category)?.name}</span>
          <ArrowLeft className="size-4 shrink-0 text-primary" aria-hidden="true" />
        </Link>)}</div>
      </section>)}
    </div>}
    {!busy && !failed && !filtered.length && <div className="empty-state">
      <h2>לא נמצאו ערכים מתאימים</h2><p>נסו כתיב אחר או הסירו את הסינונים.</p>
      <Button variant="outline" onClick={reset}>איפוס החיפוש</Button>
      <Link className="text-link" to="/edit?draft=1&topic=1">הצעת נושא לכתיבה <ArrowLeft /></Link>
    </div>}
    <div className="load-more">
      {visible < filtered.length && <>
        <p>מוצגים {visible} מתוך {filtered.length} ערכים</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg" variant="outline" onClick={more}>הצגת ערכים נוספים</Button>
          <Button size="lg" onClick={showAll}>הצגת כל {filtered.length} הערכים</Button>
        </div>
      </>}
      <a className="text-link" href={`${appUrl('/dictionary/')}?view=static`}>גרסת קריאה פשוטה</a>
    </div>
  </div></Layout>;
}
