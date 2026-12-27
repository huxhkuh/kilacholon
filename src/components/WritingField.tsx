import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { BookOpen, FileCode, Lightbulb, Link2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { isTopicRequest, normalizeSearch, resolveEntry } from "@/lib/entry-search";
import { isSafeExternalUrl } from "@/lib/urls";
import type { Entry } from "@/data/content";

interface WritingProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  entries: Entry[];
  suggest: (text: string) => Promise<{ slug: string; title: string } | null>;
  busy: boolean;
  guest: boolean;
  compact?: boolean;
}

// Keep existing source intact, including legacy formatting. Only text nodes and
// spans made here are inserted into the editable surface, never submitted HTML.
function toVisual(source: string, entries: Entry[]) {
  const fragment = document.createDocumentFragment();
  const tokens = /\[\[[^\]\n]+\]\]|\[https?:\/\/[^\]\n]+\]|\[[^\]\n]+\]\([^\s)]+\)|\{\{[^}\n]+\}\}|^#{2,6}[ \t]+|^={2,6}[^\n]+?={2,6}$|^[*#-] |\*\*[^*\n]+\*\*|'{2,5}[^'\n]+'{2,5}|<[^<>\n]+>/gm;
  let last = 0;
  for (const match of source.matchAll(tokens)) {
    const raw = match[0];
    fragment.append(source.slice(last, match.index));
    last = match.index! + raw.length;
    const tag = document.createElement("span");
    tag.contentEditable = "false";
    tag.dataset.source = raw;
    tag.className = "rounded bg-secondary px-1 text-primary font-semibold";
    if (raw.startsWith("[[")) {
      const [target, description] = raw.slice(2, -2).split("|");
      tag.textContent = description || resolveEntry(entries, target)?.title || target;
      tag.className += " underline underline-offset-4";
    } else if (raw.startsWith("[")) {
      tag.textContent = raw.includes("](") ? raw.slice(1, raw.indexOf("](")) : raw.slice(1, -1).replace(/^\S+\s*/, "") || "מקור";
      tag.className += " text-gold-deep underline underline-offset-4";
    } else if (raw.startsWith("{{")) {
      tag.textContent = raw.slice(2, -2).split("|")[0].replace("קצרמר", "בקצרה").replace("דרוש מקור", "חסר מקור").replace("ערך מורחב", "להעמקה");
    } else if (raw.startsWith("##")) tag.textContent = raw.trim().length === 2 ? "כותרת" : "כותרת משנה";
    else if (raw.startsWith("=")) tag.textContent = raw.replace(/^=+|=+$/g, "");
    else if (raw.startsWith("<")) tag.textContent = raw.startsWith("</") ? "סיום עיצוב" : "עיצוב";
    else if (raw.length === 2) tag.textContent = raw === "# " ? "1." : "•";
    else tag.textContent = raw.replace(/^[*']+|[*']+$/g, "");
    fragment.append(tag);
  }
  fragment.append(source.slice(last));
  return fragment;
}

function readVisual(root: Node): string {
  return Array.from(root.childNodes).map((node, i) => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    if (!(node instanceof HTMLElement)) return "";
    if (node.dataset.source !== undefined) return node.dataset.source;
    if (node.tagName === "BR") return node.nextSibling ? "\n" : "";
    return (i && /^(DIV|P)$/.test(node.tagName) ? "\n" : "") + readVisual(node);
  }).join("");
}

