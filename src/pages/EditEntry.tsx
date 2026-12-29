import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Save, Eye, AlertTriangle, BookOpen, Sparkles, CheckCircle2, Circle } from "lucide-react";
import WritingField from "@/components/WritingField";
import QuickContribution from "@/components/QuickContribution";
import { isTopicRequest, isStubEntry as hasShortStatus, topicTags, resolveEntry, TOPIC_SUMMARY, TOPIC_CONTENT } from "@/lib/entry-search";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import WikiText from "@/components/wiki/WikiText";
import { useAuth } from "@/hooks/useAuth";
import { usePublishedEntries } from "@/hooks/usePublishedEntries";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { categories, getEntry } from "@/data/content";
import { cn } from "@/lib/utils";
import { readDraft, writeDraft, removeDraft, type EditDraft } from "@/lib/edit-drafts";

type Mode = "edit" | "preview";

export default function EditEntry() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const quick = params.get("quick");
  if (slug && (quick === "example" || quick === "source" || quick === "fix")) {
    return <QuickContribution key={slug + ":" + quick} slug={slug} kind={quick} />;
  }
  const topic = !slug && params.get("topic") === "1";
  return <Editor key={topic ? "/topic" : slug} isStub={topic} />;
}

function Editor({ isStub }: { isStub: boolean }) {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { entries: publishedEntries, isLoading: catalogLoading, isCommunityLoading, catalogError, communityError, retry } = usePublishedEntries(slug);

  const existing = getEntry(slug, publishedEntries);
  const isNew = !slug;
  // A topic suggestion must not overwrite an article in progress.
  const draftId = isStub ? "/topic" : slug;
  const localDraft = useMemo(() => readDraft(draftId), [draftId]);
  const authPath = `/auth?returnTo=${encodeURIComponent(slug ? `/edit/${slug}` : isStub ? "/edit?topic=1" : "/edit")}`;
  const guestDraftMode = isNew && !user && searchParams.get("draft") === "1";

  const [title, setTitle] = useState(existing?.title ?? localDraft?.title ?? "");
  const [category, setCategory] = useState(existing?.category ?? localDraft?.category ?? categories[0]?.slug ?? "");
  const [summary, setSummary] = useState(existing?.shortDescription ?? localDraft?.summary ?? "");
  const [content, setContent] = useState(existing?.fullDescription ?? localDraft?.content ?? "");
  const [tagsRaw, setTagsRaw] = useState(topicTags(localDraft?.tagsRaw.split(",").map(t => t.trim()) ?? existing?.tags ?? []).join(", "));
  const [changeSummary, setChangeSummary] = useState(localDraft?.changeSummary ?? "");
  const [mode, setMode] = useState<Mode>("edit");
  const [submitting, setSubmitting] = useState(false);
  const [creatingStub, setCreatingStub] = useState(false);

  // ---------- Stub expansion workflow ----------
  const isStubEntry = !!existing && (hasShortStatus(existing) || isTopicRequest(existing));
  const [expandMode, setExpandMode] = useState(localDraft?.expandMode ?? false);
  const [defField, setDefField] = useState(localDraft?.defField ?? "");
  const [explField, setExplField] = useState(localDraft?.explField ?? "");
  const [exField, setExField] = useState(localDraft?.exField ?? "");
  const [draftState, setDraftState] = useState<"saved" | "error" | null>(null);
  const [signInBlocked, setSignInBlocked] = useState(false);
  const [editorInitialized, setEditorInitialized] = useState(isNew);
  const submitted = useRef(false);
  const initializedSlug = useRef<string | null>(null);

  // Minimum chars for each required expansion field
  const MIN_DEF = 20;
  const MIN_EXPL = 80;
  const MIN_EX = 30;

  const defOk = defField.trim().length >= MIN_DEF;
  const explOk = explField.trim().length >= MIN_EXPL;
  const exOk = exField.trim().length >= MIN_EX;
  const completed = [defOk, explOk, exOk].filter(Boolean).length;
  const progressPct = Math.round((completed / 3) * 100);

  useEffect(() => {
    if (catalogLoading || isCommunityLoading || catalogError || existing?.contentFile || !existing || initializedSlug.current === existing.slug) return;
    initializedSlug.current = existing.slug;
    setTitle(localDraft?.title ?? existing.title);
    setCategory(localDraft?.category ?? existing.category);
    const waiting = isTopicRequest(existing);
    setSummary(localDraft?.summary ?? (waiting ? "" : existing.shortDescription));
    setContent(localDraft?.content ?? (waiting ? "" : existing.fullDescription));
    setTagsRaw(topicTags(localDraft?.tagsRaw.split(",").map(t => t.trim()) ?? existing.tags).join(", "));
    if (!localDraft) {
      setExpandMode(isStubEntry);
      if (isStubEntry && !waiting) {
        setDefField(existing.shortDescription);
        setExplField(existing.fullDescription);
      }
    }
    setEditorInitialized(true);
  }, [catalogLoading, isCommunityLoading, catalogError, existing, localDraft, isStubEntry]);

  useEffect(() => {
    document.title = isNew ? (isStub ? "הצעת נושא לכתיבה — מיכלכלה" : "כתיבת ערך חדש — מיכלכלה") : `הצעת שיפור ל${existing?.title ?? "ערך"} — מיכלכלה`;
  }, [isNew, existing, isStub]);

  useEffect(() => {
    if (!authLoading && !user && !guestDraftMode) navigate(authPath);
  }, [authLoading, user, guestDraftMode, navigate, authPath]);

  const currentDraft = useMemo<EditDraft>(() => ({ title, category, summary, content, tagsRaw, changeSummary, isStub, defField, explField, exField, expandMode }), [title, category, summary, content, tagsRaw, changeSummary, isStub, defField, explField, exField, expandMode]);

  function saveBeforeSignIn(event: React.MouseEvent<HTMLAnchorElement>) {
    if (writeDraft(draftId, currentDraft)) return;
    event.preventDefault();
    setDraftState("error");
    setSignInBlocked(true);
  }

  useEffect(() => {
    if (catalogLoading || isCommunityLoading || !editorInitialized || (!isNew && !existing) || submitted.current) return;
    // Also persist changes that are still pending when the editor unmounts.
    const persist = () => {
      if (submitted.current) return;
      const ok = writeDraft(draftId, currentDraft);
      setDraftState(ok ? 'saved' : 'error');
    };
    const timer = window.setTimeout(persist, 600);
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!writeDraft(draftId, currentDraft)) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => { window.clearTimeout(timer); window.removeEventListener('beforeunload', beforeUnload); persist(); };
  }, [currentDraft, draftId, catalogLoading, isCommunityLoading, editorInitialized, isNew, existing]);

  function slugify(t: string) {
    return t.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9\u0590-\u05FF-]/g, "");
  }

  // Create a new stub entry on the fly and return its slug
  async function createStubInline(rawTitle: string): Promise<{ slug: string; title: string } | null> {
    if (!user) { navigate(authPath); return null; }
    const t = rawTitle.trim();
    if (!t) return null;
    const newSlug = slugify(t);
    if (!newSlug) { toast.error("שם הערך לא תקין"); return null; }
    const match = resolveEntry(publishedEntries, t) ?? resolveEntry(publishedEntries, newSlug);
    if (match) {
      toast.message("מצאנו את המושג במיכלכלה והוספנו קישור.");
      return match;
    }
    setCreatingStub(true);
    const { error } = await supabase.from("entry_revisions").insert({
      entry_slug: newSlug,
      title: t,
      category,
      summary: TOPIC_SUMMARY,
      content: TOPIC_CONTENT,
      tags: ["קצרמר"],
      change_summary: "הצעת נושא לכתיבה",
      is_new_entry: true,
      author_id: user.id,
    });
    setCreatingStub(false);
    if (error) { toast.error("שליחת הנושא נכשלה. " + error.message); return null; }
    toast.success(`הנושא ״${t}״ נשלח לבדיקת עורך.`);
    return { slug: newSlug, title: t };
  }

  // ---------- Submit ----------
  async function handleSubmit() {
    if (!user && guestDraftMode) {
      const saved = writeDraft(draftId, currentDraft);
      if (saved) toast.success("הטיוטה נשמרה במכשיר הזה. התחברו כשתרצו לשלוח אותה לבדיקה.");
      else toast.error("הדפדפן חסם שמירה מקומית. העתיקו את הטקסט לפני סגירת העמוד.");
      return;
    }
    // Stub expansion submission
    if (expandMode) {
      if (!user) { navigate(authPath); return; }
      if (!defOk || !explOk || !exOk) {
        toast.error("נא למלא את שלושת השדות (הגדרה, הסבר, דוגמה) באורך המינימלי");
        return;
      }
      if (!changeSummary.trim()) {
        toast.error("כתבו בקצרה מה הוספתם או שיניתם.");
        return;
      }
      const slugForSave = slug;
      const compiledContent = `## הגדרה\n\n${defField.trim()}\n\n## הסבר\n\n${explField.trim()}\n\n## דוגמה\n\n${exField.trim()}`;
      const compiledSummary = defField.trim().slice(0, 280);
      const cleanedTags = Array.from(new Set(
        topicTags(tagsRaw.split(",").map(t => t.trim()).filter(Boolean))
      ));

      setSubmitting(true);
      const { error } = await supabase.from("entry_revisions").insert({
        entry_slug: slugForSave,
        title: title.trim() || existing?.title || slugForSave,
        category,
        summary: compiledSummary,
        content: compiledContent,
        tags: cleanedTags,
        change_summary: `השלמת הערך — ${changeSummary.trim()}`,
        is_new_entry: false,
        author_id: user.id,
      });
      setSubmitting(false);
      if (error) { toast.error("שגיאה בשליחה: " + error.message); return; }
      submitted.current = true;
      removeDraft(draftId);
      toast.success("ההרחבה נשלחה לבדיקת עורך. תודה!");
      navigate(`/entry/${slugForSave}`);
      return;
    }

    if (isStub && isNew) {
      if (!title.trim() || !category) {
        toast.error("כתבו שם לנושא ובחרו תחום.");
        return;
      }
    } else {
      if (!title.trim() || !summary.trim() || !content.trim() || !category) {
        toast.error("מלאו את הכותרת, התחום, התקציר ותוכן הערך.");
        return;
      }
      if (!changeSummary.trim()) {
        toast.error("כתבו בקצרה מה הוספתם או שיניתם.");
        return;
      }
    }

    const slugForSave = isNew
      ? title.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9\u0590-\u05FF-]/g, "")
      : slug;

    if (isNew && (!slugForSave || resolveEntry(publishedEntries, title) || resolveEntry(publishedEntries, slugForSave))) {
      toast.error('ערך בשם הזה כבר קיים, או שהכותרת אינה תקינה. חפשו אותו במילון לפני יצירת ערך חדש.');
      return;
    }

    const tags = topicTags(tagsRaw.split(",").map(t => t.trim()).filter(Boolean));
    // A correction alone does not promote a short explanation to a complete article.
    const preserveShort = existing && hasShortStatus(existing) && !isTopicRequest(existing);
    const effectiveTags = Array.from(new Set(isStub || preserveShort ? [...tags, "קצרמר"] : tags));

    if (!user) {
      const saved = writeDraft(draftId, currentDraft);
      if (saved) toast.success("הטיוטה נשמרה במכשיר הזה. התחברו כשתרצו לשלוח אותה לבדיקה.");
      else toast.error("הדפדפן חסם שמירה מקומית. העתיקו את הטקסט לפני סגירת העמוד.");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from("entry_revisions").insert({
      entry_slug: slugForSave,
      title: title.trim(),
      category,
      summary: isStub ? TOPIC_SUMMARY : summary.trim(),
      content: isStub ? TOPIC_CONTENT : content.trim(),
      tags: effectiveTags,
      change_summary: isStub ? "הצעת נושא לכתיבה" : changeSummary.trim(),
      is_new_entry: isNew,
      author_id: user.id,
    });
    setSubmitting(false);

    if (error) { toast.error("שגיאה בשליחה: " + error.message); return; }
    submitted.current = true;
    removeDraft(draftId);
    toast.success(isStub ? "הנושא נשלח לבדיקת עורך." : "ההצעה נשלחה לבדיקת עורך. תודה!");
    navigate(isNew ? "/" : `/entry/${slug}`);
  }

  const writing = { entries: publishedEntries, suggest: createStubInline, busy: creatingStub, guest: !user };
  const actionName = isStub ? "הצעת נושא לכתיבה" : isNew ? "כתיבת ערך חדש" : expandMode ? "השלמת הערך" : "הצעת שיפור";

  if (authLoading || catalogLoading || isCommunityLoading || (!isNew && existing && !editorInitialized && !catalogError)) return <Layout><div className="container py-24 text-center text-muted-foreground">טוען…</div></Layout>;

  if (catalogError || (!isNew && !existing)) return <Layout><div className="container py-16"><h1>הערך אינו זמין לעריכה</h1><p>התוכן לא נטען; הטיוטה המקומית נשמרת ללא שינוי.</p><Button onClick={retry}>ניסיון נוסף</Button><Button asChild variant="outline"><Link to="/dictionary">למילון</Link></Button></div></Layout>;

  return (
    <Layout>
      <div className="container py-8 md:py-10 max-w-5xl">
        {communityError && <div role="status" className="mb-5 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">לא הצלחנו לטעון את העריכות הקהילתיות. העורך מציג את הטיוטה המקומית, אם נשמרה, או את גרסת הבסיס. אפשר להמשיך לכתוב; לפני השליחה כדאי לוודא שלא פורסמה גרסה חדשה יותר.</div>}
        {/* breadcrumb */}
        <nav className="text-sm text-muted-foreground mb-4 flex items-center gap-1.5 flex-wrap">
          <Link to="/" className="hover:text-primary">ראשי</Link>
          <ArrowRight className="h-3.5 w-3.5" />
          {!isNew && existing && (
            <>
              <Link to={`/entry/${slug}`} className="hover:text-primary">{existing.title}</Link>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
          <span className="text-foreground/80">{actionName}</span>
        </nav>

        {/* Header */}
        <header className="mb-6 pb-5 border-b border-border">
          {guestDraftMode && (
            <div className="mb-5 rounded-xl bg-secondary/55 border border-border p-4 flex items-start justify-between gap-3 flex-wrap">
              <p className="text-sm text-foreground/85 m-0">
                אפשר להתחיל לכתוב כאן. נבקש מכם להיכנס לחשבון לפני השליחה לבדיקה.
              </p>
              <Button asChild size="sm" variant="outline">
                <Link to={authPath} onClick={saveBeforeSignIn}>התחברות לשליחה</Link>
              </Button>
              {signInBlocked && draftState === "error" && (
                <p role="alert" className="w-full text-sm text-foreground m-0">
                  לא הצלחנו לשמור את הטיוטה. העתיקו את הטקסט למקום בטוח והדביקו אותו בעורך אחרי ההתחברות.{" "}
                  <Link to={authPath} className="underline font-medium">העתקתי את הטקסט, אפשר להמשיך להתחברות</Link>
                </p>
              )}
            </div>
          )}
          <h1 className="heading-display text-3xl md:text-4xl text-primary leading-tight">
            {isNew ? actionName : `${actionName} — ${existing?.title}`}
          </h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {isStub ? "כתבו את שם המושג ובחרו תחום. לאחר האישור, הנושא יוצג לכותבים שמחפשים על מה לכתוב." : "כתבו בשפה פשוטה ומכובדת. לפני הפרסום עורך יקרא את ההצעה."}
          </p>

          {/* Stub detected — offer expansion mode toggle */}
          {isStubEntry && (
            <div className="mt-4 rounded-xl bg-gold/10 border border-gold/40 p-4 flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-gold-deep mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-sm font-medium text-foreground/90 m-0">
                    {expandMode ? "הוסיפו הגדרה, הסבר ודוגמה. אפשר גם להציע תיקון נקודתי." : "אפשר לתקן את הנוסח כאן או להשלים את הערך בשלושה שלבים."}
                  </p>
                  <Button
                    size="sm"
                    variant={expandMode ? "outline" : "default"}
                    onClick={() => setExpandMode(m => !m)}
                  >
                    {expandMode ? "מעבר לעריכה חופשית" : "השלמת הערך"}
                  </Button>
                </div>
                {expandMode && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-foreground/80 mb-1.5">
                      <span>התקדמות בכתיבה</span>
                      <span className="font-medium">{completed}/3 שדות הושלמו</span>
                    </div>
                    <Progress value={progressPct} className="h-2 bg-background" />
                  </div>
                )}
              </div>
            </div>
          )}
        </header>

        <p role="status" className="mb-4 text-sm text-muted-foreground">{draftState === 'saved' ? 'הטיוטה נשמרה אוטומטית במכשיר הזה.' : draftState === 'error' ? 'השמירה המקומית חסומה. העתיקו את הטקסט לפני יציאה מהעמוד.' : 'הטיוטה תישמר אוטומטית במכשיר הזה.'}</p>

        {isNew && <nav aria-label="בחירת מסלול כתיבה" className="mb-6 flex w-fit flex-wrap gap-1 rounded-lg bg-secondary p-1">
          {[[false, "כתיבת ערך"], [true, "הצעת נושא לכתיבה"]].map(([topic, caption]) => (
            <Link key={String(caption)} aria-current={topic === isStub ? "page" : undefined}
              className={cn("rounded-md px-3 py-2 text-sm font-medium", topic === isStub ? "bg-primary text-primary-foreground" : "text-primary hover:bg-background")}
              to={topic ? "/edit?draft=1&topic=1" : "/edit?draft=1"}>{caption}</Link>
          ))}
        </nav>}
        {!isStub && (
        <div className="border-b border-border flex items-center gap-1 mb-6">
          {([
            { id: "edit", label: "עריכה", icon: BookOpen },
            { id: "preview", label: "תצוגה מקדימה", icon: Eye },
          ] as const).map(t => (
            <button
              key={t.id}
              aria-pressed={mode === t.id}
              onClick={() => setMode(t.id)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
                mode === t.id
                  ? "border-primary text-primary bg-primary/5"
                  : "border-transparent text-muted-foreground hover:text-primary hover:bg-secondary/40"
              )}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>)}

        {mode === "edit" && expandMode ? (
          /* ===================== STUB EXPANSION MODE ===================== */
          <div className="grid lg:grid-cols-[1fr_280px] gap-6">
            <div className="space-y-5 min-w-0">
              <ExpandField
                index={1}
                title="הגדרה"
                helper="משפט אחד או שניים שמסבירים בקצרה מהו הערך. כתבו כאילו אתם עונים למישהו ששואל 'מה זה?'"
                value={defField}
                onChange={setDefField}
                placeholder="לדוגמה: קרן השתלמות היא מכשיר חיסכון לטווח בינוני המוכר על ידי המעסיק והעובד..."
                minChars={MIN_DEF}
                ok={defOk}
                rows={3}
              />
              <ExpandField
                index={2}
                title="הסבר"
                helper="הסבירו איך המושג פועל, איפה פוגשים אותו ובאילו מקרים הוא חשוב."
                value={explField}
                onChange={setExplField}
                placeholder="הסבירו בצורה רחבה יותר את הערך, עקרונות הפעולה, מי משתמש בו ומתי..."
                minChars={MIN_EXPL}
                ok={explOk}
                rows={8}
                customInput={<WritingField {...writing} compact id="expand-2" label="הסבר" value={explField} onChange={setExplField} />}
              />
              <ExpandField
                index={3}
                title="דוגמה"
                helper="דוגמה מספרית או סיפורית מהחיים, שעוזרת להבין את הערך הלכה למעשה."
                value={exField}
                onChange={setExField}
                placeholder="לדוגמה: ראובן מפקיד 1,000 ש&quot;ח בחודש לקרן השתלמות..."
                minChars={MIN_EX}
                ok={exOk}
                rows={5}
              />

              {/* Change summary */}
              <div>
                <Label htmlFor="change-summary" className="mb-1.5 block">מה שיניתם? <span className="text-destructive">*</span></Label>
                <Input
                  id="change-summary"
                  value={changeSummary}
                  onChange={e => setChangeSummary(e.target.value)}
                  placeholder='לדוגמה: "הוספתי דוגמה וקישור למקור"'
                />
              </div>

              {/* Submit */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                <Button asChild variant="ghost"><Link to={`/entry/${slug}`}>ביטול</Link></Button>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <Button variant="outline" onClick={() => { setExpandMode(false); }}>
                    מעבר לעריכה חופשית
                  </Button>
                  <Button onClick={handleSubmit} disabled={submitting || completed < 3}>
                    <Save className="h-4 w-4" /> {submitting ? "שולח…" : "שליחת הרחבה לבדיקה"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Progress sidebar */}
            <aside className="space-y-4">
              <div className="rounded-xl bg-card border border-border p-5 shadow-card sticky top-24">
                <h3 className="font-display font-semibold text-primary mb-3 text-sm uppercase tracking-wider">התקדמות בכתיבה</h3>
                <Progress value={progressPct} className="h-2 mb-4" />
                <ul className="space-y-2.5 text-sm">
                  {[
                    { label: "הגדרה", ok: defOk, min: MIN_DEF, len: defField.trim().length },
                    { label: "הסבר", ok: explOk, min: MIN_EXPL, len: explField.trim().length },
                    { label: "דוגמה", ok: exOk, min: MIN_EX, len: exField.trim().length },
                  ].map(item => (
                    <li key={item.label} className="flex items-center gap-2">
                      {item.ok
                        ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        : <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                      }
                      <span className={cn("font-medium", item.ok ? "text-foreground" : "text-muted-foreground")}>{item.label}</span>
                      <span className="text-xs text-muted-foreground mr-auto">
                        {item.len}/{item.min}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
                  לאחר אישור העורך, ההסבר יופיע במילון תחת ״בהרחבה״.
                </p>
              </div>
            </aside>
          </div>
        ) : mode === "edit" ? (
          <div className="grid lg:grid-cols-[1fr_280px] gap-6">
            <div className="space-y-5 min-w-0">
              {/* Title */}
              <div>
                <Label htmlFor="title" className="mb-1.5 block">{isStub ? "שם הנושא" : "כותרת הערך"}</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="לדוגמה: קרן השתלמות"
                  disabled={!isNew}
                  className="text-lg"
                />
                {!isNew && <p className="text-xs text-muted-foreground mt-1">שם הערך נעול לעריכה.</p>}
              </div>

              {/* Category + Tags */}
              <div className={cn("grid gap-4", !isStub && "sm:grid-cols-2")}>
                <div>
                  <Label htmlFor="category" className="mb-1.5 block">תחום</Label>
                  <select
                    id="category"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </div>
                <div hidden={isStub}>
                  <Label htmlFor="tags" className="mb-1.5 block">תגיות (מופרדות בפסיק)</Label>
                  <Input id="tags" value={tagsRaw} onChange={e => setTagsRaw(e.target.value)} placeholder="חיסכון, פנסיה, מתחילים" />
                </div>
              </div>

              {/* Summary */}
              <div hidden={isStub}>
                <Label htmlFor="summary" className="mb-1.5 block">תקציר (1–3 משפטים)</Label>
                <Textarea
                  id="summary"
                  value={summary}
                  onChange={e => setSummary(e.target.value)}
                  rows={3}
                  placeholder="הסבר קצר של הערך כפי שיופיע בכרטיס ובראש העמוד."
                />
              </div>

              {!isStub && <div>
                <Label htmlFor="content" className="mb-1.5 block">תוכן הערך</Label>
                <WritingField {...writing} id="content" label="תוכן הערך" value={content} onChange={setContent}/>
              </div>}

              {/* Change summary */}
              <div className={cn(isStub && "hidden")}>
                <Label htmlFor="change-summary" className="mb-1.5 block">{isNew ? "מה הוספתם?" : "מה שיניתם?"} <span className="text-destructive">*</span></Label>
                <Input
                  id="change-summary"
                  value={changeSummary}
                  onChange={e => setChangeSummary(e.target.value)}
                  placeholder='לדוגמה: "תיקון נוסח בפסקת היתרונות והוספת קישור לקרן השתלמות"'
                />
                <p className="text-xs text-muted-foreground mt-1">התיאור יופיע ברשימת העדכונים ויעזור לעורך לבדוק את ההצעה.</p>
              </div>

              {/* Submit */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                <Button asChild variant="ghost"><Link to={isNew ? "/" : `/entry/${slug}`}>ביטול</Link></Button>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  {!isStub && <Button variant="outline" onClick={() => setMode("preview")}>
                    <Eye className="h-4 w-4" /> תצוגה מקדימה
                  </Button>}
                  <Button onClick={handleSubmit} disabled={submitting}>
                    <Save className="h-4 w-4" /> {submitting ? "שולח…" : guestDraftMode ? "שמירת טיוטה מקומית" : isStub ? "שליחת הנושא לבדיקה" : "שליחה לבדיקה"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Help sidebar */}
            <aside className="space-y-4">
              <div className="rounded-xl bg-card border border-border p-5 shadow-card">
                <h2 className="font-display font-semibold text-primary mb-3">{isStub ? "לפני שמציעים נושא" : "איך מתחילים?"}</h2>
                {isStub ? <p className="text-sm leading-relaxed">בדקו ב<Link className="underline" to="/dictionary" target="_blank" rel="noopener">מילון המושגים</Link> אם הנושא כבר מופיע בשם אחר.</p> :
                  <ol className="list-decimal pr-4 space-y-2 text-sm leading-relaxed">
                    <li>פתחו בהגדרה קצרה וברורה.</li>
                    <li>המחישו אותה בדוגמה מהחיים.</li>
                    <li>צרפו מקור שאפשר לבדוק.</li>
                  </ol>}
                <Link to="/writing-guide" target="_blank" rel="noopener" className="mt-4 inline-flex text-sm font-semibold text-primary underline underline-offset-4">איך כותבים במיכלכלה</Link>
              </div>
              <div className="rounded-xl bg-gold/10 border border-gold/30 p-4 text-sm leading-relaxed">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-gold-deep mt-0.5 shrink-0" />
                  <p className="text-foreground/85 m-0">
                    שמרו על שפה מכובדת ומותאמת לציבור החרדי. אין לפרסם תוכן שיווקי, פרטים אישיים, או המלצות השקעה ספציפיות.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          /* Preview mode */
          <div className="rounded-xl border border-border bg-card p-6 md:p-8 shadow-card">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-border">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">תצוגה מקדימה</span>
              <Button size="sm" variant="outline" onClick={() => setMode("edit")}>חזרה לעריכה</Button>
            </div>
            <h1 className="heading-display text-3xl md:text-4xl text-primary mb-3">{title || "ללא כותרת"}</h1>
            {expandMode ? (
              <>
                {defField && (
                  <div className="rounded-xl bg-secondary/60 border-r-4 border-gold p-4 mb-5">
                    <p className="text-base leading-[1.85] text-foreground/90 m-0">{defField}</p>
                  </div>
                )}
                <WikiText
                  text={`## הסבר\n\n${explField}\n\n## דוגמה\n\n${exField}`}
                  knownEntries={publishedEntries}
                  className="text-foreground/90 leading-[1.95] text-[17px] whitespace-pre-wrap"
                />
              </>
            ) : (<>{summary && (
              <div className="rounded-xl bg-secondary/60 border-r-4 border-gold p-4 mb-5">
                <p className="text-base leading-[1.85] text-foreground/90 m-0">{summary}</p>
              </div>
            )}
            {content
              ? <WikiText text={content} knownEntries={publishedEntries} className="text-foreground/90 leading-[1.95] text-[17px] whitespace-pre-wrap" />
              : <p className="text-muted-foreground italic">אין עדיין תוכן להצגה.</p>
            }</>)}
          </div>
        )}
      </div>
    </Layout>
  );
}

function ExpandField({
  index, title, helper, value, onChange, placeholder, minChars, ok, rows, customInput,
}: {
  index: number;
  title: string;
  helper: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  minChars: number;
  ok: boolean;
  rows: number;
  customInput?: React.ReactNode;
}) {
  const len = value.trim().length;
  return (
    <div className={cn(
      "rounded-xl border p-4 transition-colors",
      ok ? "border-emerald-600/40 bg-emerald-50/40 dark:bg-emerald-950/20" : "border-border bg-card"
    )}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className={cn(
          "inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-bold",
          ok ? "bg-emerald-600 text-white" : "bg-secondary text-foreground/70"
        )}>{ok ? "✓" : index}</span>
        <Label htmlFor={`expand-${index}`} className="text-base font-semibold text-primary m-0">
          {title} <span className="text-destructive text-sm">*</span>
        </Label>
        <span className={cn("text-xs mr-auto", ok ? "text-emerald-700" : "text-muted-foreground")}>
          {len}/{minChars} תווים
        </span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed mb-2">{helper}</p>
      {customInput ?? <Textarea
        id={`expand-${index}`}
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="font-[Assistant] text-[15px] leading-[1.85] resize-y bg-background"
      />}
    </div>
  );
}
