import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import Layout from "@/components/Layout";
import { getEntry, type Entry } from "@/data/content";
import { useAuth } from "@/hooks/useAuth";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { supabase } from "@/integrations/supabase/client";
import { readerSummary } from "@/lib/entry-search";
import {
  canContribute, clearQuickDraft, proposeChange, quickKey, readQuickDraft, saveQuickDraft,
  type QuickDraft, type QuickKind,
} from "@/lib/quick-contribution";
import "./quick-contribution.css";

const actions = {
  example: { title: "הוספת דוגמה", hint: "איזה מקרה מהחיים עזר לך להבין את הנושא? גם משפט אחד מספיק." },
  source: { title: "הוספת מקור", hint: "כדאי לקשר ישירות לפרסום שמבסס טענה בערך, למשל נתון רשמי או מחקר." },
  fix: { title: "תיקון קטן", hint: "אפשר לתקן טעות בתקציר או בגוף הערך. לשינוי בכמה מקומות כדאי לעבור לעורך המלא." },
};

export default function QuickContribution({slug, kind}: {slug: string; kind: QuickKind}) {
  const { entries, isLoading, isCommunityLoading, catalogError, communityError, retry } = usePublishedEntries(slug);
  const entry = getEntry(slug, entries);
  const path = encodeURIComponent(slug);

  return <Layout>
    <div className="quick-page" dir="rtl">
      <Link className="quick-back" to={"/entry/" + path}><ArrowRight aria-hidden="true" />{entry?.title ?? "חזרה לערך"}</Link>
      <h1>{actions[kind].title}</h1>
      {isLoading || isCommunityLoading ? <p role="status">טוענים את הגרסה האחרונה…</p>
        : catalogError || communityError ? <div role="alert">
          <p>לא הצלחנו לטעון את הגרסה המלאה. אפשר לנסות שוב.</p>
          <button type="button" onClick={retry}>ניסיון נוסף</button>
        </div>
        : !entry || !canContribute(entry) ? <p role="alert">
          הערך לא זמין כרגע לעריכה קצרה. {entry && <Link to={"/edit/" + path}>פתיחת העורך המלא</Link>}
        </p>
        : <QuickForm entry={entry} kind={kind} />}
    </div>
  </Layout>;
}

function QuickForm({entry, kind}: {entry: Entry; kind: QuickKind}) {
  const {user, loading} = useAuth();
  const navigate = useNavigate();
  const key = quickKey(entry.slug, kind);
  const edit = "/edit/" + encodeURIComponent(entry.slug);
  const auth = "/auth?returnTo=" + encodeURIComponent(edit + "?quick=" + kind);
  const [draft, setDraft] = useState(() => readQuickDraft(key));
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [stale, setStale] = useState(false);

  function update(change: Partial<QuickDraft>) {
    const next = {...draft, ...change};
    setDraft(next);
    setError("");
    setStorageBlocked(!saveQuickDraft(key, next));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || sent || loading || stale) return;
    const result = proposeChange(entry, kind, draft);
    if (!result.revision) { setError(result.error); return; }
    if (!user) {
      if (!saveQuickDraft(key, draft)) { setStorageBlocked(true); return; }
      navigate(auth);
      return;
    }

    setBusy(true);
    setError("");
    try {
      // The catalog may be cached. Never submit a complete replacement based on
      // an older article if a newer revision was published while writing.
      const latest = await supabase.from("entry_revisions")
        .select("title, category, summary, content, tags")
        .eq("entry_slug", entry.slug).eq("status", "approved")
        .order("created_at", {ascending: false}).order("id", {ascending: false}).limit(1);
      if (latest.error) throw latest.error;
      const current = latest.data?.[0];
      if (!!current !== !!entry.communityRevision || (current && (
        current.content !== entry.fullDescription || readerSummary(current.summary) !== entry.shortDescription ||
        current.title !== entry.title || current.category !== entry.category ||
        JSON.stringify(current.tags ?? []) !== JSON.stringify(entry.tags)
      ))) {
        setStale(true);
        return;
      }
      const {error: failure} = await supabase.from("entry_revisions").insert({
        ...result.revision,
        summary: current && result.revision.summary === entry.shortDescription ? current.summary : result.revision.summary,
        author_id: user.id, status: "pending",
      });
      if (failure) throw failure;
      clearQuickDraft(key, draft);
      setSent(true);
    } catch {
      setError("השליחה לא הצליחה. ההצעה עדיין כאן ואפשר לנסות שוב.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <div className="quick-thanks" role="status">
    <CheckCircle2 aria-hidden="true"/>
    <h2>תודה! ההצעה נשלחה לבדיקה.</h2>
    <p>אם ההצעה תאושר, השינוי יפורסם בערך ושם התצוגה שלך יופיע ברשימת התורמים.</p>
    <Link to={"/entry/" + encodeURIComponent(entry.slug)}>חזרה לערך</Link>
  </div>;

  return <>
    <p>{actions[kind].hint}</p>
    <form noValidate onSubmit={submit}>
      <fieldset disabled={busy}>
        {kind === "source" && <label>
          קישור למקור
          <input dir="ltr" type="url" required maxLength={2048} placeholder="https://…"
            value={draft.url} onChange={e => update({url: e.target.value})}/>
        </label>}
        {kind === "fix" && <>
          <details>
            <summary>הצגת הנוסח הקיים להעתקה</summary>
            <div>{entry.shortDescription}{"\n\n"}{entry.fullDescription}</div>
          </details>
          <label>מה כתוב עכשיו?
            <textarea required maxLength={500} rows={2} placeholder="מעתיקים את הקטע בדיוק כפי שהוא מופיע בערך"
              value={draft.before} onChange={e => update({before: e.target.value})}/>
          </label>
        </>}
        {kind === "source" ? <label>שם הפרסום (רשות)
          <input maxLength={140} placeholder="אם משאירים ריק, יופיע שם האתר"
            value={draft.text} onChange={e => update({text: e.target.value})}/>
        </label> : <label>{kind === "fix" ? "מה הנוסח המוצע?" : "הדוגמה שלך"}
          <textarea required maxLength={500} rows={kind === "fix" ? 2 : 4}
            value={draft.text} onChange={e => update({text: e.target.value})}/>
        </label>}
        <small>כותבים במילים שלנו, בלי פרטים אישיים או פרסומות. כל הצעה עוברת בדיקה לפני פרסום.</small>
        {storageBlocked ? <p role="alert">הדפדפן חוסם שמירת טיוטות. לפני היציאה יש להעתיק את הטקסט.
          {!user && <> <Link to={auth}>העתקתי, אפשר להמשיך לכניסה</Link></>}</p>
          : <small>{draft.text || draft.before || draft.url ? "הטיוטה נשמרה במכשיר הזה." : "הטיוטה תישמר במכשיר הזה."}
            {!user && !loading && " אחרי הכניסה חוזרים לכאן לאישור השליחה."}</small>}
        {error && <p role="alert">{error}</p>}
        {stale && <p role="alert">פורסמה גרסה חדשה. יש לרענן את העמוד ולבדוק את ההצעה שוב לפני השליחה.
          {" "}<button type="button" onClick={() => window.location.reload()}>רענון העמוד</button></p>}
        <div className="quick-actions">
          <button className="quick-primary" type="submit" disabled={loading || stale || busy}>
            {busy ? "שולחים…" : user ? "שליחה לבדיקה" : "כניסה והמשך לשליחה"}
          </button>
          <Link to={edit}>לעורך המלא</Link>
        </div>
      </fieldset>
    </form>
  </>;
}