export default function WritingField({ id, label, value, onChange, entries, suggest, busy, guest, compact }: WritingProps) {
  const [advanced, setAdvanced] = useState(false);
  const [panel, setPanel] = useState("");
  const [query, setQuery] = useState("");
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const visual = useRef<HTMLDivElement>(null);
  const raw = useRef<HTMLTextAreaElement>(null);
  const lastSource = useRef<string | null>(null);
  const selection = useRef<Range | null>(null);
  useLayoutEffect(() => {
    if (!visual.current) { lastSource.current = null; return; }
    if (value === lastSource.current) return;
    visual.current.replaceChildren(toVisual(value, entries));
    lastSource.current = value;
    selection.current = null;
  }, [value, entries, advanced]);

  function remember() {
    const selected = window.getSelection();
    if (!selected?.rangeCount) return;
    const range = selected.getRangeAt(0);
    if (visual.current?.contains(range.commonAncestorContainer)) selection.current = range.cloneRange();
  }
  function changed() {
    if (!visual.current) return;
    lastSource.current = readVisual(visual.current);
    onChange(lastSource.current);
    remember();
  }
  function insert(snippet: string, after = "") {
    setPanel("");
    if (raw.current) {
      const area = raw.current;
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const current = after ? value.slice(start, end) : "";
      onChange(value.slice(0, start) + snippet + current + after + value.slice(end));
      requestAnimationFrame(() => {
        area.focus();
        area.setSelectionRange(start + snippet.length, start + snippet.length + current.length);
      });
      return;
    }
    const root = visual.current;
    if (!root) return;
    const range = selection.current?.cloneRange() ?? document.createRange();
    if (!root.contains(range.commonAncestorContainer)) {
      range.selectNodeContents(root);
      range.collapse(false);
    }
    range.deleteContents();
    const fragment = toVisual(snippet, entries);
    const end = fragment.lastChild!;
    range.insertNode(fragment);
    range.setStartAfter(end);
    range.collapse(true);
    selection.current = range;
    changed();
    requestAnimationFrame(() => {
      root.focus();
      const selected = window.getSelection();
      selected?.removeAllRanges();
      selected?.addRange(range);
    });
  }
  const results = useMemo(() => {
    if (panel !== "term") return [];
    const search = normalizeSearch(query);
    const exact = search && resolveEntry(entries, query);
    const list = entries.filter(e => [e.title, e.slug, ...(e.aliases ?? [])].some(t => normalizeSearch(t).includes(search)));
    return (exact ? [exact, ...list.filter(e => e.slug !== exact.slug)] : list).slice(0, 12);
  }, [entries, query, panel]);
  function addTerm(term: {slug: string;title: string}) {
    insert(`[[${term.slug}|${term.title.replace(/[[\]|\n]/g, "")}]]`);
    setQuery("");
  }
  const sourceReady = isSafeExternalUrl(url.trim()) && /^https?:\/\/[^\s\]]+$/i.test(url.trim()) && !!name.trim() && !/[[\]\n]/.test(name);
  const tool = "inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:bg-background focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div className="rounded-lg border border-input bg-background">
      <div className="flex flex-wrap items-center gap-1 border-b bg-secondary/40 p-1.5">
        <Popover open={panel === "term"} onOpenChange={open => setPanel(open ? "term" : "")}>
          <PopoverTrigger asChild>
            <button type="button" className={tool}><Link2 size={16}/>קישור למושג</button>
          </PopoverTrigger>
          <PopoverContent align="start" dir="rtl" className="w-80 max-w-[90vw] space-y-2">
            <Input autoFocus aria-label="חיפוש לפי שם או כינוי" placeholder="שם המושג או כינוי מוכר" value={query} onChange={e => setQuery(e.target.value)}/>
            <div className="max-h-52 overflow-y-auto">
              {results.map(e => <button key={e.slug} className="flex w-full items-center justify-between gap-2 rounded p-2 text-right text-sm hover:bg-secondary focus:bg-secondary" type="button" onClick={() => addTerm(e)}>
                <span>{e.title}</span>{isTopicRequest(e) && <small>ממתין לכתיבה</small>}
              </button>)}
            </div>
            {query.trim() && !resolveEntry(entries, query) && (
              <Button className="w-full" type="button" variant="outline" disabled={busy} onClick={async () => {
                const created = await suggest(query);
                if (created) addTerm(created);
              }}>
                <Plus size={16}/>{busy ? "שולחים…" : guest ? "כניסה להצעת נושא" : "הציעו נושא לכתיבה"}
              </Button>
            )}
          </PopoverContent>
        </Popover>
        {!compact && <button type="button" className={tool} onClick={() => insert((value ? "\n\n" : "") + "## דוגמה מהחיים\n\n")}><Lightbulb size={16}/>הוספת דוגמה</button>}
        <Popover open={panel === "source"} onOpenChange={open => setPanel(open ? "source" : "")}>
          <PopoverTrigger asChild>
            <button type="button" className={tool}><BookOpen size={16}/>הוספת מקור</button>
          </PopoverTrigger>
          <PopoverContent align="start" dir="rtl" className="w-80 max-w-[90vw] space-y-3">
            <label className="block text-sm">שם המקור<Input value={name} onChange={e => setName(e.target.value)} placeholder="למשל בנק ישראל"/></label>
            <label className="block text-sm">כתובת הקישור<Input type="url" dir="ltr" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://…"/></label>
            <Button type="button" disabled={!sourceReady} onClick={() => {
              insert(`[${url.trim()} ${name.trim()}]`); setUrl(""); setName("");
            }}>הוספת מקור</Button>
          </PopoverContent>
        </Popover>
        <button type="button" aria-pressed={advanced} className={tool + " mr-auto"} onClick={() => setAdvanced(v => !v)}><FileCode size={16}/>{advanced ? "חזרה לכתיבה רגילה" : "עריכה מתקדמת"}</button>
      </div>
      {advanced ? <>
        <div className="flex flex-wrap items-center gap-1 border-b p-2">
          {[
            ["כותרת", "## ", "\n"], ["כותרת משנה", "### ", "\n"], ["מודגש", "**", "**"], ["נטוי", "''", "''"],
            ["רשימה", "* ", "\n"], ["מספור", "# ", "\n"], ["ציטוט", "<blockquote>", "</blockquote>"],
            ["קו מפריד", "\n----\n", ""], ["קוד", "<pre>", "</pre>"], ["תבנית", "{{", "}}"],
          ].map(([caption, before, after]) => <button key={caption} type="button" className={tool} onClick={() => insert(before, after)}>{caption}</button>)}
          <Link to="/writing-guide" target="_blank" rel="noopener" className="text-sm underline">מדריך לכותבים</Link>
        </div>
        <Textarea id={id} aria-label={label} ref={raw} value={value} onChange={e => onChange(e.target.value)} rows={compact ? 8 : 16} className="border-none leading-loose"/>
      </> : <div
        ref={visual} id={id} aria-label={label} role="textbox" aria-multiline="true" contentEditable="plaintext-only"
        onInput={changed} onBlur={remember} onKeyUp={remember} onMouseUp={remember}
        className={`whitespace-pre-wrap break-words rounded-b-lg p-4 text-base leading-loose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${compact ? "min-h-40" : "min-h-72"}`}
      />}
    </div>
  );
}
