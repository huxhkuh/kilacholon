import ReadingLevel from "@/components/ReadingLevel";
import { useSearchCorpus } from "@/hooks/useSearchCorpus";
import SearchRetry from "@/components/SearchRetry";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, Search, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { getCategory, type Entry } from "@/data/content";
import { isTopicRequest, nearbyEntries, normalizeSearch, searchEntries } from "@/lib/entry-search";
import { entryCountLabel } from "@/lib/discovery";
import { subjectArt } from "@/lib/subject-art";
import "./home-search.css";

export default function HomeSearch({ entries }: { entries: Entry[] }) {
  const navigate = useNavigate();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<string>();
  const term = query.trim();
  const url = term ? "/search?q=" + encodeURIComponent(term) : "/search";
  const available = useMemo(() => entries.filter(e => !isTopicRequest(e)), [entries]);
  const { entries: searchable, pending, failed, warm, retry } = useSearchCorpus(available, term);
  const { results, suggestions } = useMemo(() => {
    const results = normalizeSearch(term) ? searchEntries(searchable, term) : [];
    return { results, suggestions: results.length ? results.slice(0, 5) : nearbyEntries(available, term) };
  }, [available, term, searchable]);
  const expanded = open && suggestions.length > 0;
  // Keep a keyboard selection tied to its article as more results arrive.
  const active = suggestions.findIndex(item => item.slug === selection);
  const selected = expanded ? suggestions[active] : undefined;

  useEffect(() => {
    if (selected) document.getElementById(id + "-" + active)?.scrollIntoView?.({block: "nearest"});
  }, [id, active, selected]);

  function change(value: string) {
    setQuery(value);
    setOpen(true);
    setSelection(undefined);
  }
  function close() {
    setOpen(false);
    setSelection(undefined);
  }

  return <form role="search" className="hero-search home-lookup" onSubmit={event => {
    event.preventDefault();
    navigate(url);
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
    <Search className="size-5 shrink-0" aria-hidden="true" />
    <label htmlFor="home-search" className="sr-only">חיפוש במיכלכלה</label>
    <input id="home-search" ref={input} type="search" role="combobox" placeholder="מה תרצו להבין היום?"
      autoComplete="off" spellCheck={false} enterKeyHint="search"
      aria-autocomplete="list" aria-expanded={expanded} aria-controls={expanded ? id : undefined}
      aria-activedescendant={selected ? id + "-" + active : undefined}
      value={query} onChange={event => change(event.target.value)}
      onFocus={() => { setOpen(true); warm(); }} onClick={() => setOpen(true)}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Escape" && open) {
          event.preventDefault();
          close();
        } else if (event.key === "Enter" && selected) {
          event.preventDefault();
          navigate("/entry/" + selected.slug);
        } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length) {
          event.preventDefault();
          setOpen(true);
          const last = suggestions.length - 1;
          const next = event.key === "ArrowDown" ? active >= last ? -1 : active + 1 : active < 0 ? last : active - 1;
          setSelection(suggestions[next]?.slug);
        }
      }} />
    {query && <button type="button" className="home-lookup-clear" aria-label="ניקוי החיפוש"
      onClick={() => { change(""); input.current?.focus(); }}><X aria-hidden="true" /></button>}
    <Button type="submit">חיפוש</Button>
    <span className="sr-only" role="status">{open && term &&
      (pending ? "מחפשים גם בתוך הערכים…" : results.length ? entryCountLabel(results.length) + ". לבחירה השתמשו בחצים" :
        suggestions.length ? "נמצאו הצעות לכתיב דומה" : failed ? "" : "לא נמצאו תוצאות")}</span>
    {open && (expanded || pending || failed) && <div className="home-lookup-panel">
      {failed && <SearchRetry retry={retry} />}
      {pending && !expanded && <p>מחפשים גם בתוך הערכים…</p>}
      {expanded && !results.length && <p>אולי התכוונתם ל…</p>}
      {expanded && <div id={id} role="listbox" aria-label="הצעות לחיפוש" aria-busy={pending}>
        {suggestions.map((entry, index) => <Link key={entry.slug} id={id + "-" + index} role="option"
          tabIndex={-1} aria-selected={entry === selected}
          onMouseDown={event => event.preventDefault()} to={"/entry/" + entry.slug}>
          <img src={import.meta.env.BASE_URL + "subjects/" + subjectArt(entry) + ".webp"} width="48" height="40" alt="" />
          <span><strong>{entry.title}</strong><small>{getCategory(entry.category)?.name}</small></span>
          <ReadingLevel entry={entry} />
          <ArrowLeft aria-hidden="true" />
        </Link>)}
      </div>}
      {results.length > 0 && <Link className="home-lookup-all" to={url}>
        לכל התוצאות {pending ? <small>מחפשים עוד…</small> : <span>({results.length})</span>}<ArrowLeft aria-hidden="true" />
      </Link>}
    </div>}
  </form>;
}
