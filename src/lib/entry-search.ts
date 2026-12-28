import type { Entry } from "@/data/content";

/** Ignore Hebrew vowel marks and punctuation while preserving meaningful words. */
export const normalizeSearch = (value: string) => value
  .normalize("NFKD")
  .replace(/־/g, " ").replace(/[\u0591-\u05c7]/g, "")
  .toLocaleLowerCase("he")
  .replace(/["׳״'’“”]/g, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ")
  .trim();

// The legacy tag is persisted on revisions. Never present it as a subject.
const STUB_TAG = "קצרמר";
export const TOPIC_SUMMARY = "נושא שממתין לכתיבה";
export const TOPIC_CONTENT = "עדיין אין הסבר לנושא הזה. אפשר להציע הגדרה, דוגמה ומקור לקריאה נוספת.";
export const readerSummary = (text: string) => text.replace(/^קצרמר:\s*/, "");
export const topicTags = (tags: string[]) => tags.filter(tag => tag.trim() !== STUB_TAG);
export const isStubEntry = (entry: Entry) => entry.contentStatus === "stub" || entry.tags.includes(STUB_TAG);

export function isRequestText(summary: string, content: string) {
  const body = content.trim();
  return body === TOPIC_CONTENT || (!body && !summary.trim())
    || (/^(?:## [^\n]+\s+)?זהו ערך ריק \(קצרמר\)/.test(body)
      && summary.startsWith("ערך זה הוא קצרמר"));
}

export function isTopicRequest(entry: Entry) {
  // Search index rows intentionally omit the body until the article is opened.
  if (!isStubEntry(entry) || entry.contentFile) return false;
  return isRequestText(entry.shortDescription, entry.fullDescription);
}

// Only these legacy stub questions address the writer. A reader's question
// about expanding insurance coverage, for instance, still belongs in the FAQ.
const writerQuestions = new Set([
  "מה צריך להרחיב על ביטוח?", "מה כדאי להרחיב לגבי מחלוקת?",
  "מה כדאי להרחיב בחישוב השווי?", "מה צריך להרחיב לגבי אובדן?",
  "מה מחייב הרחבה משפטית?", "מה צריך להרחיב לגבי תביעה?",
  "מה כדאי להרחיב לגבי החידוש?", "מה צריך להרחיב לגבי ספק חיצוני?",
  "מה כדאי להרחיב לפני השוואת שירותים?", "מה צריך להרחיב לגבי כישלון העסקה?",
  "מה נדרש להרחבה?", "מה חסר בערך המלא?", "מה חסר להרחבה?",
]);

export function readerFaq(entry: Entry) {
  return isStubEntry(entry) ? entry.faq.filter(({ q }) => !writerQuestions.has(q.trim())) : entry.faq;
}

// In five economics stubs only the opening sentence is an instruction.
// Keep the factual sentences that follow it in the reader's explanation.
const writerSentence = /^## (?:מה עוד יש להרחיב|נושאים להרחבה|להרחבה בהמשך|מה נדרש להרחיב|להרחבה)\r?\n(?:יש לפרט|נדרש להסביר|הערך המלא יבחן|יש לבחון) [^.\r\n]+\.(?=\s|$)[ \t]*/m;

/** Keep editorial prompts in the contribution panel in both reading views. */
export function explanationParts(entry: Entry) {
  const body = entry.fullDescription;
  if (!isStubEntry(entry)) return { explanation: body, questions: "" };

  const start = body.search(/^## (?:נושאים להרחבת הערך|שאלות להרחבה|כיווני הרחבה)\s*$/m);
  const prompts: string[] = [];
  const explanation = (start > 0 ? body.slice(0, start) : body).replace(writerSentence, prompt => {
    prompts.push(prompt.trim());
    return "";
  });
  if (start > 0) prompts.push(body.slice(start));
  for (const { q, a } of entry.faq) {
    if (writerQuestions.has(q.trim())) prompts.push(`${q} ${a}`);
  }
  return { explanation, questions: prompts.join("\n\n") };
}

/** Resolve an exact slug first, then a unique normalized title or alias. */
export function resolveEntry(entries: Entry[], key: string): Entry | undefined {
  const value = key.trim();
  const direct = entries.find(entry => entry.slug === value);
  if (direct) return direct;
  const normalized = normalizeSearch(value);
  if (!normalized) return undefined;
  const titles = entries.filter(entry => normalizeSearch(entry.title) === normalized);
  if (titles.length) return titles.length === 1 ? titles[0] : undefined;
  const matches = entries.filter(entry => entry.aliases?.some(alias => normalizeSearch(alias) === normalized));
  return matches.length === 1 ? matches[0] : undefined;
}

export const readingMinutes = (entry: Entry) => entry.readingTime ?? Math.max(1, Math.ceil(
  [explanationParts(entry).explanation, entry.whyImportant, entry.example, ...entry.pros, ...entry.cons,
    ...readerFaq(entry).map(item => `${item.q} ${item.a}`)].join(" ").split(/\s+/).length / 180,
));

export function readingTimeLabel(entry: Entry) {
  const minutes = readingMinutes(entry);
  return minutes === 1 ? "דקת קריאה" : `${minutes} דקות קריאה`;
}

// These are discovery hints only. A saved link or an editor-supplied reference
// must still be resolved by the stricter, unambiguous resolveEntry above.
const searchAliases = new Map(Object.entries({
  "agach": ["אגח", "אגחים", "אגרות חוב", "אגרת חוב", "bonds"],
  "tamag": ["תמג", "gdp"],
  "ribit-deribit": ["ריבית על ריבית", "ריבית דה ריבית", "ריבית מצטברת", "compound interest"],
  "inflatzia": ["אינפלצייה", "inflation"],
  "mania": ["מניה", "מניות", "stock"],
  "mehu-madad": ["מדד", "מדדים"],
  "pension": ["קרן פנסיה", "קרנות פנסיה"],
  "keren-hishtalmut": ["קרנות השתלמות", "קרן הישתלמות"],
  "kupat-gemel": ["קופות גמל", "קופג"],
  "keren-sal": ["קרנות סל", "etf"],
  "keren-kaspit": ["קרנות כספיות"],
  "sikun-matah": ["שינויי מטח", "סיכון מטבע חוץ"],
  "machpil-revach": ["pe", "מכפיל רווח"],
  "household-current-account": ["עוש", "חשבון עוש", "עובר ושב"],
  "household-overdraft": ["אוברדראפט", "מינוס בבנק"],
  "fin-ipo": ["ipo"],
  "fin-free-cash-flow": ["fcf"],
  "fin-etf-nav-premium": ["nav"],
  "dividend": ["דיווידנד", "דיבידנדים", "dividend"],
}));

const spellings = new Map(Object.entries({
  משכנתא: "משכנתה", משכנתאות: "משכנתה", חסכון: "חיסכון", פקדון: "פיקדון",
  רבית: "ריבית", דרבית: "דריבית", איגרת: "אגרת", איגרות: "אגרות", מנייה: "מניה",
}));
function keywords(text: string) {
  return normalizeSearch(text).split(" ").map(word => spellings.get(word) ?? word).join(" ");
}

function searchQuery(text: string) {
  return keywords(text).replace(/^(?:מה זה|מה זאת|מהו|מהי|מהם|מהן|איך מחשבים|כיצד מחשבים) /, "");
}

function indexEntry(entry: Entry) {
  const title = keywords(entry.title);
  const baseTitle = searchQuery(entry.title.replace(/\s*\([^)]+\)\s*$/, ""));
  const aliases = [...new Set([baseTitle, ...(entry.aliases ?? []).map(keywords),
    ...(searchAliases.get(entry.slug) ?? []).map(keywords)])].filter(alias => alias && alias !== title);
  const tags = topicTags(entry.tags).map(keywords);
  const body = entry.searchText ?? normalizeSearch(`${explanationParts(entry).explanation} ${entry.whyImportant} ${entry.example}`);
  return {
    title, aliases, tags,
    heading: " " + [title, ...aliases].join(" ") + " ",
    topics: " " + tags.join(" ") + " ",
    summary: " " + keywords(entry.shortDescription) + " ",
    body: " " + body + " ",
  };
}

// Entries are immutable. A refreshed revision receives a new object and index.
const records = new WeakMap<Entry, ReturnType<typeof indexEntry>>();
function recordFor(entry: Entry) {
  let record = records.get(entry);
  if (!record) {
    record = indexEntry(entry);
    records.set(entry, record);
  }
  return record;
}

const collator = new Intl.Collator("he");
export function searchEntries(entries: Entry[], query: string) {
  const term = searchQuery(query);
  if (!term) return entries;
  const allowPrefix = term.length !== 2 || (!["מס", "סל"].includes(term) &&
    !entries.some(entry => recordFor(entry).heading.includes(" " + term + " ")));
  const words = [...new Set(term.split(" "))].map(word => ({
    full: " " + word + " ",
    start: " " + word,
    // Hebrew articles and prepositions attach directly to a noun. Never use
    // arbitrary substring matches (מס should not match מסגרת or מסלול).
    prefixes: /^[א-ת]{3,}$/.test(word) ? ["ה", "ב", "ל", "מ", "ו"].map(p => " " + p + word + " ") : [],
    partial: word.length >= 3 || (word === term && allowPrefix),
  }));
  const ranked: {entry: Entry; score: number}[] = [];
  for (const entry of entries) {
    const { title, aliases, heading, topics, summary, body, tags } = recordFor(entry);
    let score = 0;
    for (const {full, start, prefixes, partial} of words) {
      if (heading.includes(full)) score += 40;
      else if (prefixes.some(prefixed => heading.includes(prefixed))) score += 32;
      else if (partial && heading.includes(start)) score += 28;
      else if (topics.includes(full)) score += 20;
      else if (summary.includes(full) || prefixes.some(prefixed => summary.includes(prefixed))) score += 8;
      else if (body.includes(full) || prefixes.some(prefixed => body.includes(prefixed))) score += 1;
      else {score = 0; break;}
    }
    if (title === term) score = 1000;
    else if (aliases.includes(term)) score = 900;
    else if (title.startsWith(term + " ")) score += 300;
    else if (heading.includes(" " + term + " ")) score += 200;
    else if (allowPrefix && title.startsWith(term)) score = Math.max(score, 140);
    else if (allowPrefix && aliases.some(alias => alias.startsWith(term))) score = Math.max(score, 130);
    else if (tags.includes(term)) score += 80;
    if (score) ranked.push({entry, score});
  }
  return ranked.sort((a,b) => b.score-a.score || a.entry.title.length-b.entry.title.length ||
    collator.compare(a.entry.title,b.entry.title)).map(item=>item.entry);
}

// Count adjacent transpositions as a single typo. The length guard keeps
// cost bounded even if someone pastes a whole paragraph into the search box.
function closeDistance(a: string, b: string, limit: number) {
  if (Math.abs(a.length - b.length) > limit) return Infinity;
  let previous = Array.from({length:b.length+1}, (_,j)=>j);
  let before = previous;
  for (let i=1; i<=a.length; i++) {
    const row = [i];
    let best = i;
    for (let j=1; j<=b.length; j++) {
      let value = Math.min(previous[j]+1, row[j-1]+1, previous[j-1]+Number(a[i-1]!==b[j-1]));
      if (i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) value = Math.min(value,before[j-2]+1);
      row.push(value);
      best = Math.min(value,best);
    }
    if (best>limit) return Infinity;
    before=previous;
    previous=row;
  }
  return previous[b.length];
}

/** Alternatives for an empty result set only, never silently substituted. */
export function nearbyEntries(entries: Entry[], query: string) {
  const term = searchQuery(query);
  if (term.length < 4 || term.length > 48) return [];
  const limit = term.length >= 9 ? 2 : 1;
  return entries.map(entry => {
    const {title,aliases}=recordFor(entry);
    const distance = Math.min(...[title, ...aliases].map(candidate => closeDistance(term,candidate,limit)));
    return {entry,distance};
  }).filter(item=>item.distance<=limit)
    .sort((a,b)=>a.distance-b.distance || collator.compare(a.entry.title,b.entry.title))
    .slice(0,3).map(item=>item.entry);
}
