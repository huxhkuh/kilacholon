import { z } from "zod";
import type { Entry } from "@/data/content";
import { isStubEntry, isTopicRequest } from "@/lib/entry-search";

export type QuickKind = "example" | "source" | "fix";
const draftSchema = z.object({
  text: z.string().max(500), url: z.string().max(2048), before: z.string().max(500),
});
export type QuickDraft = z.infer<typeof draftSchema>;

// Independent of the full editor, of other articles and of the other two actions.
export const quickKey = (slug: string, kind: QuickKind) =>
  "michlchala:quick:v1:" + encodeURIComponent(slug) + ":" + kind;

export function readQuickDraft(key: string): QuickDraft {
  try {
    const saved = draftSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
    if (saved.success) return saved.data;
  } catch { /* The form also works without browser storage. */ }
  return { text: "", url: "", before: "" };
}

export function saveQuickDraft(key: string, draft: QuickDraft): boolean {
  try {
    if (draft.text || draft.before || draft.url) localStorage.setItem(key, JSON.stringify(draft));
    else localStorage.removeItem(key);
    return true;
  } catch { return false; }
}

export function clearQuickDraft(key: string, sent: QuickDraft) {
  try {
    // Another tab may have already started a new draft.
    if (localStorage.getItem(key) === JSON.stringify(sent)) localStorage.removeItem(key);
  } catch { /* A storage failure cannot undo a successful submission. */ }
}

export function canContribute(entry: Entry) {
  return !entry.contentFile && !isTopicRequest(entry) && !!entry.fullDescription.trim() &&
    !!entry.shortDescription.trim() && !!entry.title.trim() && !!entry.category.trim();
}

function sourceUrl(value: string) {
  if (!/^https?:\/\/[^/]/i.test(value) || /[\s<>[\]\\]/.test(value)) return;
  try {
    const url = new URL(value);
    if (!url.username && !url.password) return url;
  } catch { /* Invalid web address. */ }
}

const labels = { example: "הוספת דוגמה קצרה", source: "הוספת מקור", fix: "תיקון נקודתי" };

export function proposeChange(entry: Entry, kind: QuickKind, draft: QuickDraft) {
  if (!canContribute(entry)) return { error: "כדי לשלוח הצעה צריך לטעון את הערך המלא." };
  const { fullDescription: body, shortDescription: intro } = entry;
  const text = draft.text.trim();
  let content = body;
  let summary = intro;
  if (kind === "fix") {
    const before = draft.before.trim();
    if (!before || !text || before === text) return { error: "צריך לציין את הנוסח הקיים ואת התיקון המוצע." };
    const matched = [intro, body].filter(field => field.includes(before));
    if (!matched.length) return { error: "הנוסח לא נמצא. אפשר להעתיק אותו מהתקציר או מגוף הערך, או לעבור לעורך המלא." };
    if (matched.length !== 1 || matched[0].indexOf(before) !== matched[0].lastIndexOf(before)) {
      return { error: "הנוסח מופיע כמה פעמים. כדאי להוסיף מילים מסביבו בשני השדות." };
    }
    // Use a callback so symbols such as $& in the replacement remain literal.
    if (intro.includes(before)) summary = intro.replace(before, () => text);
    else content = body.replace(before, () => text);
  } else {
    let addition: string;
    if (kind === "example") {
      if (!text) return { error: "מה הדוגמה שעזרה לך להבין את הנושא?" };
      if (body.includes(text) || entry.example?.includes(text)) return { error: "הדוגמה כבר מופיעה בערך." };
      addition = "'''דוגמה נוספת''' · " + text.replace(/[\r\n]+/g, " ");
    } else {
      // The wiki renderer recognizes lower-case schemes, including in pasted links.
      const url = draft.url.trim().replace(/^https?:/i, protocol => protocol.toLowerCase());
      const parsed = sourceUrl(url);
      if (!parsed) return { error: "צריך קישור מלא ותקין שמתחיל ב־https:// או ב־http://." };
      if (/[[\]\r\n]/.test(text)) return { error: "יש לכתוב את שם המקור בלי סוגריים מרובעים." };
      const urls = [...(entry.sources ?? []).map(s => s.url), ...(body.match(/https?:\/\/[^\s\]<>]+/gi) ?? [])];
      if (urls.some(value => sourceUrl(value)?.href === parsed.href)) return { error: "הקישור הזה כבר מופיע בערך." };
      // Preserve the exact supplied path, query parameters and fragment for WikiText.
      addition = "'''מקור נוסף''' · [" + url + " " + (text || parsed.hostname) + "]";
    }
    // The reader hides a legacy tail of expansion prompts on short articles.
    const prompts = isStubEntry(entry) ? body.search(/^## (?:נושאים להרחבת הערך|שאלות להרחבה|כיווני הרחבה)\s*$/m) : -1;
    content = prompts > 0
      ? body.slice(0, prompts) + "\n\n" + addition + "\n\n" + body.slice(prompts)
      : body + "\n\n" + addition;
  }
  const tags = isStubEntry(entry) && !entry.tags.includes("קצרמר") ? [...entry.tags, "קצרמר"] : entry.tags;
  return { revision: {
    title: entry.title, category: entry.category, entry_slug: entry.slug,
    content, summary, tags, change_summary: labels[kind], is_new_entry: false,
  } };
}
